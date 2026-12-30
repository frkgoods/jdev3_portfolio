'use strict';

const express = require('express');
const { db, logAudit } = require('../db');
const { mapTestimonialRow, slugify, isSafeUrl } = require('../lib/mappers');

const router = express.Router();

router.get('/', (req, res) => {
  const { status = 'All', category = 'All', search = '' } = req.query;
  const rows = db.prepare('SELECT * FROM testimonials ORDER BY sort_order ASC, id ASC').all();
  let items = rows.map((r) => mapTestimonialRow(r));
  if (status !== 'All') items = items.filter((t) => t.approvalStatus === status);
  if (category !== 'All') items = items.filter((t) => t.category === category);
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    items = items.filter((t) => [t.name, t.role, t.quote, t.category].join(' ').toLowerCase().includes(q));
  }
  const categories = [...new Set(rows.map((r) => r.category).filter(Boolean))];
  const pendingCount = rows.filter((r) => r.approval_status === 'pending').length;
  const approvedCount = rows.filter((r) => r.approval_status === 'approved').length;
  const hiddenCount = rows.filter((r) => r.approval_status === 'hidden').length;
  const ratingDist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let ratingSum = 0;
  for (const r of rows) {
    const rt = Math.max(1, Math.min(5, Math.round(Number(r.rating) || 5)));
    ratingDist[rt]++;
    ratingSum += rt;
  }
  const avgRating = rows.length ? Number((ratingSum / rows.length).toFixed(1)) : 0;
  const codeRows = db.prepare('SELECT is_active, used_at FROM review_clients').all();
  const codeStats = {
    total: codeRows.length,
    active: codeRows.filter((c) => c.is_active).length,
    used: codeRows.filter((c) => Boolean(c.used_at)).length,
    unused: codeRows.filter((c) => c.is_active && !c.used_at).length
  };
  const stats = {
    total: rows.length,
    approved: approvedCount,
    pending: pendingCount,
    hidden: hiddenCount,
    avgRating,
    ratingDist,
    codes: codeStats
  };
  res.json({ ok: true, data: { items, categories, pendingCount, stats } });
});

router.patch('/reorder', (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Boolean) : [];
  if (!ids.length) return res.status(400).json({ ok: false, error: 'Order array is required.' });
  const now = new Date().toISOString();
  const stmt = db.prepare('UPDATE testimonials SET sort_order = ?, updated_at = ? WHERE id = ?');
  db.transaction((list) => list.forEach((id, idx) => stmt.run(idx, now, id)))(ids);
  logAudit({ user: req.session.user, action: 'reorder', entityType: 'testimonial', summary: `Reordered ${ids.length} reviews` });
  res.json({ ok: true, data: { reordered: ids.length } });
});

router.post('/', (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  const quote = String(b.quote || '').trim();
  if (!name || !quote) return res.status(400).json({ ok: false, error: 'Name and quote are required.' });
  if (b.website && !isSafeUrl(b.website)) return res.status(400).json({ ok: false, error: 'Invalid website URL.' });

  const now = new Date().toISOString();
  const uid = `testi-${slugify(name) || 'client'}-${Date.now().toString(36)}`;
  const approvalStatus = ['approved', 'pending', 'hidden'].includes(b.approvalStatus) ? b.approvalStatus : 'approved';
  const sortOrder = (db.prepare('SELECT MAX(sort_order) AS m FROM testimonials').get()?.m ?? -1) + 1;

  const info = db.prepare(`
    INSERT INTO testimonials (
      uid, category, quote, name, role, website, website_label,
      case_study_url, case_study_label, avatar, rating, client_code,
      source, approval_status, sort_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'admin', ?, ?, ?, ?)
  `).run(
    uid,
    String(b.category || 'Web & SaaS').trim(),
    quote,
    name,
    String(b.role || '').trim(),
    String(b.website || '').trim(),
    String(b.websiteLabel || '').trim(),
    String(b.caseStudyUrl || '').trim(),
    String(b.caseStudyLabel || '').trim(),
    String(b.avatar || '').trim(),
    Math.max(1, Math.min(5, Math.round(Number(b.rating) || 5))),
    String(b.clientCode || '').trim().toUpperCase(),
    approvalStatus,
    sortOrder,
    now,
    now
  );

  const created = db.prepare('SELECT * FROM testimonials WHERE id = ?').get(info.lastInsertRowid);
  logAudit({ user: req.session.user, action: 'create', entityType: 'testimonial', entityId: created.id, summary: `Added review from "${created.name}"` });
  res.status(201).json({ ok: true, data: { item: mapTestimonialRow(created) } });
});

router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM testimonials WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Review not found.' });
  const b = req.body || {};
  const name = String(b.name || '').trim();
  const quote = String(b.quote || '').trim();
  if (!name || !quote) return res.status(400).json({ ok: false, error: 'Name and quote are required.' });
  if (b.website && !isSafeUrl(b.website)) return res.status(400).json({ ok: false, error: 'Invalid website URL.' });

  const approvalStatus = ['approved', 'pending', 'hidden'].includes(b.approvalStatus) ? b.approvalStatus : existing.approval_status;
  db.prepare(`
    UPDATE testimonials SET
      category = ?, quote = ?, name = ?, role = ?, website = ?, website_label = ?,
      case_study_url = ?, case_study_label = ?, avatar = ?, rating = ?,
      client_code = ?, approval_status = ?, updated_at = ?
    WHERE id = ?
  `).run(
    String(b.category || 'Web & SaaS').trim(),
    quote,
    name,
    String(b.role || '').trim(),
    String(b.website || '').trim(),
    String(b.websiteLabel || '').trim(),
    String(b.caseStudyUrl || '').trim(),
    String(b.caseStudyLabel || '').trim(),
    String(b.avatar || '').trim(),
    Math.max(1, Math.min(5, Math.round(Number(b.rating) || 5))),
    String(b.clientCode ?? existing.client_code ?? '').trim().toUpperCase(),
    approvalStatus,
    new Date().toISOString(),
    id
  );
  const updated = db.prepare('SELECT * FROM testimonials WHERE id = ?').get(id);
  logAudit({ user: req.session.user, action: 'update', entityType: 'testimonial', entityId: id, summary: `Updated review from "${updated.name}"` });
  res.json({ ok: true, data: { item: mapTestimonialRow(updated) } });
});

router.patch('/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM testimonials WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Review not found.' });
  const status = String(req.body?.approvalStatus || '');
  if (!['approved', 'pending', 'hidden'].includes(status)) {
    return res.status(400).json({ ok: false, error: 'Invalid approval status.' });
  }
  db.prepare('UPDATE testimonials SET approval_status = ?, updated_at = ? WHERE id = ?')
    .run(status, new Date().toISOString(), id);
  logAudit({ user: req.session.user, action: 'status', entityType: 'testimonial', entityId: id, summary: `Marked review from "${existing.name}" as ${status}` });
  res.json({ ok: true, data: { item: mapTestimonialRow(db.prepare('SELECT * FROM testimonials WHERE id = ?').get(id)) } });
});

router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM testimonials WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Review not found.' });
  db.prepare('DELETE FROM testimonials WHERE id = ?').run(id);
  logAudit({ user: req.session.user, action: 'delete', entityType: 'testimonial', entityId: id, summary: `Deleted review from "${existing.name}"` });
  res.json({ ok: true, data: { deleted: true } });
});

module.exports = router;
