'use strict';

const express = require('express');
const { db, getSetting, logAudit, safeJsonParse, ensureReviewCodeForClient } = require('../db');
const { sendAlertEmail } = require('../lib/mailer');
const { DEFAULT_PIPELINE_STAGES, mapClientRow } = require('../lib/mappers');

const router = express.Router();

function getStageLabel(key) {
  const stages = getSetting('pipeline_stages', DEFAULT_PIPELINE_STAGES);
  return stages.find((s) => s.key === key)?.label || key;
}

function addActivity(clientId, type, summary, meta = {}) {
  db.prepare(`
    INSERT INTO client_activities (client_id, type, summary, meta_json, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(clientId, type, summary, JSON.stringify(meta), new Date().toISOString());
}

router.get('/', (req, res) => {
  const { stage = 'all', priority = 'all', source = 'all', search = '' } = req.query;
  const rows = db.prepare('SELECT * FROM clients ORDER BY sort_order ASC, updated_at DESC').all();
  let items = rows.map(mapClientRow);
  if (stage !== 'all') items = items.filter((c) => c.stage === stage);
  if (priority !== 'all') items = items.filter((c) => c.priority === priority);
  if (source !== 'all') items = items.filter((c) => c.source === source);
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    items = items.filter((c) =>
      [c.name, c.company, c.email, c.phone, c.projectTitle, c.notes, ...(c.tags || [])]
        .join(' ').toLowerCase().includes(q)
    );
  }
  const stages = getSetting('pipeline_stages', DEFAULT_PIPELINE_STAGES);
  res.json({ ok: true, data: { items, stages } });
});

router.get('/:id', (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare('SELECT * FROM clients WHERE id = ?').get(id);
  if (!row) return res.status(404).json({ ok: false, error: 'Client not found.' });
  const activities = db.prepare('SELECT * FROM client_activities WHERE client_id = ? ORDER BY created_at DESC, id DESC')
    .all(id)
    .map((a) => ({ id: a.id, type: a.type, summary: a.summary, meta: safeJsonParse(a.meta_json, {}), createdAt: a.created_at }));
  res.json({ ok: true, data: { item: mapClientRow(row), activities } });
});

router.post('/', (req, res) => {
  const b = req.body || {};
  const name = String(b.name || '').trim();
  if (!name) return res.status(400).json({ ok: false, error: 'Client name is required.' });
  const now = new Date().toISOString();
  const stage = String(b.stage || 'lead').trim();
  const companyId = b.companyId ? Number(b.companyId) : null;
  const companyRow = companyId ? db.prepare('SELECT id, name FROM companies WHERE id = ?').get(companyId) : null;
  const company = companyRow ? companyRow.name : String(b.company || '').trim();
  const linkedProjectSlug = String(b.linkedProjectSlug || '').trim();
  const reviewCode = ensureReviewCodeForClient({
    company: company || name,
    projectSlug: linkedProjectSlug,
    category: 'Web & SaaS'
  });
  const info = db.prepare(`
    INSERT INTO clients (
      name, company, company_id, email, phone, country, source, stage, priority,
      project_title, estimated_value, currency, next_followup_at,
      tags_json, linked_project_slug, linked_submission_id, review_code, avatar, notes,
      sort_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
  `).run(
    name,
    company,
    companyRow ? companyRow.id : null,
    String(b.email || '').trim(),
    String(b.phone || '').trim(),
    String(b.country || '').trim(),
    String(b.source || 'manual').trim(),
    stage,
    ['low', 'medium', 'high'].includes(b.priority) ? b.priority : 'medium',
    String(b.projectTitle || '').trim(),
    Math.max(0, Number(b.estimatedValue) || 0),
    b.currency === 'USD' ? 'USD' : 'INR',
    b.nextFollowupAt || '',
    JSON.stringify(Array.isArray(b.tags) ? b.tags.filter(Boolean) : []),
    linkedProjectSlug,
    b.linkedSubmissionId ? Number(b.linkedSubmissionId) : null,
    reviewCode,
    String(b.avatar || '').trim(),
    String(b.notes || ''),
    now,
    now
  );
  const id = info.lastInsertRowid;
  addActivity(id, 'system', `Client created in stage "${getStageLabel(stage)}"${reviewCode ? ` · Review code ${reviewCode} generated` : ''}`);
  logAudit({ user: req.session.user, action: 'create', entityType: 'client', entityId: id, summary: `Added client "${name}"` });
  res.status(201).json({ ok: true, data: { item: mapClientRow(db.prepare('SELECT * FROM clients WHERE id = ?').get(id)) } });
});

router.post('/from-submission/:submissionId', (req, res) => {
  const subId = Number(req.params.submissionId);
  const sub = db.prepare('SELECT * FROM submissions WHERE id = ?').get(subId);
  if (!sub) return res.status(404).json({ ok: false, error: 'Submission not found.' });

  const b = req.body || {};
  const now = new Date().toISOString();
  const stage = String(b.stage || 'lead');
  const name = String(b.name || sub.name || sub.email || 'New Lead').trim();
  const projectTitle = String(b.projectTitle || sub.need || (sub.source === 'consultation' ? 'Consultation Lead' : '')).trim();
  const noteParts = [sub.message];
  if (sub.preferred_date) noteParts.push(`Consultation booked: ${sub.preferred_date} ${sub.preferred_time} ${sub.timezone}`);
  if (sub.budget) noteParts.push(`Budget: ${sub.budget}`);
  if (sub.timeline) noteParts.push(`Timeline: ${sub.timeline}`);
  const notes = String(b.notes !== undefined ? b.notes : noteParts.filter(Boolean).join('\n'));

  const createTx = db.transaction(() => {
    const company = String(b.company || sub.company || '').trim();
    const reviewCode = ensureReviewCodeForClient({ company: company || name, category: 'Web & SaaS' });
    const info = db.prepare(`
      INSERT INTO clients (
        name, company, email, phone, country, source, stage, priority,
        project_title, estimated_value, currency, next_followup_at,
        tags_json, linked_project_slug, linked_submission_id, review_code, notes,
        sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, 0, ?, ?)
    `).run(
      name,
      company,
      String(b.email || sub.email || '').trim(),
      String(b.phone || sub.phone || '').trim(),
      sub.source,
      stage,
      ['low', 'medium', 'high'].includes(b.priority) ? b.priority : 'high',
      projectTitle,
      Math.max(0, Number(b.estimatedValue) || 0),
      b.currency === 'USD' ? 'USD' : 'INR',
      b.nextFollowupAt || sub.preferred_date || '',
      JSON.stringify([sub.source]),
      subId,
      reviewCode,
      notes,
      now,
      now
    );
    const clientId = info.lastInsertRowid;
    db.prepare("UPDATE submissions SET status = 'converted', converted_client_id = ?, updated_at = ? WHERE id = ?")
      .run(clientId, now, subId);
    addActivity(clientId, 'system', `Converted from ${sub.source} submission #${subId}${reviewCode ? ` · Review code ${reviewCode}` : ''}`);
    return clientId;
  });

  const clientId = createTx();
  logAudit({ user: req.session.user, action: 'convert', entityType: 'client', entityId: clientId, summary: `Converted submission #${subId} (${name}) to client` });
  res.status(201).json({ ok: true, data: { item: mapClientRow(db.prepare('SELECT * FROM clients WHERE id = ?').get(clientId)) } });
});

