'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');
const { upload, UPLOAD_DIR, hasValidMagicBytes } = require('../middleware/upload');
const { db, logAudit } = require('../db');

const router = express.Router();
const IMAGES_ROOT = path.resolve(__dirname, '..', '..', 'assets', 'images');
const ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.svg']);

function collectUsageMap() {
  const usage = new Map();
  const add = (rawUrl, label) => {
    if (!rawUrl) return;
    const base = path.basename(String(rawUrl).split('?')[0]);
    if (!base) return;
    if (!usage.has(base)) usage.set(base, []);
    const arr = usage.get(base);
    if (!arr.includes(label)) arr.push(label);
  };

  for (const p of db.prepare('SELECT title, client, image, logo, gallery_json FROM projects').all()) {
    const lbl = `Project: ${p.client || p.title}`;
    add(p.image, lbl);
    add(p.logo, lbl);
    try {
      for (const g of JSON.parse(p.gallery_json || '[]')) add(g, lbl);
    } catch {}
  }
  for (const s of db.prepare('SELECT title, icon, hero_image FROM services').all()) {
    const lbl = `Service: ${s.title}`;
    add(s.icon, lbl);
    add(s.hero_image, lbl);
  }
  for (const t of db.prepare('SELECT name, avatar FROM testimonials').all()) {
    add(t.avatar, `Review: ${t.name}`);
  }
  for (const m of db.prepare('SELECT name, image FROM team').all()) {
    add(m.image, `Team: ${m.name}`);
  }
  return usage;
}

router.post('/', (req, res) => {
  upload.array('files', 12)(req, res, (err) => {
    if (err) {
      return res.status(400).json({ ok: false, error: err.message || 'Upload failed.' });
    }
    const files = req.files || [];
    if (!files.length) {
      return res.status(400).json({ ok: false, error: 'No image files received.' });
    }

    const accepted = [];
    for (const f of files) {
      if (!hasValidMagicBytes(f.path)) {
        try { fs.unlinkSync(f.path); } catch {}
        return res.status(400).json({ ok: false, error: `Invalid image contents in "${f.originalname}".` });
      }
      accepted.push({
        filename: f.filename,
        url: `./assets/images/uploads/${f.filename}?v=${Date.now()}`,
        size: f.size
      });
    }

    logAudit({ user: req.session.user, action: 'upload', entityType: 'media', summary: `Uploaded ${accepted.length} image(s)` });
    res.status(201).json({ ok: true, data: { files: accepted } });
  });
});

router.get('/library', (_req, res) => {
  const usage = collectUsageMap();
  const listDir = (dir, prefix, folder) => {
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isFile() && ALLOWED_EXT.has(path.extname(d.name).toLowerCase()))
      .map((d) => {
        const full = path.join(dir, d.name);
        const st = fs.statSync(full);
        return {
          name: d.name,
          url: `${prefix}/${d.name}`,
          folder,
          ext: path.extname(d.name).toLowerCase().slice(1).toUpperCase(),
          size: st.size,
          modifiedAt: st.mtime.toISOString(),
          usedIn: usage.get(d.name) || []
        };
      });
  };
  const items = [
    ...listDir(UPLOAD_DIR, './assets/images/uploads', 'uploads'),
    ...listDir(IMAGES_ROOT, './assets/images', 'assets')
  ].sort((a, b) => new Date(b.modifiedAt) - new Date(a.modifiedAt));

  const totalSize = items.reduce((s, i) => s + i.size, 0);
  const stats = {
    total: items.length,
    uploads: items.filter((i) => i.folder === 'uploads').length,
    assets: items.filter((i) => i.folder === 'assets').length,
    inUse: items.filter((i) => i.usedIn.length > 0).length,
    unused: items.filter((i) => i.usedIn.length === 0).length,
    totalSize
  };
  res.json({ ok: true, data: { items, stats } });
});

router.delete('/:folder/:filename', (req, res) => {
  const folder = req.params.folder;
  if (folder !== 'uploads' && folder !== 'assets') {
    return res.status(400).json({ ok: false, error: 'Invalid folder.' });
  }
  const safeName = path.basename(req.params.filename || '');
  if (!safeName || safeName !== req.params.filename || !ALLOWED_EXT.has(path.extname(safeName).toLowerCase())) {
    return res.status(400).json({ ok: false, error: 'Invalid filename.' });
  }
  const baseDir = folder === 'uploads' ? UPLOAD_DIR : IMAGES_ROOT;
  const target = path.join(baseDir, safeName);
  if (!target.startsWith(baseDir + path.sep) || !fs.existsSync(target)) {
    return res.status(404).json({ ok: false, error: 'File not found.' });
  }
  fs.unlinkSync(target);
  logAudit({ user: req.session.user, action: 'delete', entityType: 'media', summary: `Deleted ${folder}/${safeName}` });
  res.json({ ok: true, data: { deleted: true } });
});

module.exports = router;
