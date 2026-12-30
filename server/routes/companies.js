'use strict';

const express = require('express');
const { db, logAudit } = require('../db');
const { isSafeUrl } = require('../lib/mappers');

const router = express.Router();

function mapCompanyRow(r, clientCount = 0) {
  return {
    id: r.id,
    name: r.name || '',
    industry: r.industry || '',
    website: r.website || '',
    email: r.email || '',
    phone: r.phone || '',
    location: r.location || '',
    logo: r.logo || '',
    size: r.size || '',
    status: r.status || 'active',
    notes: r.notes || '',
    clientCount,
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}

router.get('/', (req, res) => {
  const { status = 'all', search = '' } = req.query;
  const rows = db.prepare('SELECT * FROM companies ORDER BY name ASC').all();
  const counts = db.prepare('SELECT company_id, COUNT(*) AS c FROM clients WHERE company_id IS NOT NULL GROUP BY company_id').all();
  const countMap = new Map(counts.map((x) => [x.company_id, x.c]));

  let items = rows.map((r) => mapCompanyRow(r, countMap.get(r.id) || 0));
  const stats = {
    total: items.length,
    active: items.filter((c) => c.status === 'active').length,
    partner: items.filter((c) => c.status === 'partner').length,
    lead: items.filter((c) => c.status === 'lead').length,
    linkedClients: [...countMap.values()].reduce((a, b) => a + b, 0)
  };

  if (status !== 'all') items = items.filter((c) => c.status === status);
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    items = items.filter((c) => [c.name, c.industry, c.location, c.email, c.website].join(' ').toLowerCase().includes(q));
  }
  res.json({ ok: true, data: { items, stats } });
});

router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT * FROM companies WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ ok: false, error: 'Company not found.' });
  const linkedClients = db.prepare('SELECT id, name, email, phone, stage, priority, avatar FROM clients WHERE company_id = ? ORDER BY name ASC').all(id);
  res.json({ ok: true, data: { item: mapCompanyRow(row, linkedClients.length), linkedClients } });
});

router.post('/', (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  if (!name) return res.status(400).json({ ok: false, error: 'Company name is required.' });
  if (b.website && !isSafeUrl(b.website)) return res.status(400).json({ ok: false, error: 'Invalid website URL.' });
  const clash = db.prepare('SELECT id FROM companies WHERE LOWER(name) = LOWER(?)').get(name);
  if (clash) return res.status(409).json({ ok: false, error: `Company "${name}" already exists.` });

  const now = new Date().toISOString();
  const status = ['active', 'lead', 'partner', 'past'].includes(b.status) ? b.status : 'active';
  const info = db.prepare(`
    INSERT INTO companies (name, industry, website, email, phone, location, logo, size, status, notes, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    name,
    String(b.industry || '').trim(),
    String(b.website || '').trim(),
    String(b.email || '').trim(),
    String(b.phone || '').trim(),
    String(b.location || '').trim(),
    String(b.logo || '').trim(),
    String(b.size || '').trim(),
    status,
    String(b.notes || ''),
    now,
    now
  );
  const created = db.prepare('SELECT * FROM companies WHERE id = ?').get(info.lastInsertRowid);
  logAudit({ user: req.session.user, action: 'create', entityType: 'company', entityId: created.id, summary: `Added company "${created.name}"` });
  res.status(201).json({ ok: true, data: { item: mapCompanyRow(created, 0) } });
});

router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM companies WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Company not found.' });
  const b = req.body || {};
  const name = String(b.name ?? existing.name).trim();
  if (!name) return res.status(400).json({ ok: false, error: 'Company name is required.' });
  if (b.website && !isSafeUrl(b.website)) return res.status(400).json({ ok: false, error: 'Invalid website URL.' });
  const clash = db.prepare('SELECT id FROM companies WHERE LOWER(name) = LOWER(?) AND id != ?').get(name, id);
  if (clash) return res.status(409).json({ ok: false, error: `Company "${name}" already exists.` });

  const now = new Date().toISOString();
  const status = ['active', 'lead', 'partner', 'past'].includes(b.status) ? b.status : existing.status;
  db.prepare(`
    UPDATE companies SET
      name = ?, industry = ?, website = ?, email = ?, phone = ?,
      location = ?, logo = ?, size = ?, status = ?, notes = ?, updated_at = ?
    WHERE id = ?
  `).run(
    name,
    String(b.industry ?? existing.industry).trim(),
    String(b.website ?? existing.website).trim(),
    String(b.email ?? existing.email).trim(),
    String(b.phone ?? existing.phone).trim(),
    String(b.location ?? existing.location).trim(),
    String(b.logo ?? existing.logo).trim(),
    String(b.size ?? existing.size).trim(),
    status,
    String(b.notes ?? existing.notes),
    now,
    id
  );
  // Keep linked clients' display company name synced
  if (name !== existing.name) {
    db.prepare('UPDATE clients SET company = ?, updated_at = ? WHERE company_id = ?').run(name, now, id);
  }
  const cnt = db.prepare('SELECT COUNT(*) AS c FROM clients WHERE company_id = ?').get(id).c;
  const updated = db.prepare('SELECT * FROM companies WHERE id = ?').get(id);
  logAudit({ user: req.session.user, action: 'update', entityType: 'company', entityId: id, summary: `Updated company "${updated.name}"` });
  res.json({ ok: true, data: { item: mapCompanyRow(updated, cnt) } });
});

router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM companies WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Company not found.' });
  db.prepare('UPDATE clients SET company_id = NULL WHERE company_id = ?').run(id);
  db.prepare('DELETE FROM companies WHERE id = ?').run(id);
  logAudit({ user: req.session.user, action: 'delete', entityType: 'company', entityId: id, summary: `Deleted company "${existing.name}"` });
  res.json({ ok: true, data: { deleted: true } });
});

module.exports = router;
