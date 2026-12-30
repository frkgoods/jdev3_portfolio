'use strict';

const crypto = require('crypto');
const express = require('express');
const rateLimit = require('express-rate-limit');
const { db, getSetting } = require('../db');
const { sendAlertEmail } = require('../lib/mailer');
const {
  mapProjectRow,
  mapTestimonialRow,
  mapServiceRow,
  mapTeamRow,
  isSafeUrl
} = require('../lib/mappers');

const router = express.Router();

const intakeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many submissions. Please try again in a few minutes.' }
});

function hashIp(ip) {
  const salt = process.env.IP_HASH_SALT || 'w3share-default-salt';
  return crypto.createHash('sha256').update(`${salt}:${ip || ''}`).digest('hex').slice(0, 16);
}

router.get('/bootstrap', (_req, res) => {
  const seo = getSetting('seo', {});
  const profile = { ...(getSetting('profile', {}) || {}) };
  // Never expose private web3forms key accidentally if configured only in env
  const services = db.prepare('SELECT * FROM services WHERE is_published = 1 ORDER BY sort_order ASC, id ASC')
    .all().map((r) => mapServiceRow(r, { forPublic: true }));
  const projects = db.prepare('SELECT * FROM projects WHERE is_published = 1 ORDER BY sort_order ASC, id ASC')
    .all().map((r) => mapProjectRow(r, { forPublic: true }));
  const testimonials = db.prepare("SELECT * FROM testimonials WHERE approval_status = 'approved' ORDER BY sort_order ASC, id ASC")
    .all().map((r) => mapTestimonialRow(r, { forPublic: true }));
  const team = db.prepare('SELECT * FROM team ORDER BY sort_order ASC, id ASC')
    .all().map(mapTeamRow);
  const resume = getSetting('resume', {});
  const version = db.prepare(`
    SELECT MAX(ts) AS v FROM (
      SELECT MAX(updated_at) AS ts FROM projects
      UNION ALL SELECT MAX(updated_at) FROM testimonials
      UNION ALL SELECT MAX(updated_at) FROM services
      UNION ALL SELECT MAX(updated_at) FROM settings
    )
  `).get()?.v || '';

  res.set('Cache-Control', 'public, max-age=15');
  res.json({
    ok: true,
    data: { version, seo, profile, services, projects, testimonials, team, resume }
  });
});

function dateToLocalIso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getBookedByDate() {
  const rows = db.prepare(`
    SELECT preferred_date, preferred_time, payload_json
    FROM submissions
    WHERE source = 'consultation' AND status NOT IN ('archived', 'spam')
  `).all();

  const bookedByDate = {};
  for (const r of rows) {
    let isoDate = '';
    try { isoDate = JSON.parse(r.payload_json || '{}').isoDate || ''; } catch {}
    if (!isoDate && r.preferred_date) {
      const parsed = new Date(r.preferred_date);
      if (!Number.isNaN(parsed.getTime())) isoDate = dateToLocalIso(parsed);
    }
    const cleanSlot = String(r.preferred_time || '').replace(/\s*IST\s*$/i, '').trim();
    if (isoDate && cleanSlot) {
      if (!bookedByDate[isoDate]) bookedByDate[isoDate] = [];
      if (!bookedByDate[isoDate].includes(cleanSlot)) bookedByDate[isoDate].push(cleanSlot);
    }
  }
  return bookedByDate;
}

router.get('/availability', (req, res) => {
  const defaults = {
    workingDays: [1, 2, 3, 4, 5, 6],
    slots: ['10:00 AM', '11:00 AM', '12:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM', '6:00 PM'],
    blockedDates: [],
    timezone: 'IST (UTC+05:30)'
  };
  const cfg = { ...defaults, ...(getSetting('availability', {}) || {}) };
  const bookedByDate = getBookedByDate();
  const dateParam = String(req.query.date || '').trim();
  res.json({
    ok: true,
    data: {
      ...cfg,
      bookedByDate,
      bookedSlots: dateParam ? (bookedByDate[dateParam] || []) : []
    }
  });
});

