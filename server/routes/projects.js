'use strict';

const express = require('express');
const { db, logAudit, ensureReviewCodeForClient } = require('../db');
const { mapProjectRow, slugify, isSafeUrl } = require('../lib/mappers');

const router = express.Router();

router.get('/', (req, res) => {
  const { search = '', industry = '', status = '', published = '' } = req.query;
  const rows = db.prepare('SELECT * FROM projects ORDER BY sort_order ASC, id ASC').all();
  let items = rows.map((r) => mapProjectRow(r));

  if (industry && industry !== 'All') {
    items = items.filter((p) => p.industry === industry);
  }
  if (status && status !== 'All') {
    items = items.filter((p) => p.status === status);
  }
  if (published === '1' || published === 'true') items = items.filter((p) => p.isPublished);
  if (published === '0' || published === 'false') items = items.filter((p) => !p.isPublished);
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    items = items.filter((p) =>
      [p.title, p.client, p.slug, p.industry, p.category, ...(p.stack || [])]
        .join(' ').toLowerCase().includes(q)
    );
  }

  const industries = [...new Set(rows.map((r) => r.industry).filter(Boolean))];
  const statuses = [...new Set(rows.map((r) => r.status).filter(Boolean))];
  res.json({ ok: true, data: { items, industries, statuses } });
});

router.get('/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM projects WHERE id = ?').get(Number(req.params.id));
  if (!row) return res.status(404).json({ ok: false, error: 'Project not found.' });
  res.json({ ok: true, data: { item: mapProjectRow(row) } });
});

function validateProjectPayload(body, existingId = null) {
  const title = String(body.title || '').trim();
  if (!title) return { error: 'Project title is required.' };
  const slug = slugify(body.slug || title);
  if (!slug) return { error: 'A valid URL slug is required.' };
  const clash = existingId
    ? db.prepare('SELECT id FROM projects WHERE slug = ? AND id != ?').get(slug, existingId)
    : db.prepare('SELECT id FROM projects WHERE slug = ?').get(slug);
  if (clash) return { error: `Slug "${slug}" is already used by another project.` };

  for (const urlField of ['liveUrl', 'secondaryLiveUrl', 'image', 'logo']) {
    if (body[urlField] && !isSafeUrl(body[urlField])) {
      return { error: `Invalid URL for ${urlField}.` };
    }
  }

  return {
    slug,
    title,
    category: String(body.category || '').trim(),
    industry: String(body.industry || '').trim(),
    subtitle: String(body.subtitle || '').trim(),
    year: String(body.year || new Date().getFullYear()).trim(),
    client: String(body.client || '').trim(),
    role: String(body.role || '').trim(),
    status: String(body.status || 'Delivered').trim(),
    duration: String(body.duration || '').trim(),
    is_public_live: body.isPublicLive ? 1 : 0,
    live_url: String(body.liveUrl || '').trim(),
    live_label: String(body.liveLabel || '').trim(),
    secondary_live_url: String(body.secondaryLiveUrl || '').trim(),
    secondary_live_label: String(body.secondaryLiveLabel || '').trim(),
    gallery_layout: body.galleryLayout === 'mobile' ? 'mobile' : 'web',
    logo: String(body.logo || '').trim(),
    logo_alt: String(body.logoAlt || '').trim(),
    logo_name: String(body.logoName || '').trim(),
    logo_style: ['mark-light', 'wordmark-light', 'wordmark-dark', 'app-icon'].includes(body.logoStyle)
      ? body.logoStyle : 'app-icon',
    image: String(body.image || '').trim(),
    gallery_json: JSON.stringify(Array.isArray(body.gallery) ? body.gallery.filter(Boolean) : []),
    summary: String(body.summary || '').trim(),
    challenge: String(body.challenge || '').trim(),
    approach: String(body.approach || '').trim(),
    highlights_json: JSON.stringify(Array.isArray(body.highlights) ? body.highlights : []),
    results_json: JSON.stringify(Array.isArray(body.results) ? body.results : []),
    stack_json: JSON.stringify(Array.isArray(body.stack) ? body.stack.filter(Boolean) : []),
    is_published: body.isPublished === false ? 0 : 1
  };
}

router.patch('/reorder', (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Boolean) : [];
  if (!ids.length) return res.status(400).json({ ok: false, error: 'Order array is required.' });
  const now = new Date().toISOString();
  const stmt = db.prepare('UPDATE projects SET sort_order = ?, updated_at = ? WHERE id = ?');
  const tx = db.transaction((list) => {
    list.forEach((id, idx) => stmt.run(idx, now, id));
  });
  tx(ids);
  logAudit({ user: req.session.user, action: 'reorder', entityType: 'project', summary: `Reordered ${ids.length} case studies` });
  res.json({ ok: true, data: { reordered: ids.length } });
});

router.post('/', (req, res) => {
  const data = validateProjectPayload(req.body || {});
  if (data.error) return res.status(400).json({ ok: false, error: data.error });

  const now = new Date().toISOString();
  // Put newly created project at top if requested, else append
  let sortOrder;
  if (req.body?.prepend) {
    db.prepare('UPDATE projects SET sort_order = sort_order + 1').run();
    sortOrder = 0;
  } else {
    sortOrder = (db.prepare('SELECT MAX(sort_order) AS m FROM projects').get()?.m ?? -1) + 1;
  }

  const info = db.prepare(`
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
      @sort_order, @is_published, @now, @now
    )
  `).run({ ...data, sort_order: sortOrder, now });

  const created = db.prepare('SELECT * FROM projects WHERE id = ?').get(info.lastInsertRowid);
  logAudit({ user: req.session.user, action: 'create', entityType: 'project', entityId: created.id, summary: `Created case study "${created.title}"` });
  res.status(201).json({ ok: true, data: { item: mapProjectRow(created) } });
});

