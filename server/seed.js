'use strict';

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const bcrypt = require('bcryptjs');
const { db, getSetting, setSetting, logAudit } = require('./db');
const { DEFAULT_PIPELINE_STAGES } = require('./lib/mappers');

function loadDataJs() {
  const dataPath = path.resolve(__dirname, '..', 'assets', 'js', 'data.js');
  const code = fs.readFileSync(dataPath, 'utf8');
  const win = {};
  vm.runInNewContext(code, { window: win });
  if (!win.PORTFOLIO_DATA) {
    throw new Error('Could not parse window.PORTFOLIO_DATA from assets/js/data.js');
  }
  return win.PORTFOLIO_DATA;
}

function seed({ force = false } = {}) {
  const data = loadDataJs();
  const now = new Date().toISOString();

  // 1. Admin user
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@developers.w3share.in').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMeNow!123';
  const adminName = process.env.ADMIN_NAME || 'Nitesh Yadav';

  const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
  if (!existingAdmin) {
    const hash = bcrypt.hashSync(adminPassword, 12);
    db.prepare(`
      INSERT INTO users (email, password_hash, name, role, created_at, updated_at)
      VALUES (?, ?, ?, 'admin', ?, ?)
    `).run(adminEmail, hash, adminName, now, now);
    console.log(`[seed] Created admin user: ${adminEmail}`);
  } else {
    console.log(`[seed] Admin user already exists: ${adminEmail}`);
  }

  // 2. Settings (SEO, profile, pipeline stages, resume)
  if (force || !getSetting('seo')) setSetting('seo', data.seo || {});
  if (force || !getSetting('profile')) setSetting('profile', data.profile || {});
  if (force || !getSetting('pipeline_stages')) setSetting('pipeline_stages', DEFAULT_PIPELINE_STAGES);
  if (force || !getSetting('resume')) setSetting('resume', data.resume || {});

  // 3. Projects (idempotent by slug, preserves exact order)
  const upsertProject = db.prepare(`
    INSERT INTO projects (
      slug, title, category, industry, subtitle, year, client, role, status, duration,
      is_public_live, live_url, live_label, secondary_live_url, secondary_live_label,
      gallery_layout, logo, logo_alt, logo_name, logo_style, image, gallery_json,
      summary, challenge, approach, highlights_json, results_json, stack_json,
      sort_order, is_published, created_at, updated_at
    ) VALUES (
      @slug, @title, @category, @industry, @subtitle, @year, @client, @role, @status, @duration,
      @is_public_live, @live_url, @live_label, @secondary_live_url, @secondary_live_label,
      @gallery_layout, @logo, @logo_alt, @logo_name, @logo_style, @image, @gallery_json,
      @summary, @challenge, @approach, @highlights_json, @results_json, @stack_json,
      @sort_order, 1, @now, @now
    )
    ON CONFLICT(slug) DO NOTHING
  `);

  let projAdded = 0;
  (data.projects || []).forEach((p, idx) => {
    const info = upsertProject.run({
      slug: p.slug,
      title: p.title || p.slug,
      category: p.category || '',
      industry: p.industry || '',
      subtitle: p.subtitle || '',
      year: p.year || '',
      client: p.client || '',
      role: p.role || '',
      status: p.status || 'Delivered',
      duration: p.duration || '',
      is_public_live: p.isPublicLive ? 1 : 0,
      live_url: p.liveUrl || '',
      live_label: p.liveLabel || '',
      secondary_live_url: p.secondaryLiveUrl || '',
      secondary_live_label: p.secondaryLiveLabel || '',
      gallery_layout: p.galleryLayout || 'web',
      logo: p.logo || '',
      logo_alt: p.logoAlt || '',
      logo_name: p.logoName || '',
      logo_style: p.logoStyle || 'app-icon',
      image: p.image || '',
      gallery_json: JSON.stringify(p.gallery || []),
      summary: p.summary || '',
      challenge: p.challenge || '',
      approach: p.approach || '',
      highlights_json: JSON.stringify(p.highlights || []),
      results_json: JSON.stringify(p.results || []),
      stack_json: JSON.stringify(p.stack || []),
      sort_order: idx,
      now
    });
    projAdded += info.changes;
  });
  console.log(`[seed] Projects inserted: ${projAdded} (total: ${(data.projects || []).length})`);

  // 4. Testimonials
  const insertTestimonial = db.prepare(`
    INSERT INTO testimonials (
      uid, category, quote, name, role, website, website_label,
      case_study_url, case_study_label, avatar, rating, client_code,
      source, approval_status, sort_order, created_at, updated_at
    ) VALUES (
      @uid, @category, @quote, @name, @role, @website, @website_label,
      @case_study_url, @case_study_label, @avatar, @rating, '',
      'admin', 'approved', @sort_order, @now, @now
    )
    ON CONFLICT(uid) DO NOTHING
  `);

  let testiAdded = 0;
  (data.testimonials || []).forEach((t, idx) => {
    const info = insertTestimonial.run({
      uid: t.id || `testi-${idx + 1}`,
      category: t.category || 'Web & SaaS',
      quote: t.quote || '',
      name: t.name || '',
      role: t.role || '',
      website: t.website || '',
      website_label: t.websiteLabel || '',
      case_study_url: t.caseStudyUrl || '',
      case_study_label: t.caseStudyLabel || '',
      avatar: t.avatar || '',
      rating: Number(t.rating) || 5,
      sort_order: idx,
      now
    });
    testiAdded += info.changes;
  });
  console.log(`[seed] Testimonials inserted: ${testiAdded}`);

  // 5. Review invite codes
  const insertCode = db.prepare(`
    INSERT INTO review_clients (code, company, project_slug, category, is_active, notes, created_at, updated_at)
    VALUES (@code, @company, @project_slug, @category, 1, '', @now, @now)
    ON CONFLICT(code) DO NOTHING
  `);

  let codeAdded = 0;
  (data.reviewClients || []).forEach((c) => {
    const info = insertCode.run({
      code: String(c.code || '').toUpperCase(),
      company: c.company || '',
      project_slug: c.project || '',
      category: c.category || 'Web & SaaS',
      now
    });
    codeAdded += info.changes;
  });
  console.log(`[seed] Review invite codes inserted: ${codeAdded}`);

  // 6. Services
  const insertService = db.prepare(`
    INSERT INTO services (
      slug, title, short_title, icon, hero_image, summary, overview_title,
      description, starting_price, turnaround, deliverables_json, process_json,
      packages_json, faqs_json, related_projects_json, sort_order, is_published, created_at, updated_at
    ) VALUES (
      @slug, @title, @short_title, @icon, @hero_image, @summary, @overview_title,
      @description, @starting_price, @turnaround, @deliverables_json, @process_json,
      @packages_json, @faqs_json, @related_projects_json, @sort_order, 1, @now, @now
    )
    ON CONFLICT(slug) DO NOTHING
  `);

  let svcAdded = 0;
  (data.services || []).forEach((s, idx) => {
    const info = insertService.run({
      slug: s.slug,
      title: s.title || s.slug,
      short_title: s.shortTitle || s.title || '',
      icon: s.icon || '',
      hero_image: s.heroImage || '',
      summary: s.summary || '',
      overview_title: s.overviewTitle || '',
      description: s.description || '',
      starting_price: Number(s.startingPrice) || 0,
      turnaround: s.turnaround || '',
      deliverables_json: JSON.stringify(s.deliverables || []),
      process_json: JSON.stringify(s.process || []),
      packages_json: JSON.stringify(s.packages || []),
      faqs_json: JSON.stringify(s.faqs || []),
      related_projects_json: JSON.stringify(s.relatedProjects || []),
      sort_order: idx,
      now
    });
    svcAdded += info.changes;
  });
  console.log(`[seed] Services inserted: ${svcAdded}`);

  // 7. Team (only if table is empty)
  const teamCount = db.prepare('SELECT COUNT(*) AS c FROM team').get().c;
  if (teamCount === 0) {
    const insertMember = db.prepare(`
      INSERT INTO team (name, role, bio, image, image_pos, skills_json, featured, socials_json, sort_order, created_at, updated_at)
      VALUES (@name, @role, @bio, @image, @image_pos, @skills_json, @featured, @socials_json, @sort_order, @now, @now)
    `);
    (data.team || []).forEach((m, idx) => {
      insertMember.run({
        name: m.name,
        role: m.role || '',
        bio: m.bio || '',
        image: m.image || '',
        image_pos: m.imagePos || 'center top',
        skills_json: JSON.stringify(m.skills || []),
        featured: m.featured ? 1 : 0,
        socials_json: JSON.stringify(m.socials || []),
        sort_order: idx,
        now
      });
    });
    console.log(`[seed] Team inserted: ${(data.team || []).length}`);
  }

  logAudit({ action: 'seed', entityType: 'system', summary: 'Database seeded from assets/js/data.js' });
}

if (require.main === module) {
  seed({ force: process.argv.includes('--force') });
  console.log('[seed] Done.');
}

module.exports = { seed };
