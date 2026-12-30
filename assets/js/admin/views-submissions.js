'use strict';

window.AdminSubmissions = (function () {
  const api = window.AdminAPI;
  const ui = window.AdminUI;

  let state = { source: 'all', status: 'all', search: '', items: [], sourceCounts: {}, selectedId: null, selected: new Set(), page: 1, pageSize: 10, root: null };

  async function load() {
    const qs = new URLSearchParams({ source: state.source, status: state.status, search: state.search });
    const res = await api.get(`/api/admin/submissions?${qs}`);
    state.items = res.items;
    state.sourceCounts = res.sourceCounts;
    window.AdminApp.updateBadges({ submissions: res.unreadCount });
    if (state.selectedId && !state.items.some((s) => s.id === state.selectedId)) {
      state.selectedId = state.items[0]?.id || null;
    } else if (!state.selectedId && state.items.length) {
      state.selectedId = state.items[0].id;
    }
    paint();
  }

  function paint() {
    const el = state.root;
    if (!el) return;
    const active = state.items.find((s) => s.id === state.selectedId) || null;
    const c = state.sourceCounts;

    const pg = ui.paginate(state.items, state.page, state.pageSize);
    state.page = pg.page;
    const allSel = pg.slice.length > 0 && pg.slice.every((s) => state.selected.has(s.id));

    el.innerHTML = `
      <div class="adm-tabs" style="margin-bottom:14px;">
        ${[
          ['all', `All (${c.all || 0})`],
          ['contact', `Contact (${c.contact || 0})`],
          ['popup', `Quick Inquiry (${c.popup || 0})`],
          ['quote', `Quotes (${c.quote || 0})`],
          ['consultation', `Consultations (${c.consultation || 0})`]
        ].map(([k, lbl]) => `
          <button type="button" class="adm-tab ${state.source === k ? 'active' : ''}" data-src="${k}">${lbl}</button>
        `).join('')}
      </div>

      <div class="adm-toolbar">
        <div class="adm-search">
          <ion-icon name="search-outline"></ion-icon>
          <input type="search" class="adm-input" placeholder="Search name, email, phone, message..." value="${ui.esc(state.search)}" data-sub-search>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-left:auto;">
          ${['all', 'new', 'read', 'replied', 'converted', 'archived'].map((st) => `
            <button type="button" class="adm-pill ${state.status === st ? 'active' : ''}" data-st="${st}">${st[0].toUpperCase() + st.slice(1)}</button>
          `).join('')}
          <a href="/api/admin/export/csv/submissions" class="adm-btn adm-btn-sm"><ion-icon name="download-outline"></ion-icon>CSV</a>
        </div>
      </div>

      ${state.selected.size > 0 ? `
        <div class="adm-bulk-bar">
          <span class="adm-bulk-count">${state.selected.size} selected</span>
          <button type="button" class="adm-btn adm-btn-sm" data-bulk-sub="read">Mark Read</button>
          <button type="button" class="adm-btn adm-btn-sm" data-bulk-sub="archived">Archive</button>
          <button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-bulk-sub="delete">Delete</button>
          <button type="button" class="adm-btn adm-btn-sm" style="margin-left:auto;" data-bulk-sub-clear>Clear</button>
        </div>
      ` : ''}

      ${!state.items.length ? `<div class="adm-empty">No submissions yet in this view. New form inquiries from your public site will land right here.</div>` : `
        <div class="adm-inbox">
          <div class="adm-inbox-list">
            <div style="padding:8px 14px;border-bottom:1px solid var(--adm-border);display:flex;align-items:center;gap:8px;font-size:12px;color:var(--adm-muted);background:var(--adm-surface);">
              <input type="checkbox" class="adm-check" data-sub-all ${allSel ? 'checked' : ''} aria-label="Select all on page">
              <span>Select page (${pg.slice.length})</span>
            </div>
            ${pg.slice.map((s) => `
              <div class="adm-inbox-row ${state.selected.has(s.id) ? 'selected' : ''}">
                <label style="display:flex;align-items:flex-start;padding:15px 0 0 13px;cursor:pointer;flex-shrink:0;">
                  <input type="checkbox" class="adm-check" data-sub-sel="${s.id}" ${state.selected.has(s.id) ? 'checked' : ''}>
                </label>
                <button type="button" class="adm-inbox-item ${s.id === state.selectedId ? 'active' : ''} ${s.status === 'new' ? 'unread' : ''}" data-pick="${s.id}">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-width:0;">
                    <span class="adm-inbox-sender" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;">${ui.esc(s.name || s.email || s.phone || 'Unknown')}</span>
                    <span class="adm-faint" style="font-size:11px;flex-shrink:0;">${ui.relativeTime(s.createdAt)}</span>
                  </div>
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                    <span class="adm-badge ${s.source === 'consultation' ? 'gold' : 'blue'}" style="font-size:10px;padding:1px 6px;">${ui.esc(s.source)}</span>
                    <span class="adm-badge ${s.status === 'new' ? 'green' : s.status === 'converted' ? 'blue' : ''}" style="font-size:10px;padding:1px 6px;">${ui.esc(s.status)}</span>
                    ${s.preferredDate ? `<span class="adm-faint" style="font-size:11px;">${ui.esc(s.preferredDate)}</span>` : ''}
                  </div>
                  <p class="adm-muted" style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;width:100%;min-width:0;">
                    ${ui.esc(s.message || s.need || s.email)}
                  </p>
                </button>
              </div>
            `).join('')}
          </div>

          <div class="adm-inbox-detail">
            ${active ? renderDetail(active) : `<div class="adm-empty">Select a submission to inspect.</div>`}
          </div>
        </div>
        ${ui.paginationHtml(pg, 'subpg')}
      `}
    `;

    ui.bindPagination(el, 'subpg', (p) => { state.page = p; paint(); }, (sz) => { state.pageSize = sz; state.page = 1; paint(); });
    el.querySelector('[data-sub-all]')?.addEventListener('change', (e) => {
      pg.slice.forEach((s) => { if (e.target.checked) state.selected.add(s.id); else state.selected.delete(s.id); });
      paint();
    });
    el.querySelectorAll('[data-sub-sel]').forEach((cb) => cb.addEventListener('change', () => {
      const id = Number(cb.dataset.subSel);
      if (cb.checked) state.selected.add(id); else state.selected.delete(id);
      paint();
    }));
    el.querySelector('[data-bulk-sub-clear]')?.addEventListener('click', () => { state.selected.clear(); paint(); });
    el.querySelectorAll('[data-bulk-sub]').forEach((b) => b.addEventListener('click', async () => {
      const ids = [...state.selected];
      const action = b.dataset.bulkSub;
      if (action === 'delete') {
        const ok = await ui.confirmModal({ title: 'Delete Selected Submissions', message: `Delete ${ids.length} selected submission(s)?` });
        if (!ok) return;
      }
      try {
        await api.post('/api/admin/submissions/bulk', { ids, action });
        state.selected.clear();
        ui.toast(`Updated ${ids.length} submission(s).`, 'success');
        load();
      } catch (err) { ui.toast(err.message, 'error'); }
    }));

    el.querySelectorAll('[data-src]').forEach((b) => b.addEventListener('click', () => { state.source = b.dataset.src; state.selectedId = null; load(); }));
    el.querySelectorAll('[data-st]').forEach((b) => b.addEventListener('click', () => { state.status = b.dataset.st; state.selectedId = null; load(); }));
    el.querySelector('[data-sub-search]')?.addEventListener('input', ui.debounce((e) => { state.search = e.target.value; load(); }, 240));
    el.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => { state.selectedId = Number(b.dataset.pick); paint(); }));

    if (active) {
      el.querySelector('[data-sub-status]')?.addEventListener('change', async (e) => {
        try {
          await api.patch(`/api/admin/submissions/${active.id}`, { status: e.target.value });
          ui.toast('Status updated.', 'success');
          load();
        } catch (err) { ui.toast(err.message, 'error'); }
      });

      el.querySelector('[data-save-notes]')?.addEventListener('click', async () => {
        const notes = el.querySelector('[data-sub-notes]').value;
        try {
          await api.patch(`/api/admin/submissions/${active.id}`, { internalNotes: notes });
          active.internalNotes = notes;
          ui.toast('Notes saved.', 'success');
        } catch (err) { ui.toast(err.message, 'error'); }
      });

      el.querySelector('[data-convert-client]')?.addEventListener('click', async () => {
        try {
          const res = await api.post(`/api/admin/clients/from-submission/${active.id}`, {});
          ui.toast(`Converted to client: ${res.item.name}`, 'success');
          await load();
          window.AdminApp.go('#clients');
        } catch (err) { ui.toast(err.message, 'error'); }
      });

      el.querySelector('[data-del-sub]')?.addEventListener('click', async () => {
        const ok = await ui.confirmModal({ title: 'Delete Submission', message: 'Permanently delete this inquiry?' });
        if (!ok) return;
        try {
          await api.del(`/api/admin/submissions/${active.id}`);
          state.selectedId = null;
          ui.toast('Submission deleted.', 'success');
          load();
        } catch (err) { ui.toast(err.message, 'error'); }
      });
    }
  }

  function renderDetail(s) {
    const wa = ui.waLink(s.phone);
    return `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;padding-bottom:16px;border-bottom:1px solid var(--adm-border);">
        <div>
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
            <span class="adm-badge ${s.source === 'consultation' ? 'gold' : 'blue'}">${ui.esc(s.source.toUpperCase())}</span>
            <span class="adm-faint" style="font-size:12px;">#${s.id} · ${ui.formatDate(s.createdAt)} (${ui.relativeTime(s.createdAt)})</span>
          </div>
          <h2 class="adm-display" style="font-size:26px;">${ui.esc(s.name || s.email || 'Inquiry')}</h2>
          ${s.company ? `<p class="adm-muted" style="font-size:13px;">${ui.esc(s.company)}</p>` : ''}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <select class="adm-select" style="width:auto;height:34px;padding:0 10px;" data-sub-status>
            ${['new', 'read', 'replied', 'converted', 'archived', 'spam'].map((st) => `<option value="${st}" ${s.status === st ? 'selected' : ''}>${st[0].toUpperCase() + st.slice(1)}</option>`).join('')}
          </select>
          ${s.status !== 'converted' ? `<button type="button" class="adm-btn adm-btn-sm adm-btn-primary" data-convert-client>Convert to Client →</button>` : `<a href="#clients" class="adm-btn adm-btn-sm">View Client →</a>`}
          <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-sub title="Delete"><ion-icon name="trash-outline"></ion-icon></button>
        </div>
      </div>

      ${s.preferredDate ? `
        <div style="margin:16px 0;padding:14px 16px;background:var(--adm-gold-soft);border:1px solid rgba(212,168,67,0.45);display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div>
            <div style="font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:var(--adm-gold);">Booked Consultation</div>
            <div style="font-size:16px;font-weight:500;margin-top:2px;">${ui.esc(s.preferredDate)} · ${ui.esc(s.preferredTime)} (${ui.esc(s.timezone)})</div>
          </div>
          ${s.payload?.calendarUrl ? `<a href="${ui.esc(s.payload.calendarUrl)}" target="_blank" rel="noopener" class="adm-btn adm-btn-sm">Open Calendar ↗</a>` : ''}
        </div>
      ` : ''}

      <div class="adm-form-row" style="margin:16px 0;">
        <div class="adm-panel" style="padding:12px;">
          <div class="adm-faint" style="font-size:11px;text-transform:uppercase;">Email</div>
          ${s.email ? `<a href="mailto:${ui.esc(s.email)}" style="color:#7ea0ff;word-break:break-all;">${ui.esc(s.email)}</a>` : '—'}
        </div>
        <div class="adm-panel" style="padding:12px;">
          <div class="adm-faint" style="font-size:11px;text-transform:uppercase;">Phone / WhatsApp</div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            ${s.phone ? `<a href="tel:${ui.esc(s.phone)}">${ui.esc(s.phone)}</a>` : '—'}
            ${wa ? `<a href="${wa}" target="_blank" rel="noopener" class="adm-badge green">WhatsApp ↗</a>` : ''}
          </div>
        </div>
      </div>

      ${(s.need || s.budget || s.timeline) ? `
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px;">
          ${s.need ? `<span class="adm-badge blue">Need: ${ui.esc(s.need)}</span>` : ''}
          ${s.budget ? `<span class="adm-badge gold">Budget: ${ui.esc(s.budget)}</span>` : ''}
          ${s.timeline ? `<span class="adm-badge">Timeline: ${ui.esc(s.timeline)}</span>` : ''}
        </div>
      ` : ''}

      <div style="margin-bottom:18px;">
        <div class="adm-faint" style="font-size:11px;text-transform:uppercase;margin-bottom:6px;">Message</div>
        <div class="adm-panel" style="background:var(--adm-bg);white-space:pre-wrap;line-height:1.6;">${ui.esc(s.message || 'No message provided.')}</div>
      </div>

      ${s.pageUrl ? `<p class="adm-faint" style="font-size:11.5px;margin-bottom:16px;">Submitted from: <span class="adm-mono">${ui.esc(s.pageUrl)}</span></p>` : ''}

      <div class="adm-field">
        <label>Internal Notes</label>
        <textarea class="adm-textarea" data-sub-notes placeholder="Private notes, call outcome, next steps...">${ui.esc(s.internalNotes)}</textarea>
        <div style="display:flex;justify-content:flex-end;margin-top:6px;">
          <button type="button" class="adm-btn adm-btn-sm" data-save-notes>Save Notes</button>
        </div>
      </div>
    `;
  }

  async function render(container) {
    state.root = container;
    await load();
  }

  return { render };
})();
