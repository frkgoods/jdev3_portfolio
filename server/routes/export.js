'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
const { db, getSetting, setSetting, logAudit } = require('../db');
const { mapProjectRow, mapTestimonialRow, mapServiceRow, mapTeamRow, mapSubmissionRow, mapClientRow } = require('../lib/mappers');

const router = express.Router();

function csvCell(v) {
  const s = String(v ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

router.get('/json', (_req, res) => {
  const dump = {
    exportedAt: new Date().toISOString(),
    seo: getSetting('seo', {}),
    profile: getSetting('profile', {}),
    pipelineStages: getSetting('pipeline_stages', []),
    categories: getSetting('categories', []),
    resume: getSetting('resume', {}),
    availability: getSetting('availability', {}),
    projects: db.prepare('SELECT * FROM projects ORDER BY sort_order ASC').all().map((r) => mapProjectRow(r)),
    testimonials: db.prepare('SELECT * FROM testimonials ORDER BY sort_order ASC').all().map((r) => mapTestimonialRow(r)),
    reviewClients: db.prepare('SELECT * FROM review_clients ORDER BY id DESC').all(),
    services: db.prepare('SELECT * FROM services ORDER BY sort_order ASC').all().map((r) => mapServiceRow(r)),
    team: db.prepare('SELECT * FROM team ORDER BY sort_order ASC').all().map(mapTeamRow),
    submissions: db.prepare('SELECT * FROM submissions ORDER BY created_at DESC').all().map(mapSubmissionRow),
    clients: db.prepare('SELECT * FROM clients ORDER BY updated_at DESC').all().map(mapClientRow)
  };
  logAudit({ user: _req.session.user, action: 'export', entityType: 'backup', summary: 'Exported full JSON snapshot' });
  res.setHeader('Content-Disposition', `attachment; filename="w3share-backup-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json(dump);
});

router.get('/data-js', (_req, res) => {
  const payload = {
    seo: getSetting('seo', {}),
    profile: getSetting('profile', {}),
    services: db.prepare('SELECT * FROM services WHERE is_published = 1 ORDER BY sort_order ASC, id ASC').all().map((r) => mapServiceRow(r, { forPublic: true })),
    projects: db.prepare('SELECT * FROM projects WHERE is_published = 1 ORDER BY sort_order ASC, id ASC').all().map((r) => mapProjectRow(r, { forPublic: true })),
    testimonials: db.prepare("SELECT * FROM testimonials WHERE approval_status = 'approved' ORDER BY sort_order ASC, id ASC").all().map((r) => mapTestimonialRow(r, { forPublic: true })),
    reviewClients: db.prepare('SELECT code, project_slug AS project, company, category FROM review_clients WHERE is_active = 1').all()
      .map((c) => ({ code: c.code, ...(c.project ? { project: c.project } : {}), company: c.company, category: c.category })),
    team: db.prepare('SELECT * FROM team ORDER BY sort_order ASC, id ASC').all().map(mapTeamRow),
    resume: getSetting('resume', {})
  };
  const file = `'use strict';\n\n/**\n * Exported from W3share Admin Panel on ${new Date().toISOString()}\n */\n\nwindow.PORTFOLIO_DATA = ${JSON.stringify(payload, null, 2)};\n`;
  logAudit({ user: _req.session.user, action: 'export', entityType: 'backup', summary: 'Exported assets/js/data.js snapshot' });
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="data.js"');
  res.send(file);
});

router.post('/restore-json', (req, res) => {
  const dump = req.body;
  if (!dump || typeof dump !== 'object' || (!Array.isArray(dump.projects) && !Array.isArray(dump.clients) && !dump.profile)) {
    return res.status(400).json({ ok: false, error: 'Invalid backup JSON file.' });
  }
  const now = new Date().toISOString();
  try {
    const tx = db.transaction(() => {
      if (dump.seo) setSetting('seo', dump.seo);
      if (dump.profile) setSetting('profile', dump.profile);
      if (Array.isArray(dump.pipelineStages) && dump.pipelineStages.length) setSetting('pipeline_stages', dump.pipelineStages);
      if (Array.isArray(dump.categories) && dump.categories.length) setSetting('categories', dump.categories);
      if (dump.resume) setSetting('resume', dump.resume);
      if (dump.availability) setSetting('availability', dump.availability);

      if (Array.isArray(dump.projects)) {
        db.prepare('DELETE FROM projects').run();
        const ins = db.prepare(`
          INSERT INTO projects (
            slug, title, category, industry, subtitle, year, client, role, status, duration,
            is_public_live, live_url, live_label, secondary_live_url, secondary_live_label,
            gallery_layout, logo, logo_alt, logo_name, logo_style, image, gallery_json,
            summary, challenge, approach, highlights_json, results_json, stack_json,
            sort_order, is_published, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        dump.projects.forEach((p, idx) => {
          ins.run(
            p.slug, p.title || p.slug, p.category || '', p.industry || '', p.subtitle || '',
            p.year || '', p.client || '', p.role || '', p.status || 'Delivered', p.duration || '',
            p.isPublicLive ? 1 : 0, p.liveUrl || '', p.liveLabel || '', p.secondaryLiveUrl || '', p.secondaryLiveLabel || '',
            p.galleryLayout || 'web', p.logo || '', p.logoAlt || '', p.logoName || '', p.logoStyle || 'app-icon',
            p.image || '', JSON.stringify(p.gallery || []), p.summary || '', p.challenge || '', p.approach || '',
            JSON.stringify(p.highlights || []), JSON.stringify(p.results || []), JSON.stringify(p.stack || []),
            p.sortOrder ?? idx, p.isPublished === false ? 0 : 1, p.createdAt || now, now
          );
        });
      }

      if (Array.isArray(dump.services)) {
        db.prepare('DELETE FROM services').run();
        const ins = db.prepare(`
          INSERT INTO services (
            slug, title, short_title, icon, hero_image, summary, overview_title, description,
            starting_price, turnaround, deliverables_json, process_json, packages_json,
            faqs_json, related_projects_json, sort_order, is_published, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        dump.services.forEach((s, idx) => {
          ins.run(
            s.slug, s.title || s.slug, s.shortTitle || '', s.icon || '', s.heroImage || '',
            s.summary || '', s.overviewTitle || '', s.description || '', Number(s.startingPrice) || 0,
            s.turnaround || '', JSON.stringify(s.deliverables || []), JSON.stringify(s.process || []),
            JSON.stringify(s.packages || []), JSON.stringify(s.faqs || []), JSON.stringify(s.relatedProjects || []),
            s.sortOrder ?? idx, s.isPublished === false ? 0 : 1, s.createdAt || now, now
          );
        });
      }

      if (Array.isArray(dump.testimonials)) {
        db.prepare('DELETE FROM testimonials').run();
        const ins = db.prepare(`
          INSERT INTO testimonials (
            uid, category, quote, name, role, website, website_label, case_study_url, case_study_label,
            avatar, rating, client_code, source, approval_status, sort_order, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        dump.testimonials.forEach((t, idx) => {
          ins.run(
            t.uid || t.id || `restored-${idx + 1}`, t.category || 'Web & SaaS', t.quote || '', t.name || '',
            t.role || '', t.website || '', t.websiteLabel || '', t.caseStudyUrl || '', t.caseStudyLabel || '',
            t.avatar || '', Number(t.rating) || 5, t.clientCode || '', t.source || 'admin',
            t.approvalStatus || 'approved', t.sortOrder ?? idx, t.createdAt || now, now
          );
        });
      }
    });
    tx();
    logAudit({ user: req.session.user, action: 'restore', entityType: 'backup', summary: 'Restored database content from JSON backup' });
    res.json({ ok: true, data: { restored: true } });
  } catch (err) {
    res.status(500).json({ ok: false, error: `Restore failed: ${err.message}` });
  }
});

router.get('/db', async (req, res) => {
  const tmpFile = path.join(os.tmpdir(), `portfolio-backup-${Date.now()}.db`);
  try {
    await db.backup(tmpFile);
    logAudit({ user: req.session.user, action: 'export', entityType: 'backup', summary: 'Downloaded SQLite database backup' });
    res.download(tmpFile, `portfolio-${new Date().toISOString().slice(0, 10)}.db`, () => {
      try { fs.unlinkSync(tmpFile); } catch {}
    });
  } catch (err) {
    try { fs.unlinkSync(tmpFile); } catch {}
    res.status(500).json({ ok: false, error: 'Database backup failed.' });
  }
});

router.get('/csv/:kind', (req, res) => {
  const kind = req.params.kind;
  let headers = [];
  let rows = [];
  if (kind === 'clients') {
    headers = ['ID', 'Name', 'Company', 'Email', 'Phone', 'Stage', 'Priority', 'Project', 'Value', 'Currency', 'Next Followup', 'Source', 'Updated'];
    rows = db.prepare('SELECT * FROM clients ORDER BY updated_at DESC').all().map((c) => [
      c.id, c.name, c.company, c.email, c.phone, c.stage, c.priority,
      c.project_title, c.estimated_value, c.currency, c.next_followup_at, c.source, c.updated_at
    ]);
  } else if (kind === 'submissions') {
    headers = ['ID', 'Source', 'Status', 'Name', 'Email', 'Phone', 'Company', 'Need', 'Budget', 'Preferred Date', 'Preferred Time', 'Message', 'Created'];
    rows = db.prepare('SELECT * FROM submissions ORDER BY created_at DESC').all().map((s) => [
      s.id, s.source, s.status, s.name, s.email, s.phone, s.company,
      s.need, s.budget, s.preferred_date, s.preferred_time, s.message, s.created_at
    ]);
  } else {
    return res.status(400).json({ ok: false, error: 'Unknown CSV export type.' });
  }
  const csv = [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${kind}-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send(csv);
});

module.exports = router;
