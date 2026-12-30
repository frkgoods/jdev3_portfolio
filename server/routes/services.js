'use strict';

const express = require('express');
const { db, logAudit } = require('../db');
const { mapServiceRow, slugify } = require('../lib/mappers');

const router = express.Router();

router.get('/', (_req, res) => {
  const items = db.prepare('SELECT * FROM services ORDER BY sort_order ASC, id ASC').all().map((r) => mapServiceRow(r));
  res.json({ ok: true, data: { items } });
});

router.patch('/reorder', (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Boolean) : [];
  if (!ids.length) return res.status(400).json({ ok: false, error: 'Order array is required.' });
  const now = new Date().toISOString();
  const stmt = db.prepare('UPDATE services SET sort_order = ?, updated_at = ? WHERE id = ?');
  db.transaction((list) => list.forEach((id, idx) => stmt.run(idx, now, id)))(ids);
  logAudit({ user: req.session.user, action: 'reorder', entityType: 'service', summary: `Reordered ${ids.length} services` });
  res.json({ ok: true, data: { reordered: ids.length } });
});

function validateService(body, existingId = null) {
  const title = String(body.title || '').trim();
  if (!title) return { error: 'Service title is required.' };
  const slug = slugify(body.slug || title);
  if (!slug) return { error: 'A valid slug is required.' };
  const clash = existingId
    ? db.prepare('SELECT id FROM services WHERE slug = ? AND id != ?').get(slug, existingId)
    : db.prepare('SELECT id FROM services WHERE slug = ?').get(slug);
  if (clash) return { error: `Slug "${slug}" is already used.` };

  return {
    slug,
    title,
    short_title: String(body.shortTitle || title).trim(),
    icon: String(body.icon || '').trim(),
    hero_image: String(body.heroImage || '').trim(),
    summary: String(body.summary || '').trim(),
    overview_title: String(body.overviewTitle || '').trim(),
    description: String(body.description || '').trim(),
    starting_price: Math.max(0, Number(body.startingPrice) || 0),
    turnaround: String(body.turnaround || '').trim(),
    deliverables_json: JSON.stringify(Array.isArray(body.deliverables) ? body.deliverables.filter(Boolean) : []),
    process_json: JSON.stringify(Array.isArray(body.process) ? body.process : []),
    packages_json: JSON.stringify(Array.isArray(body.packages) ? body.packages : []),
    faqs_json: JSON.stringify(Array.isArray(body.faqs) ? body.faqs : []),
    related_projects_json: JSON.stringify(Array.isArray(body.relatedProjects) ? body.relatedProjects.filter(Boolean) : []),
    is_published: body.isPublished === false ? 0 : 1
  };
}

router.post('/', (req, res) => {
  const data = validateService(req.body || {});
  if (data.error) return res.status(400).json({ ok: false, error: data.error });
  const now = new Date().toISOString();
  const sortOrder = (db.prepare('SELECT MAX(sort_order) AS m FROM services').get()?.m ?? -1) + 1;
  const info = db.prepare(`
    INSERT INTO services (
      slug, title, short_title, icon, hero_image, summary, overview_title,
      description, starting_price, turnaround, deliverables_json, process_json,
      packages_json, faqs_json, related_projects_json, sort_order, is_published, created_at, updated_at
    ) VALUES (
      @slug, @title, @short_title, @icon, @hero_image, @summary, @overview_title,
      @description, @starting_price, @turnaround, @deliverables_json, @process_json,
      @packages_json, @faqs_json, @related_projects_json, @sort_order, @is_published, @now, @now
    )
  `).run({ ...data, sort_order: sortOrder, now });
  const created = db.prepare('SELECT * FROM services WHERE id = ?').get(info.lastInsertRowid);
  logAudit({ user: req.session.user, action: 'create', entityType: 'service', entityId: created.id, summary: `Created service "${created.title}"` });
  res.status(201).json({ ok: true, data: { item: mapServiceRow(created) } });
});

router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Service not found.' });
  const data = validateService(req.body || {}, id);
  if (data.error) return res.status(400).json({ ok: false, error: data.error });
  db.prepare(`
    UPDATE services SET
      slug = @slug, title = @title, short_title = @short_title, icon = @icon,
      hero_image = @hero_image, summary = @summary, overview_title = @overview_title,
      description = @description, starting_price = @starting_price, turnaround = @turnaround,
      deliverables_json = @deliverables_json, process_json = @process_json,
      packages_json = @packages_json, faqs_json = @faqs_json,
      related_projects_json = @related_projects_json, is_published = @is_published, updated_at = @now
    WHERE id = @id
  `).run({ ...data, id, now: new Date().toISOString() });
  const updated = db.prepare('SELECT * FROM services WHERE id = ?').get(id);
  logAudit({ user: req.session.user, action: 'update', entityType: 'service', entityId: id, summary: `Updated service "${updated.title}"` });
  res.json({ ok: true, data: { item: mapServiceRow(updated) } });
});

router.patch('/:id/publish', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Service not found.' });
  const next = existing.is_published ? 0 : 1;
  db.prepare('UPDATE services SET is_published = ?, updated_at = ? WHERE id = ?').run(next, new Date().toISOString(), id);
  res.json({ ok: true, data: { item: mapServiceRow(db.prepare('SELECT * FROM services WHERE id = ?').get(id)) } });
});

router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM services WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Service not found.' });
  db.prepare('DELETE FROM services WHERE id = ?').run(id);
  logAudit({ user: req.session.user, action: 'delete', entityType: 'service', entityId: id, summary: `Deleted service "${existing.title}"` });
  res.json({ ok: true, data: { deleted: true } });
});

module.exports = router;
