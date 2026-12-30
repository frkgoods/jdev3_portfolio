'use strict';

window.AdminClients = (function () {
  const api = window.AdminAPI;
  const ui = window.AdminUI;

  let state = {
    viewMode: localStorage.getItem('adm_clients_view') || 'kanban',
    stageFilter: 'all',
    priorityFilter: 'all',
    search: '',
    items: [],
    stages: [],
    projects: [],
    companies: [],
    page: 1,
    pageSize: 10,
    selected: new Set(),
    root: null
  };

  function getStageMeta(key) {
    return state.stages.find((s) => s.key === key) || { key, label: key, color: '#6b7280' };
  }

  async function load() {
    const savedJump = sessionStorage.getItem('adm_client_stage_filter');
    if (savedJump) {
      state.stageFilter = savedJump;
      state.viewMode = 'table';
      sessionStorage.removeItem('adm_client_stage_filter');
    }
    const qs = new URLSearchParams({
      stage: state.viewMode === 'kanban' ? 'all' : state.stageFilter,
      priority: state.priorityFilter,
      search: state.search
    });
    const [cliRes, projRes, compRes] = await Promise.all([
      api.get(`/api/admin/clients?${qs}`),
      api.get('/api/admin/projects'),
      api.get('/api/admin/companies').catch(() => ({ items: [] }))
    ]);
    state.items = cliRes.items;
    state.stages = cliRes.stages;
    state.projects = projRes.items;
    state.companies = compRes.items || [];
    paint();
  }

  function isOverdue(dateStr) {
    if (!dateStr) return false;
    const today = new Date().toISOString().slice(0, 10);
    return dateStr < today;
  }

  function paint() {
    const el = state.root;
    if (!el) return;
    const pg = ui.paginate(state.items, state.page, state.pageSize);
    state.page = pg.page;
    const allPageSelected = pg.slice.length > 0 && pg.slice.every((c) => state.selected.has(c.id));
    const selCount = state.selected.size;

    el.innerHTML = `
      <div class="adm-toolbar">
        <div class="adm-search">
          <ion-icon name="search-outline"></ion-icon>
          <input type="search" class="adm-input" placeholder="Search client, company, project..." value="${ui.esc(state.search)}" data-cli-search>
        </div>
        <select class="adm-select" style="width:auto;" data-cli-prio>
          <option value="all" ${state.priorityFilter === 'all' ? 'selected' : ''}>All Priorities</option>
          <option value="high" ${state.priorityFilter === 'high' ? 'selected' : ''}>High Priority</option>
          <option value="medium" ${state.priorityFilter === 'medium' ? 'selected' : ''}>Medium Priority</option>
          <option value="low" ${state.priorityFilter === 'low' ? 'selected' : ''}>Low Priority</option>
        </select>
        <div style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="adm-btn adm-btn-sm ${state.viewMode === 'kanban' ? 'adm-btn-primary' : ''}" data-cview="kanban"><ion-icon name="albums-outline"></ion-icon>Board</button>
          <button type="button" class="adm-btn adm-btn-sm ${state.viewMode === 'table' ? 'adm-btn-primary' : ''}" data-cview="table"><ion-icon name="list-outline"></ion-icon>Table</button>
          <a href="/api/admin/export/csv/clients" class="adm-btn adm-btn-sm"><ion-icon name="download-outline"></ion-icon>CSV</a>
          <button type="button" class="adm-btn adm-btn-primary" data-new-client><ion-icon name="add-outline"></ion-icon>Add Client</button>
        </div>
      </div>

      ${state.viewMode === 'table' ? `
        <div class="adm-pills">
          <button type="button" class="adm-pill ${state.stageFilter === 'all' ? 'active' : ''}" data-cst="all">All Stages</button>
          ${state.stages.map((st) => `
            <button type="button" class="adm-pill ${state.stageFilter === st.key ? 'active' : ''}" data-cst="${ui.esc(st.key)}">${ui.esc(st.label)}</button>
          `).join('')}
        </div>
        ${selCount > 0 ? `
          <div class="adm-bulk-bar">
            <span class="adm-bulk-count">${selCount} selected</span>
            <select class="adm-select" style="width:auto;height:30px;padding:0 8px;font-size:12px;" data-bulk-stage-sel>
              <option value="">Move to stage...</option>
              ${state.stages.map((st) => `<option value="${ui.esc(st.key)}">${ui.esc(st.label)}</option>`).join('')}
            </select>
            <button type="button" class="adm-btn adm-btn-sm" data-bulk-stage-apply>Apply</button>
            <button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-bulk-cli-del>Delete</button>
            <button type="button" class="adm-btn adm-btn-sm" style="margin-left:auto;" data-bulk-cli-clear>Clear</button>
          </div>
        ` : ''}
        ${!state.items.length ? `<div class="adm-empty">No clients in this filter yet. Add one or convert an inquiry from Submissions.</div>` : `
          <div class="adm-table-wrap">
            <table class="adm-table">
              <thead>
                <tr>
                  <th style="width:36px;"><input type="checkbox" class="adm-check" data-cli-sel-all ${allPageSelected ? 'checked' : ''} aria-label="Select all on page"></th>
                  <th>Client</th>
                  <th>Project</th>
                  <th>Review Code</th>
                  <th>Stage</th>
                  <th>Value</th>
                  <th>Follow-up</th>
                  <th>Priority</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${pg.slice.map((c) => {
                  const checked = state.selected.has(c.id);
                  return `
                  <tr class="${checked ? 'selected' : ''}">
                    <td><input type="checkbox" class="adm-check" data-cli-sel="${c.id}" ${checked ? 'checked' : ''} aria-label="Select ${ui.esc(c.name)}"></td>
                    <td>
                      <div style="display:flex;align-items:center;gap:10px;">
                        ${c.avatar
                          ? `<img src="${ui.esc(c.avatar)}" alt="" style="width:34px;height:34px;border-radius:50%;object-fit:cover;border:1px solid var(--adm-border);flex-shrink:0;">`
                          : `<div class="adm-user-avatar" style="width:34px;height:34px;font-size:12px;">${ui.esc((c.name || '?').split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase())}</div>`}
                        <div>
                          <div style="font-weight:500;">${ui.esc(c.name)}</div>
                          <div class="adm-faint" style="font-size:12px;">${ui.esc(c.company || c.email)}</div>
                        </div>
                      </div>
                    </td>
                    <td class="adm-muted">${ui.esc(c.projectTitle || '—')}</td>
                    <td>
                      ${c.reviewCode
                        ? `<button type="button" class="adm-badge gold adm-mono" data-copy-cli-code="${ui.esc(c.reviewCode)}" title="Click to copy review code">${ui.esc(c.reviewCode)} ⧉</button>`
                        : '<span class="adm-faint">—</span>'}
                    </td>
                    <td>
                      <select class="adm-select" style="width:auto;height:30px;padding:0 8px;font-size:12px;" data-inline-stage="${c.id}">
                        ${state.stages.map((st) => `<option value="${ui.esc(st.key)}" ${c.stage === st.key ? 'selected' : ''}>${ui.esc(st.label)}</option>`).join('')}
                      </select>
                    </td>
                    <td>${ui.formatMoney(c.estimatedValue, c.currency)}</td>
                    <td>
                      ${c.nextFollowupAt ? `<span class="adm-badge ${isOverdue(c.nextFollowupAt) ? 'red' : ''}">${ui.esc(c.nextFollowupAt)}</span>` : '<span class="adm-faint">—</span>'}
                    </td>
                    <td><span class="adm-priority-dot ${ui.esc(c.priority)}"></span> ${ui.esc(c.priority)}</td>
                    <td>
                      <div class="adm-row-actions">
                        <button type="button" class="adm-btn adm-btn-sm" data-open-cli="${c.id}">Open</button>
                        <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-cli="${c.id}"><ion-icon name="trash-outline"></ion-icon></button>
                      </div>
                    </td>
                  </tr>
                `; }).join('')}
              </tbody>
            </table>
          </div>
          ${ui.paginationHtml(pg, 'clipg')}
        `}
      ` : `
        <div class="adm-stage-dock" aria-label="Quick drop stage dock">
          ${state.stages.map((st) => {
            const cnt = state.items.filter((c) => c.stage === st.key).length;
            return `
              <div class="adm-stage-dock-chip" style="--stage-color:${ui.esc(st.color)}" data-stage-drop="${ui.esc(st.key)}" title="Drag any client card here to move to ${ui.esc(st.label)}">
                <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ui.esc(st.label)}</span>
                <strong>${cnt}</strong>
              </div>
            `;
          }).join('')}
        </div>
        <div class="adm-kanban">
          ${state.stages.map((st) => {
            const cols = state.items.filter((c) => c.stage === st.key);
            const sumInr = cols.filter((x) => x.currency === 'INR').reduce((a, b) => a + (b.estimatedValue || 0), 0);
            const sumUsd = cols.filter((x) => x.currency === 'USD').reduce((a, b) => a + (b.estimatedValue || 0), 0);
            const totalLabel = [sumInr ? ui.formatMoney(sumInr, 'INR') : '', sumUsd ? ui.formatMoney(sumUsd, 'USD') : ''].filter(Boolean).join(' · ');
            return `
              <div class="adm-kanban-col" style="--stage-color:${ui.esc(st.color)}" data-stage-drop="${ui.esc(st.key)}">
                <div class="adm-kanban-head">
                  <div>
                    <h3>${ui.esc(st.label)}</h3>
                    ${totalLabel ? `<div class="adm-faint" style="font-size:11px;">${ui.esc(totalLabel)}</div>` : ''}
                  </div>
                  <span class="adm-badge">${cols.length}</span>
                </div>
                <div class="adm-kanban-body">
                  ${cols.map((c) => `
                    <div class="adm-client-card" draggable="true" data-cli-card="${c.id}" data-open-cli="${c.id}">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                        <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                          ${c.avatar
                            ? `<img src="${ui.esc(c.avatar)}" alt="" style="width:26px;height:26px;border-radius:50%;object-fit:cover;border:1px solid var(--adm-border);flex-shrink:0;">`
                            : `<div class="adm-user-avatar" style="width:26px;height:26px;font-size:10px;">${ui.esc((c.name || '?').split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase())}</div>`}
                          <strong style="font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ui.esc(c.company || c.name)}</strong>
                        </div>
                        <span class="adm-priority-dot ${ui.esc(c.priority)}" title="${ui.esc(c.priority)} priority"></span>
                      </div>
                      ${c.company && c.name !== c.company ? `<div class="adm-faint" style="font-size:11.5px;">${ui.esc(c.name)}</div>` : ''}
                      ${c.projectTitle ? `<div class="adm-muted" style="font-size:12px;margin-top:4px;">${ui.esc(c.projectTitle)}</div>` : ''}
                      <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px;">
                        ${c.estimatedValue ? `<span class="adm-badge blue" style="font-size:10.5px;">${ui.formatMoney(c.estimatedValue, c.currency)}</span>` : ''}
                        ${c.nextFollowupAt ? `<span class="adm-badge ${isOverdue(c.nextFollowupAt) ? 'red' : 'gold'}" style="font-size:10.5px;">${ui.esc(c.nextFollowupAt)}</span>` : ''}
                      </div>
                    </div>
                  `).join('')}
                  ${!cols.length ? `<div class="adm-faint" style="font-size:11.5px;text-align:center;margin:auto;padding:14px 6px;">Drop client here</div>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;

    ui.bindPagination(el, 'clipg', (p) => { state.page = p; paint(); }, (sz) => { state.pageSize = sz; state.page = 1; paint(); });
    el.querySelector('[data-cli-sel-all]')?.addEventListener('change', (e) => {
      pg.slice.forEach((c) => { if (e.target.checked) state.selected.add(c.id); else state.selected.delete(c.id); });
      paint();
    });
    el.querySelectorAll('[data-cli-sel]').forEach((cb) => cb.addEventListener('change', () => {
      const id = Number(cb.dataset.cliSel);
      if (cb.checked) state.selected.add(id); else state.selected.delete(id);
      paint();
    }));
    el.querySelector('[data-bulk-cli-clear]')?.addEventListener('click', () => { state.selected.clear(); paint(); });
    el.querySelector('[data-bulk-stage-apply]')?.addEventListener('click', async () => {
      const stage = el.querySelector('[data-bulk-stage-sel]').value;
      const ids = [...state.selected];
      if (!stage || !ids.length) { ui.toast('Pick a stage first.', 'info'); return; }
      try {
        await Promise.all(ids.map((id) => api.patch(`/api/admin/clients/${id}/stage`, { stage })));
        state.selected.clear();
        ui.toast(`Moved ${ids.length} client(s) to ${getStageMeta(stage).label}.`, 'success');
        load();
      } catch (err) { ui.toast(err.message, 'error'); }
    });
    el.querySelector('[data-bulk-cli-del]')?.addEventListener('click', async () => {
      const ids = [...state.selected];
      if (!ids.length) return;
      const ok = await ui.confirmModal({ title: 'Delete Selected Clients', message: `Delete ${ids.length} selected client(s) and their activity logs?` });
      if (!ok) return;
      try {
        await Promise.all(ids.map((id) => api.del(`/api/admin/clients/${id}`)));
        state.selected.clear();
        ui.toast(`Deleted ${ids.length} client(s).`, 'success');
        load();
      } catch (err) { ui.toast(err.message, 'error'); }
    });
    el.querySelector('[data-cli-search]')?.addEventListener('input', ui.debounce((e) => { state.search = e.target.value; state.page = 1; load(); }, 220));
    el.querySelector('[data-cli-prio]')?.addEventListener('change', (e) => { state.priorityFilter = e.target.value; load(); });
    el.querySelectorAll('[data-cview]').forEach((b) => b.addEventListener('click', () => {
      state.viewMode = b.dataset.cview;
      try { localStorage.setItem('adm_clients_view', state.viewMode); } catch {}
      load();
    }));
    el.querySelectorAll('[data-cst]').forEach((b) => b.addEventListener('click', () => { state.stageFilter = b.dataset.cst; load(); }));
    el.querySelector('[data-new-client]')?.addEventListener('click', () => openEditor(null));
    el.querySelectorAll('[data-open-cli]').forEach((b) => b.addEventListener('click', () => openDetail(Number(b.dataset.openCli))));
    el.querySelectorAll('[data-copy-cli-code]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      navigator.clipboard?.writeText(b.dataset.copyCliCode);
      ui.toast(`Copied review code ${b.dataset.copyCliCode}`, 'success');
    }));
    el.querySelectorAll('[data-inline-stage]').forEach((sel) => sel.addEventListener('change', async () => {
      try {
        await api.patch(`/api/admin/clients/${sel.dataset.inlineStage}/stage`, { stage: sel.value });
        ui.toast(`Moved to ${getStageMeta(sel.value).label}.`, 'success');
        load();
      } catch (err) { ui.toast(err.message, 'error'); }
    }));
    el.querySelectorAll('[data-del-cli]').forEach((b) => b.addEventListener('click', async () => {
      const ok = await ui.confirmModal({ title: 'Delete Client', message: 'Permanently delete this client and their activity log?' });
      if (!ok) return;
      try { await api.del(`/api/admin/clients/${b.dataset.delCli}`); ui.toast('Client deleted.', 'success'); load(); }
      catch (err) { ui.toast(err.message, 'error'); }
    }));

    // Kanban Drag & Drop (works on BOTH columns AND quick-drop stage chips)
    let dragId = null;
    el.querySelectorAll('[data-cli-card]').forEach((card) => {
      card.addEventListener('dragstart', (e) => {
        dragId = Number(card.dataset.cliCard);
        card.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        el.querySelectorAll('.drag-over').forEach((x) => x.classList.remove('drag-over'));
      });
    });
    el.querySelectorAll('[data-stage-drop]').forEach((zone) => {
      zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drag-over'); });
      zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
      zone.addEventListener('drop', async (e) => {
        e.preventDefault();
        zone.classList.remove('drag-over');
        if (!dragId) return;
        const nextStage = zone.dataset.stageDrop;
        const item = state.items.find((x) => x.id === dragId);
        if (!item || item.stage === nextStage) return;
        try {
          await api.patch(`/api/admin/clients/${dragId}/stage`, { stage: nextStage });
          ui.toast(`Moved "${item.company || item.name}" → ${getStageMeta(nextStage).label}`, 'success');
          load();
        } catch (err) { ui.toast(err.message, 'error'); }
      });
    });
  }

  async function openDetail(id) {
    const res = await api.get(`/api/admin/clients/${id}`);
    openEditor(res.item, res.activities);
  }

  function openEditor(existing, activities = []) {
    const isNew = !existing;
    const d = JSON.parse(JSON.stringify(existing || {
      name: '', company: '', companyId: null, email: '', phone: '', country: 'India', source: 'manual',
      stage: state.stages[0]?.key || 'lead', priority: 'medium', projectTitle: '',
      estimatedValue: 0, currency: 'INR', nextFollowupAt: '', tags: [], linkedProjectSlug: '', avatar: '', notes: ''
    }));
    const wa = ui.waLink(d.phone);

    const { el, close } = ui.openDrawer({
      title: isNew ? 'Add Client' : `${d.company || d.name}`,
      width: 720,
      bodyHtml: `
        ${!isNew && (d.email || d.phone || d.reviewCode) ? `
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:16px;">
            ${d.reviewCode ? `<button type="button" class="adm-badge gold adm-mono" data-copy-drawer-code="${ui.esc(d.reviewCode)}" title="Unique single-use review ID — click to copy">ID: ${ui.esc(d.reviewCode)} ⧉</button>` : ''}
            ${d.reviewCode ? `<button type="button" class="adm-btn adm-btn-sm" data-copy-drawer-link="${ui.esc(d.reviewCode)}" data-copy-drawer-proj="${ui.esc(d.linkedProjectSlug || '')}" title="Copy client's single-use review link"><ion-icon name="link-outline"></ion-icon>Copy Review Link</button>` : ''}
            ${d.email ? `<a href="mailto:${ui.esc(d.email)}" class="adm-btn adm-btn-sm"><ion-icon name="mail-outline"></ion-icon>Email</a>` : ''}
            ${d.phone ? `<a href="tel:${ui.esc(d.phone)}" class="adm-btn adm-btn-sm"><ion-icon name="call-outline"></ion-icon>Call</a>` : ''}
            ${wa ? `<a href="${wa}" target="_blank" rel="noopener" class="adm-btn adm-btn-sm"><ion-icon name="logo-whatsapp"></ion-icon>WhatsApp</a>` : ''}
          </div>
        ` : ''}
        <div style="display:flex;gap:14px;align-items:center;padding:12px;margin-bottom:16px;border:1px solid var(--adm-border);background:var(--adm-surface);">
          <div style="width:58px;height:58px;border-radius:50%;overflow:hidden;background:var(--adm-accent);display:grid;place-items:center;flex-shrink:0;border:1px solid var(--adm-border-strong);" data-cli-av-prev>
            ${d.avatar
              ? `<img src="${ui.esc(d.avatar)}" alt="" style="width:100%;height:100%;object-fit:cover;">`
              : `<span style="color:#fff;font-weight:700;font-size:18px;">${ui.esc((d.name || '?').split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase())}</span>`}
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            <span class="adm-faint" style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">Profile Photo</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <label class="adm-btn adm-btn-sm adm-btn-primary" style="cursor:pointer;">
                <ion-icon name="cloud-upload-outline"></ion-icon>Upload
                <input type="file" accept="image/png,image/jpeg,image/webp" data-up-cli-av hidden>
              </label>
              <button type="button" class="adm-btn adm-btn-sm" data-pick-cli-av><ion-icon name="images-outline"></ion-icon>Gallery</button>
              <button type="button" class="adm-btn adm-btn-sm" data-crop-cli-av style="display:${d.avatar ? 'inline-flex' : 'none'};"><ion-icon name="crop-outline"></ion-icon>Adjust</button>
              <button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-clr-cli-av style="display:${d.avatar ? 'inline-flex' : 'none'};"><ion-icon name="close-outline"></ion-icon></button>
            </div>
          </div>
        </div>
        <div class="adm-form-row">
          <div class="adm-field"><label>Contact Name *</label><input class="adm-input" data-f="name" value="${ui.esc(d.name)}"></div>
          <div class="adm-field">
            <label>Company</label>
            <select class="adm-select" data-cli-comp-dd>
              <option value="">None / Independent</option>
              ${state.companies.map((co) => `<option value="${co.id}" ${(Number(d.companyId) === co.id || (!d.companyId && d.company && d.company.toLowerCase() === co.name.toLowerCase())) ? 'selected' : ''}>${ui.esc(co.name)}${co.industry ? ` (${ui.esc(co.industry)})` : ''}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="adm-form-row-3">
          <div class="adm-field"><label>Email</label><input class="adm-input" data-f="email" value="${ui.esc(d.email)}"></div>
          <div class="adm-field"><label>Phone</label><input class="adm-input" data-f="phone" value="${ui.esc(d.phone)}"></div>
          <div class="adm-field"><label>Country</label><input class="adm-input" data-f="country" value="${ui.esc(d.country)}"></div>
        </div>
        <div class="adm-form-row-3">
          <div class="adm-field">
            <label>Stage</label>
            <select class="adm-select" data-f="stage">
              ${state.stages.map((st) => `<option value="${ui.esc(st.key)}" ${d.stage === st.key ? 'selected' : ''}>${ui.esc(st.label)}</option>`).join('')}
            </select>
          </div>
          <div class="adm-field">
            <label>Priority</label>
            <select class="adm-select" data-f="priority">
              <option value="high" ${d.priority === 'high' ? 'selected' : ''}>High</option>
              <option value="medium" ${d.priority === 'medium' ? 'selected' : ''}>Medium</option>
              <option value="low" ${d.priority === 'low' ? 'selected' : ''}>Low</option>
            </select>
          </div>
          <div class="adm-field"><label>Next Follow-up</label><input type="date" class="adm-input" data-f="nextFollowupAt" value="${ui.esc(d.nextFollowupAt)}"></div>
        </div>
        <div class="adm-form-row-3">
          <div class="adm-field"><label>Project Title</label><input class="adm-input" data-f="projectTitle" value="${ui.esc(d.projectTitle)}"></div>
          <div class="adm-field"><label>Estimated Value</label><input type="number" class="adm-input" data-f="estimatedValue" value="${ui.esc(d.estimatedValue)}"></div>
          <div class="adm-field">
            <label>Currency</label>
            <select class="adm-select" data-f="currency">
              <option value="INR" ${d.currency === 'INR' ? 'selected' : ''}>INR (₹)</option>
              <option value="USD" ${d.currency === 'USD' ? 'selected' : ''}>USD ($)</option>
            </select>
          </div>
        </div>
        <div class="adm-form-row">
          <div class="adm-field">
            <label>Linked Case Study</label>
            <select class="adm-select" data-f="linkedProjectSlug">
              <option value="">None</option>
              ${state.projects.map((p) => `<option value="${ui.esc(p.slug)}" ${d.linkedProjectSlug === p.slug ? 'selected' : ''}>${ui.esc(p.client || p.title)}</option>`).join('')}
            </select>
          </div>
          <div class="adm-field"><label>Tags (comma separated)</label><input class="adm-input" data-tags value="${ui.esc((d.tags || []).join(', '))}" placeholder="saas, urgent, referral"></div>
        </div>
        <div class="adm-field"><label>Notes</label><textarea class="adm-textarea" data-f="notes">${ui.esc(d.notes)}</textarea></div>

        ${!isNew ? `
          <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--adm-border);">
            <h3 class="adm-panel-title" style="margin-bottom:10px;">Activity Timeline</h3>
            <div style="display:flex;gap:8px;margin-bottom:14px;">
              <select class="adm-select" style="width:110px;" data-act-type>
                <option value="note">Note</option>
                <option value="call">Call</option>
                <option value="email">Email</option>
                <option value="meeting">Meeting</option>
              </select>
              <input class="adm-input" style="flex:1;" data-act-text placeholder="Log a call, update, or decision...">
              <button type="button" class="adm-btn adm-btn-sm adm-btn-primary" data-add-act>Log</button>
            </div>
            <div data-act-list>
              ${renderActivities(activities)}
            </div>
          </div>
        ` : ''}
      `,
      footHtml: `
        ${!isNew ? `<button type="button" class="adm-btn adm-btn-danger" style="margin-right:auto;" data-del-drawer>Delete</button>` : ''}
        <button type="button" class="adm-btn" data-close>Cancel</button>
        <button type="button" class="adm-btn adm-btn-primary" data-save-cli>${isNew ? 'Create Client' : 'Save Changes'}</button>
      `
    });

    el.querySelector('[data-copy-drawer-code]')?.addEventListener('click', (e) => {
      const code = e.currentTarget.dataset.copyDrawerCode;
      navigator.clipboard?.writeText(code);
      ui.toast(`Copied review ID ${code}`, 'success');
    });
    el.querySelector('[data-copy-drawer-link]')?.addEventListener('click', (e) => {
      const code = e.currentTarget.dataset.copyDrawerLink;
      const proj = e.currentTarget.dataset.copyDrawerProj;
      const qs = new URLSearchParams({ code, ...(proj ? { project: proj } : {}) });
      const link = `${window.location.origin}/review?${qs}`;
      navigator.clipboard?.writeText(link);
      ui.toast('Single-use review link copied!', 'success');
    });
    const syncAv = (url) => {
      d.avatar = url || '';
      const prev = el.querySelector('[data-cli-av-prev]');
      const clr = el.querySelector('[data-clr-cli-av]');
      const adj = el.querySelector('[data-crop-cli-av]');
      if (prev) {
        prev.innerHTML = d.avatar
          ? `<img src="${ui.esc(d.avatar)}" alt="" style="width:100%;height:100%;object-fit:cover;">`
          : `<span style="color:#fff;font-weight:700;font-size:18px;">${ui.esc((d.name || '?').split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase())}</span>`;
      }
      if (clr) clr.style.display = d.avatar ? 'inline-flex' : 'none';
      if (adj) adj.style.display = d.avatar ? 'inline-flex' : 'none';
    };
    el.querySelector('[data-up-cli-av]')?.addEventListener('change', async (e) => {
      if (!e.target.files.length) return;
      const cropped = await ui.openImageCropper(e.target.files[0], { title: 'Crop & Zoom Profile Photo', shape: 'square', outputSize: 512 });
      e.target.value = '';
      if (!cropped) return;
      try { const res = await api.uploadFiles([cropped]); syncAv(res.files[0].url); ui.toast('Profile photo saved.', 'success'); }
      catch (err) { ui.toast(err.message, 'error'); }
    });
    el.querySelector('[data-crop-cli-av]')?.addEventListener('click', async () => {
      if (!d.avatar) return;
      const cropped = await ui.openImageCropper(d.avatar, { title: 'Adjust Profile Photo', shape: 'square', outputSize: 512 });
      if (!cropped) return;
      try { const res = await api.uploadFiles([cropped]); syncAv(res.files[0].url); ui.toast('Profile photo updated.', 'success'); }
      catch (err) { ui.toast(err.message, 'error'); }
    });
    el.querySelector('[data-pick-cli-av]')?.addEventListener('click', () => {
      ui.openMediaPicker({ title: 'Select Client Photo', onSelect: (url) => syncAv(url) });
    });
    el.querySelector('[data-clr-cli-av]')?.addEventListener('click', () => syncAv(''));

    el.querySelector('[data-cli-comp-dd]')?.addEventListener('change', (e) => {
      const id = e.target.value ? Number(e.target.value) : null;
      d.companyId = id;
      const comp = state.companies.find((x) => x.id === id);
      d.company = comp ? comp.name : '';
    });
    el.querySelectorAll('[data-f]').forEach((inp) => inp.addEventListener('input', () => {
      d[inp.dataset.f] = inp.dataset.f === 'estimatedValue' ? Number(inp.value) : inp.value;
    }));
    el.querySelector('[data-tags]')?.addEventListener('input', (e) => {
      d.tags = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
    });
    el.querySelector('[data-save-cli]').addEventListener('click', async () => {
      try {
        if (isNew) await api.post('/api/admin/clients', d);
        else await api.put(`/api/admin/clients/${existing.id}`, d);
        ui.toast(isNew ? 'Client added.' : 'Client updated.', 'success');
        close(); load();
      } catch (err) { ui.toast(err.message, 'error'); }
    });
    el.querySelector('[data-del-drawer]')?.addEventListener('click', async () => {
      const ok = await ui.confirmModal({ title: 'Delete Client', message: `Delete "${d.company || d.name}" and all activity history?` });
      if (!ok) return;
      try { await api.del(`/api/admin/clients/${existing.id}`); close(); load(); }
      catch (err) { ui.toast(err.message, 'error'); }
    });
    el.querySelector('[data-add-act]')?.addEventListener('click', async () => {
      const type = el.querySelector('[data-act-type]').value;
      const summary = el.querySelector('[data-act-text]').value.trim();
      if (!summary) return;
      try {
        const res = await api.post(`/api/admin/clients/${existing.id}/activities`, { type, summary });
        el.querySelector('[data-act-text]').value = '';
        el.querySelector('[data-act-list]').innerHTML = renderActivities(res.activities);
        ui.toast('Activity logged.', 'success');
      } catch (err) { ui.toast(err.message, 'error'); }
    });
  }

  function renderActivities(list) {
    if (!list.length) return `<p class="adm-faint" style="font-size:12.5px;">No activity logged yet.</p>`;
    return list.map((a) => `
      <div class="adm-list-row">
        <div>
          <span class="adm-badge ${a.type === 'stage_change' ? 'blue' : ''}" style="font-size:10px;margin-right:6px;">${ui.esc(a.type)}</span>
          <span style="font-size:13px;">${ui.esc(a.summary)}</span>
        </div>
        <span class="adm-faint" style="font-size:11px;white-space:nowrap;">${ui.relativeTime(a.createdAt)}</span>
      </div>
    `).join('');
  }

  async function render(container) {
    state.root = container;
    await load();
  }

  return { render, openEditor };
})();