router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM clients WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Client not found.' });
  const b = req.body || {};
  const name = String(b.name || existing.name).trim();
  if (!name) return res.status(400).json({ ok: false, error: 'Client name is required.' });
  const nextStage = String(b.stage || existing.stage).trim();

  const nextLinkedSlug = String(b.linkedProjectSlug ?? existing.linked_project_slug).trim();
  const hasCompanyIdProp = Object.prototype.hasOwnProperty.call(b, 'companyId');
  const nextCompanyId = hasCompanyIdProp ? (b.companyId ? Number(b.companyId) : null) : (existing.company_id || null);
  const compRow = nextCompanyId ? db.prepare('SELECT id, name FROM companies WHERE id = ?').get(nextCompanyId) : null;
  const nextCompany = compRow ? compRow.name : String(b.company ?? existing.company).trim();
  const reviewCode = existing.review_code || ensureReviewCodeForClient({ company: nextCompany || name, projectSlug: nextLinkedSlug });
  if (reviewCode) {
    db.prepare('UPDATE review_clients SET project_slug = ?, updated_at = ? WHERE code = ?')
      .run(nextLinkedSlug, new Date().toISOString(), reviewCode);
  }

  db.prepare(`
    UPDATE clients SET
      name = ?, company = ?, company_id = ?, email = ?, phone = ?, country = ?,
      source = ?, stage = ?, priority = ?, project_title = ?,
      estimated_value = ?, currency = ?, next_followup_at = ?,
      tags_json = ?, linked_project_slug = ?, review_code = ?, avatar = ?, notes = ?, updated_at = ?
    WHERE id = ?
  `).run(
    name,
    nextCompany,
    compRow ? compRow.id : null,
    String(b.email ?? existing.email).trim(),
    String(b.phone ?? existing.phone).trim(),
    String(b.country ?? existing.country).trim(),
    String(b.source ?? existing.source).trim(),
    nextStage,
    ['low', 'medium', 'high'].includes(b.priority) ? b.priority : existing.priority,
    String(b.projectTitle ?? existing.project_title).trim(),
    Math.max(0, Number(b.estimatedValue ?? existing.estimated_value) || 0),
    (b.currency || existing.currency) === 'USD' ? 'USD' : 'INR',
    b.nextFollowupAt ?? existing.next_followup_at ?? '',
    JSON.stringify(Array.isArray(b.tags) ? b.tags.filter(Boolean) : safeJsonParse(existing.tags_json, [])),
    nextLinkedSlug,
    reviewCode,
    String(b.avatar ?? existing.avatar ?? '').trim(),
    String(b.notes ?? existing.notes),
    new Date().toISOString(),
    id
  );

  if (nextStage !== existing.stage) {
    addActivity(id, 'stage_change', `Moved from "${getStageLabel(existing.stage)}" → "${getStageLabel(nextStage)}"`, { from: existing.stage, to: nextStage });
  }
  logAudit({ user: req.session.user, action: 'update', entityType: 'client', entityId: id, summary: `Updated client "${name}"` });
  res.json({ ok: true, data: { item: mapClientRow(db.prepare('SELECT * FROM clients WHERE id = ?').get(id)) } });
});

