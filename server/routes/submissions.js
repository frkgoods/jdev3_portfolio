'use strict';

const express = require('express');
const { db, logAudit } = require('../db');
const { mapSubmissionRow } = require('../lib/mappers');

const router = express.Router();

router.get('/', (req, res) => {
  const { source = 'all', status = 'all', search = '' } = req.query;
  const rows = db.prepare('SELECT * FROM submissions ORDER BY created_at DESC, id DESC').all();

  const sourceCounts = { all: rows.length, contact: 0, popup: 0, quote: 0, consultation: 0 };
  let unreadCount = 0;
  for (const r of rows) {
    if (sourceCounts[r.source] !== undefined) sourceCounts[r.source]++;
    if (r.status === 'new') unreadCount++;
  }

  let items = rows.map(mapSubmissionRow);
  if (source !== 'all') items = items.filter((s) => s.source === source);
  if (status !== 'all') items = items.filter((s) => s.status === status);
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    items = items.filter((s) =>
      [s.name, s.email, s.phone, s.company, s.need, s.message, s.preferredDate, s.preferredTime]
        .join(' ').toLowerCase().includes(q)
    );
  }
  res.json({ ok: true, data: { items, sourceCounts, unreadCount } });
});

router.patch('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM submissions WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Submission not found.' });

  const allowedStatus = new Set(['new', 'read', 'replied', 'converted', 'spam', 'archived']);
  const nextStatus = req.body?.status && allowedStatus.has(req.body.status) ? req.body.status : existing.status;
  const nextNotes = req.body?.internalNotes !== undefined ? String(req.body.internalNotes) : existing.internal_notes;

  db.prepare('UPDATE submissions SET status = ?, internal_notes = ?, updated_at = ? WHERE id = ?')
    .run(nextStatus, nextNotes, new Date().toISOString(), id);

  if (nextStatus !== existing.status) {
    logAudit({ user: req.session.user, action: 'status', entityType: 'submission', entityId: id, summary: `Marked ${existing.source} submission from ${existing.name || existing.email} as ${nextStatus}` });
  }
  res.json({ ok: true, data: { item: mapSubmissionRow(db.prepare('SELECT * FROM submissions WHERE id = ?').get(id)) } });
});

router.post('/bulk', (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Boolean) : [];
  const action = String(req.body?.action || '');
  if (!ids.length) return res.status(400).json({ ok: false, error: 'Select at least one submission.' });
  const now = new Date().toISOString();
  const placeholders = ids.map(() => '?').join(',');

  if (['read', 'archived', 'spam', 'new'].includes(action)) {
    db.prepare(`UPDATE submissions SET status = ?, updated_at = ? WHERE id IN (${placeholders})`).run(action, now, ...ids);
    logAudit({ user: req.session.user, action: 'bulk_status', entityType: 'submission', summary: `Set ${ids.length} submissions to ${action}` });
    return res.json({ ok: true, data: { updated: ids.length } });
  }
  if (action === 'delete') {
    db.prepare(`DELETE FROM submissions WHERE id IN (${placeholders})`).run(...ids);
    logAudit({ user: req.session.user, action: 'bulk_delete', entityType: 'submission', summary: `Deleted ${ids.length} submissions` });
    return res.json({ ok: true, data: { deleted: ids.length } });
  }
  res.status(400).json({ ok: false, error: 'Invalid bulk action.' });
});

router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM submissions WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Submission not found.' });
  db.prepare('DELETE FROM submissions WHERE id = ?').run(id);
  logAudit({ user: req.session.user, action: 'delete', entityType: 'submission', entityId: id, summary: `Deleted submission #${id}` });
  res.json({ ok: true, data: { deleted: true } });
});

module.exports = router;
