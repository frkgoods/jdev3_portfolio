'use strict';

window.AdminCompanies = (function () {
  const api = window.AdminAPI;
  const ui = window.AdminUI;

  let state = {
    items: [],
    stats: { total: 0, active: 0, partner: 0, lead: 0, linkedClients: 0 },
    statusFilter: 'all',
    search: '',
    viewMode: localStorage.getItem('adm_companies_view') || 'grid',
    page: 1,
    pageSize: 10,
    selected: new Set(),
    root: null
  };

  async function load() {
    const qs = new URLSearchParams({ status: state.statusFilter, search: state.search });
    const res = await api.get(`/api/admin/companies?${qs}`);
    state.items = res.items || [];
    state.stats = res.stats || state.stats;
    paint();
  }

  function logoBox(c, size = 40) {
    if (c.logo) {
      return `<img src="${ui.esc(c.logo)}" alt="" style="width:${size}px;height:${size}px;object-fit:contain;background:#000;border:1px solid var(--adm-border);padding:4px;border-radius:4px;flex-shrink:0;">`;
    }
    const initials = (c.name || '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    return `<div style="width:${size}px;height:${size}px;background:var(--adm-panel-2);border:1px solid var(--adm-border-strong);border-radius:4px;display:grid;place-items:center;font-weight:700;font-size:${Math.round(size * 0.34)}px;color:var(--adm-muted);flex-shrink:0;">${ui.esc(initials)}</div>`;
  }

  function statusCls(st) {
    if (st === 'active') return 'green';
    if (st === 'partner') return 'gold';
    if (st === 'lead') return 'blue';
    return '';
  }

  function paint() {
    const el = state.root;
    if (!el) return;
    const pg = ui.paginate(state.items, state.page, state.pageSize);
    state.page = pg.page;
    const allSel = pg.slice.length > 0 && pg.slice.every((c) => state.selected.has(c.id));
    const st = state.stats;

    el.innerHTML = `
      <div class="adm-kpi-grid" style="margin-bottom:18px;">
        <div class="adm-kpi">
          <div class="adm-kpi-label">Total Companies</div>
          <div class="adm-kpi-value">${st.total}</div>
          <div class="adm-kpi-sub">Organizations in your CRM</div>
        </div>
        <div class="adm-kpi">
          <div class="adm-kpi-label">Active</div>
          <div class="adm-kpi-value">${st.active}</div>
          <div class="adm-kpi-sub">Current client companies</div>
        </div>
        <div class="adm-kpi">
          <div class="adm-kpi-label">Partners</div>
          <div class="adm-kpi-value">${st.partner}</div>
          <div class="adm-kpi-sub">Repeat agency partners</div>
        </div>
        <div class="adm-kpi">
          <div class="adm-kpi-label">Linked Clients</div>
          <div class="adm-kpi-value">${st.linkedClients}</div>
          <div class="adm-kpi-sub">Contacts attached to companies</div>
        </div>
      </div>

      <div class="adm-toolbar">
        <div class="adm-search">
          <ion-icon name="search-outline"></ion-icon>
          <input type="search" class="adm-input" placeholder="Search company, industry, location..." value="${ui.esc(state.search)}" data-comp-search>
        </div>
        <div style="margin-left:auto;display:flex;gap:8px;">
          <button type="button" class="adm-btn adm-btn-sm ${state.viewMode === 'table' ? 'adm-btn-primary' : ''}" data-cpview="table"><ion-icon name="list-outline"></ion-icon>List</button>
          <button type="button" class="adm-btn adm-btn-sm ${state.viewMode === 'grid' ? 'adm-btn-primary' : ''}" data-cpview="grid"><ion-icon name="grid-outline"></ion-icon>Grid</button>
          <button type="button" class="adm-btn adm-btn-primary" data-new-comp><ion-icon name="add-outline"></ion-icon>Add Company</button>
        </div>
      </div>

      <div class="adm-pills">
        ${['all', 'active', 'partner', 'lead', 'past'].map((s) => `
          <button type="button" class="adm-pill ${state.statusFilter === s ? 'active' : ''}" data-cpst="${s}">${s[0].toUpperCase() + s.slice(1)}</button>
        `).join('')}
      </div>

      ${state.selected.size > 0 ? `
        <div class="adm-bulk-bar">
          <span class="adm-bulk-count">${state.selected.size} selected</span>
          <button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-bulk-comp-del>Delete Selected</button>
          <button type="button" class="adm-btn adm-btn-sm" style="margin-left:auto;" data-bulk-comp-clear>Clear</button>
        </div>
      ` : ''}

      ${!pg.slice.length ? `<div class="adm-empty">No companies match this filter.</div>` : (
        state.viewMode === 'table' ? `
          <div class="adm-table-wrap">
            <table class="adm-table">
              <thead>
                <tr>
                  <th style="width:36px;"><input type="checkbox" class="adm-check" data-comp-all ${allSel ? 'checked' : ''} aria-label="Select all"></th>
                  <th>Company</th>
                  <th>Industry</th>
                  <th>Location</th>
                  <th>Clients</th>
                  <th>Status</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${pg.slice.map((c) => {
                  const checked = state.selected.has(c.id);
                  return `
                    <tr class="${checked ? 'selected' : ''}">
                      <td><input type="checkbox" class="adm-check" data-comp-sel="${c.id}" ${checked ? 'checked' : ''}></td>
                      <td>
                        <div style="display:flex;align-items:center;gap:12px;">
                          ${logoBox(c, 36)}
                          <div>
                            <div style="font-weight:500;">${ui.esc(c.name)}</div>
                            ${c.website ? `<a href="${ui.esc(c.website)}" target="_blank" rel="noopener" class="adm-faint" style="font-size:12px;text-decoration:underline;">${ui.esc(c.website.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a>` : `<div class="adm-faint" style="font-size:12px;">${ui.esc(c.email || '—')}</div>`}
                          </div>
                        </div>
                      </td>
                      <td>${c.industry ? `<span class="adm-badge">${ui.esc(c.industry)}</span>` : '<span class="adm-faint">—</span>'}</td>
                      <td class="adm-muted">${ui.esc(c.location || '—')}</td>
                      <td><span class="adm-badge blue">${c.clientCount} client${c.clientCount === 1 ? '' : 's'}</span></td>
                      <td><span class="adm-badge ${statusCls(c.status)}">${ui.esc(c.status)}</span></td>
                      <td>
                        <div class="adm-row-actions">
                          <button type="button" class="adm-btn adm-btn-sm" data-edit-comp="${c.id}">Edit</button>
                          <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-comp="${c.id}"><ion-icon name="trash-outline"></ion-icon></button>
                        </div>
                      </td>
                    </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        ` : `
          <div class="adm-grid-3">
            ${pg.slice.map((c) => `
              <div class="adm-panel" style="display:flex;flex-direction:column;gap:12px;">
                <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
                  <div style="display:flex;align-items:center;gap:12px;min-width:0;">
                    <input type="checkbox" class="adm-check" data-comp-sel="${c.id}" ${state.selected.has(c.id) ? 'checked' : ''}>
                    ${logoBox(c, 42)}
                    <div style="min-width:0;">
                      <div style="font-weight:500;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ui.esc(c.name)}</div>
                      <div class="adm-faint" style="font-size:12px;">${ui.esc(c.industry || c.location || 'Company')}</div>
                    </div>
                  </div>
                  <span class="adm-badge ${statusCls(c.status)}">${ui.esc(c.status)}</span>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <span class="adm-badge blue">${c.clientCount} client${c.clientCount === 1 ? '' : 's'}</span>
                  ${c.size ? `<span class="adm-badge">${ui.esc(c.size)}</span>` : ''}
                  ${c.location ? `<span class="adm-badge">${ui.esc(c.location)}</span>` : ''}
                </div>
                <div style="display:flex;gap:6px;margin-top:auto;padding-top:10px;border-top:1px solid var(--adm-border);">
                  <button type="button" class="adm-btn adm-btn-sm adm-btn-primary" style="flex:1;" data-edit-comp="${c.id}">Open</button>
                  ${c.website ? `<a href="${ui.esc(c.website)}" target="_blank" rel="noopener" class="adm-btn adm-btn-sm"><ion-icon name="open-outline"></ion-icon></a>` : ''}
                  <button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-del-comp="${c.id}"><ion-icon name="trash-outline"></ion-icon></button>
                </div>
              </div>
            `).join('')}
          </div>
        `
      )}
      ${ui.paginationHtml(pg, 'comppg')}
    `;

    ui.bindPagination(el, 'comppg', (p) => { state.page = p; paint(); }, (sz) => { state.pageSize = sz; state.page = 1; paint(); });
    el.querySelector('[data-comp-search]')?.addEventListener('input', ui.debounce((e) => { state.search = e.target.value; state.page = 1; load(); }, 200));
    el.querySelectorAll('[data-cpview]').forEach((b) => b.addEventListener('click', () => {
      state.viewMode = b.dataset.cpview;
      try { localStorage.setItem('adm_companies_view', state.viewMode); } catch {}
      paint();
    }));
    el.querySelectorAll('[data-cpst]').forEach((b) => b.addEventListener('click', () => { state.statusFilter = b.dataset.cpst; state.page = 1; load(); }));
    el.querySelector('[data-new-comp]')?.addEventListener('click', () => openEditor(null, []));
    el.querySelectorAll('[data-edit-comp]').forEach((b) => b.addEventListener('click', async () => {
      try {
        const res = await api.get(`/api/admin/companies/${b.dataset.editComp}`);
        openEditor(res.item, res.linkedClients || []);
      } catch (err) { ui.toast(err.message, 'error'); }
    }));
    el.querySelectorAll('[data-del-comp]').forEach((b) => b.addEventListener('click', async () => {
      const c = state.items.find((x) => x.id === Number(b.dataset.delComp));
      const ok = await ui.confirmModal({
        title: 'Delete Company',
        message: `Delete "${c?.name}"? Any linked clients will stay safe in Clients (just unlinked).`
      });
      if (!ok) return;
      try { await api.del(`/api/admin/companies/${b.dataset.delComp}`); ui.toast('Company deleted.', 'success'); load(); }
      catch (err) { ui.toast(err.message, 'error'); }
    }));
    el.querySelector('[data-comp-all]')?.addEventListener('change', (e) => {
      pg.slice.forEach((c) => { if (e.target.checked) state.selected.add(c.id); else state.selected.delete(c.id); });
      paint();
    });
    el.querySelectorAll('[data-comp-sel]').forEach((cb) => cb.addEventListener('change', () => {
      const id = Number(cb.dataset.compSel);
      if (cb.checked) state.selected.add(id); else state.selected.delete(id);
      paint();
    }));
    el.querySelector('[data-bulk-comp-clear]')?.addEventListener('click', () => { state.selected.clear(); paint(); });
    el.querySelector('[data-bulk-comp-del]')?.addEventListener('click', async () => {
      const ids = [...state.selected];
      const ok = await ui.confirmModal({ title: 'Delete Selected Companies', message: `Delete ${ids.length} company(ies)? Linked clients will be unlinked safely.` });
      if (!ok) return;
      try { await Promise.all(ids.map((id) => api.del(`/api/admin/companies/${id}`))); state.selected.clear(); ui.toast(`Deleted ${ids.length} company(ies).`, 'success'); load(); }
      catch (err) { ui.toast(err.message, 'error'); }
    });
  }

  function openEditor(existing, linkedClients = []) {
    const isNew = !existing;
    const d = JSON.parse(JSON.stringify(existing || {
      name: '', industry: '', website: '', email: '', phone: '',
      location: '', logo: '', size: '', status: 'active', notes: ''
    }));

    const { el, close } = ui.openDrawer({
      title: isNew ? 'Add Company' : d.name,
      width: 640,
      bodyHtml: `
        <div style="display:flex;gap:14px;align-items:center;padding:12px;margin-bottom:16px;border:1px solid var(--adm-border);background:var(--adm-surface);">
          <div data-comp-logo-prev>${logoBox(d, 58)}</div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            <span class="adm-faint" style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">Company Logo</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <label class="adm-btn adm-btn-sm adm-btn-primary" style="cursor:pointer;">
                <ion-icon name="cloud-upload-outline"></ion-icon>Upload
                <input type="file" accept="image/png,image/jpeg,image/webp" data-up-comp-logo hidden>
              </label>
              <button type="button" class="adm-btn adm-btn-sm" data-pick-comp-logo><ion-icon name="images-outline"></ion-icon>Gallery</button>
              <button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-clr-comp-logo style="display:${d.logo ? 'inline-flex' : 'none'};"><ion-icon name="close-outline"></ion-icon></button>
            </div>
          </div>
        </div>
        <div class="adm-form-row">
          <div class="adm-field"><label>Company Name *</label><input class="adm-input" data-f="name" value="${ui.esc(d.name)}"></div>
          <div class="adm-field"><label>Industry</label><input class="adm-input" data-f="industry" value="${ui.esc(d.industry)}" placeholder="e.g. FinTech, Healthcare"></div>
        </div>
        <div class="adm-form-row">
          <div class="adm-field"><label>Website</label><input class="adm-input" data-f="website" value="${ui.esc(d.website)}" placeholder="https://..."></div>
          <div class="adm-field"><label>Location</label><input class="adm-input" data-f="location" value="${ui.esc(d.location)}" placeholder="City, Country"></div>
        </div>
        <div class="adm-form-row-3">
          <div class="adm-field"><label>Email</label><input class="adm-input" data-f="email" value="${ui.esc(d.email)}"></div>
          <div class="adm-field"><label>Phone</label><input class="adm-input" data-f="phone" value="${ui.esc(d.phone)}"></div>
          <div class="adm-field"><label>Size</label><input class="adm-input" data-f="size" value="${ui.esc(d.size)}" placeholder="e.g. 10–50"></div>
        </div>
        <div class="adm-field">
          <label>Status</label>
          <select class="adm-select" data-f="status" style="max-width:220px;">
            <option value="active" ${d.status === 'active' ? 'selected' : ''}>Active</option>
            <option value="partner" ${d.status === 'partner' ? 'selected' : ''}>Partner</option>
            <option value="lead" ${d.status === 'lead' ? 'selected' : ''}>Lead</option>
            <option value="past" ${d.status === 'past' ? 'selected' : ''}>Past</option>
          </select>
        </div>
        <div class="adm-field"><label>Notes</label><textarea class="adm-textarea" data-f="notes">${ui.esc(d.notes)}</textarea></div>

        ${!isNew ? `
          <div style="margin-top:18px;padding-top:16px;border-top:1px solid var(--adm-border);">
            <h3 class="adm-panel-title" style="margin-bottom:10px;">Linked Clients (${linkedClients.length})</h3>
            ${linkedClients.length ? linkedClients.map((lc) => `
              <div class="adm-list-row">
                <div style="display:flex;align-items:center;gap:10px;">
                  ${lc.avatar
                    ? `<img src="${ui.esc(lc.avatar)}" alt="" style="width:30px;height:30px;border-radius:50%;object-fit:cover;">`
                    : `<div class="adm-user-avatar" style="width:30px;height:30px;font-size:11px;">${ui.esc((lc.name || '?').split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase())}</div>`}
                  <div>
                    <strong>${ui.esc(lc.name)}</strong>
                    <div class="adm-faint" style="font-size:12px;">${ui.esc(lc.email || lc.phone || lc.stage)}</div>
                  </div>
                </div>
                <a href="#clients" class="adm-btn adm-btn-sm" data-close>Open Clients →</a>
              </div>
            `).join('') : `<p class="adm-faint" style="font-size:12.5px;">No clients linked yet. Assign this company when creating or editing a client.</p>`}
          </div>
        ` : ''}
      `,
      footHtml: `
        ${!isNew ? `<button type="button" class="adm-btn adm-btn-danger" style="margin-right:auto;" data-del-comp-drawer>Delete</button>` : ''}
        <button type="button" class="adm-btn" data-close>Cancel</button>
        <button type="button" class="adm-btn adm-btn-primary" data-save-comp>${isNew ? 'Create Company' : 'Save Changes'}</button>
      `
    });

    const syncLogo = (url) => {
      d.logo = url || '';
      const prev = el.querySelector('[data-comp-logo-prev]');
      const clr = el.querySelector('[data-clr-comp-logo]');
      if (prev) prev.innerHTML = logoBox(d, 58);
      if (clr) clr.style.display = d.logo ? 'inline-flex' : 'none';
    };
    el.querySelector('[data-up-comp-logo]')?.addEventListener('change', async (e) => {
      if (!e.target.files.length) return;
      try { const res = await api.uploadFiles(e.target.files); syncLogo(res.files[0].url); ui.toast('Logo uploaded.', 'success'); }
      catch (err) { ui.toast(err.message, 'error'); }
    });
    el.querySelector('[data-pick-comp-logo]')?.addEventListener('click', () => {
      ui.openMediaPicker({ title: 'Select Company Logo', onSelect: (url) => syncLogo(url) });
    });
    el.querySelector('[data-clr-comp-logo]')?.addEventListener('click', () => syncLogo(''));

    el.querySelectorAll('[data-f]').forEach((inp) => inp.addEventListener('input', () => { d[inp.dataset.f] = inp.value; }));
    el.querySelector('[data-save-comp]').addEventListener('click', async () => {
      try {
        if (isNew) await api.post('/api/admin/companies', d);
        else await api.put(`/api/admin/companies/${existing.id}`, d);
        ui.toast(isNew ? 'Company added.' : 'Company updated.', 'success');
        close(); load();
      } catch (err) { ui.toast(err.message, 'error'); }
    });
    el.querySelector('[data-del-comp-drawer]')?.addEventListener('click', async () => {
      const ok = await ui.confirmModal({ title: 'Delete Company', message: `Delete "${d.name}"? Linked clients remain safe.` });
      if (!ok) return;
      try { await api.del(`/api/admin/companies/${existing.id}`); close(); load(); }
      catch (err) { ui.toast(err.message, 'error'); }
    });
  }

  async function render(container) {
    state.root = container;
    await load();
  }

  return { render };
})();
