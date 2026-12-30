'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');
const multer = require('multer');
const { db, getSetting, setSetting, logAudit } = require('../db');
const { DEFAULT_PIPELINE_STAGES, slugify } = require('../lib/mappers');
const {
  getSmtpConfig,
  saveSmtpConfig,
  getEmailTemplates,
  saveEmailTemplates,
  renderThemedEmail,
  sendAlertEmail
} = require('../lib/mailer');

const router = express.Router();

const DEFAULT_CATEGORIES = [
  { key: 'web_saas', label: 'Web & SaaS', color: '#0a3abd' },
  { key: 'mobile_apps', label: 'Mobile Apps', color: '#6366f1' },
  { key: '3d_experience', label: '3D Experience', color: '#d4a843' },
  { key: 'web_mobile', label: 'Web & Mobile', color: '#3b82f6' },
  { key: 'saas_crm', label: 'SaaS · CRM', color: '#8b5cf6' },
  { key: 'saas_pos', label: 'SaaS · POS', color: '#10b981' },
  { key: 'branding', label: 'Brand Building', color: '#ec4899' },
  { key: 'ui_ux', label: 'UX & Interface Design', color: '#14b8a6' },
  { key: 'freelance', label: 'Freelance', color: '#9ca3af' }
];

const DEFAULT_AVAILABILITY = {
  workingDays: [1, 2, 3, 4, 5, 6], // Mon–Sat (0=Sun)
  slots: [
    '10:00 AM', '11:00 AM', '12:00 PM',
    '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM', '6:00 PM'
  ],
  blockedDates: [],
  timezone: 'IST (UTC+05:30)'
};

const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== 'application/pdf' || !String(file.originalname || '').toLowerCase().endsWith('.pdf')) {
      return cb(new Error('Only PDF files up to 10 MB are allowed.'));
    }
    cb(null, true);
  }
});

router.get('/', (_req, res) => {
  const seo = getSetting('seo', {});
  const profile = getSetting('profile', {});
  const pipelineStages = getSetting('pipeline_stages', DEFAULT_PIPELINE_STAGES);
  const categories = getSetting('categories', DEFAULT_CATEGORIES);
  const resume = getSetting('resume', {});
  const availability = { ...DEFAULT_AVAILABILITY, ...(getSetting('availability', {}) || {}) };
  const smtp = getSmtpConfig({ maskPassword: true });
  const emailTemplates = getEmailTemplates();
  const auditLogs = db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 60').all();
  res.json({ ok: true, data: { seo, profile, pipelineStages, categories, resume, availability, smtp, emailTemplates, auditLogs } });
});

router.put('/resume', (req, res) => {
  const resume = req.body?.resume;
  if (!resume || typeof resume !== 'object') {
    return res.status(400).json({ ok: false, error: 'Invalid resume payload.' });
  }
  setSetting('resume', resume);
  logAudit({ user: req.session.user, action: 'update', entityType: 'resume', summary: 'Updated Resume / CV content' });
  res.json({ ok: true, data: { resume: getSetting('resume', {}) } });
});

router.post('/resume/upload-pdf', (req, res) => {
  pdfUpload.single('pdf')(req, res, (err) => {
    if (err) return res.status(400).json({ ok: false, error: err.message || 'PDF upload failed.' });
    if (!req.file || !req.file.buffer || req.file.buffer.length < 5) {
      return res.status(400).json({ ok: false, error: 'No PDF file received.' });
    }
    // Check %PDF- magic bytes
    if (req.file.buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      return res.status(400).json({ ok: false, error: 'Invalid PDF file contents.' });
    }
    const target = path.resolve(__dirname, '..', '..', 'assets', 'Nitesh-Yadav-CV.pdf');
    fs.writeFileSync(target, req.file.buffer);
    const profile = getSetting('profile', {}) || {};
    profile.cvPath = `./assets/Nitesh-Yadav-CV.pdf?v=${Date.now()}`;
    setSetting('profile', profile);
    logAudit({ user: req.session.user, action: 'upload', entityType: 'resume', summary: `Uploaded new CV PDF (${Math.round(req.file.size / 1024)} KB)` });
    res.json({ ok: true, data: { cvPath: profile.cvPath, size: req.file.size } });
  });
});

