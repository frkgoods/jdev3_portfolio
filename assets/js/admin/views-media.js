'use strict';

window.AdminMedia = (function () {
  const api = window.AdminAPI;
  const ui = window.AdminUI;

  let state = {
    items: [],
    stats: { total: 0, uploads: 0, assets: 0, inUse: 0, unused: 0, totalSize: 0 },
    filter: 'all',
    search: '',
    viewMode: localStorage.getItem('adm_media_view') || 'grid',
    page: 1,
    pageSize: 12,
    selected: new Set(),
    root: null
  };

  function formatBytes(bytes) {
    const b = Number(bytes) || 0;
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / (1024 * 1024)).toFixed(2)} MB`;
  }

  function itemKey(m) {
    return `${m.folder}/${m.name}`;
  }

  async function load() {
    const res = await api.get('/api/admin/uploads/library');
    state.items = res.items || [];
    state.stats = res.stats || state.stats;
    paint();
  }

  function getFiltered() {
    let list = state.items;
    if (state.filter === 'uploads') list = list.filter((i) => i.folder === 'uploads');
    if (state.filter === 'assets') list = list.filter((i) => i.folder === 'assets');
    if (state.filter === 'used') list = list.filter((i) => i.usedIn.length > 0);
    if (state.filter === 'unused') list = list.filter((i) => i.usedIn.length === 0);
    if (state.search.trim()) {
      const q = state.search.trim().toLowerCase();
      list = list.filter((i) =>
        [i.name, i.ext, i.folder, ...(i.usedIn || [])].join(' ').toLowerCase().includes(q)
      );
    }
    return list;
  }

  function paint() {
    const el = state.root;
    if (!el) return;
    const filtered = getFiltered();
    const pg = ui.paginate(filtered, state.page, state.pageSize);
    state.page = pg.page;
    const allSel = pg.slice.length > 0 && pg.slice.every((m) => state.selected.has(itemKey(m)));
    const st = state.stats;

    el.innerHTML = `
      <div class="adm-kpi-grid" style="margin-bottom:16px;">
        <div class="adm-kpi">
          <div class="adm-kpi-label">Total Media</div>
          <div class="adm-kpi-value">${st.total}</div>
          <div class="adm-kpi-sub">${formatBytes(st.totalSize)} total on disk</div>
        </div>
        <div class="adm-kpi">
          <div class="adm-kpi-label">Admin Uploads</div>
          <div class="adm-kpi-value">${st.uploads}</div>
          <div class="adm-kpi-sub">Stored in <code>images/uploads/</code></div>
        </div>
        <div class="adm-kpi">
          <div class="adm-kpi-label">In Use</div>
          <div class="adm-kpi-value">${st.inUse}</div>
          <div class="adm-kpi-sub">Linked to projects, services or reviews</div>
        </div>
        <div class="adm-kpi">
          <div class="adm-kpi-label">Unused</div>
          <div class="adm-kpi-value">${st.unused}</div>
          <div class="adm-kpi-sub">Safe candidates to review</div>
        </div>
      </div>

      <label class="adm-dropzone" data-media-drop style="display:block;margin-bottom:18px;">
        <ion-icon name="cloud-upload-outline" style="font-size:26px;margin-bottom:4px;"></ion-icon>
        <div style="font-weight:500;color:var(--adm-text);">Drop images here or click to upload</div>
        <div style="font-size:12px;margin-top:2px;">JPG, PNG, WebP · up to 5 MB per file · up to 12 files at once</div>
        <input type="file" multiple accept="image/png,image/jpeg,image/webp" data-media-upload hidden>
      </label>

      <div class="adm-toolbar">
        <div class="adm-search">
          <ion-icon name="search-outline"></ion-icon>
          <input type="search" class="adm-input" placeholder="Search filename, extension, or linked project..." value="${ui.esc(state.search)}" data-media-search>
        </div>
        <div style="margin-left:auto;display:flex;gap:8px;">
          <button type="button" class="adm-btn adm-btn-sm ${state.viewMode === 'table' ? 'adm-btn-primary' : ''}" data-mview="table"><ion-icon name="list-outline"></ion-icon>List</button>
          <button type="button" class="adm-btn adm-btn-sm ${state.viewMode === 'grid' ? 'adm-btn-primary' : ''}" data-mview="grid"><ion-icon name="grid-outline"></ion-icon>Grid</button>
        </div>
      </div>

      <div class="adm-pills">
        ${[
          ['all', `All (${st.total})`],
          ['uploads', `Uploads (${st.uploads})`],
          ['assets', `Core Assets (${st.assets})`],
          ['used', `In Use (${st.inUse})`],
          ['unused', `Unused (${st.unused})`]
        ].map(([k, lbl]) => `
          <button type="button" class="adm-pill ${state.filter === k ? 'active' : ''}" data-mf="${k}">${lbl}</button>
        `).join('')}
      </div>

      ${state.selected.size > 0 ? `
        <div class="adm-bulk-bar">
          <span class="adm-bulk-count">${state.selected.size} selected</span>
          <button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-bulk-media-del>Delete Selected</button>
          <button type="button" class="adm-btn adm-btn-sm" style="margin-left:auto;" data-bulk-media-clear>Clear</button>
        </div>
      ` : ''}

      ${!pg.slice.length ? `<div class="adm-empty">No media files match this filter.</div>` : (
        state.viewMode === 'grid' ? `
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px;">
            ${pg.slice.map((m) => {
              const key = itemKey(m);
              const checked = state.selected.has(key);
              return `
                <div class="adm-panel" style="padding:0;overflow:hidden;border-color:${checked ? 'var(--adm-accent)' : 'var(--adm-border)'};">
                  <div style="position:relative;height:140px;background:#09090b;display:grid;place-items:center;cursor:pointer;" data-preview="${ui.esc(key)}">
                    <img src="${ui.esc(m.url)}" alt="${ui.esc(m.name)}" loading="lazy" style="width:100%;height:100%;object-fit:contain;">
                    <label style="position:absolute;top:8px;left:8px;background:rgba(0,0,0,0.65);padding:3px 5px;border-radius:3px;display:flex;align-items:center;" onclick="event.stopPropagation();">
                      <input type="checkbox" class="adm-check" data-msel="${ui.esc(key)}" ${checked ? 'checked' : ''}>
                    </label>
                    <span class="adm-badge ${m.usedIn.length ? 'green' : ''}" style="position:absolute;top:8px;right:8px;font-size:10px;background:rgba(0,0,0,0.75);">${m.usedIn.length ? `${m.usedIn.length} ref` : 'Unused'}</span>
                  </div>
                  <div style="padding:10px 12px;">
                    <div class="adm-mono" style="font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${ui.esc(m.name)}">${ui.esc(m.name)}</div>
                    <div class="adm-faint" style="font-size:11px;margin:2px 0 8px;">${ui.esc(m.ext)} · ${formatBytes(m.size)}</div>
                    <div style="display:flex;gap:5px;">
                      <button type="button" class="adm-btn adm-btn-sm" style="flex:1;" data-copy-url="${ui.esc(m.url)}">Copy URL</button>
                      <button type="button" class="adm-btn adm-btn-icon sm" data-preview="${ui.esc(key)}" title="Preview"><ion-icon name="eye-outline"></ion-icon></button>
                      <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-media="${ui.esc(key)}" title="Delete"><ion-icon name="trash-outline"></ion-icon></button>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `
          <div class="adm-table-wrap">
            <table class="adm-table">
              <thead>
                <tr>
                  <th style="width:36px;"><input type="checkbox" class="adm-check" data-media-all ${allSel ? 'checked' : ''} aria-label="Select all on page"></th>
                  <th>File</th>
                  <th>Folder</th>
                  <th>Size</th>
                  <th>Used In</th>
                  <th>Modified</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${pg.slice.map((m) => {
                  const key = itemKey(m);
                  const checked = state.selected.has(key);
                  return `
                    <tr class="${checked ? 'selected' : ''}">
                      <td><input type="checkbox" class="adm-check" data-msel="${ui.esc(key)}" ${checked ? 'checked' : ''}></td>
                      <td>
                        <div style="display:flex;align-items:center;gap:12px;">
                          <img src="${ui.esc(m.url)}" alt="" class="adm-thumb" style="object-fit:contain;cursor:pointer;" data-preview="${ui.esc(key)}" loading="lazy">
                          <div>
                            <div class="adm-mono" style="font-size:12px;">${ui.esc(m.name)}</div>
                            <div class="adm-faint" style="font-size:11px;">${ui.esc(m.ext)}</div>
                          </div>
                        </div>
                      </td>
                      <td><span class="adm-badge ${m.folder === 'uploads' ? 'blue' : ''}">${ui.esc(m.folder)}</span></td>
                      <td class="adm-muted">${formatBytes(m.size)}</td>
                      <td style="font-size:12px;">${m.usedIn.length ? m.usedIn.map((u) => `<span class="adm-badge green" style="margin:2px;">${ui.esc(u)}</span>`).join('') : '<span class="adm-faint">Unused</span>'}</td>
                      <td class="adm-faint" style="white-space:nowrap;">${ui.relativeTime(m.modifiedAt)}</td>
                      <td>
                        <div class="adm-row-actions">
                          <button type="button" class="adm-btn adm-btn-sm" data-copy-url="${ui.esc(m.url)}">Copy URL</button>
                          <button type="button" class="adm-btn adm-btn-icon sm" data-preview="${ui.esc(key)}" title="Preview"><ion-icon name="eye-outline"></ion-icon></button>
                          <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-media="${ui.esc(key)}" title="Delete"><ion-icon name="trash-outline"></ion-icon></button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        `
      )}
      ${ui.paginationHtml(pg, 'mediapg', [12, 24, 48])}
    `;

    const handleUpload = async (fileList) => {
      if (!fileList || !fileList.length) return;
      try {
        const res = await api.uploadFiles(fileList);
        ui.toast(`Uploaded ${res.files.length} image(s).`, 'success');
        load();
      } catch (err) { ui.toast(err.message, 'error'); }
    };

    const drop = el.querySelector('[data-media-drop]');
    el.querySelector('[data-media-upload]')?.addEventListener('change', (e) => handleUpload(e.target.files));
    drop?.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
    drop?.addEventListener('dragleave', () => drop.classList.remove('over'));
    drop?.addEventListener('drop', (e) => {
      e.preventDefault();
      drop.classList.remove('over');
      handleUpload(e.dataTransfer.files);
    });

    el.querySelector('[data-media-search]')?.addEventListener('input', ui.debounce((e) => { state.search = e.target.value; state.page = 1; paint(); }, 180));
    el.querySelectorAll('[data-mview]').forEach((b) => b.addEventListener('click', () => {
      state.viewMode = b.dataset.mview;
      try { localStorage.setItem('adm_media_view', state.viewMode); } catch {}
      paint();
    }));
    el.querySelectorAll('[data-mf]').forEach((b) => b.addEventListener('click', () => { state.filter = b.dataset.mf; state.page = 1; paint(); }));
    ui.bindPagination(el, 'mediapg', (p) => { state.page = p; paint(); }, (sz) => { state.pageSize = sz; state.page = 1; paint(); });

    el.querySelector('[data-media-all]')?.addEventListener('change', (e) => {
      pg.slice.forEach((m) => { const k = itemKey(m); if (e.target.checked) state.selected.add(k); else state.selected.delete(k); });
      paint();
    });
    el.querySelectorAll('[data-msel]').forEach((cb) => cb.addEventListener('change', () => {
      const k = cb.dataset.msel;
      if (cb.checked) state.selected.add(k); else state.selected.delete(k);
      paint();
    }));
    el.querySelector('[data-bulk-media-clear]')?.addEventListener('click', () => { state.selected.clear(); paint(); });
    el.querySelector('[data-bulk-media-del]')?.addEventListener('click', async () => {
      const keys = [...state.selected];
      const ok = await ui.confirmModal({ title: 'Delete Selected Files', message: `Permanently delete ${keys.length} media file(s) from disk?` });
      if (!ok) return;
      try {
        await Promise.all(keys.map((k) => api.del(`/api/admin/uploads/${k}`)));
        state.selected.clear();
        ui.toast(`Deleted ${keys.length} file(s).`, 'success');
        load();
      } catch (err) { ui.toast(err.message, 'error'); }
    });

    el.querySelectorAll('[data-copy-url]').forEach((b) => b.addEventListener('click', () => {
      navigator.clipboard?.writeText(b.dataset.copyUrl);
      ui.toast('Image URL copied.', 'success');
    }));
    el.querySelectorAll('[data-preview]').forEach((b) => b.addEventListener('click', () => {
      const m = state.items.find((x) => itemKey(x) === b.dataset.preview);
      if (!m) return;
      ui.openDrawer({
        title: m.name,
        width: 680,
        bodyHtml: `
          <div style="background:#000;border:1px solid var(--adm-border);display:grid;place-items:center;padding:16px;margin-bottom:16px;">
            <img src="${ui.esc(m.url)}" alt="${ui.esc(m.name)}" style="max-height:60vh;width:auto;object-fit:contain;">
          </div>
          <div class="adm-form-row">
            <div class="adm-panel" style="padding:10px 12px;"><div class="adm-faint" style="font-size:11px;">PATH</div><div class="adm-mono" style="word-break:break-all;">${ui.esc(m.url)}</div></div>
            <div class="adm-panel" style="padding:10px 12px;"><div class="adm-faint" style="font-size:11px;">DETAILS</div><div>${ui.esc(m.ext)} · ${formatBytes(m.size)} · ${ui.esc(m.folder)}</div></div>
          </div>
          <div style="margin-top:12px;">
            <div class="adm-faint" style="font-size:11px;margin-bottom:6px;">USED IN</div>
            ${m.usedIn.length ? m.usedIn.map((u) => `<span class="adm-badge green" style="margin-right:6px;">${ui.esc(u)}</span>`).join('') : '<span class="adm-muted">Not referenced by any project, service, review, or team member.</span>'}
          </div>
        `,
        footHtml: `
          <button type="button" class="adm-btn" data-copy-drawer>Copy Path</button>
          <button type="button" class="adm-btn adm-btn-primary" data-close>Close</button>
        `
      }).el.querySelector('[data-copy-drawer]')?.addEventListener('click', () => {
        navigator.clipboard?.writeText(m.url);
        ui.toast('Image path copied.', 'success');
      });
    }));

    el.querySelectorAll('[data-del-media]').forEach((b) => b.addEventListener('click', async () => {
      const m = state.items.find((x) => itemKey(x) === b.dataset.delMedia);
      if (!m) return;
      const warn = m.usedIn.length ? ` Warning: it is currently used by ${m.usedIn.join(', ')}.` : '';
      const ok = await ui.confirmModal({ title: 'Delete Media File', message: `Permanently delete "${m.name}"?${warn}` });
      if (!ok) return;
      try {
        await api.del(`/api/admin/uploads/${itemKey(m)}`);
        state.selected.delete(itemKey(m));
        ui.toast('File deleted.', 'success');
        load();
      } catch (err) { ui.toast(err.message, 'error'); }
    }));
  }

  async function render(container) {
    state.root = container;
    await load();
  }

  return { render };
})();
