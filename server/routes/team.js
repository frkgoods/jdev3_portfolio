'use strict';

const express = require('express');
const { db, logAudit, safeJsonParse } = require('../db');

const router = express.Router();

function mapMember(row) {
  return {
    id: row.id,
    name: row.name || '',
    role: row.role || '',
    bio: row.bio || '',
    image: row.image || '',
    imagePos: row.image_pos || 'center top',
    skills: safeJsonParse(row.skills_json, []),
    featured: Boolean(row.featured),
    socials: safeJsonParse(row.socials_json, []),
    sortOrder: row.sort_order || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

router.get('/', (req, res) => {
  const { search = '' } = req.query;
  const rows = db.prepare('SELECT * FROM team ORDER BY sort_order ASC, id ASC').all();
  let items = rows.map(mapMember);
  const stats = {
    total: items.length,
    featured: items.filter((m) => m.featured).length,
    withPhoto: items.filter((m) => Boolean(m.image)).length
  };
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    items = items.filter((m) => [m.name, m.role, m.bio, ...(m.skills || [])].join(' ').toLowerCase().includes(q));
  }
  res.json({ ok: true, data: { items, stats } });
});

router.patch('/reorder', (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Boolean) : [];
  if (!ids.length) return res.status(400).json({ ok: false, error: 'Order array is required.' });
  const now = new Date().toISOString();
  const stmt = db.prepare('UPDATE team SET sort_order = ?, updated_at = ? WHERE id = ?');
  db.transaction((list) => list.forEach((id, idx) => stmt.run(idx, now, id)))(ids);
  logAudit({ user: req.session.user, action: 'reorder', entityType: 'team', summary: `Reordered ${ids.length} team members` });
  res.json({ ok: true, data: { reordered: ids.length } });
});

router.post('/', (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  if (!name) return res.status(400).json({ ok: false, error: 'Member name is required.' });
  const now = new Date().toISOString();
  const sortOrder = (db.prepare('SELECT MAX(sort_order) AS m FROM team').get()?.m ?? -1) + 1;
  const info = db.prepare(`
    INSERT INTO team (name, role, bio, image, image_pos, skills_json, featured, socials_json, sort_order, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    name,
    String(b.role || '').trim(),
    String(b.bio || '').trim(),
    String(b.image || '').trim(),
    String(b.imagePos || 'center top').trim(),
    JSON.stringify(Array.isArray(b.skills) ? b.skills.filter(Boolean) : []),
    b.featured ? 1 : 0,
    JSON.stringify(Array.isArray(b.socials) ? b.socials.filter((s) => s && s.label && s.url) : []),
    sortOrder,
    now,
    now
  );
  const created = db.prepare('SELECT * FROM team WHERE id = ?').get(info.lastInsertRowid);
  logAudit({ user: req.session.user, action: 'create', entityType: 'team', entityId: created.id, summary: `Added team member "${created.name}"` });
  res.status(201).json({ ok: true, data: { item: mapMember(created) } });
});

router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM team WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Team member not found.' });
  const b = req.body || {};
  const name = String(b.name ?? existing.name).trim();
  if (!name) return res.status(400).json({ ok: false, error: 'Member name is required.' });

  db.prepare(`
    UPDATE team SET
      name = ?, role = ?, bio = ?, image = ?, image_pos = ?,
      skills_json = ?, featured = ?, socials_json = ?, updated_at = ?
    WHERE id = ?
  `).run(
    name,
    String(b.role ?? existing.role).trim(),
    String(b.bio ?? existing.bio).trim(),
    String(b.image ?? existing.image).trim(),
    String(b.imagePos ?? existing.image_pos).trim(),
    JSON.stringify(Array.isArray(b.skills) ? b.skills.filter(Boolean) : safeJsonParse(existing.skills_json, [])),
    b.featured !== undefined ? (b.featured ? 1 : 0) : existing.featured,
    JSON.stringify(Array.isArray(b.socials) ? b.socials.filter((s) => s && s.label && s.url) : safeJsonParse(existing.socials_json, [])),
    new Date().toISOString(),
    id
  );
  const updated = db.prepare('SELECT * FROM team WHERE id = ?').get(id);
  logAudit({ user: req.session.user, action: 'update', entityType: 'team', entityId: id, summary: `Updated team member "${updated.name}"` });
  res.json({ ok: true, data: { item: mapMember(updated) } });
});

router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM team WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Team member not found.' });
  db.prepare('DELETE FROM team WHERE id = ?').run(id);
  logAudit({ user: req.session.user, action: 'delete', entityType: 'team', entityId: id, summary: `Deleted team member "${existing.name}"` });
  res.json({ ok: true, data: { deleted: true } });
});

module.exports = router;
