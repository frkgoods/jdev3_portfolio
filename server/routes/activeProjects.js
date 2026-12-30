'use strict';

const express = require('express');
const { db, logAudit } = require('../db');

const router = express.Router();

const STAGES = ['planning', 'design', 'development', 'qa', 'launch'];
const STAGE_PROGRESS = { planning: 15, design: 35, development: 62, qa: 85, launch: 100 };

function makeInitials(name) {
  return String(name || 'NY')
    .trim()
    .split(/\s+/)
    .map((w) => w[0] || '')
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'NY';
}

function seedIfEmpty() {
  const count = db.prepare('SELECT COUNT(*) AS c FROM active_projects').get().c;
  if (count > 0) return;
  const now = new Date().toISOString();
  const plus = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
  const seeds = [
    ['TIA Insure v2 Mobile', 'TIA Infotech', 'Kanishk Sharma', 'development', 68, 'high', 'On Track', plus(12), 'tia-insure-platform', 'Offline quote drafting + push alerts for field agents.'],
    ['Drugventory Multi-Branch', 'Drugventory', 'Nitesh Yadav', 'qa', 86, 'high', 'On Track', plus(5), 'drugventory-pharmacy-pms', 'Final UAT for branch stock transfer and expiry reconciliation.'],
    ['LĀĀVOOCĒ Drop #02 Teaser', 'LĀĀVOOCĒ', 'Amit Mehta', 'design', 40, 'medium', 'On Track', plus(18), 'laavooce-brand-experience', 'New Blender scene lighting & scroll camera storyboards.'],
    ['Damicore GST Automation', 'Damicore', 'Nitesh Yadav', 'development', 58, 'high', 'At Risk', plus(3), 'damicore-freelance-os', 'Auto-filing export format awaiting CA validation.'],
    ['Leadserra AI Agent Beta', 'TMD Software', 'Nitesh Yadav', 'planning', 20, 'medium', 'On Track', plus(26), 'leadserra-whatsapp-crm', 'Scoping WhatsApp RAG replies and agent handoff rules.'],
    ['PookieLove iOS Port', 'PookieLove', 'Reepu Shah', 'launch', 96, 'low', 'On Track', plus(2), 'pookielove-couple-app', 'App Store screenshots ready; awaiting review approval.']
  ];
  const stmt = db.prepare(`
    INSERT INTO active_projects (
      title, client, owner_name, owner_initials, stage, progress, priority, badge,
      due_date, linked_project_slug, notes, sort_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  seeds.forEach((s, i) => {
    stmt.run(s[0], s[1], s[2], makeInitials(s[2]), s[3], s[4], s[5], s[6], s[7], s[8], s[9], i, now, now);
  });
}

seedIfEmpty();

function mapRow(r) {
  return {
    id: r.id,
    title: r.title,
    client: r.client || '',
    ownerName: r.owner_name || '',
    ownerInitials: r.owner_initials || makeInitials(r.owner_name),
    stage: STAGES.includes(r.stage) ? r.stage : 'planning',
    progress: Math.max(0, Math.min(100, Number(r.progress) || 0)),
    priority: ['high', 'medium', 'low'].includes(r.priority) ? r.priority : 'medium',
    badge: r.badge || 'On Track',
    dueDate: r.due_date || '',
    linkedProjectSlug: r.linked_project_slug || '',
    notes: r.notes || '',
    sortOrder: r.sort_order || 0,
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}

router.get('/', (req, res) => {
  const { search = '', stage = 'all', priority = 'all', sort = 'due_date' } = req.query;
  const rows = db.prepare('SELECT * FROM active_projects ORDER BY sort_order ASC, id DESC').all();
  const all = rows.map(mapRow);
  const today = new Date().toISOString().slice(0, 10);
  const weekOut = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const stats = {
    total: all.length,
    avgProgress: all.length ? Math.round(all.reduce((s, p) => s + p.progress, 0) / all.length) : 0,
    onTrack: all.filter((p) => p.badge === 'On Track' || p.badge === 'Completed').length,
    atRisk: all.filter((p) => p.badge === 'At Risk' || p.badge === 'Blocked').length,
    dueSoon: all.filter((p) => p.dueDate && p.dueDate <= weekOut && p.stage !== 'launch').length,
    overdue: all.filter((p) => p.dueDate && p.dueDate < today && p.stage !== 'launch').length
  };

  let items = [...all];
  if (stage !== 'all') items = items.filter((p) => p.stage === stage);
  if (priority !== 'all') items = items.filter((p) => p.priority === priority);
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    items = items.filter((p) => [p.title, p.client, p.ownerName, p.badge, p.notes].join(' ').toLowerCase().includes(q));
  }

  const pRank = { high: 0, medium: 1, low: 2 };
  if (sort === 'progress') items.sort((a, b) => b.progress - a.progress);
  else if (sort === 'priority') items.sort((a, b) => (pRank[a.priority] ?? 9) - (pRank[b.priority] ?? 9));
  else if (sort === 'updated') items.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  else items.sort((a, b) => (a.dueDate || '9999-99-99').localeCompare(b.dueDate || '9999-99-99'));

  res.json({ ok: true, data: { items, stats } });
});

router.post('/', (req, res) => {
  const b = req.body || {};
  const title = String(b.title || '').trim();
  if (!title) return res.status(400).json({ ok: false, error: 'Project title is required.' });
  const stage = STAGES.includes(b.stage) ? b.stage : 'planning';
  const ownerName = String(b.ownerName || 'Nitesh Yadav').trim();
  const progress = b.progress !== undefined && b.progress !== '' ? Math.max(0, Math.min(100, Number(b.progress))) : STAGE_PROGRESS[stage];
  const now = new Date().toISOString();
  const info = db.prepare(`
    INSERT INTO active_projects (
      title, client, owner_name, owner_initials, stage, progress, priority, badge,
      due_date, linked_project_slug, notes, sort_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
  `).run(
    title,
    String(b.client || '').trim(),
    ownerName,
    makeInitials(ownerName),
    stage,
    Math.round(progress),
    ['high', 'medium', 'low'].includes(b.priority) ? b.priority : 'medium',
    String(b.badge || 'On Track').trim(),
    String(b.dueDate || '').trim(),
    String(b.linkedProjectSlug || '').trim(),
    String(b.notes || ''),
    now,
    now
  );
  const created = db.prepare('SELECT * FROM active_projects WHERE id = ?').get(info.lastInsertRowid);
  logAudit({ user: req.session.user, action: 'create', entityType: 'active_project', entityId: created.id, summary: `Added running project "${created.title}"` });
  res.status(201).json({ ok: true, data: { item: mapRow(created) } });
});

router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM active_projects WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Project not found.' });
  const b = req.body || {};
  const title = String(b.title ?? existing.title).trim();
  if (!title) return res.status(400).json({ ok: false, error: 'Project title is required.' });
  const stage = STAGES.includes(b.stage) ? b.stage : existing.stage;
  const ownerName = String(b.ownerName ?? existing.owner_name).trim();
  const progress = Math.max(0, Math.min(100, Math.round(Number(b.progress ?? existing.progress))));

  db.prepare(`
    UPDATE active_projects SET
      title = ?, client = ?, owner_name = ?, owner_initials = ?, stage = ?,
      progress = ?, priority = ?, badge = ?, due_date = ?,
      linked_project_slug = ?, notes = ?, updated_at = ?
    WHERE id = ?
  `).run(
    title,
    String(b.client ?? existing.client).trim(),
    ownerName,
    makeInitials(ownerName),
    stage,
    progress,
    ['high', 'medium', 'low'].includes(b.priority) ? b.priority : existing.priority,
    String(b.badge ?? existing.badge).trim(),
    String(b.dueDate ?? existing.due_date).trim(),
    String(b.linkedProjectSlug ?? existing.linked_project_slug).trim(),
    String(b.notes ?? existing.notes),
    new Date().toISOString(),
    id
  );
  const updated = db.prepare('SELECT * FROM active_projects WHERE id = ?').get(id);
  logAudit({ user: req.session.user, action: 'update', entityType: 'active_project', entityId: id, summary: `Updated "${updated.title}" (${updated.stage}, ${updated.progress}%)` });
  res.json({ ok: true, data: { item: mapRow(updated) } });
});

router.patch('/:id/stage', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM active_projects WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Project not found.' });
  const stage = STAGES.includes(req.body?.stage) ? req.body.stage : existing.stage;
  const progress = req.body?.progress !== undefined
    ? Math.max(0, Math.min(100, Math.round(Number(req.body.progress))))
    : STAGE_PROGRESS[stage];
  const badge = stage === 'launch' ? 'Completed' : (existing.badge === 'Completed' ? 'On Track' : existing.badge);

  db.prepare('UPDATE active_projects SET stage = ?, progress = ?, badge = ?, updated_at = ? WHERE id = ?')
    .run(stage, progress, badge, new Date().toISOString(), id);
  const updated = db.prepare('SELECT * FROM active_projects WHERE id = ?').get(id);
  logAudit({ user: req.session.user, action: 'stage_change', entityType: 'active_project', entityId: id, summary: `Moved "${updated.title}" → ${stage} (${progress}%)` });
  res.json({ ok: true, data: { item: mapRow(updated) } });
});

router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM active_projects WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Project not found.' });
  db.prepare('DELETE FROM active_projects WHERE id = ?').run(id);
  logAudit({ user: req.session.user, action: 'delete', entityType: 'active_project', entityId: id, summary: `Deleted running project "${existing.title}"` });
  res.json({ ok: true, data: { deleted: true } });
});

module.exports = router;
