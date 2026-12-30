'use strict';

window.AdminProjects = (function () {
  const api = window.AdminAPI;
  const ui = window.AdminUI;

  let state = { items: [], industries: [], clients: [], reviews: [], categories: [], filterIndustry: 'All', search: '', viewMode: 'table', page: 1, pageSize: 10, selected: new Set(), root: null };

  function emptyProject() {
    return {
      slug: '', title: '', category: 'Web App', industry: '', subtitle: '',
      year: String(new Date().getFullYear()), client: '', role: 'Product Engineering · W3share Dev Team',
      status: 'Delivered', duration: '', isPublicLive: false, liveUrl: '', liveLabel: '',
      secondaryLiveUrl: '', secondaryLiveLabel: '', galleryLayout: 'web',
      logo: '', logoAlt: '', logoName: '', logoStyle: 'wordmark-dark',
      image: '', gallery: [], summary: '', challenge: '', approach: '',
      highlights: [], results: [], stack: [], isPublished: true, prepend: true
    };
  }

  async function load() {
    const qs = new URLSearchParams();
    if (state.filterIndustry !== 'All') qs.set('industry', state.filterIndustry);
    if (state.search) qs.set('search', state.search);
    const [res, cliRes, revRes, setRes] = await Promise.all([
      api.get(`/api/admin/projects?${qs}`),
      api.get('/api/admin/clients').catch(() => ({ items: [] })),
      api.get('/api/admin/testimonials').catch(() => ({ items: [] })),
      api.get('/api/admin/settings').catch(() => ({ categories: [] }))
    ]);
    state.items = res.items;
    state.industries = res.industries;
    state.clients = cliRes.items || [];
    state.reviews = revRes.items || [];
    state.categories = (setRes.categories || []).map((c) => c.label);
    paint();
  }

  function paint() {
    const el = state.root;
    if (!el) return;
    const pg = ui.paginate(state.items, state.page, state.pageSize);
    state.page = pg.page;
    const allPageSelected = pg.slice.length > 0 && pg.slice.every((p) => state.selected.has(p.id));
    const selCount = state.selected.size;

    el.innerHTML = `
      <div class="adm-toolbar">
        <div class="adm-search">
          <ion-icon name="search-outline"></ion-icon>
          <input type="search" class="adm-input" placeholder="Search projects, client, stack..." value="${ui.esc(state.search)}" data-proj-search>
        </div>
        <div style="margin-left:auto;display:flex;gap:8px;">
          <button type="button" class="adm-btn adm-btn-sm ${state.viewMode === 'table' ? 'adm-btn-primary' : ''}" data-view="table"><ion-icon name="list-outline"></ion-icon>List</button>
          <button type="button" class="adm-btn adm-btn-sm ${state.viewMode === 'grid' ? 'adm-btn-primary' : ''}" data-view="grid"><ion-icon name="grid-outline"></ion-icon>Grid</button>
          <button type="button" class="adm-btn adm-btn-primary" data-new-project><ion-icon name="add-outline"></ion-icon>New Case Study</button>
        </div>
      </div>

      <div class="adm-pills">
        ${['All', ...state.industries].map((ind) => `
          <button type="button" class="adm-pill ${state.filterIndustry === ind ? 'active' : ''}" data-ind="${ui.esc(ind)}">${ui.esc(ind)}</button>
        `).join('')}
      </div>

      ${selCount > 0 ? `
        <div class="adm-bulk-bar">
          <span class="adm-bulk-count">${selCount} selected</span>
          <button type="button" class="adm-btn adm-btn-sm" data-bulk-proj="publish">Publish</button>
          <button type="button" class="adm-btn adm-btn-sm" data-bulk-proj="draft">Set Draft</button>
          <button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-bulk-proj="delete">Delete</button>
          <button type="button" class="adm-btn adm-btn-sm" style="margin-left:auto;" data-bulk-clear>Clear</button>
        </div>
      ` : ''}

      ${!state.items.length ? `<div class="adm-empty">No case studies match this filter.</div>` : (
        state.viewMode === 'table' ? `
          <div class="adm-table-wrap">
            <table class="adm-table">
              <thead>
                <tr>
                  <th style="width:36px;"><input type="checkbox" class="adm-check" data-sel-all ${allPageSelected ? 'checked' : ''} aria-label="Select all on page"></th>
                  <th style="width:42px;">#</th>
                  <th>Project</th>
                  <th>Industry</th>
                  <th>Status</th>
                  <th>Visibility</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody data-proj-tbody>
                ${pg.slice.map((p, i) => {
                  const idx = (pg.page - 1) * pg.pageSize + i;
                  const checked = state.selected.has(p.id);
                  return `
                  <tr draggable="true" data-id="${p.id}" class="${checked ? 'selected' : ''}">
                    <td><input type="checkbox" class="adm-check" data-sel-id="${p.id}" ${checked ? 'checked' : ''} aria-label="Select ${ui.esc(p.title)}"></td>
                    <td class="adm-faint" style="cursor:grab;" title="Drag to reorder">☰ ${idx + 1}</td>
                    <td>
                      <div style="display:flex;align-items:center;gap:12px;">
                        <img src="${ui.esc(p.image || './assets/images/damicore-cover.jpg')}" alt="" class="adm-thumb" loading="lazy">
                        <div style="min-width:0;">
                          <div style="font-weight:500;">${ui.esc(p.title)}</div>
                          <div class="adm-faint adm-mono">${ui.esc(p.slug)} · ${p.gallery.length} image(s)</div>
                        </div>
                      </div>
                    </td>
                    <td><span class="adm-badge">${ui.esc(p.industry || p.category)}</span></td>
                    <td><span class="adm-badge ${p.status === 'Delivered' || p.status === 'Live' ? 'green' : 'gold'}">${ui.esc(p.status)}</span></td>
                    <td>
                      <button type="button" class="adm-badge ${p.isPublished ? 'blue' : ''}" data-toggle-pub="${p.id}" title="Toggle visibility">
                        ${p.isPublished ? 'Published' : 'Draft'}
                      </button>
                    </td>
                    <td>
                      <div class="adm-row-actions">
                        <button type="button" class="adm-btn adm-btn-icon sm" data-move="up" data-idx="${idx}" title="Move up" ${idx === 0 ? 'disabled' : ''}><ion-icon name="arrow-up-outline"></ion-icon></button>
                        <button type="button" class="adm-btn adm-btn-icon sm" data-move="down" data-idx="${idx}" title="Move down" ${idx === state.items.length - 1 ? 'disabled' : ''}><ion-icon name="arrow-down-outline"></ion-icon></button>
                        <a href="./#/projects/${encodeURIComponent(p.slug)}" target="_blank" class="adm-btn adm-btn-icon sm" title="Preview live"><ion-icon name="open-outline"></ion-icon></a>
                        <button type="button" class="adm-btn adm-btn-icon sm" data-get-rev-link="${p.id}" data-get-rev-title="${ui.esc(p.client || p.title)}" title="Get client review link"><ion-icon name="star-outline"></ion-icon></button>
                        <button type="button" class="adm-btn adm-btn-sm" data-edit="${p.id}">Edit</button>
                        <button type="button" class="adm-btn adm-btn-icon sm" data-dup="${p.id}" title="Duplicate"><ion-icon name="copy-outline"></ion-icon></button>
                        <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del="${p.id}" title="Delete"><ion-icon name="trash-outline"></ion-icon></button>
                      </div>
                    </td>
                  </tr>
                `; }).join('')}
              </tbody>
            </table>
          </div>
          ${ui.paginationHtml(pg, 'projpg')}
        ` : `
          <div class="adm-grid-3">
            ${pg.slice.map((p) => `
              <div class="adm-panel" style="padding:0;overflow:hidden;">
                <img src="${ui.esc(p.image || './assets/images/damicore-cover.jpg')}" alt="" style="width:100%;height:170px;object-fit:cover;background:#000;">
                <div style="padding:14px;">
                  <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px;">
                    <span class="adm-badge">${ui.esc(p.industry || p.category)}</span>
                    <span class="adm-badge ${p.isPublished ? 'blue' : ''}">${p.isPublished ? 'Published' : 'Draft'}</span>
                  </div>
                  <h3 style="font-size:15px;font-weight:500;margin-bottom:4px;">${ui.esc(p.title)}</h3>
                  <p class="adm-muted" style="font-size:12.5px;margin-bottom:12px;">${ui.esc(p.subtitle)}</p>
                  <div style="display:flex;gap:6px;">
                    <button type="button" class="adm-btn adm-btn-sm adm-btn-primary" style="flex:1;" data-edit="${p.id}">Edit</button>
                    <a href="./#/projects/${encodeURIComponent(p.slug)}" target="_blank" class="adm-btn adm-btn-sm"><ion-icon name="open-outline"></ion-icon></a>
                    <button type="button" class="adm-btn adm-btn-sm" data-get-rev-link="${p.id}" data-get-rev-title="${ui.esc(p.client || p.title)}" title="Get client review link"><ion-icon name="star-outline"></ion-icon></button>
                    <button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-del="${p.id}"><ion-icon name="trash-outline"></ion-icon></button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
          ${ui.paginationHtml(pg, 'projpg')}
        `
      )}
    `;

    ui.bindPagination(el, 'projpg', (p) => { state.page = p; paint(); }, (sz) => { state.pageSize = sz; state.page = 1; paint(); });
    el.querySelector('[data-sel-all]')?.addEventListener('change', (e) => {
      pg.slice.forEach((p) => { if (e.target.checked) state.selected.add(p.id); else state.selected.delete(p.id); });
      paint();
    });
    el.querySelectorAll('[data-sel-id]').forEach((cb) => cb.addEventListener('change', () => {
      const id = Number(cb.dataset.selId);
      if (cb.checked) state.selected.add(id); else state.selected.delete(id);
      paint();
    }));
    el.querySelector('[data-bulk-clear]')?.addEventListener('click', () => { state.selected.clear(); paint(); });
    el.querySelectorAll('[data-bulk-proj]').forEach((b) => b.addEventListener('click', async () => {
      const ids = [...state.selected];
      const act = b.dataset.bulkProj;
      if (!ids.length) return;
      if (act === 'delete') {
        const ok = await ui.confirmModal({ title: 'Delete Selected Projects', message: `Delete ${ids.length} selected case study(ies)?` });
        if (!ok) return;
      }
      try {
        if (act === 'delete') await Promise.all(ids.map((id) => api.del(`/api/admin/projects/${id}`)));
        else await Promise.all(ids.map((id) => api.patch(`/api/admin/projects/${id}/publish`, { isPublished: act === 'publish' })));
        state.selected.clear();
        ui.toast(`Updated ${ids.length} project(s).`, 'success');
        load();
      } catch (err) { ui.toast(err.message, 'error'); }
    }));

    el.querySelector('[data-proj-search]')?.addEventListener('input', ui.debounce((e) => {
      state.search = e.target.value;
      load();
    }, 240));
    el.querySelectorAll('[data-ind]').forEach((b) => b.addEventListener('click', () => { state.filterIndustry = b.dataset.ind; load(); }));
    el.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => { state.viewMode = b.dataset.view; paint(); }));
    el.querySelector('[data-new-project]')?.addEventListener('click', () => openEditor(null));
    el.querySelectorAll('[data-get-rev-link]').forEach((b) => b.addEventListener('click', () => openReviewLinkModal(Number(b.dataset.getRevLink), b.dataset.getRevTitle)));
    el.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => {
      const p = state.items.find((x) => x.id === Number(b.dataset.edit));
      if (p) openEditor(p);
    }));
    el.querySelectorAll('[data-toggle-pub]').forEach((b) => b.addEventListener('click', async () => {
      try {
        await api.patch(`/api/admin/projects/${b.dataset.togglePub}/publish`);
        ui.toast('Visibility updated.', 'success');
        load();
      } catch (err) { ui.toast(err.message, 'error'); }
    }));
    el.querySelectorAll('[data-dup]').forEach((b) => b.addEventListener('click', async () => {
      try {
        await api.post(`/api/admin/projects/${b.dataset.dup}/duplicate`);
        ui.toast('Case study duplicated as draft.', 'success');
        load();
      } catch (err) { ui.toast(err.message, 'error'); }
    }));
    el.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
      const p = state.items.find((x) => x.id === Number(b.dataset.del));
      const ok = await ui.confirmModal({
        title: 'Delete Case Study',
        message: `Permanently delete "${p?.title}"? Uploaded files are kept safe on disk.`
      });
      if (!ok) return;
      try {
        await api.del(`/api/admin/projects/${b.dataset.del}`);
        ui.toast('Case study deleted.', 'success');
        load();
      } catch (err) { ui.toast(err.message, 'error'); }
    }));

    // Reorder via arrows
    el.querySelectorAll('[data-move]').forEach((b) => b.addEventListener('click', async () => {
      const idx = Number(b.dataset.idx);
      const target = b.dataset.move === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= state.items.length) return;
      const arr = [...state.items];
      const [moved] = arr.splice(idx, 1);
      arr.splice(target, 0, moved);
      await saveOrder(arr.map((x) => x.id));
    }));

    // Drag-and-drop table reorder
    const tbody = el.querySelector('[data-proj-tbody]');
    if (tbody && state.filterIndustry === 'All' && !state.search) {
      let dragId = null;
      tbody.querySelectorAll('tr').forEach((tr) => {
        tr.addEventListener('dragstart', () => { dragId = Number(tr.dataset.id); tr.classList.add('dragging'); });
        tr.addEventListener('dragend', () => { tr.classList.remove('dragging'); tbody.querySelectorAll('.drag-over').forEach((x) => x.classList.remove('drag-over')); });
        tr.addEventListener('dragover', (e) => { e.preventDefault(); tr.classList.add('drag-over'); });
        tr.addEventListener('dragleave', () => tr.classList.remove('drag-over'));
        tr.addEventListener('drop', async (e) => {
          e.preventDefault();
          tr.classList.remove('drag-over');
          const dropId = Number(tr.dataset.id);
          if (!dragId || dragId === dropId) return;
          const ids = state.items.map((x) => x.id);
          const from = ids.indexOf(dragId);
          const to = ids.indexOf(dropId);
          ids.splice(from, 1);
          ids.splice(to, 0, dragId);
          await saveOrder(ids);
        });
      });
    }
  }

  async function saveOrder(ids) {
    try {
      await api.patch('/api/admin/projects/reorder', { ids });
      ui.toast('Order saved.', 'success');
      load();
    } catch (err) { ui.toast(err.message, 'error'); }
  }

  async function openReviewLinkModal(projectId, title) {
    try {
      const res = await api.post(`/api/admin/projects/${projectId}/review-link`, {});
      const fullUrl = `${window.location.origin}${res.path}`;
      navigator.clipboard?.writeText(fullUrl).catch(() => {});
      const { el } = ui.openDrawer({
        title: `Review Link — ${title}`,
        width: 520,
        bodyHtml: `
          <p class="adm-muted" style="font-size:13.5px;margin-bottom:14px;">
            Share this private single-use link with the client. Once they submit a review, this link locks automatically so only 1 review is allowed.
          </p>
          <div class="adm-field">
            <label>Unique Client Code</label>
            <div><span class="adm-badge gold adm-mono" style="font-size:13px;padding:5px 10px;">${ui.esc(res.code)}</span></div>
          </div>
          <div class="adm-field">
            <label>Shareable Review URL</label>
            <input class="adm-input adm-mono" readonly value="${ui.esc(fullUrl)}" data-rev-url-inp>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
            <button type="button" class="adm-btn adm-btn-primary" data-copy-rev-url><ion-icon name="copy-outline"></ion-icon>Copy Link</button>
            <a href="${ui.esc(fullUrl)}" target="_blank" rel="noopener" class="adm-btn"><ion-icon name="open-outline"></ion-icon>Open Review Page</a>
          </div>
        `,
        footHtml: `<button type="button" class="adm-btn" data-close>Done</button>`
      });
      el.querySelector('[data-copy-rev-url]')?.addEventListener('click', () => {
        navigator.clipboard?.writeText(fullUrl);
        ui.toast('Review link copied!', 'success');
      });
      el.querySelector('[data-rev-url-inp]')?.addEventListener('click', (e) => e.target.select());
    } catch (err) {
      ui.toast(err.message, 'error');
    }
  }

  function openEditor(existing) {
    const isNew = !existing;
    const draft = JSON.parse(JSON.stringify(existing || emptyProject()));
    let activeTab = 'basics';
    const currentLinkedReview = existing
      ? state.reviews.find((r) => r.caseStudyUrl === `#/projects/${existing.slug}`)
      : null;
    let selectedReviewId = currentLinkedReview ? String(currentLinkedReview.id) : '';
    const clientOptions = state.clients.map((c) => c.company || c.name).filter(Boolean);
    const isCustomClient = Boolean(draft.client && !clientOptions.some((n) => n.toLowerCase() === draft.client.toLowerCase()));

    const initialSnapshot = JSON.stringify({ draft, selectedReviewId });
    const { el, close } = ui.openDrawer({
      title: isNew ? 'New Case Study' : `Edit — ${existing.client || existing.title}`,
      width: 820,
      isDirty: () => JSON.stringify({ draft, selectedReviewId }) !== initialSnapshot,
      bodyHtml: `<div data-editor-mount></div>`,
      footHtml: `
        ${!isNew ? `<button type="button" class="adm-btn" style="margin-right:auto;" data-drawer-rev-link><ion-icon name="star-outline"></ion-icon>Review Link</button>` : ''}
        <button type="button" class="adm-btn" data-close>Cancel</button>
        <button type="button" class="adm-btn adm-btn-primary" data-save-proj>Save Case Study</button>
      `
    });

    const mount = el.querySelector('[data-editor-mount]');

    function renderTab() {
      mount.innerHTML = `
        <div class="adm-tabs">
          <button type="button" class="adm-tab ${activeTab === 'basics' ? 'active' : ''}" data-tab="basics">1. Basics</button>
          <button type="button" class="adm-tab ${activeTab === 'branding' ? 'active' : ''}" data-tab="branding">2. Links &amp; Logo</button>
          <button type="button" class="adm-tab ${activeTab === 'story' ? 'active' : ''}" data-tab="story">3. Story &amp; Stack</button>
          <button type="button" class="adm-tab ${activeTab === 'media' ? 'active' : ''}" data-tab="media">4. Media &amp; Gallery (${draft.gallery.length})</button>
        </div>

        <div style="display:${activeTab === 'basics' ? 'block' : 'none'}">
          <div class="adm-field"><label>Title *</label><input class="adm-input" data-f="title" value="${ui.esc(draft.title)}" placeholder="Project Name — Tagline"></div>
          <div class="adm-form-row">
            <div class="adm-field"><label>Slug *</label><input class="adm-input adm-mono" data-f="slug" value="${ui.esc(draft.slug)}" placeholder="project-slug"></div>
            <div class="adm-field">
              <label>Client</label>
              <select class="adm-select" data-client-dd>
                <option value="">Select a client...</option>
                ${state.clients.map((c) => {
                  const val = c.company || c.name;
                  const sel = !isCustomClient && draft.client && draft.client.toLowerCase() === val.toLowerCase();
                  return `<option value="${ui.esc(val)}" ${sel ? 'selected' : ''}>${ui.esc(val)}${c.reviewCode ? ` (${ui.esc(c.reviewCode)})` : ''}</option>`;
                }).join('')}
                <option value="__custom__" ${isCustomClient ? 'selected' : ''}>Custom / Other...</option>
              </select>
              <input class="adm-input" style="margin-top:6px;display:${isCustomClient ? 'block' : 'none'};" data-client-custom value="${ui.esc(draft.client)}" placeholder="Enter client name">
            </div>
          </div>
          <div class="adm-field">
            <label>Linked Client Review</label>
            <select class="adm-select" data-link-review>
              <option value="">None</option>
              ${state.reviews.map((r) => `
                <option value="${r.id}" ${selectedReviewId === String(r.id) ? 'selected' : ''}>
                  ${ui.esc(r.name)}${r.role ? ` — ${ui.esc(r.role)}` : ''}${r.clientCode ? ` [${ui.esc(r.clientCode)}]` : ''}
                </option>
              `).join('')}
            </select>
          </div>
          <div class="adm-form-row-3">
            <div class="adm-field">
              <label>Industry</label>
              <input class="adm-input" list="adm-ind-list" data-f="industry" value="${ui.esc(draft.industry)}" placeholder="e.g. FinTech">
              <datalist id="adm-ind-list">${state.industries.map((i) => `<option value="${ui.esc(i)}">`).join('')}</datalist>
            </div>
            <div class="adm-field">
              <label>Category</label>
              <select class="adm-select" data-f="category">
                ${[...new Set([draft.category, ...state.categories].filter(Boolean))].map((cat) => `<option value="${ui.esc(cat)}" ${draft.category === cat ? 'selected' : ''}>${ui.esc(cat)}</option>`).join('')}
              </select>
            </div>
            <div class="adm-field"><label>Year</label><input class="adm-input" data-f="year" value="${ui.esc(draft.year)}"></div>
          </div>
          <div class="adm-form-row">
            <div class="adm-field"><label>Card Subtitle</label><input class="adm-input" data-f="subtitle" value="${ui.esc(draft.subtitle)}" placeholder="Upcoming Suspense · Animated 3D Site"></div>
            <div class="adm-field"><label>Status</label><input class="adm-input" data-f="status" value="${ui.esc(draft.status)}" placeholder="Delivered / Live / Public Beta"></div>
          </div>
          <div class="adm-form-row">
            <div class="adm-field"><label>Role</label><input class="adm-input" data-f="role" value="${ui.esc(draft.role)}"></div>
            <div class="adm-field"><label>Duration / Scope</label><input class="adm-input" data-f="duration" value="${ui.esc(draft.duration)}"></div>
          </div>
          <div style="display:flex;gap:20px;flex-wrap:wrap;margin-top:8px;">
            <label class="adm-switch-row"><input type="checkbox" data-cb="isPublished" ${draft.isPublished ? 'checked' : ''}><span>Published on live site</span></label>
            <label class="adm-switch-row"><input type="checkbox" data-cb="isPublicLive" ${draft.isPublicLive ? 'checked' : ''}><span>Show public live badge</span></label>
            ${isNew ? `<label class="adm-switch-row"><input type="checkbox" data-cb="prepend" ${draft.prepend ? 'checked' : ''}><span>Place first in list</span></label>` : ''}
          </div>
        </div>

        <div style="display:${activeTab === 'branding' ? 'block' : 'none'}">
          <div class="adm-form-row">
            <div class="adm-field"><label>Live URL</label><input class="adm-input" data-f="liveUrl" value="${ui.esc(draft.liveUrl)}" placeholder="https://..."></div>
            <div class="adm-field"><label>Live Button Label</label><input class="adm-input" data-f="liveLabel" value="${ui.esc(draft.liveLabel)}" placeholder="Visit website"></div>
          </div>
          <div class="adm-form-row">
            <div class="adm-field"><label>Secondary URL (e.g. Play Store)</label><input class="adm-input" data-f="secondaryLiveUrl" value="${ui.esc(draft.secondaryLiveUrl)}"></div>
            <div class="adm-field"><label>Secondary Label</label><input class="adm-input" data-f="secondaryLiveLabel" value="${ui.esc(draft.secondaryLiveLabel)}"></div>
          </div>
          <div class="adm-form-row-3">
            <div class="adm-field">
              <label>Gallery Layout</label>
              <select class="adm-select" data-f="galleryLayout">
                <option value="web" ${draft.galleryLayout === 'web' ? 'selected' : ''}>Web (Landscape)</option>
                <option value="mobile" ${draft.galleryLayout === 'mobile' ? 'selected' : ''}>Mobile (Portrait)</option>
              </select>
            </div>
            <div class="adm-field">
              <label>Logo Box Style</label>
              <select class="adm-select" data-f="logoStyle">
                <option value="wordmark-dark" ${draft.logoStyle === 'wordmark-dark' ? 'selected' : ''}>Wordmark Dark (#000)</option>
                <option value="wordmark-light" ${draft.logoStyle === 'wordmark-light' ? 'selected' : ''}>Wordmark Light</option>
                <option value="mark-light" ${draft.logoStyle === 'mark-light' ? 'selected' : ''}>Mark Light</option>
                <option value="app-icon" ${draft.logoStyle === 'app-icon' ? 'selected' : ''}>App Icon Square</option>
              </select>
            </div>
            <div class="adm-field"><label>Logo Caption (optional)</label><input class="adm-input" data-f="logoName" value="${ui.esc(draft.logoName)}"></div>
          </div>
          <div class="adm-field">
            <label>Brand Logo</label>
            <div style="display:flex;gap:10px;align-items:center;margin-bottom:10px;flex-wrap:wrap;">
              <label class="adm-btn adm-btn-sm adm-btn-primary" style="cursor:pointer;">
                <ion-icon name="cloud-upload-outline"></ion-icon>Upload Logo
                <input type="file" accept="image/png,image/jpeg,image/webp" data-upload-logo hidden>
              </label>
              <button type="button" class="adm-btn adm-btn-sm" data-pick-logo><ion-icon name="images-outline"></ion-icon>Choose from Gallery</button>
              ${draft.logo ? `<button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-clear-logo>Remove Logo</button>` : ''}
            </div>
            <div class="adm-field" style="max-width:340px;"><label>Logo Alt Text</label><input class="adm-input" data-f="logoAlt" value="${ui.esc(draft.logoAlt)}" placeholder="e.g. Brand logo"></div>
          </div>
          ${draft.logo ? `
            <div class="adm-form-row">
              <div>
                <p class="adm-faint" style="font-size:11px;margin-bottom:4px;">DARK PREVIEW</p>
                <div class="adm-logo-preview dark"><img src="${ui.esc(draft.logo)}" alt=""></div>
              </div>
              <div>
                <p class="adm-faint" style="font-size:11px;margin-bottom:4px;">LIGHT PREVIEW</p>
                <div class="adm-logo-preview light"><img src="${ui.esc(draft.logo)}" alt=""></div>
              </div>
            </div>
          ` : `<div class="adm-empty" style="padding:20px;">No logo uploaded yet.</div>`}
        </div>

        <div style="display:${activeTab === 'story' ? 'block' : 'none'}">
          <div class="adm-field"><label>Summary</label><textarea class="adm-textarea" data-f="summary">${ui.esc(draft.summary)}</textarea></div>
          <div class="adm-field"><label>Challenge</label><textarea class="adm-textarea" data-f="challenge">${ui.esc(draft.challenge)}</textarea></div>
          <div class="adm-field"><label>Approach</label><textarea class="adm-textarea" data-f="approach">${ui.esc(draft.approach)}</textarea></div>

          <div style="display:flex;justify-content:space-between;align-items:center;margin:18px 0 8px;">
            <label style="font-size:11.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:var(--adm-muted);">Highlights</label>
            <button type="button" class="adm-btn adm-btn-sm" data-add-hl><ion-icon name="add-outline"></ion-icon>Add Highlight</button>
          </div>
          ${draft.highlights.map((h, i) => `
            <div class="adm-repeater-item">
              <div style="display:flex;gap:8px;margin-bottom:6px;">
                <input class="adm-input" placeholder="Highlight title" data-hl-title="${i}" value="${ui.esc(h.title || '')}">
                <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-hl="${i}"><ion-icon name="trash-outline"></ion-icon></button>
              </div>
              <textarea class="adm-textarea" style="min-height:60px;" placeholder="Description" data-hl-text="${i}">${ui.esc(h.text || '')}</textarea>
            </div>
          `).join('')}

          <div style="display:flex;justify-content:space-between;align-items:center;margin:18px 0 8px;">
            <label style="font-size:11.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:var(--adm-muted);">Results / Key Facts</label>
            <button type="button" class="adm-btn adm-btn-sm" data-add-res><ion-icon name="add-outline"></ion-icon>Add Result</button>
          </div>
          ${draft.results.map((r, i) => `
            <div class="adm-repeater-item" style="display:flex;gap:8px;align-items:center;">
              <input class="adm-input" placeholder="Metric (e.g. Delivered)" data-res-m="${i}" value="${ui.esc(r.metric || '')}">
              <input class="adm-input" placeholder="Label" data-res-l="${i}" value="${ui.esc(r.label || '')}">
              <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-res="${i}"><ion-icon name="trash-outline"></ion-icon></button>
            </div>
          `).join('')}

          <div class="adm-field" style="margin-top:16px;">
            <label>Tech Stack (comma separated)</label>
            <input class="adm-input" data-stack-input value="${ui.esc(draft.stack.join(', '))}" placeholder="Blender, Three.js, GSAP, WebGL">
          </div>
        </div>

        <div style="display:${activeTab === 'media' ? 'block' : 'none'}">
          <div class="adm-field">
            <label>Cover Image</label>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px;">
              <label class="adm-btn adm-btn-sm adm-btn-primary" style="cursor:pointer;">
                <ion-icon name="cloud-upload-outline"></ion-icon>Upload Cover
                <input type="file" accept="image/png,image/jpeg,image/webp" data-upload-cover hidden>
              </label>
              <button type="button" class="adm-btn adm-btn-sm" data-pick-cover><ion-icon name="images-outline"></ion-icon>Choose from Gallery</button>
              ${draft.image ? `<button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-clear-cover>Remove</button>` : ''}
            </div>
            ${draft.image
              ? `<img src="${ui.esc(draft.image)}" alt="Cover preview" style="width:100%;max-height:240px;object-fit:cover;border:1px solid var(--adm-border);background:#000;">`
              : `<div class="adm-empty" style="padding:28px;">No cover image selected yet.</div>`}
          </div>

          <div class="adm-field" style="margin-top:18px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <label style="margin:0;">Gallery Screenshots (${draft.gallery.length})</label>
              <button type="button" class="adm-btn adm-btn-sm" data-pick-gallery><ion-icon name="images-outline"></ion-icon>Pick from Gallery</button>
            </div>
            <label class="adm-dropzone" style="display:block;">
              <ion-icon name="images-outline" style="font-size:24px;margin-bottom:4px;"></ion-icon>
              <div>Click to upload multiple gallery images (JPG, PNG, WebP · max 5 MB each)</div>
              <input type="file" multiple accept="image/png,image/jpeg,image/webp" data-upload-gallery hidden>
            </label>
            <div class="adm-gallery-grid">
              ${draft.gallery.map((url, i) => `
                <div class="adm-gallery-item">
                  <img src="${ui.esc(url)}" alt="">
                  <div class="adm-gallery-item-bar">
                    <span class="adm-faint">#${i + 1}</span>
                    <div style="display:flex;gap:2px;">
                      <button type="button" class="adm-btn adm-btn-icon sm" data-gal-move="up" data-i="${i}" ${i === 0 ? 'disabled' : ''} title="Left"><ion-icon name="chevron-back-outline"></ion-icon></button>
                      <button type="button" class="adm-btn adm-btn-icon sm" data-gal-move="down" data-i="${i}" ${i === draft.gallery.length - 1 ? 'disabled' : ''} title="Right"><ion-icon name="chevron-forward-outline"></ion-icon></button>
                      <button type="button" class="adm-btn adm-btn-icon sm" data-set-cover="${i}" title="Set as cover"><ion-icon name="image-outline"></ion-icon></button>
                      <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-gal="${i}" title="Remove"><ion-icon name="close-outline"></ion-icon></button>
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;

      // Bind tab switching
      mount.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { activeTab = b.dataset.tab; renderTab(); }));
      // Bind inputs
      mount.querySelectorAll('[data-f]').forEach((inp) => {
        inp.addEventListener('input', () => {
          draft[inp.dataset.f] = inp.value;
          if (isNew && inp.dataset.f === 'title' && !draft._slugTouched) {
            draft.slug = ui.slugify(inp.value);
            const slugEl = mount.querySelector('[data-f="slug"]');
            if (slugEl) slugEl.value = draft.slug;
          }
          if (inp.dataset.f === 'slug') draft._slugTouched = true;
        });
      });
      mount.querySelectorAll('[data-cb]').forEach((cb) => cb.addEventListener('change', () => { draft[cb.dataset.cb] = cb.checked; }));
      const cliDd = mount.querySelector('[data-client-dd]');
      const cliCustom = mount.querySelector('[data-client-custom]');
      cliDd?.addEventListener('change', () => {
        if (cliDd.value === '__custom__') {
          if (cliCustom) { cliCustom.style.display = 'block'; cliCustom.focus(); }
          draft.client = cliCustom?.value.trim() || '';
        } else {
          if (cliCustom) cliCustom.style.display = 'none';
          draft.client = cliDd.value;
        }
      });
      cliCustom?.addEventListener('input', () => { draft.client = cliCustom.value; });
      mount.querySelector('[data-link-review]')?.addEventListener('change', (e) => { selectedReviewId = e.target.value; });
      mount.querySelector('[data-stack-input]')?.addEventListener('input', (e) => {
        draft.stack = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
      });

      // Highlights repeater
      mount.querySelector('[data-add-hl]')?.addEventListener('click', () => { draft.highlights.push({ title: '', text: '' }); renderTab(); });
      mount.querySelectorAll('[data-hl-title]').forEach((inp) => inp.addEventListener('input', () => { draft.highlights[inp.dataset.hlTitle].title = inp.value; }));
      mount.querySelectorAll('[data-hl-text]').forEach((inp) => inp.addEventListener('input', () => { draft.highlights[inp.dataset.hlText].text = inp.value; }));
      mount.querySelectorAll('[data-del-hl]').forEach((b) => b.addEventListener('click', () => { draft.highlights.splice(Number(b.dataset.delHl), 1); renderTab(); }));

      // Results repeater
      mount.querySelector('[data-add-res]')?.addEventListener('click', () => { draft.results.push({ metric: '', label: '' }); renderTab(); });
      mount.querySelectorAll('[data-res-m]').forEach((inp) => inp.addEventListener('input', () => { draft.results[inp.dataset.resM].metric = inp.value; }));
      mount.querySelectorAll('[data-res-l]').forEach((inp) => inp.addEventListener('input', () => { draft.results[inp.dataset.resL].label = inp.value; }));
      mount.querySelectorAll('[data-del-res]').forEach((b) => b.addEventListener('click', () => { draft.results.splice(Number(b.dataset.delRes), 1); renderTab(); }));

      // Uploads
      mount.querySelector('[data-upload-cover]')?.addEventListener('change', async (e) => {
        if (!e.target.files.length) return;
        try {
          const res = await api.uploadFiles(e.target.files);
          draft.image = res.files[0].url;
          ui.toast('Cover uploaded.', 'success');
          renderTab();
        } catch (err) { ui.toast(err.message, 'error'); }
      });
      mount.querySelector('[data-upload-logo]')?.addEventListener('change', async (e) => {
        if (!e.target.files.length) return;
        try {
          const res = await api.uploadFiles(e.target.files);
          draft.logo = res.files[0].url;
          ui.toast('Logo uploaded.', 'success');
          renderTab();
        } catch (err) { ui.toast(err.message, 'error'); }
      });
      mount.querySelector('[data-clear-logo]')?.addEventListener('click', () => { draft.logo = ''; renderTab(); });
      mount.querySelector('[data-clear-cover]')?.addEventListener('click', () => { draft.image = ''; renderTab(); });
      mount.querySelector('[data-pick-logo]')?.addEventListener('click', () => {
        ui.openMediaPicker({ title: 'Select Brand Logo', onSelect: (url) => { draft.logo = url; renderTab(); } });
      });
      mount.querySelector('[data-pick-cover]')?.addEventListener('click', () => {
        ui.openMediaPicker({ title: 'Select Cover Image', onSelect: (url) => { draft.image = url; renderTab(); } });
      });
      mount.querySelector('[data-pick-gallery]')?.addEventListener('click', () => {
        ui.openMediaPicker({ title: 'Add Screenshots from Gallery', multiple: true, onSelect: (urls) => { draft.gallery.push(...urls); renderTab(); } });
      });
      mount.querySelector('[data-upload-gallery]')?.addEventListener('change', async (e) => {
        if (!e.target.files.length) return;
        try {
          const res = await api.uploadFiles(e.target.files);
          draft.gallery.push(...res.files.map((f) => f.url));
          ui.toast(`Uploaded ${res.files.length} image(s).`, 'success');
          renderTab();
        } catch (err) { ui.toast(err.message, 'error'); }
      });
      mount.querySelectorAll('[data-gal-move]').forEach((b) => b.addEventListener('click', () => {
        const i = Number(b.dataset.i);
        const t = b.dataset.galMove === 'up' ? i - 1 : i + 1;
        if (t < 0 || t >= draft.gallery.length) return;
        const [m] = draft.gallery.splice(i, 1);
        draft.gallery.splice(t, 0, m);
        renderTab();
      }));
      mount.querySelectorAll('[data-set-cover]').forEach((b) => b.addEventListener('click', () => {
        draft.image = draft.gallery[Number(b.dataset.setCover)];
        ui.toast('Set as cover image.', 'success');
        renderTab();
      }));
      mount.querySelectorAll('[data-del-gal]').forEach((b) => b.addEventListener('click', () => {
        draft.gallery.splice(Number(b.dataset.delGal), 1);
        renderTab();
      }));
    }

    renderTab();

    el.querySelector('[data-drawer-rev-link]')?.addEventListener('click', () => {
      openReviewLinkModal(existing.id, existing.client || existing.title);
    });

    el.querySelector('[data-save-proj]').addEventListener('click', async () => {
      const btn = el.querySelector('[data-save-proj]');
      btn.disabled = true;
      try {
        const saved = isNew
          ? await api.post('/api/admin/projects', draft)
          : await api.put(`/api/admin/projects/${existing.id}`, draft);
        const savedProj = saved.item;
        // Link/unlink selected review to this case study
        if (selectedReviewId) {
          const rev = state.reviews.find((r) => String(r.id) === selectedReviewId);
          if (rev && rev.caseStudyUrl !== `#/projects/${savedProj.slug}`) {
            await api.put(`/api/admin/testimonials/${rev.id}`, {
              ...rev,
              caseStudyUrl: `#/projects/${savedProj.slug}`,
              caseStudyLabel: `${savedProj.client || savedProj.title} Case Study →`
            });
          }
        } else if (currentLinkedReview) {
          await api.put(`/api/admin/testimonials/${currentLinkedReview.id}`, {
            ...currentLinkedReview,
            caseStudyUrl: '',
            caseStudyLabel: ''
          });
        }
        ui.toast(isNew ? 'Case study created.' : 'Case study saved.', 'success');
        close(true);
        load();
      } catch (err) {
        ui.toast(err.message, 'error');
      } finally {
        btn.disabled = false;
      }
    });
  }

  async function render(container) {
    state.root = container;
    await load();
  }

  return { render, openEditor };
})();