router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Project not found.' });

  const data = validateProjectPayload(req.body || {}, id);
  if (data.error) return res.status(400).json({ ok: false, error: data.error });

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE projects SET
      slug = @slug, title = @title, category = @category, industry = @industry,
      subtitle = @subtitle, year = @year, client = @client, role = @role,
      status = @status, duration = @duration, is_public_live = @is_public_live,
      live_url = @live_url, live_label = @live_label,
      secondary_live_url = @secondary_live_url, secondary_live_label = @secondary_live_label,
      gallery_layout = @gallery_layout, logo = @logo, logo_alt = @logo_alt,
      logo_name = @logo_name, logo_style = @logo_style, image = @image,
      gallery_json = @gallery_json, summary = @summary, challenge = @challenge,
      approach = @approach, highlights_json = @highlights_json,
      results_json = @results_json, stack_json = @stack_json,
      is_published = @is_published, updated_at = @now
    WHERE id = @id
  `).run({ ...data, id, now });

  const updated = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  logAudit({ user: req.session.user, action: 'update', entityType: 'project', entityId: id, summary: `Updated case study "${updated.title}"` });
  res.json({ ok: true, data: { item: mapProjectRow(updated) } });
});

router.patch('/:id/publish', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Project not found.' });
  const next = req.body?.isPublished !== undefined ? (req.body.isPublished ? 1 : 0) : (existing.is_published ? 0 : 1);
  db.prepare('UPDATE projects SET is_published = ?, updated_at = ? WHERE id = ?').run(next, new Date().toISOString(), id);
  logAudit({ user: req.session.user, action: next ? 'publish' : 'unpublish', entityType: 'project', entityId: id, summary: `${next ? 'Published' : 'Unpublished'} "${existing.title}"` });
  res.json({ ok: true, data: { item: mapProjectRow(db.prepare('SELECT * FROM projects WHERE id = ?').get(id)) } });
});

router.post('/:id/duplicate', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Project not found.' });
  const now = new Date().toISOString();
  const baseSlug = `${existing.slug}-copy`;
  let slug = baseSlug;
  let n = 2;
  while (db.prepare('SELECT id FROM projects WHERE slug = ?').get(slug)) {
    slug = `${baseSlug}-${n++}`;
  }
  const sortOrder = (db.prepare('SELECT MAX(sort_order) AS m FROM projects').get()?.m ?? 0) + 1;
  const info = db.prepare(`
    INSERT INTO projects (
      slug, title, category, industry, subtitle, year, client, role, status, duration,
      is_public_live, live_url, live_label, secondary_live_url, secondary_live_label,
      gallery_layout, logo, logo_alt, logo_name, logo_style, image, gallery_json,
      summary, challenge, approach, highlights_json, results_json, stack_json,
      sort_order, is_published, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
  `).run(
    slug, `${existing.title} (Copy)`, existing.category, existing.industry, existing.subtitle,
    existing.year, existing.client, existing.role, 'Draft', existing.duration,
    0, existing.live_url, existing.live_label, existing.secondary_live_url, existing.secondary_live_label,
    existing.gallery_layout, existing.logo, existing.logo_alt, existing.logo_name, existing.logo_style,
    existing.image, existing.gallery_json, existing.summary, existing.challenge, existing.approach,
    existing.highlights_json, existing.results_json, existing.stack_json, sortOrder, now, now
  );
  const created = db.prepare('SELECT * FROM projects WHERE id = ?').get(info.lastInsertRowid);
  logAudit({ user: req.session.user, action: 'duplicate', entityType: 'project', entityId: created.id, summary: `Duplicated "${existing.title}"` });
  res.status(201).json({ ok: true, data: { item: mapProjectRow(created) } });
});

router.post('/:id/review-link', (req, res) => {
  const id = Number(req.params.id);
  const proj = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  if (!proj) return res.status(404).json({ ok: false, error: 'Project not found.' });

  const company = proj.client || proj.title;
  // Prefer an existing client's review_code linked to this project or matching company
  const clientRow = db.prepare(`
    SELECT id, review_code FROM clients
    WHERE linked_project_slug = ? OR (company != '' AND LOWER(company) = LOWER(?))
    LIMIT 1
  `).get(proj.slug, company);

  let code = clientRow?.review_code || '';
  if (!code) {
    code = ensureReviewCodeForClient({
      company,
      projectSlug: proj.slug,
      category: proj.category || 'Web & SaaS'
    });
    if (clientRow) {
      db.prepare('UPDATE clients SET review_code = ?, updated_at = ? WHERE id = ?')
        .run(code, new Date().toISOString(), clientRow.id);
    }
  } else {
    // Keep review_clients.project_slug synced if empty
    db.prepare("UPDATE review_clients SET project_slug = CASE WHEN project_slug = '' THEN ? ELSE project_slug END WHERE code = ?")
      .run(proj.slug, code);
  }

  logAudit({ user: req.session.user, action: 'review_link', entityType: 'project', entityId: id, summary: `Prepared review invite link (${code}) for "${proj.title}"` });
  res.json({
    ok: true,
    data: {
      code,
      projectSlug: proj.slug,
      path: `/review?code=${encodeURIComponent(code)}&project=${encodeURIComponent(proj.slug)}`
    }
  });
});

router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Project not found.' });
  db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  logAudit({ user: req.session.user, action: 'delete', entityType: 'project', entityId: id, summary: `Deleted case study "${existing.title}"` });
  res.json({ ok: true, data: { deleted: true } });
});

module.exports = router;
