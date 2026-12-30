'use strict';

const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const { db, logAudit, safeJsonParse } = require('../db');
const { requireAuth } = require('../middleware/auth');
const { sendAlertEmail, getSmtpConfig } = require('../lib/mailer');

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many login attempts. Please wait 15 minutes and try again.' }
});

router.get('/me', (req, res) => {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ ok: false, error: 'Not authenticated' });
  }
  const row = db.prepare('SELECT id, email, name, role, last_login_at, preferences_json FROM users WHERE id = ?').get(req.session.user.id);
  if (!row) {
    req.session.destroy(() => {});
    return res.status(401).json({ ok: false, error: 'Session invalid' });
  }
  const user = { id: row.id, email: row.email, name: row.name, role: row.role, last_login_at: row.last_login_at, preferences: safeJsonParse(row.preferences_json, {}) };
  return res.json({ ok: true, data: { user } });
});

router.post('/login', loginLimiter, (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!email || !password) {
    return res.status(400).json({ ok: false, error: 'Email and password are required.' });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ ok: false, error: 'Invalid email or password.' });
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?').run(now, now, user.id);

  req.session.regenerate((err) => {
    if (err) {
      return res.status(500).json({ ok: false, error: 'Could not start session.' });
    }
    req.session.user = { id: user.id, email: user.email, name: user.name, role: user.role };
    logAudit({ user: req.session.user, action: 'login', entityType: 'auth', entityId: user.id, summary: 'Signed in to admin panel' });
    res.json({
      ok: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          last_login_at: now,
          preferences: safeJsonParse(user.preferences_json, {})
        }
      }
    });
  });
});

router.post('/logout', (req, res) => {
  const user = req.session?.user;
  if (user) {
    logAudit({ user, action: 'logout', entityType: 'auth', entityId: user.id, summary: 'Signed out' });
  }
  req.session.destroy(() => {
    res.clearCookie('w3_admin_sid');
    res.json({ ok: true, data: { loggedOut: true } });
  });
});

router.post('/forgot-password', loginLimiter, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const genericMsg = 'If that email matches an admin account and SMTP is configured, a reset link has been sent.';
  if (!email) return res.status(400).json({ ok: false, error: 'Please enter your email address.' });

  const user = db.prepare('SELECT id, email, name FROM users WHERE email = ?').get(email);
  if (!user) return res.json({ ok: true, data: { message: genericMsg } });

  const cfg = getSmtpConfig();
  if (!cfg.enabled || !cfg.host) {
    return res.status(400).json({ ok: false, error: 'SMTP is not configured yet. Update ADMIN_PASSWORD in server/.env or configure SMTP under Settings.' });
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = Date.now() + 30 * 60 * 1000;
  db.prepare('INSERT INTO password_resets (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .run(tokenHash, user.id, expiresAt, new Date().toISOString());

  const baseUrl = (cfg.adminBaseUrl || `${req.protocol}://${req.get('host')}/admin`).replace(/\/+$/, '');
  const resetUrl = `${baseUrl}#reset?token=${encodeURIComponent(rawToken)}`;

  try {
    await sendAlertEmail({
      eventKey: 'test',
      force: true,
      vars: { name: user.name },
      rows: [
        { label: 'Account', value: user.email },
        { label: 'Expires In', value: '30 minutes' },
        { label: 'Reset Link', value: resetUrl }
      ],
      bodyText: `Use this link to reset your W3share Admin password:\n\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`
    });
    logAudit({ user, action: 'password_reset_request', entityType: 'auth', entityId: user.id, summary: 'Requested password reset link via SMTP' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: `Could not send reset email: ${err.message}` });
  }
  res.json({ ok: true, data: { message: genericMsg } });
});

router.post('/reset-password', loginLimiter, (req, res) => {
  const token = String(req.body?.token || '').trim();
  const newPassword = String(req.body?.newPassword || '');
  if (!token || newPassword.length < 8) {
    return res.status(400).json({ ok: false, error: 'Valid reset token and password (8+ characters) are required.' });
  }
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const row = db.prepare('SELECT * FROM password_resets WHERE token_hash = ?').get(tokenHash);
  if (!row || row.used_at || row.expires_at <= Date.now()) {
    return res.status(400).json({ ok: false, error: 'This reset link is invalid or has expired.' });
  }
  const hash = bcrypt.hashSync(newPassword, 12);
  const now = new Date().toISOString();
  db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(hash, now, row.user_id);
  db.prepare('UPDATE password_resets SET used_at = ? WHERE token_hash = ?').run(now, tokenHash);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(row.user_id);
  logAudit({ action: 'password_reset', entityType: 'auth', entityId: row.user_id, summary: 'Password reset completed via email link' });
  res.json({ ok: true, data: { reset: true } });
});

router.post('/change-password', requireAuth, (req, res) => {
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  if (newPassword.length < 8) {
    return res.status(400).json({ ok: false, error: 'New password must be at least 8 characters.' });
  }
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.user.id);
  if (!user || !bcrypt.compareSync(currentPassword, user.password_hash)) {
    return res.status(400).json({ ok: false, error: 'Current password is incorrect.' });
  }
  const hash = bcrypt.hashSync(newPassword, 12);
  db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(hash, new Date().toISOString(), user.id);

  // Invalidate all other sessions for this user
  const store = req.app.get('sessionStore');
  if (store && typeof store.destroyOtherSessions === 'function') {
    store.destroyOtherSessions(user.id, req.sessionID);
  }
  logAudit({ user: req.session.user, action: 'password_change', entityType: 'auth', entityId: user.id, summary: 'Changed admin password' });
  res.json({ ok: true, data: { updated: true } });
});

router.patch('/preferences', requireAuth, (req, res) => {
  const row = db.prepare('SELECT preferences_json FROM users WHERE id = ?').get(req.session.user.id);
  const current = safeJsonParse(row?.preferences_json, {});
  const allowedKeys = new Set([
    'dashboardScreen', 'poView', 'theme', 'defaultRoute',
    'clientsView', 'reviewsView', 'companiesView', 'teamView', 'mediaView'
  ]);
  const incoming = req.body && typeof req.body === 'object' ? req.body : {};
  const next = { ...current };
  for (const [k, v] of Object.entries(incoming)) {
    if (allowedKeys.has(k) && typeof v === 'string' && v.length <= 40) {
      next[k] = v;
    }
  }
  db.prepare('UPDATE users SET preferences_json = ?, updated_at = ? WHERE id = ?')
    .run(JSON.stringify(next), new Date().toISOString(), req.session.user.id);
  res.json({ ok: true, data: { preferences: next } });
});

router.put('/account', requireAuth, (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, error: 'Valid name and email are required.' });
  }
  const clash = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(email, req.session.user.id);
  if (clash) {
    return res.status(409).json({ ok: false, error: 'That email is already in use.' });
  }
  db.prepare('UPDATE users SET name = ?, email = ?, updated_at = ? WHERE id = ?')
    .run(name, email, new Date().toISOString(), req.session.user.id);
  req.session.user = { ...req.session.user, name, email };
  logAudit({ user: req.session.user, action: 'update', entityType: 'auth', entityId: req.session.user.id, summary: 'Updated admin profile' });
  res.json({ ok: true, data: { user: req.session.user } });
});

module.exports = router;
