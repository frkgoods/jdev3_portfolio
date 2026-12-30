'use strict';

window.AdminUI = (function () {
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toast(message, kind = 'info') {
    const root = document.getElementById('admin-toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = `adm-toast ${kind}`;
    const icon = kind === 'success' ? 'checkmark-circle-outline' : kind === 'error' ? 'alert-circle-outline' : 'information-circle-outline';
    el.innerHTML = `<ion-icon name="${icon}"></ion-icon><span>${esc(message)}</span>`;
    root.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 220ms ease';
      setTimeout(() => el.remove(), 240);
    }, 3200);
  }

  function openDrawer({ title, bodyHtml, footHtml = '', width = 760, onClose = null, isDirty = null }) {
    const root = document.getElementById('admin-modal-root');
    const backdrop = document.createElement('div');
    backdrop.className = 'adm-backdrop';
    backdrop.innerHTML = `
      <div class="adm-drawer" style="width:min(${width}px,100vw)" role="dialog" aria-modal="true">
        <div class="adm-drawer-head">
          <h2>${esc(title)}</h2>
          <button type="button" class="adm-btn adm-btn-icon" data-close aria-label="Close">
            <ion-icon name="close-outline"></ion-icon>
          </button>
        </div>
        <div class="adm-drawer-body">${bodyHtml}</div>
        ${footHtml ? `<div class="adm-drawer-foot">${footHtml}</div>` : ''}
      </div>
    `;
    let closing = false;
    const forceClose = () => {
      document.removeEventListener('keydown', onKey);
      backdrop.remove();
      if (typeof onClose === 'function') onClose();
    };
    const close = async (skipGuard = false) => {
      if (closing) return;
      if (!skipGuard && typeof isDirty === 'function' && isDirty()) {
        closing = true;
        const ok = await confirmModal({
          title: 'Unsaved Changes',
          message: 'You have unsaved changes. Close without saving?',
          confirmText: 'Discard Changes',
          danger: true
        });
        closing = false;
        if (!ok) return;
      }
      forceClose();
    };
    const onKey = (e) => { if (e.key === 'Escape') close(false); };
    document.addEventListener('keydown', onKey);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop || e.target.closest('[data-close]')) close(false);
    });
    root.appendChild(backdrop);
    return { el: backdrop, close: () => forceClose() };
  }

  function confirmModal({ title, message, confirmText = 'Delete', danger = true }) {
    return new Promise((resolve) => {
      const root = document.getElementById('admin-modal-root');
      const backdrop = document.createElement('div');
      backdrop.className = 'adm-backdrop center';
      backdrop.innerHTML = `
        <div class="adm-modal" role="alertdialog" aria-modal="true">
          <div class="adm-drawer-head">
            <h2>${esc(title)}</h2>
            <button type="button" class="adm-btn adm-btn-icon" data-cancel aria-label="Close"><ion-icon name="close-outline"></ion-icon></button>
          </div>
          <div class="adm-drawer-body"><p class="adm-muted">${esc(message)}</p></div>
          <div class="adm-drawer-foot">
            <button type="button" class="adm-btn" data-cancel>Cancel</button>
            <button type="button" class="adm-btn ${danger ? 'adm-btn-danger' : 'adm-btn-primary'}" data-confirm>${esc(confirmText)}</button>
          </div>
        </div>
      `;
      const done = (val) => {
        document.removeEventListener('keydown', onKey);
        backdrop.remove();
        resolve(val);
      };
      const onKey = (e) => { if (e.key === 'Escape') done(false); };
      document.addEventListener('keydown', onKey);
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop || e.target.closest('[data-cancel]')) done(false);
        if (e.target.closest('[data-confirm]')) done(true);
      });
      root.appendChild(backdrop);
    });
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function relativeTime(iso) {
    if (!iso) return '';
    const diff = Date.now() - new Date(iso).getTime();
    const min = Math.floor(diff / 60000);
    if (min < 1) return 'just now';
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const day = Math.floor(hr / 24);
    if (day < 30) return `${day}d ago`;
    return formatDate(iso);
  }

  function formatMoney(val, currency = 'INR') {
    const num = Number(val) || 0;
    if (!num) return '—';
    return currency === 'USD'
      ? `$${num.toLocaleString('en-US')}`
      : `₹${num.toLocaleString('en-IN')}`;
  }

  function slugify(str) {
    return String(str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
  }

  function waLink(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    return digits ? `https://wa.me/${digits}` : '';
  }

  function debounce(fn, ms = 220) {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  }

  function paginate(items, page = 1, pageSize = 10) {
    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.max(1, Math.min(page, totalPages));
    const start = (safePage - 1) * pageSize;
    const end = Math.min(start + pageSize, total);
    return {
      slice: items.slice(start, end),
      page: safePage,
      pageSize,
      total,
      totalPages,
      start: total === 0 ? 0 : start + 1,
      end
    };
  }

  function paginationHtml(meta, prefix = 'pg', sizes = [5, 10, 25, 50]) {
    if (meta.total === 0) return '';
    const pages = [];
    for (let p = 1; p <= meta.totalPages; p++) {
      if (meta.totalPages <= 7 || p === 1 || p === meta.totalPages || Math.abs(p - meta.page) <= 1) {
        pages.push(p);
      } else if (pages[pages.length - 1] !== '...') {
        pages.push('...');
      }
    }
    return `
      <div class="adm-pagination">
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
          <span>Showing <strong>${meta.start}–${meta.end}</strong> of <strong>${meta.total}</strong></span>
          <label style="display:inline-flex;align-items:center;gap:6px;">
            <span>Rows:</span>
            <select class="adm-select" style="width:auto;height:28px;padding:0 8px;font-size:12px;" data-${prefix}-size>
              ${sizes.map((s) => `<option value="${s}" ${meta.pageSize === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </label>
        </div>
        <div class="adm-pagination-controls">
          <button type="button" class="adm-page-btn" data-${prefix}-page="${meta.page - 1}" ${meta.page <= 1 ? 'disabled' : ''} aria-label="Previous page">‹</button>
          ${pages.map((p) => p === '...'
            ? `<span style="padding:0 4px;">…</span>`
            : `<button type="button" class="adm-page-btn ${p === meta.page ? 'active' : ''}" data-${prefix}-page="${p}">${p}</button>`
          ).join('')}
          <button type="button" class="adm-page-btn" data-${prefix}-page="${meta.page + 1}" ${meta.page >= meta.totalPages ? 'disabled' : ''} aria-label="Next page">›</button>
        </div>
      </div>
    `;
  }

  function bindPagination(el, prefix, onPage, onSize) {
    el.querySelectorAll(`[data-${prefix}-page]`).forEach((b) => {
      b.addEventListener('click', () => {
        if (b.disabled) return;
        onPage(Number(b.getAttribute(`data-${prefix}-page`)));
      });
    });
    el.querySelector(`[data-${prefix}-size]`)?.addEventListener('change', (e) => {
      onSize(Number(e.target.value));
    });
  }

  async function openMediaPicker({ title = 'Choose from Media Gallery', onSelect, multiple = false }) {
    const api = window.AdminAPI;
    let items = [];
    let search = '';
    const picked = new Set();

    const { el, close } = openDrawer({
      title,
      width: 780,
      bodyHtml: `
        <div class="adm-toolbar" style="margin-bottom:12px;">
          <div class="adm-search" style="max-width:none;">
            <ion-icon name="search-outline"></ion-icon>
            <input type="search" class="adm-input" placeholder="Search media files..." data-mp-search>
          </div>
          <label class="adm-btn adm-btn-sm adm-btn-primary" style="cursor:pointer;">
            <ion-icon name="cloud-upload-outline"></ion-icon>Upload New
            <input type="file" ${multiple ? 'multiple' : ''} accept="image/png,image/jpeg,image/webp" data-mp-upload hidden>
          </label>
        </div>
        <div data-mp-grid style="display:grid;grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:10px;">
          <div class="adm-empty" style="grid-column:1/-1;"><div class="admin-spinner" style="margin:0 auto;"></div></div>
        </div>
      `,
      footHtml: multiple
        ? `<button type="button" class="adm-btn" data-close>Cancel</button><button type="button" class="adm-btn adm-btn-primary" data-mp-confirm>Add Selected</button>`
        : `<button type="button" class="adm-btn" data-close>Close</button>`
    });

    const grid = el.querySelector('[data-mp-grid]');
    const paintGrid = () => {
      const q = search.trim().toLowerCase();
      const filtered = q
        ? items.filter((i) => [i.name, i.folder, ...(i.usedIn || [])].join(' ').toLowerCase().includes(q))
        : items;
      if (!filtered.length) {
        grid.innerHTML = `<div class="adm-empty" style="grid-column:1/-1;">No matching images found.</div>`;
        return;
      }
      grid.innerHTML = filtered.map((m) => {
        const active = picked.has(m.url);
        return `
          <button type="button" data-mp-item="${esc(m.url)}" style="text-align:left;background:var(--adm-surface);border:2px solid ${active ? 'var(--adm-accent)' : 'var(--adm-border)'};padding:0;overflow:hidden;border-radius:3px;">
            <div style="height:102px;background:#000;display:grid;place-items:center;">
              <img src="${esc(m.url)}" alt="${esc(m.name)}" loading="lazy" style="width:100%;height:100%;object-fit:contain;">
            </div>
            <div style="padding:6px 8px;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" class="adm-mono" title="${esc(m.name)}">${esc(m.name)}</div>
          </button>
        `;
      }).join('');
      grid.querySelectorAll('[data-mp-item]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const url = btn.dataset.mpItem;
          if (!multiple) {
            onSelect(url);
            close();
            return;
          }
          if (picked.has(url)) picked.delete(url);
          else picked.add(url);
          paintGrid();
        });
      });
    };

    try {
      const res = await api.get('/api/admin/uploads/library');
      items = res.items || [];
      paintGrid();
    } catch (err) {
      grid.innerHTML = `<div class="adm-empty" style="grid-column:1/-1;">${esc(err.message)}</div>`;
    }

    el.querySelector('[data-mp-search]')?.addEventListener('input', debounce((e) => { search = e.target.value; paintGrid(); }, 160));
    el.querySelector('[data-mp-upload]')?.addEventListener('change', async (e) => {
      if (!e.target.files.length) return;
      try {
        const up = await api.uploadFiles(e.target.files);
        const newUrls = up.files.map((f) => f.url);
        if (!multiple) {
          onSelect(newUrls[0]);
          close();
          toast('Image uploaded & selected.', 'success');
          return;
        }
        onSelect(newUrls);
        close();
        toast(`Uploaded & added ${newUrls.length} image(s).`, 'success');
      } catch (err) {
        toast(err.message, 'error');
      }
    });
    el.querySelector('[data-mp-confirm]')?.addEventListener('click', () => {
      onSelect([...picked]);
      close();
    });
  }

  function openImageCropper(fileOrUrl, { title = 'Crop & Zoom Photo', shape = 'square', aspectRatio = 1, outputSize = 600 } = {}) {
    return new Promise((resolve) => {
      const isFile = fileOrUrl instanceof File || fileOrUrl instanceof Blob;
      const srcUrl = isFile ? URL.createObjectURL(fileOrUrl) : String(fileOrUrl);
      const cleanup = () => { if (isFile) { try { URL.revokeObjectURL(srcUrl); } catch {} } };

      const root = document.getElementById('admin-modal-root');
      const backdrop = document.createElement('div');
      backdrop.className = 'adm-backdrop center';

      const maskH = (shape === 'circle' || shape === 'square') ? 240 : Math.min(240, Math.round(320 / aspectRatio));
      const maskW = (shape === 'circle' || shape === 'square') ? 240 : Math.round(maskH * aspectRatio);

      backdrop.innerHTML = `
        <div class="adm-modal" style="width:min(540px,100%);" role="dialog" aria-modal="true">
          <div class="adm-drawer-head">
            <h2>${esc(title)}</h2>
            <button type="button" class="adm-btn adm-btn-icon" data-crop-cancel aria-label="Close"><ion-icon name="close-outline"></ion-icon></button>
          </div>
          <div class="adm-drawer-body">
            <div class="adm-crop-stage" data-stage>
              <img data-crop-img src="${esc(srcUrl)}" alt="Crop preview">
              <div class="adm-crop-mask ${shape === 'circle' ? 'circle' : ''}" style="width:${maskW}px;height:${maskH}px;"></div>
            </div>
            <div class="adm-crop-controls">
              <ion-icon name="remove-outline" style="color:var(--adm-faint);"></ion-icon>
              <input type="range" min="1" max="3.5" step="0.01" value="1" data-zoom aria-label="Zoom">
              <ion-icon name="add-outline" style="color:var(--adm-faint);"></ion-icon>
              <button type="button" class="adm-btn adm-btn-sm" data-reset>Reset</button>
            </div>
            <p class="adm-faint" style="font-size:11.5px;margin-top:8px;text-align:center;">Drag to reposition · Scroll or use slider to zoom</p>
          </div>
          <div class="adm-drawer-foot">
            ${isFile ? `<button type="button" class="adm-btn" style="margin-right:auto;" data-use-orig>Use Original</button>` : ''}
            <button type="button" class="adm-btn" data-crop-cancel>Cancel</button>
            <button type="button" class="adm-btn adm-btn-primary" data-crop-apply>Apply Crop</button>
          </div>
        </div>
      `;

      const stage = backdrop.querySelector('[data-stage]');
      const imgEl = backdrop.querySelector('[data-crop-img]');
      const zoomInp = backdrop.querySelector('[data-zoom]');

      let natW = 1, natH = 1, baseScale = 1, zoom = 1, tx = 0, ty = 0;
      let dragging = false, startX = 0, startY = 0;

      const clamp = () => {
        const dispW = natW * baseScale * zoom;
        const dispH = natH * baseScale * zoom;
        const maxX = Math.max(0, (dispW - maskW) / 2);
        const maxY = Math.max(0, (dispH - maskH) / 2);
        tx = Math.max(-maxX, Math.min(maxX, tx));
        ty = Math.max(-maxY, Math.min(maxY, ty));
      };

      const applyTransform = () => {
        clamp();
        const s = baseScale * zoom;
        imgEl.style.width = `${natW * s}px`;
        imgEl.style.height = `${natH * s}px`;
        imgEl.style.transform = `translate(${tx}px, ${ty}px)`;
      };

      imgEl.onload = () => {
        natW = imgEl.naturalWidth || 1;
        natH = imgEl.naturalHeight || 1;
        // Scale so image always covers the entire crop frame at zoom=1
        baseScale = Math.max(maskW / natW, maskH / natH);
        zoom = 1; tx = 0; ty = 0;
        zoomInp.value = '1';
        applyTransform();
      };

      zoomInp.addEventListener('input', () => { zoom = Number(zoomInp.value); applyTransform(); });
      stage.addEventListener('wheel', (e) => {
        e.preventDefault();
        zoom = Math.max(1, Math.min(3.5, zoom - e.deltaY * 0.0015));
        zoomInp.value = zoom.toFixed(2);
        applyTransform();
      }, { passive: false });

      stage.addEventListener('pointerdown', (e) => {
        dragging = true; startX = e.clientX - tx; startY = e.clientY - ty;
        stage.setPointerCapture(e.pointerId);
      });
      stage.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        tx = e.clientX - startX; ty = e.clientY - startY;
        applyTransform();
      });
      const endDrag = () => { dragging = false; };
      stage.addEventListener('pointerup', endDrag);
      stage.addEventListener('pointercancel', endDrag);

      backdrop.querySelector('[data-reset]').addEventListener('click', () => {
        zoom = 1; tx = 0; ty = 0; zoomInp.value = '1'; applyTransform();
      });

      const done = (val) => {
        document.removeEventListener('keydown', onKey);
        backdrop.remove();
        cleanup();
        resolve(val);
      };
      const onKey = (e) => { if (e.key === 'Escape') done(null); };
      document.addEventListener('keydown', onKey);
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop || e.target.closest('[data-crop-cancel]')) done(null);
      });
      backdrop.querySelector('[data-use-orig]')?.addEventListener('click', () => done(fileOrUrl));

      backdrop.querySelector('[data-crop-apply]').addEventListener('click', () => {
        const s = baseScale * zoom;
        const outW = outputSize;
        const outH = (shape === 'circle' || shape === 'square') ? outputSize : Math.round(outputSize / aspectRatio);
        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        // Map visible crop frame coordinates back into source image pixels
        const srcW = maskW / s;
        const srcH = maskH / s;
        const srcX = (natW / 2) - (srcW / 2) - (tx / s);
        const srcY = (natH / 2) - (srcH / 2) - (ty / s);
        ctx.drawImage(imgEl, srcX, srcY, srcW, srcH, 0, 0, outW, outH);
        canvas.toBlob((blob) => {
          if (!blob) { done(null); return; }
          const outFile = new File([blob], `cropped-${Date.now()}.jpg`, { type: 'image/jpeg' });
          done(outFile);
        }, 'image/jpeg', 0.90);
      });

      root.appendChild(backdrop);
    });
  }

  return { esc, toast, openDrawer, openMediaPicker, openImageCropper, confirmModal, formatDate, relativeTime, formatMoney, slugify, waLink, debounce, paginate, paginationHtml, bindPagination };
})();
