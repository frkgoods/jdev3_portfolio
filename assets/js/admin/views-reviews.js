'use strict';

window.AdminReviews = (function () {
  const api = window.AdminAPI;
  const ui = window.AdminUI;

  let state = {
    viewMode: localStorage.getItem('adm_reviews_view') || 'grid',
    status: 'All',
    categoryFilter: 'All',
    search: '',
    items: [],
    projects: [],
    clients: [],
    categories: [],
    stats: null,
    page: 1,
    pageSize: 10,
    selected: new Set(),
    root: null
  };

  async function load() {
    const [revRes, projRes, cliRes, setRes] = await Promise.all([
      api.get(`/api/admin/testimonials?status=${encodeURIComponent(state.status)}&category=${encodeURIComponent(state.categoryFilter)}&search=${encodeURIComponent(state.search)}`),
      api.get('/api/admin/projects'),
      api.get('/api/admin/clients').catch(() => ({ items: [] })),
      api.get('/api/admin/settings').catch(() => ({ categories: [] }))
    ]);
    state.items = revRes.items;
    state.projects = projRes.items;
    state.clients = cliRes.items || [];
    state.stats = revRes.stats || null;
    state.categories = (setRes.categories || []).map((c) => c.label);
    window.AdminApp.updateBadges({ reviews: revRes.pendingCount });
    paint();
  }

  function paint() {
    const el = state.root;
    if (!el) return;

    const st = state.stats || {
      total: state.items.length,
      approved: state.items.filter((r) => r.approvalStatus === 'approved').length,
      pending: state.items.filter((r) => r.approvalStatus === 'pending').length,
      hidden: state.items.filter((r) => r.approvalStatus === 'hidden').length,
      avgRating: 0,
      ratingDist: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
    };
    const linkedCount = state.items.filter((r) => Boolean(r.caseStudyUrl)).length;

    const pg = ui.paginate(state.items, state.page, state.pageSize);
    state.page = pg.page;
    const allSel = pg.slice.length > 0 && pg.slice.every((r) => state.selected.has(r.id));

    el.innerHTML = `
      <div class="adm-kpi-grid" style="margin-bottom:18px;">
        <div class="adm-kpi">
          <div class="adm-kpi-label">Average Rating</div>
          <div class="adm-kpi-value" style="display:flex;align-items:baseline;gap:8px;">
            <span>${st.total ? st.avgRating.toFixed(1) : '—'}</span>
            <span style="color:var(--adm-gold);font-size:18px;letter-spacing:1px;">${st.total ? '★'.repeat(Math.round(st.avgRating)) : ''}</span>
          </div>
          <div class="adm-kpi-sub">Across ${st.total} total review(s)</div>
        </div>
        <div class="adm-kpi">
          <div class="adm-kpi-label">Approved</div>
          <div class="adm-kpi-value">${st.approved}</div>
          <div class="adm-kpi-sub">Visible on live portfolio</div>
        </div>
        <div class="adm-kpi">
          <div class="adm-kpi-label">Pending / Hidden</div>
          <div class="adm-kpi-value">${st.pending}</div>
          <div class="adm-kpi-sub">Pending · ${st.hidden} Hidden · ${linkedCount} linked</div>
        </div>
        <div class="adm-kpi" style="padding:14px 16px;">
          <div class="adm-kpi-label" style="margin-bottom:8px;">Rating Breakdown</div>
          ${[5, 4, 3, 2, 1].map((n) => {
            const cnt = st.ratingDist[n] || 0;
            const pct = st.total ? Math.round((cnt / st.total) * 100) : 0;
            return `
              <div style="display:flex;align-items:center;gap:8px;font-size:11.5px;line-height:1.45;">
                <span style="width:22px;color:var(--adm-gold);">${n}★</span>
                <div style="flex:1;height:5px;background:var(--adm-border);overflow:hidden;">
                  <div style="height:100%;width:${pct}%;background:var(--adm-gold);"></div>
                </div>
                <span class="adm-faint" style="width:20px;text-align:right;">${cnt}</span>
              </div>`;
          }).join('')}
        </div>
      </div>

      <div class="adm-toolbar">
        <div class="adm-search">
          <ion-icon name="search-outline"></ion-icon>
          <input type="search" class="adm-input" placeholder="Search reviewer, company, quote..." value="${ui.esc(state.search)}" data-rev-search>
        </div>
        <select class="adm-select" style="width:auto;" data-rev-cat>
          <option value="All" ${state.categoryFilter === 'All' ? 'selected' : ''}>All Categories</option>
          ${[...new Set([...state.categories, ...state.items.map((r) => r.category)].filter(Boolean))].map((cat) => `<option value="${ui.esc(cat)}" ${state.categoryFilter === cat ? 'selected' : ''}>${ui.esc(cat)}</option>`).join('')}
        </select>
        <div style="margin-left:auto;display:flex;gap:8px;">
          <button type="button" class="adm-btn adm-btn-sm ${state.viewMode === 'table' ? 'adm-btn-primary' : ''}" data-rview="table"><ion-icon name="list-outline"></ion-icon>List</button>
          <button type="button" class="adm-btn adm-btn-sm ${state.viewMode === 'grid' ? 'adm-btn-primary' : ''}" data-rview="grid"><ion-icon name="grid-outline"></ion-icon>Grid</button>
          <button type="button" class="adm-btn adm-btn-primary" data-new-review><ion-icon name="add-outline"></ion-icon>Add Review</button>
        </div>
      </div>

      <div class="adm-pills">
        ${['All', 'approved', 'pending', 'hidden'].map((s) => `
          <button type="button" class="adm-pill ${state.status === s ? 'active' : ''}" data-st="${s}">${s[0].toUpperCase() + s.slice(1)}</button>
        `).join('')}
      </div>

      ${state.selected.size > 0 ? `
        <div class="adm-bulk-bar">
          <span class="adm-bulk-count">${state.selected.size} selected</span>
          <button type="button" class="adm-btn adm-btn-sm" data-bulk-rev="approved">Approve</button>
          <button type="button" class="adm-btn adm-btn-sm" data-bulk-rev="hidden">Hide</button>
          <button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-bulk-rev="delete">Delete</button>
          <button type="button" class="adm-btn adm-btn-sm" style="margin-left:auto;" data-bulk-rev-clear>Clear</button>
        </div>
      ` : ''}

      ${pg.slice.length ? (state.viewMode === 'table' ? `
        <div class="adm-table-wrap">
          <table class="adm-table">
            <thead>
              <tr>
                <th style="width:36px;"><input type="checkbox" class="adm-check" data-rev-all ${allSel ? 'checked' : ''} aria-label="Select all reviews"></th>
                <th>Client</th>
                <th>Review</th>
                <th>Rating</th>
                <th>Category</th>
                <th>Case Study</th>
                <th>Status</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${pg.slice.map((r) => {
                const checked = state.selected.has(r.id);
                return `
                <tr class="${checked ? 'selected' : ''}">
                  <td><input type="checkbox" class="adm-check" data-rev-sel="${r.id}" ${checked ? 'checked' : ''}></td>
                  <td>
                    <div style="font-weight:500;">${ui.esc(r.name)}</div>
                    <div class="adm-faint" style="font-size:12px;">${ui.esc(r.role)}</div>
                  </td>
                  <td class="adm-muted" style="max-width:280px;font-size:12.5px;">“${ui.esc(r.quote.slice(0, 90))}${r.quote.length > 90 ? '…' : ''}”</td>
                  <td><span class="adm-stars" style="font-size:12px;">${'★'.repeat(r.rating)}</span></td>
                  <td><span class="adm-badge">${ui.esc(r.category)}</span></td>
                  <td>${r.caseStudyUrl ? `<a href="./${ui.esc(r.caseStudyUrl)}" target="_blank" style="color:#7ea0ff;font-size:12px;text-decoration:underline;">${ui.esc(r.caseStudyLabel || 'Case Study')}</a>` : '<span class="adm-faint">—</span>'}</td>
                  <td><span class="adm-badge ${r.approvalStatus === 'approved' ? 'green' : r.approvalStatus === 'pending' ? 'gold' : 'red'}">${ui.esc(r.approvalStatus)}</span></td>
                  <td>
                    <div class="adm-row-actions">
                      ${r.approvalStatus !== 'approved' ? `<button type="button" class="adm-btn adm-btn-sm adm-btn-primary" data-status-id="${r.id}" data-status-val="approved">Approve</button>` : `<button type="button" class="adm-btn adm-btn-sm" data-status-id="${r.id}" data-status-val="hidden">Hide</button>`}
                      <button type="button" class="adm-btn adm-btn-sm" data-edit-rev="${r.id}">Edit</button>
                      <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-rev="${r.id}"><ion-icon name="trash-outline"></ion-icon></button>
                    </div>
                  </td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="adm-grid-2">
          ${pg.slice.map((r) => `
            <div class="adm-review-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div style="display:flex;align-items:center;gap:8px;">
                  <input type="checkbox" class="adm-check" data-rev-sel="${r.id}" ${state.selected.has(r.id) ? 'checked' : ''} aria-label="Select ${ui.esc(r.name)}">
                  <div class="adm-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
                </div>
                <div style="display:flex;gap:6px;align-items:center;">
                  <span class="adm-badge">${ui.esc(r.category)}</span>
                  <span class="adm-badge ${r.approvalStatus === 'approved' ? 'green' : r.approvalStatus === 'pending' ? 'gold' : 'red'}">${ui.esc(r.approvalStatus)}</span>
                </div>
              </div>
              <p class="adm-review-quote">“${ui.esc(r.quote)}”</p>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:auto;padding-top:8px;border-top:1px solid var(--adm-border);">
                <div>
                  <div style="font-weight:500;">${ui.esc(r.name)}</div>
                  <div class="adm-faint" style="font-size:12px;">
                    ${ui.esc(r.role)}${r.caseStudyUrl ? ` · <a href="./${ui.esc(r.caseStudyUrl)}" target="_blank" style="color:#7ea0ff;text-decoration:underline;">${ui.esc(r.caseStudyLabel || 'Case Study')}</a>` : ''}
                  </div>
                </div>
                <div style="display:flex;gap:5px;">
                  ${r.approvalStatus !== 'approved' ? `<button type="button" class="adm-btn adm-btn-sm adm-btn-primary" data-status-id="${r.id}" data-status-val="approved">Approve</button>` : `<button type="button" class="adm-btn adm-btn-sm" data-status-id="${r.id}" data-status-val="hidden">Hide</button>`}
                  <button type="button" class="adm-btn adm-btn-sm" data-edit-rev="${r.id}">Edit</button>
                  <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-rev="${r.id}"><ion-icon name="trash-outline"></ion-icon></button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `) : `<div class="adm-empty">No reviews match this filter.</div>`}
      ${ui.paginationHtml(pg, 'revpg')}
    `;

    ui.bindPagination(el, 'revpg', (p) => { state.page = p; paint(); }, (sz) => { state.pageSize = sz; state.page = 1; paint(); });
    el.querySelectorAll('[data-rview]').forEach((b) => b.addEventListener('click', () => {
      state.viewMode = b.dataset.rview;
      try { localStorage.setItem('adm_reviews_view', state.viewMode); } catch {}
      paint();
    }));
    el.querySelector('[data-rev-search]')?.addEventListener('input', ui.debounce((e) => { state.search = e.target.value; state.page = 1; load(); }, 220));
    el.querySelector('[data-rev-cat]')?.addEventListener('change', (e) => { state.categoryFilter = e.target.value; state.page = 1; load(); });
    el.querySelectorAll('[data-st]').forEach((b) => b.addEventListener('click', () => { state.status = b.dataset.st; state.page = 1; load(); }));
    el.querySelector('[data-rev-all]')?.addEventListener('change', (e) => {
      pg.slice.forEach((r) => { if (e.target.checked) state.selected.add(r.id); else state.selected.delete(r.id); });
      paint();
    });
    el.querySelectorAll('[data-rev-sel]').forEach((cb) => cb.addEventListener('change', () => {
      const id = Number(cb.dataset.revSel);
      if (cb.checked) state.selected.add(id); else state.selected.delete(id);
      paint();
    }));
    el.querySelector('[data-bulk-rev-clear]')?.addEventListener('click', () => { state.selected.clear(); paint(); });
    el.querySelectorAll('[data-bulk-rev]').forEach((b) => b.addEventListener('click', async () => {
      const ids = [...state.selected];
      const act = b.dataset.bulkRev;
      if (!ids.length) return;
      if (act === 'delete') {
        const ok = await ui.confirmModal({ title: 'Delete Selected Reviews', message: `Delete ${ids.length} selected review(s)?` });
        if (!ok) return;
      }
      try {
        if (act === 'delete') await Promise.all(ids.map((id) => api.del(`/api/admin/testimonials/${id}`)));
        else await Promise.all(ids.map((id) => api.patch(`/api/admin/testimonials/${id}/status`, { approvalStatus: act })));
        state.selected.clear();
        ui.toast(`Updated ${ids.length} review(s).`, 'success');
        load();
      } catch (err) { ui.toast(err.message, 'error'); }
    }));

    el.querySelector('[data-new-review]')?.addEventListener('click', () => openEditor(null));
    el.querySelectorAll('[data-edit-rev]').forEach((b) => b.addEventListener('click', () => {
      const r = state.items.find((x) => x.id === Number(b.dataset.editRev));
      if (r) openEditor(r);
    }));
    el.querySelectorAll('[data-status-id]').forEach((b) => b.addEventListener('click', async () => {
      try {
        await api.patch(`/api/admin/testimonials/${b.dataset.statusId}/status`, { approvalStatus: b.dataset.statusVal });
        ui.toast(`Review marked ${b.dataset.statusVal}.`, 'success');
        load();
      } catch (err) { ui.toast(err.message, 'error'); }
    }));
    el.querySelectorAll('[data-del-rev]').forEach((b) => b.addEventListener('click', async () => {
      const ok = await ui.confirmModal({ title: 'Delete Review', message: 'Permanently delete this review?' });
      if (!ok) return;
      try { await api.del(`/api/admin/testimonials/${b.dataset.delRev}`); ui.toast('Review deleted.', 'success'); load(); }
      catch (err) { ui.toast(err.message, 'error'); }
    }));
  }

  function openEditor(existing) {
    const isNew = !existing;
    const d = {
      name: '', role: '', category: 'Web & SaaS', rating: 5, quote: '',
      website: '', websiteLabel: '', caseStudyUrl: '', caseStudyLabel: '',
      clientCode: '', avatar: '', approvalStatus: 'approved', ...(existing || {})
    };
    const matchedClient = state.clients.find((c) => c.name.toLowerCase() === (d.name || '').toLowerCase());
    const isCustomClient = Boolean(d.name && !matchedClient);

    const { el, close } = ui.openDrawer({
      title: isNew ? 'Add Review' : `Edit Review — ${d.name}`,
      width: 620,
      bodyHtml: `
        <div class="adm-review-card" style="margin-bottom:18px;">
          <div class="adm-stars" data-prev-stars>${'★'.repeat(d.rating)}${'☆'.repeat(5 - d.rating)}</div>
          <p class="adm-review-quote" data-prev-quote>${ui.esc(d.quote || 'Live review card preview...')}</p>
          <div class="adm-faint" style="font-size:12px;"><strong style="color:var(--adm-text);" data-prev-name>${ui.esc(d.name || 'Reviewer Name')}</strong> · <span data-prev-role>${ui.esc(d.role || 'Role, Company')}</span></div>
        </div>
        <div class="adm-form-row">
          <div class="adm-field">
            <label>Client *</label>
            <select class="adm-select" data-rev-client-dd>
              <option value="">Select a client...</option>
              ${state.clients.map((c) => `
                <option value="${c.id}" ${matchedClient && matchedClient.id === c.id ? 'selected' : ''}>
                  ${ui.esc(c.name)}${c.company ? ` — ${ui.esc(c.company)}` : ''}
                </option>
              `).join('')}
              <option value="__custom__" ${isCustomClient ? 'selected' : ''}>Custom / Other...</option>
            </select>
            <input class="adm-input" style="margin-top:6px;display:${isCustomClient ? 'block' : 'none'};" data-rev-client-custom value="${ui.esc(d.name)}" placeholder="Enter reviewer name">
          </div>
          <div class="adm-field"><label>Role / Company</label><input class="adm-input" data-f="role" value="${ui.esc(d.role)}" placeholder="Founder, Company"></div>
        </div>
        <div class="adm-form-row-3">
          <div class="adm-field">
            <label>Category</label>
            <select class="adm-select" data-f="category">
              ${[...new Set([d.category, ...state.categories].filter(Boolean))].map((cat) => `<option value="${ui.esc(cat)}" ${d.category === cat ? 'selected' : ''}>${ui.esc(cat)}</option>`).join('')}
            </select>
          </div>
          <div class="adm-field">
            <label>Rating</label>
            <select class="adm-select" data-f="rating">
              ${[5,4,3,2,1].map((n) => `<option value="${n}" ${Number(d.rating) === n ? 'selected' : ''}>${n} Stars</option>`).join('')}
            </select>
          </div>
          <div class="adm-field">
            <label>Status</label>
            <select class="adm-select" data-f="approvalStatus">
              <option value="approved" ${d.approvalStatus === 'approved' ? 'selected' : ''}>Approved</option>
              <option value="pending" ${d.approvalStatus === 'pending' ? 'selected' : ''}>Pending</option>
              <option value="hidden" ${d.approvalStatus === 'hidden' ? 'selected' : ''}>Hidden</option>
            </select>
          </div>
        </div>
        <div class="adm-field">
          <label>Quote *</label>
          <textarea class="adm-textarea" style="min-height:110px;" data-f="quote">${ui.esc(d.quote)}</textarea>
          <span class="adm-faint" style="font-size:11.5px;" data-wc>${(d.quote || '').trim().split(/\s+/).filter(Boolean).length} words</span>
        </div>
        <div class="adm-form-row">
          <div class="adm-field"><label>Website URL</label><input class="adm-input" data-f="website" value="${ui.esc(d.website)}"></div>
          <div class="adm-field"><label>Website Label</label><input class="adm-input" data-f="websiteLabel" value="${ui.esc(d.websiteLabel)}"></div>
        </div>
        <div class="adm-field">
          <label>Link to Case Study</label>
          <select class="adm-select" data-proj-link>
            <option value="">None</option>
            ${state.projects.map((p) => `<option value="${ui.esc(p.slug)}" ${d.caseStudyUrl === `#/projects/${p.slug}` ? 'selected' : ''}>${ui.esc(p.client || p.title)}</option>`).join('')}
          </select>
        </div>
      `,
      footHtml: `<button type="button" class="adm-btn" data-close>Cancel</button><button type="button" class="adm-btn adm-btn-primary" data-save-rev>Save Review</button>`
    });

    const revCliDd = el.querySelector('[data-rev-client-dd]');
    const revCliCustom = el.querySelector('[data-rev-client-custom]');
    revCliDd?.addEventListener('change', () => {
      if (revCliDd.value === '__custom__') {
        if (revCliCustom) { revCliCustom.style.display = 'block'; revCliCustom.focus(); }
        d.name = revCliCustom?.value.trim() || '';
        d.clientCode = '';
      } else {
        if (revCliCustom) revCliCustom.style.display = 'none';
        const c = state.clients.find((x) => String(x.id) === revCliDd.value);
        if (c) {
          d.name = c.name;
          d.clientCode = c.reviewCode || '';
          if (!d.role && c.company) {
            d.role = c.company;
            const roleInp = el.querySelector('[data-f="role"]');
            if (roleInp) roleInp.value = d.role;
          }
          if (c.linkedProjectSlug) {
            d.caseStudyUrl = `#/projects/${c.linkedProjectSlug}`;
            const p = state.projects.find((x) => x.slug === c.linkedProjectSlug);
            d.caseStudyLabel = `${p?.client || c.company || c.linkedProjectSlug} Case Study →`;
            const projSel = el.querySelector('[data-proj-link]');
            if (projSel) projSel.value = c.linkedProjectSlug;
          }
        } else {
          d.name = '';
          d.clientCode = '';
        }
      }
      el.querySelector('[data-prev-name]').textContent = d.name || 'Reviewer Name';
      el.querySelector('[data-prev-role]').textContent = d.role || 'Role, Company';
    });
    revCliCustom?.addEventListener('input', () => {
      d.name = revCliCustom.value;
      el.querySelector('[data-prev-name]').textContent = d.name || 'Reviewer Name';
    });

    el.querySelectorAll('[data-f]').forEach((inp) => inp.addEventListener('input', () => {
      d[inp.dataset.f] = inp.dataset.f === 'rating' ? Number(inp.value) : inp.value;
      el.querySelector('[data-prev-stars]').textContent = '★'.repeat(d.rating) + '☆'.repeat(5 - d.rating);
      el.querySelector('[data-prev-quote]').textContent = d.quote || 'Live review card preview...';
      el.querySelector('[data-prev-name]').textContent = d.name || 'Reviewer Name';
      el.querySelector('[data-prev-role]').textContent = d.role || 'Role, Company';
      el.querySelector('[data-wc]').textContent = `${(d.quote || '').trim().split(/\s+/).filter(Boolean).length} words`;
    }));
    el.querySelector('[data-proj-link]')?.addEventListener('change', (e) => {
      const slug = e.target.value;
      if (!slug) { d.caseStudyUrl = ''; d.caseStudyLabel = ''; return; }
      const p = state.projects.find((x) => x.slug === slug);
      d.caseStudyUrl = `#/projects/${slug}`;
      d.caseStudyLabel = `${p?.client || slug} Case Study →`;
    });
    el.querySelector('[data-save-rev]').addEventListener('click', async () => {
      try {
        if (isNew) await api.post('/api/admin/testimonials', d);
        else await api.put(`/api/admin/testimonials/${existing.id}`, d);
        ui.toast('Review saved.', 'success');
        close(); load();
      } catch (err) { ui.toast(err.message, 'error'); }
    });
  }

  async function render(container) {
    state.root = container;
    await load();
  }

  return { render, openEditor };
})();