router.patch('/:id/stage', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM clients WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Client not found.' });
  const stage = String(req.body?.stage || '').trim();
  if (!stage) return res.status(400).json({ ok: false, error: 'Stage is required.' });
  const sortOrder = Number.isFinite(Number(req.body?.sortOrder)) ? Number(req.body.sortOrder) : existing.sort_order;
  db.prepare('UPDATE clients SET stage = ?, sort_order = ?, updated_at = ? WHERE id = ?')
    .run(stage, sortOrder, new Date().toISOString(), id);
  if (stage !== existing.stage) {
    addActivity(id, 'stage_change', `Moved from "${getStageLabel(existing.stage)}" → "${getStageLabel(stage)}"`, { from: existing.stage, to: stage });
    logAudit({ user: req.session.user, action: 'stage_change', entityType: 'client', entityId: id, summary: `Moved "${existing.name}" to ${getStageLabel(stage)}` });
    sendAlertEmail({
      eventKey: 'client_stage',
      vars: { name: existing.name, company: existing.company || existing.name, stage: getStageLabel(stage) },
      rows: [
        { label: 'Client', value: existing.name },
        { label: 'Company', value: existing.company || '—' },
        { label: 'From', value: getStageLabel(existing.stage) },
        { label: 'To', value: getStageLabel(stage) },
        { label: 'Project', value: existing.project_title || '—' }
      ]
    }).catch(() => {});
  }
  res.json({ ok: true, data: { item: mapClientRow(db.prepare('SELECT * FROM clients WHERE id = ?').get(id)) } });
});

router.post('/:id/activities', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id, name FROM clients WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Client not found.' });
  const type = ['note', 'call', 'email', 'meeting', 'status'].includes(req.body?.type) ? req.body.type : 'note';
  const summary = String(req.body?.summary || '').trim();
  if (!summary) return res.status(400).json({ ok: false, error: 'Activity text is required.' });
  addActivity(id, type, summary);
  db.prepare('UPDATE clients SET updated_at = ? WHERE id = ?').run(new Date().toISOString(), id);
  const activities = db.prepare('SELECT * FROM client_activities WHERE client_id = ? ORDER BY created_at DESC, id DESC')
    .all(id)
    .map((a) => ({ id: a.id, type: a.type, summary: a.summary, meta: safeJsonParse(a.meta_json, {}), createdAt: a.created_at }));
  res.status(201).json({ ok: true, data: { activities } });
});

router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM clients WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ ok: false, error: 'Client not found.' });
  db.prepare('DELETE FROM clients WHERE id = ?').run(id);
  logAudit({ user: req.session.user, action: 'delete', entityType: 'client', entityId: id, summary: `Deleted client "${existing.name}"` });
  res.json({ ok: true, data: { deleted: true } });
});

module.exports = router;
