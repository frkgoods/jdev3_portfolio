'use strict';

function requireAuth(req, res, next) {
  if (req.session && req.session.user && req.session.user.id) {
    return next();
  }
  return res.status(401).json({ ok: false, error: 'Authentication required' });
}

function requireSameOrigin(req, res, next) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return next();
  }
  const origin = req.headers.origin;
  if (!origin) return next(); // Same-origin curl / non-browser clients
  const allowed = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const hostOrigin = `${req.protocol}://${req.get('host')}`;
  if (origin === hostOrigin || allowed.includes(origin)) {
    return next();
  }
  return res.status(403).json({ ok: false, error: 'Forbidden origin' });
}

module.exports = { requireAuth, requireSameOrigin };