router.put('/availability', (req, res) => {
  const b = req.body || {};
  const workingDays = Array.isArray(b.workingDays)
    ? [...new Set(b.workingDays.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6))]
    : DEFAULT_AVAILABILITY.workingDays;
  const slots = Array.isArray(b.slots)
    ? b.slots.map((s) => String(s || '').trim()).filter(Boolean)
    : DEFAULT_AVAILABILITY.slots;
  const blockedDates = Array.isArray(b.blockedDates)
    ? [...new Set(b.blockedDates.map((d) => String(d || '').trim()).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort()
    : [];
  const next = {
    workingDays,
    slots,
    blockedDates,
    timezone: String(b.timezone || DEFAULT_AVAILABILITY.timezone).trim()
  };
  setSetting('availability', next);
  logAudit({ user: req.session.user, action: 'update', entityType: 'settings', summary: `Updated consultation availability (${workingDays.length} days, ${slots.length} slots, ${blockedDates.length} blocked dates)` });
  res.json({ ok: true, data: { availability: next } });
});

router.put('/smtp', (req, res) => {
  const saved = saveSmtpConfig(req.body || {});
  logAudit({ user: req.session.user, action: 'update', entityType: 'smtp', summary: `Updated SMTP settings (${saved.enabled ? 'enabled' : 'disabled'})` });
  res.json({ ok: true, data: { smtp: saved } });
});

router.put('/email-templates', (req, res) => {
  const saved = saveEmailTemplates(req.body?.templates || {});
  logAudit({ user: req.session.user, action: 'update', entityType: 'smtp', summary: 'Updated custom email templates' });
  res.json({ ok: true, data: { emailTemplates: saved } });
});

router.post('/smtp/preview', (req, res) => {
  const eventKey = String(req.body?.eventKey || 'consultation');
  const sampleVars = {
    name: 'Rohan Malhotra',
    company: 'Velocity Logistics',
    email: 'rohan@velocity.example',
    phone: '+91 98761 12233',
    need: 'Custom CRM',
    budget: '$2,400–$3,600',
    date: 'Wed, Dec 30, 2026',
    time: '5:00 PM IST',
    stage: 'Proposal Sent',
    rating: '5'
  };
  const sampleRows = [
    { label: 'Client', value: sampleVars.name },
    { label: 'Company', value: sampleVars.company },
    { label: 'Email', value: sampleVars.email },
    { label: 'Phone', value: sampleVars.phone }
  ];
  if (eventKey === 'consultation') sampleRows.push({ label: 'Slot', value: `${sampleVars.date} · ${sampleVars.time}` });
  if (eventKey === 'quote') sampleRows.push({ label: 'Estimate', value: sampleVars.budget });
  if (eventKey === 'client_stage') sampleRows.push({ label: 'New Stage', value: sampleVars.stage });
  if (eventKey === 'review_pending') sampleRows.push({ label: 'Rating', value: '★★★★★ (5/5)' });
  const rendered = renderThemedEmail({
    eventKey,
    vars: sampleVars,
    rows: sampleRows,
    bodyText: 'Need a WhatsApp-integrated dispatch & customer CRM for our 12-agent operations team.'
  });
  res.json({ ok: true, data: rendered });
});

router.post('/smtp/test', async (req, res) => {
  try {
    const result = await sendAlertEmail({
      eventKey: 'test',
      force: true,
      vars: { name: req.session.user?.name || 'Admin' },
      rows: [
        { label: 'Triggered By', value: req.session.user?.email || 'Admin' },
        { label: 'Timestamp', value: new Date().toLocaleString('en-IN') },
        { label: 'Status', value: 'SMTP connection verified' }
      ],
      bodyText: 'If you are reading this, your custom themed email notifications are working properly.'
    });
    if (result.skipped) {
      return res.status(400).json({ ok: false, error: 'Please enter SMTP Host and Recipient Email first, then save.' });
    }
    res.json({ ok: true, data: result });
  } catch (err) {
    res.status(500).json({ ok: false, error: `SMTP error: ${err.message}` });
  }
});

router.put('/categories', (req, res) => {
  const raw = Array.isArray(req.body?.categories) ? req.body.categories : [];
  if (!raw.length) return res.status(400).json({ ok: false, error: 'At least one category is required.' });
  const cleaned = raw.map((c) => ({
    key: slugify(c.key || c.label).replace(/-/g, '_'),
    label: String(c.label || c.key || '').trim(),
    color: /^#[0-9a-fA-F]{6}$/.test(c.color || '') ? c.color : '#6b7280'
  })).filter((c) => c.key && c.label);

  if (!cleaned.length) return res.status(400).json({ ok: false, error: 'Valid category labels are required.' });
  setSetting('categories', cleaned);
  logAudit({ user: req.session.user, action: 'update', entityType: 'settings', summary: `Updated ${cleaned.length} service/project categories` });
  res.json({ ok: true, data: { categories: cleaned } });
});

router.put('/profile', (req, res) => {
  const { seo, profile } = req.body || {};
  if (seo && typeof seo === 'object') setSetting('seo', seo);
  if (profile && typeof profile === 'object') setSetting('profile', profile);
  logAudit({ user: req.session.user, action: 'update', entityType: 'settings', summary: 'Updated Profile & SEO settings' });
  res.json({ ok: true, data: { seo: getSetting('seo', {}), profile: getSetting('profile', {}) } });
});

router.put('/pipeline-stages', (req, res) => {
  const raw = Array.isArray(req.body?.stages) ? req.body.stages : [];
  if (!raw.length) return res.status(400).json({ ok: false, error: 'At least one stage is required.' });
  const cleaned = raw.map((s) => ({
    key: slugify(s.key || s.label).replace(/-/g, '_'),
    label: String(s.label || s.key || '').trim(),
    color: /^#[0-9a-fA-F]{6}$/.test(s.color || '') ? s.color : '#6b7280'
  })).filter((s) => s.key && s.label);

  const validKeys = new Set(cleaned.map((s) => s.key));
  const usedStages = db.prepare('SELECT DISTINCT stage, COUNT(*) AS c FROM clients GROUP BY stage').all();
  const blocked = usedStages.find((u) => !validKeys.has(u.stage) && u.c > 0);
  if (blocked) {
    return res.status(409).json({
      ok: false,
      error: `Cannot remove stage "${blocked.stage}" because ${blocked.c} client(s) are currently in it.`
    });
  }

  setSetting('pipeline_stages', cleaned);
  logAudit({ user: req.session.user, action: 'update', entityType: 'settings', summary: `Updated ${cleaned.length} pipeline stages` });
  res.json({ ok: true, data: { pipelineStages: cleaned } });
});

router.get('/audit', (req, res) => {
  const limit = Math.min(200, Math.max(10, Number(req.query.limit) || 80));
  const entityType = String(req.query.entityType || 'all');
  const rows = entityType === 'all'
    ? db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?').all(limit)
    : db.prepare('SELECT * FROM audit_logs WHERE entity_type = ? ORDER BY created_at DESC LIMIT ?').all(entityType, limit);
  res.json({ ok: true, data: { items: rows } });
});

module.exports = router;
