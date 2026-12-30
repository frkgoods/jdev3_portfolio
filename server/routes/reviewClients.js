'use strict';

const crypto = require('crypto');
const express = require('express');
const { db, logAudit } = require('../db');

const router = express.Router();

function generateCode(company = 'CLI') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const prefix = String(company || 'CLI')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 3)
    .padEnd(3, 'X');
  let suffix = '';
  const bytes = crypto.randomBytes(4);
  for (let i = 0; i < 4; i++) suffix += chars[bytes[i] % chars.length];
  return `${prefix}-${suffix}`;
}

function mapCode(r) {
  return {
    id: r.id,
    code: r.code,
    company: r.company,
    projectSlug: r.project_slug || '',
    category: r.category || 'Web & SaaS',
    isActive: Boolean(r.is_active),
    usedAt: r.used_at || '',
    notes: r.notes || '',
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}

router.get('/', (_req, res) => {
  const rows = db.prepare('SELECT * FROM review_clients ORDER BY id DESC').all();
  res.json({ ok: true, data: { items: rows.map(mapCode) } });
});

router.post('/', (req, res) => {
  const b = req.body || {};
  const clientId = b.clientId ? Number(b.clientId) : null;
  const clientRow = clientId ? db.prepare('SELECT * FROM clients WHERE id = ?').get(clientId) : null;
  const company = String(b.company || (clientRow ? (clientRow.company || clientRow.name) : '')).trim();
  if (!company) return res.status(400).json({ ok: false, error: 'Please select a client or enter a company name.' });
  const projectSlug = String(b.projectSlug || (clientRow ? clientRow.linked_project_slug : '') || '').trim();
  let code = String(b.code || '').trim().toUpperCase();
  if (!code) {
    do { code = generateCode(company); }
    while (db.prepare('SELECT id FROM review_clients WHERE code = ?').get(code));
  } else if (db.prepare('SELECT id FROM review_clients WHERE code = ?').get(code)) {
    return res.status(409).json({ ok: false, error: `Code "${code}" already exists.` });
  }
  const now = new Date().toISOString();
  const info = db.prepare(`
    INSERT INTO review_clients (code, company, project_slug, category, is_active, notes, created_at, updated_at)
    VALUES (?, ?, ?, ?, 1, ?, ?, ?)
  `).run(code, company, projectSlug, String(b.category || 'Web & SaaS').trim(), String(b.notes || '').trim(), now, now);

  if (clientRow) {
    db.prepare('UPDATE clients SET review_code = ?, updated_at = ? WHERE id = ?').run(code, now, clientRow.id);
  }

  const created = db.prepare('SELECT * FROM review_clients WHERE id = ?').get(info.lastInsertRowid);
  logAudit({ user: req.session.user, action: 'create', entityType: 'review_code', entityId: created.id, summary: `Generated review code ${code} for ${company}` });
  res.status(201).json({ ok: true, data: { item: mapCode(created) } });
});

router.patch('/:id/toggle', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM review_clients WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Code not found.' });
  const next = existing.is_active ? 0 : 1;
  db.prepare('UPDATE review_clients SET is_active = ?, updated_at = ? WHERE id = ?').run(next, new Date().toISOString(), id);
  logAudit({ user: req.session.user, action: 'toggle', entityType: 'review_code', entityId: id, summary: `${next ? 'Activated' : 'Deactivated'} review code ${existing.code}` });
  res.json({ ok: true, data: { item: mapCode(db.prepare('SELECT * FROM review_clients WHERE id = ?').get(id)) } });
});

router.post('/:id/regenerate', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM review_clients WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Code not found.' });
  let nextCode;
  do { nextCode = generateCode(existing.company); }
  while (db.prepare('SELECT id FROM review_clients WHERE code = ?').get(nextCode));
  db.prepare('UPDATE review_clients SET code = ?, used_at = NULL, is_active = 1, updated_at = ? WHERE id = ?')
    .run(nextCode, new Date().toISOString(), id);
  logAudit({ user: req.session.user, action: 'regenerate', entityType: 'review_code', entityId: id, summary: `Regenerated code for ${existing.company} -> ${nextCode}` });
  res.json({ ok: true, data: { item: mapCode(db.prepare('SELECT * FROM review_clients WHERE id = ?').get(id)) } });
});

router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM review_clients WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Code not found.' });
  db.prepare('DELETE FROM review_clients WHERE id = ?').run(id);
  logAudit({ user: req.session.user, action: 'delete', entityType: 'review_code', entityId: id, summary: `Deleted review code ${existing.code}` });
  res.json({ ok: true, data: { deleted: true } });
});

module.exports = router;
