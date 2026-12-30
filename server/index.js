'use strict';

require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const cors = require('cors');

const { db } = require('./db');
const SQLiteSessionStore = require('./lib/sessionStore');
const { requireAuth, requireSameOrigin } = require('./middleware/auth');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const SITE_ROOT = path.resolve(__dirname, '..');
const isProd = process.env.NODE_ENV === 'production';

if (isProd) app.set('trust proxy', 1);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", 'https://unpkg.com'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
      connectSrc: ["'self'", 'https://api.web3forms.com', 'https://unpkg.com'],
      frameSrc: ["'self'", 'https://www.google.com', 'https://maps.google.com'],
      upgradeInsecureRequests: null
    }
  },
  crossOriginEmbedderPolicy: false
}));

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',').map((s) => s.trim()).filter(Boolean);

app.use(cors({
  origin(origin, cb) {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    return cb(null, false);
  },
  credentials: true
}));

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: false }));

const sessionStore = new SQLiteSessionStore(db);
app.set('sessionStore', sessionStore);

app.use(session({
  name: 'w3_admin_sid',
  secret: process.env.SESSION_SECRET || 'dev-only-secret-change-in-env',
  store: sessionStore,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000
  }
}));

// Never expose server code, db files, or dotfiles
app.use((req, res, next) => {
  const p = req.path.toLowerCase();
  if (p.startsWith('/server') || p.includes('/.env') || p.endsWith('.db') || p.includes('/.git')) {
    return res.status(404).end();
  }
  next();
});

// Noindex headers for admin, private review invites & API routes
app.use(['/admin', '/admin.html', '/review', '/review.html', '/api/admin', '/api/auth'], (_req, res, next) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
});

// Nosniff for uploaded assets
app.use('/assets/images/uploads', (_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});

app.get('/api/health', (_req, res) => {
  const row = db.prepare('SELECT 1 AS ok').get();
  res.json({ ok: Boolean(row?.ok), db: 'connected', ts: new Date().toISOString() });
});

app.use('/api/auth', requireSameOrigin, require('./routes/auth'));
app.use('/api/public', require('./routes/public'));

// Protected admin API
app.use('/api/admin', requireAuth, requireSameOrigin);
app.use('/api/admin/dashboard', require('./routes/dashboard'));
app.use('/api/admin/active-projects', require('./routes/activeProjects'));
app.use('/api/admin/projects', require('./routes/projects'));
app.use('/api/admin/testimonials', require('./routes/testimonials'));
app.use('/api/admin/review-clients', require('./routes/reviewClients'));
app.use('/api/admin/services', require('./routes/services'));
app.use('/api/admin/team', require('./routes/team'));
app.use('/api/admin/submissions', require('./routes/submissions'));
app.use('/api/admin/companies', require('./routes/companies'));
app.use('/api/admin/clients', require('./routes/clients'));
app.use('/api/admin/settings', require('./routes/settings'));
app.use('/api/admin/uploads', require('./routes/uploads'));
app.use('/api/admin/export', require('./routes/export'));

// Clean /admin & /review shortcuts
app.get(['/admin', '/admin/'], (_req, res) => {
  res.sendFile(path.join(SITE_ROOT, 'admin.html'));
});
app.get(['/review', '/review/'], (_req, res) => {
  res.sendFile(path.join(SITE_ROOT, 'review.html'));
});

// Serve the existing static portfolio site
app.use(express.static(SITE_ROOT, {
  dotfiles: 'ignore',
  index: 'index.html'
}));

// Error handler
app.use((err, _req, res, _next) => {
  console.error('[server error]', err.message);
  res.status(500).json({ ok: false, error: 'Internal server error.' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`W3share Portfolio + Admin running on http://127.0.0.1:${PORT}`);
  console.log(`Admin panel: http://127.0.0.1:${PORT}/admin`);
});
