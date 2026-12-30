'use strict';

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const DEFAULT_DB_PATH = path.join(__dirname, 'data', 'portfolio.db');
const dbPath = path.resolve(__dirname, process.env.DB_PATH || DEFAULT_DB_PATH);

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

function migrate() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT 'Admin',
      role TEXT NOT NULL DEFAULT 'admin',
      last_login_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      sid TEXT PRIMARY KEY,
      user_id INTEGER,
      sess_json TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT DEFAULT '',
      industry TEXT DEFAULT '',
      subtitle TEXT DEFAULT '',
      year TEXT DEFAULT '',
      client TEXT DEFAULT '',
      role TEXT DEFAULT '',
      status TEXT DEFAULT 'Delivered',
      duration TEXT DEFAULT '',
      is_public_live INTEGER NOT NULL DEFAULT 0,
      live_url TEXT DEFAULT '',
      live_label TEXT DEFAULT '',
      secondary_live_url TEXT DEFAULT '',
      secondary_live_label TEXT DEFAULT '',
      gallery_layout TEXT NOT NULL DEFAULT 'web',
      logo TEXT DEFAULT '',
      logo_alt TEXT DEFAULT '',
      logo_name TEXT DEFAULT '',
      logo_style TEXT DEFAULT 'app-icon',
      image TEXT DEFAULT '',
      gallery_json TEXT NOT NULL DEFAULT '[]',
      summary TEXT DEFAULT '',
      challenge TEXT DEFAULT '',
      approach TEXT DEFAULT '',
      highlights_json TEXT NOT NULL DEFAULT '[]',
      results_json TEXT NOT NULL DEFAULT '[]',
      stack_json TEXT NOT NULL DEFAULT '[]',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_projects_order ON projects(sort_order, id);

    CREATE TABLE IF NOT EXISTS testimonials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      uid TEXT NOT NULL UNIQUE,
      category TEXT DEFAULT 'Web & SaaS',
      quote TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT DEFAULT '',
      website TEXT DEFAULT '',
      website_label TEXT DEFAULT '',
      case_study_url TEXT DEFAULT '',
      case_study_label TEXT DEFAULT '',
      avatar TEXT DEFAULT '',
      rating INTEGER NOT NULL DEFAULT 5,
      client_code TEXT DEFAULT '',
      source TEXT NOT NULL DEFAULT 'admin',
      approval_status TEXT NOT NULL DEFAULT 'approved',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_testimonials_status ON testimonials(approval_status, sort_order);

    CREATE TABLE IF NOT EXISTS review_clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      company TEXT NOT NULL,
      project_slug TEXT DEFAULT '',
      category TEXT DEFAULT 'Web & SaaS',
      is_active INTEGER NOT NULL DEFAULT 1,
      used_at TEXT,
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      short_title TEXT DEFAULT '',
      icon TEXT DEFAULT '',
      hero_image TEXT DEFAULT '',
      summary TEXT DEFAULT '',
      overview_title TEXT DEFAULT '',
      description TEXT DEFAULT '',
      starting_price REAL NOT NULL DEFAULT 0,
      turnaround TEXT DEFAULT '',
      deliverables_json TEXT NOT NULL DEFAULT '[]',
      process_json TEXT NOT NULL DEFAULT '[]',
      packages_json TEXT NOT NULL DEFAULT '[]',
      faqs_json TEXT NOT NULL DEFAULT '[]',
      related_projects_json TEXT NOT NULL DEFAULT '[]',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_services_order ON services(sort_order, id);

    CREATE TABLE IF NOT EXISTS team (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT DEFAULT '',
      bio TEXT DEFAULT '',
      image TEXT DEFAULT '',
      image_pos TEXT DEFAULT 'center top',
      skills_json TEXT NOT NULL DEFAULT '[]',
      featured INTEGER NOT NULL DEFAULT 0,
      socials_json TEXT NOT NULL DEFAULT '[]',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',
      name TEXT DEFAULT '',
      email TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      company TEXT DEFAULT '',
      need TEXT DEFAULT '',
      budget TEXT DEFAULT '',
      timeline TEXT DEFAULT '',
      preferred_date TEXT DEFAULT '',
      preferred_time TEXT DEFAULT '',
      timezone TEXT DEFAULT 'IST (UTC+05:30)',
      page_url TEXT DEFAULT '',
      message TEXT DEFAULT '',
      payload_json TEXT NOT NULL DEFAULT '{}',
      internal_notes TEXT DEFAULT '',
      converted_client_id INTEGER,
      ip_hash TEXT DEFAULT '',
      user_agent TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_submissions_source ON submissions(source, created_at DESC);

    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      company TEXT DEFAULT '',
      email TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      country TEXT DEFAULT '',
      source TEXT NOT NULL DEFAULT 'manual',
      stage TEXT NOT NULL DEFAULT 'lead',
      priority TEXT NOT NULL DEFAULT 'medium',
      project_title TEXT DEFAULT '',
      estimated_value REAL DEFAULT 0,
      currency TEXT NOT NULL DEFAULT 'INR',
      next_followup_at TEXT,
      tags_json TEXT NOT NULL DEFAULT '[]',
      linked_project_slug TEXT DEFAULT '',
      linked_submission_id INTEGER,
      notes TEXT DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_clients_stage ON clients(stage, sort_order);

    CREATE TABLE IF NOT EXISTS companies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE COLLATE NOCASE,
      industry TEXT DEFAULT '',
      website TEXT DEFAULT '',
      email TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      location TEXT DEFAULT '',
      logo TEXT DEFAULT '',
      size TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS client_activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER NOT NULL,
      type TEXT NOT NULL DEFAULT 'note',
      summary TEXT NOT NULL,
      meta_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_client_activities_client ON client_activities(client_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS active_projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      client TEXT DEFAULT '',
      owner_name TEXT DEFAULT '',
      owner_initials TEXT DEFAULT 'NY',
      stage TEXT NOT NULL DEFAULT 'planning',
      progress INTEGER NOT NULL DEFAULT 15,
      priority TEXT NOT NULL DEFAULT 'medium',
      badge TEXT NOT NULL DEFAULT 'On Track',
      due_date TEXT DEFAULT '',
      linked_project_slug TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      user_name TEXT DEFAULT 'System',
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT DEFAULT '',
      summary TEXT DEFAULT '',
      diff_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);
  `);
}

migrate();

// Safe additive migration: ensure clients.review_code, clients.avatar & clients.company_id exist on older DBs
try {
  const cols = db.prepare('PRAGMA table_info(clients)').all();
  if (!cols.some((c) => c.name === 'review_code')) {
    db.exec("ALTER TABLE clients ADD COLUMN review_code TEXT DEFAULT ''");
  }
  if (!cols.some((c) => c.name === 'avatar')) {
    db.exec("ALTER TABLE clients ADD COLUMN avatar TEXT DEFAULT ''");
  }
  if (!cols.some((c) => c.name === 'company_id')) {
    db.exec('ALTER TABLE clients ADD COLUMN company_id INTEGER DEFAULT NULL');
  }
} catch {}

try {
  const uCols = db.prepare('PRAGMA table_info(users)').all();
  if (!uCols.some((c) => c.name === 'preferences_json')) {
    db.exec("ALTER TABLE users ADD COLUMN preferences_json TEXT DEFAULT '{}'");
  }
} catch {}

const crypto = require('crypto');

function generateReviewCode(company = 'CLI') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const prefix = String(company || 'CLI')
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 3)
    .padEnd(3, 'X');
  let suffix = '';
  const bytes = crypto.randomBytes(4);
  for (let i = 0; i < 4; i++) suffix += chars[bytes[i] % chars.length];
  return `${prefix}-${suffix}`;
}

function ensureReviewCodeForClient({ company, projectSlug = '', category = 'Web & SaaS' }) {
  const cleanCompany = String(company || '').trim();
  if (!cleanCompany) return '';
  // Reuse existing active code for the same company or project if present
  let existing = db.prepare('SELECT code FROM review_clients WHERE LOWER(company) = LOWER(?) LIMIT 1').get(cleanCompany);
  if (!existing && projectSlug) {
    existing = db.prepare('SELECT code FROM review_clients WHERE project_slug = ? LIMIT 1').get(projectSlug);
  }
  if (existing) {
    if (projectSlug) {
      db.prepare("UPDATE review_clients SET project_slug = CASE WHEN project_slug = '' THEN ? ELSE project_slug END WHERE code = ?")
        .run(projectSlug, existing.code);
    }
    return existing.code;
  }
  let code;
  do { code = generateReviewCode(cleanCompany); }
  while (db.prepare('SELECT id FROM review_clients WHERE code = ?').get(code));
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO review_clients (code, company, project_slug, category, is_active, notes, created_at, updated_at)
    VALUES (?, ?, ?, ?, 1, 'Auto-generated when client was created', ?, ?)
  `).run(code, cleanCompany, projectSlug || '', category || 'Web & SaaS', now, now);
  return code;
}

function safeJsonParse(str, fallback) {
  if (str === null || str === undefined || str === '') return fallback;
  try { return JSON.parse(str); } catch { return fallback; }
}

function getSetting(key, fallback = null) {
  const row = db.prepare('SELECT value_json FROM settings WHERE key = ?').get(key);
  return row ? safeJsonParse(row.value_json, fallback) : fallback;
}

function setSetting(key, value) {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO settings (key, value_json, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at
  `).run(key, JSON.stringify(value), now);
}

function logAudit({ user, action, entityType, entityId = '', summary = '', diff = {} }) {
  try {
    db.prepare(`
      INSERT INTO audit_logs (user_id, user_name, action, entity_type, entity_id, summary, diff_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      user?.id || null,
      user?.name || user?.email || 'System',
      action,
      entityType,
      String(entityId || ''),
      summary,
      JSON.stringify(diff || {}),
      new Date().toISOString()
    );
  } catch {
    /* non-fatal audit write */
  }
}

module.exports = {
  db,
  dbPath,
  safeJsonParse,
  getSetting,
  setSetting,
  logAudit,
  generateReviewCode,
  ensureReviewCodeForClient
};