router.post('/submissions', intakeLimiter, async (req, res) => {
  const b = req.body || {};
  // Honeypot check
  if (b.botcheck) {
    return res.json({ ok: true, data: { received: true } });
  }

  const allowedSources = new Set(['contact', 'popup', 'quote', 'consultation']);
  const source = allowedSources.has(String(b.source)) ? String(b.source) : 'contact';
  const name = String(b.name || '').trim().slice(0, 140);
  const email = String(b.email || '').trim().slice(0, 180);
  const phone = String(b.phone || '').trim().slice(0, 40);
  const company = String(b.company || '').trim().slice(0, 140);
  const need = String(b.need || '').trim().slice(0, 120);
  const budget = String(b.budget || '').trim().slice(0, 120);
  const timeline = String(b.timeline || '').trim().slice(0, 120);
  const preferredDate = String(b.preferredDate || b.preferred_date || '').trim().slice(0, 40);
  const preferredTime = String(b.preferredTime || b.preferred_time || '').trim().slice(0, 40);
  const timezone = String(b.timezone || 'IST (UTC+05:30)').trim().slice(0, 60);
  const pageUrl = String(b.pageUrl || b.page || '').trim().slice(0, 500);
  const message = String(b.message || '').trim().slice(0, 4000);

  if (!email && !phone) {
    return res.status(400).json({ ok: false, error: 'Please provide an email address or phone number.' });
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, error: 'Please provide a valid email address.' });
  }

  const now = new Date().toISOString();
  const payload = b.payload && typeof b.payload === 'object' ? b.payload : {};

  if (source === 'consultation' && preferredDate && preferredTime) {
    let isoKey = String(payload.isoDate || '').trim();
    if (!isoKey) {
      const parsed = new Date(preferredDate);
      if (!Number.isNaN(parsed.getTime())) isoKey = dateToLocalIso(parsed);
    }
    const cleanSlot = preferredTime.replace(/\s*IST\s*$/i, '').replace(/^0(?=\d:)/, '').trim().toLowerCase();
    const booked = getBookedByDate()[isoKey] || [];
    if (isoKey && cleanSlot && booked.some((s) => s.replace(/^0(?=\d:)/, '').trim().toLowerCase() === cleanSlot)) {
      return res.status(409).json({ ok: false, error: 'That time slot has already been booked. Please pick another time.' });
    }
  }

  const info = db.prepare(`
    INSERT INTO submissions (
      source, status, name, email, phone, company, need, budget, timeline,
      preferred_date, preferred_time, timezone, page_url, message,
      payload_json, ip_hash, user_agent, created_at, updated_at
    ) VALUES (?, 'new', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    source,
    name || (source === 'consultation' ? 'Consultation Guest' : ''),
    email,
    phone,
    company,
    need,
    budget,
    timeline,
    preferredDate,
    preferredTime,
    timezone,
    pageUrl,
    message,
    JSON.stringify(payload),
    hashIp(req.ip),
    String(req.headers['user-agent'] || '').slice(0, 300),
    now,
    now
  );

  // Optional SMTP themed email notification (non-blocking)
  sendAlertEmail({
    eventKey: source,
    vars: { name: name || email, email, phone, company, need, budget, date: preferredDate, time: preferredTime },
    rows: [
      { label: 'Source', value: source.toUpperCase() },
      { label: 'Name', value: name || '—' },
      { label: 'Email', value: email || '—' },
      { label: 'Phone', value: phone || '—' },
      { label: 'Company', value: company },
      { label: 'Need', value: need },
      { label: 'Budget', value: budget },
      { label: 'Timeline', value: timeline },
      { label: 'Slot', value: preferredDate ? `${preferredDate} · ${preferredTime} (${timezone})` : '' }
    ],
    bodyText: message
  }).catch(() => {});

  // Optional server-side email forwarding via Web3Forms if env key is configured
  const wfKey = (process.env.WEB3FORMS_ACCESS_KEY || '').trim();
  if (wfKey) {
    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: wfKey,
        subject: `[${source.toUpperCase()}] New inquiry from ${name || email}`,
        from_name: 'W3share Portfolio Admin',
        name, email, phone, company, need, budget, timeline,
        preferred_date: preferredDate, preferred_time: preferredTime, timezone, message
      })
    }).catch(() => {});
  }

  res.status(201).json({ ok: true, data: { id: info.lastInsertRowid, received: true } });
});

router.get('/reviews/invite', (req, res) => {
  const code = String(req.query.code || '').trim().toUpperCase();
  const projectSlugParam = String(req.query.project || '').trim();
  if (!code) {
    return res.status(400).json({ ok: false, error: 'Missing review invite code.' });
  }
  const rc = db.prepare('SELECT * FROM review_clients WHERE UPPER(code) = ?').get(code);
  if (!rc) {
    return res.status(404).json({ ok: false, error: 'Invalid or expired review link.' });
  }
  if (!rc.is_active) {
    return res.status(403).json({ ok: false, error: 'This review link is currently inactive.' });
  }
  const existing = db.prepare('SELECT name, role, quote, rating, approval_status, created_at FROM testimonials WHERE UPPER(client_code) = ? LIMIT 1').get(code);
  const slug = projectSlugParam || rc.project_slug || '';
  const projRow = slug ? db.prepare('SELECT slug, title, client, subtitle, image, logo, logo_style, industry, year, live_url FROM projects WHERE slug = ? LIMIT 1').get(slug) : null;
  const clientRec = db.prepare(`
    SELECT name, company, email FROM clients
    WHERE UPPER(review_code) = ?
       OR (linked_project_slug != '' AND linked_project_slug = ?)
       OR (company != '' AND LOWER(company) = LOWER(?))
    LIMIT 1
  `).get(code, slug, rc.company);

  res.json({
    ok: true,
    data: {
      code: rc.code,
      company: clientRec?.company || projRow?.client || rc.company,
      category: rc.category,
      clientName: clientRec?.name || projRow?.client || rc.company || '',
      website: projRow?.live_url || '',
      alreadySubmitted: Boolean(existing || rc.used_at),
      existingReview: existing || null,
      project: projRow ? {
        slug: projRow.slug,
        title: projRow.title,
        client: projRow.client,
        subtitle: projRow.subtitle,
        image: projRow.image,
        logo: projRow.logo,
        logoStyle: projRow.logo_style,
        industry: projRow.industry,
        year: projRow.year,
        liveUrl: projRow.live_url || ''
      } : null
    }
  });
});

router.post('/reviews/submit', intakeLimiter, (req, res) => {
  const b = req.body || {};
  const code = String(b.code || '').trim().toUpperCase();
  // Always enforce authoritative client identity & role from DB so invitees cannot alter them
  const clientRec = db.prepare(`
    SELECT name, company FROM clients
    WHERE UPPER(review_code) = ?
       OR (linked_project_slug != '' AND linked_project_slug = ?)
       OR (company != '' AND LOWER(company) = LOWER(?))
    LIMIT 1
  `).get(code, clientCode.project_slug || '', clientCode.company);
  const projRec = clientCode.project_slug
    ? db.prepare('SELECT client, live_url FROM projects WHERE slug = ? LIMIT 1').get(clientCode.project_slug)
    : null;

  const name = String(clientRec?.name || projRec?.client || clientCode.company || b.name || '').trim().slice(0, 120);
  const role = String(clientRec?.company || projRec?.client || clientCode.company || '').trim().slice(0, 140);
  const quote = String(b.quote || '').trim().slice(0, 2000);
  const website = String(projRec?.live_url || b.website || '').trim().slice(0, 300);
  const rawRating = Number(b.rating);
  if (!Number.isFinite(rawRating) || rawRating < 1 || rawRating > 5) {
    return res.status(400).json({ ok: false, error: 'Please select a star rating (1 to 5).' });
  }
  const rating = Math.round(rawRating);

  if (!code) {
    return res.status(400).json({ ok: false, error: 'A valid client review code is required.' });
  }
  const clientCode = db.prepare('SELECT * FROM review_clients WHERE code = ? AND is_active = 1').get(code);
  if (!clientCode) {
    return res.status(403).json({ ok: false, error: 'Invalid or inactive review code.' });
  }
  const alreadySubmitted = db.prepare('SELECT id FROM testimonials WHERE UPPER(client_code) = ? LIMIT 1').get(code);
  if (alreadySubmitted || clientCode.used_at) {
    return res.status(409).json({ ok: false, error: 'This client code has already been used. Only one review is allowed per client.' });
  }
  if (name.length < 2 || quote.length < 15) {
    return res.status(400).json({ ok: false, error: 'Please include your name and a brief review (at least 15 characters).' });
  }
  if (website && !isSafeUrl(website)) {
    return res.status(400).json({ ok: false, error: 'Website URL must start with http:// or https://.' });
  }

  const now = new Date().toISOString();
  const uid = `client-${code.toLowerCase()}-${Date.now().toString(36)}`;
  const caseStudyUrl = clientCode.project_slug ? `#/projects/${clientCode.project_slug}` : '';
  const caseStudyLabel = clientCode.project_slug ? `${clientCode.company} Case Study →` : '';

  const info = db.prepare(`
    INSERT INTO testimonials (
      uid, category, quote, name, role, website, website_label,
      case_study_url, case_study_label, avatar, rating, client_code,
      source, approval_status, sort_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, 'client_code', 'pending', 999, ?, ?)
  `).run(
    uid,
    clientCode.category || 'Web & SaaS',
    quote,
    name,
    role || clientCode.company,
    website,
    website ? website.replace(/^https?:\/\//, '').replace(/\/$/, '') : '',
    caseStudyUrl,
    caseStudyLabel,
    rating,
    code,
    now,
    now
  );

  db.prepare('UPDATE review_clients SET used_at = ?, updated_at = ? WHERE id = ?').run(now, now, clientCode.id);

  sendAlertEmail({
    eventKey: 'review_pending',
    vars: { name, company: clientCode.company, rating: String(rating) },
    rows: [
      { label: 'Reviewer', value: name },
      { label: 'Role', value: role || clientCode.company },
      { label: 'Code', value: code },
      { label: 'Rating', value: `${'★'.repeat(rating)} (${rating}/5)` }
    ],
    bodyText: quote
  }).catch(() => {});

  res.status(201).json({
    ok: true,
    data: { id: info.lastInsertRowid, message: 'Thank you! Your review has been submitted for approval.' }
  });
});

module.exports = router;
