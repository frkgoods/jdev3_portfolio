'use strict';

const session = require('express-session');

class SQLiteSessionStore extends session.Store {
  constructor(db) {
    super();
    this.db = db;
    this.getStmt = db.prepare('SELECT sess_json, expires_at FROM sessions WHERE sid = ?');
    this.setStmt = db.prepare(`
      INSERT INTO sessions (sid, user_id, sess_json, expires_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(sid) DO UPDATE SET
        user_id = excluded.user_id,
        sess_json = excluded.sess_json,
        expires_at = excluded.expires_at
    `);
    this.delStmt = db.prepare('DELETE FROM sessions WHERE sid = ?');
    this.touchStmt = db.prepare('UPDATE sessions SET expires_at = ? WHERE sid = ?');
    this.pruneStmt = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');
    this.delByUserStmt = db.prepare('DELETE FROM sessions WHERE user_id = ? AND sid != ?');

    // Prune expired sessions periodically
    this.timer = setInterval(() => {
      try { this.pruneStmt.run(Date.now()); } catch {}
    }, 15 * 60 * 1000);
    if (this.timer.unref) this.timer.unref();
  }

  get(sid, cb) {
    try {
      const row = this.getStmt.get(sid);
      if (!row) return cb(null, null);
      if (row.expires_at <= Date.now()) {
        this.delStmt.run(sid);
        return cb(null, null);
      }
      cb(null, JSON.parse(row.sess_json));
    } catch (err) {
      cb(err);
    }
  }

  set(sid, sess, cb) {
    try {
      const maxAge = sess?.cookie?.maxAge || 7 * 24 * 60 * 60 * 1000;
      const expiresAt = Date.now() + maxAge;
      const userId = sess?.user?.id || null;
      this.setStmt.run(sid, userId, JSON.stringify(sess), expiresAt);
      cb(null);
    } catch (err) {
      cb(err);
    }
  }

  destroy(sid, cb) {
    try {
      this.delStmt.run(sid);
      cb(null);
    } catch (err) {
      cb(err);
    }
  }

  touch(sid, sess, cb) {
    try {
      const maxAge = sess?.cookie?.maxAge || 7 * 24 * 60 * 60 * 1000;
      this.touchStmt.run(Date.now() + maxAge, sid);
      cb(null);
    } catch (err) {
      cb(err);
    }
  }

  destroyOtherSessions(userId, currentSid) {
    try {
      this.delByUserStmt.run(userId, currentSid || '');
    } catch {}
  }
}

module.exports = SQLiteSessionStore;
