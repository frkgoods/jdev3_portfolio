'use strict';

window.AdminDashboard = (function () {
  const api = window.AdminAPI;
  const ui = window.AdminUI;

  const PO_STAGES = [
    { key: 'planning', label: 'Planning', color: '#6b7280' },
    { key: 'design', label: 'Design', color: '#6366f1' },
    { key: 'development', label: 'Development', color: '#0a3abd' },
    { key: 'qa', label: 'QA / Review', color: '#d4a843' },
    { key: 'launch', label: 'Launch', color: '#10b981' }
  ];

  let state = {
    screen: localStorage.getItem('adm_dash_screen') || 'overview',
    poView: localStorage.getItem('adm_po_view') || 'bars',
    search: '',
    stage: 'all',
    priority: 'all',
    sort: 'due_date',
    poItems: [],
    poStats: { total: 0, avgProgress: 0, onTrack: 0, atRisk: 0, dueSoon: 0, overdue: 0 },
    root: null
  };

  function badgeCls(b) {
    if (b === 'On Track' || b === 'Completed') return 'green';
    if (b === 'At Risk') return 'gold';
    if (b === 'Blocked') return 'red';
    return '';
  }

  function isOverdue(dateStr, stage) {
    if (!dateStr || stage === 'launch') return false;
    return dateStr < new Date().toISOString().slice(0, 10);
  }

  function switchBarHtml() {
    return `
      <div class="adm-seg-switch" role="tablist" aria-label="Dashboard view">
        <button type="button" role="tab" aria-selected="${state.screen === 'overview'}" class="adm-seg-btn ${state.screen === 'overview' ? 'active' : ''}" data-screen="overview">
          <ion-icon name="grid-outline"></ion-icon>Overview
        </button>
        <button type="button" role="tab" aria-selected="${state.screen === 'projects-overview'}" class="adm-seg-btn ${state.screen === 'projects-overview' ? 'active' : ''}" data-screen="projects-overview">
          <ion-icon name="rocket-outline"></ion-icon>Projects Overview
        </button>
      </div>
    `;
  }

  function bindSwitch(container) {
    container.querySelectorAll('[data-screen]').forEach((b) => {
      b.addEventListener('click', () => {
        state.screen = b.dataset.screen;
        try { localStorage.setItem('adm_dash_screen', state.screen); } catch {}
        window.AdminApp.savePref?.('dashboardScreen', state.screen);
        render(container);
      });
    });
  }

  async function renderOverview(container) {
    const data = await api.get('/api/admin/dashboard');
    const { kpis, pipeline, latestUnread, upcomingConsultations, dueFollowups, pendingReviews, recentAudit } = data;
    window.AdminApp.updateBadges({ submissions: kpis.totalUnread, reviews: kpis.pendingReviewsCount });

    const valueLine = [
      kpis.openInr ? ui.formatMoney(kpis.openInr, 'INR') : '',
      kpis.openUsd ? ui.formatMoney(kpis.openUsd, 'USD') : ''
    ].filter(Boolean).join(' · ') || 'No open value yet';

    container.innerHTML = `
      <div class="adm-toolbar" style="justify-content:space-between;margin-bottom:18px;">
        <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
          ${switchBarHtml()}
          <span class="adm-muted" style="font-size:13px;">Live snapshot of your portfolio, inbox, and client pipeline.</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button type="button" class="adm-btn adm-btn-sm adm-btn-primary" data-qa="project"><ion-icon name="add-outline"></ion-icon>Case Study</button>
          <button type="button" class="adm-btn adm-btn-sm" data-qa="review"><ion-icon name="add-outline"></ion-icon>Review</button>
          <button type="button" class="adm-btn adm-btn-sm" data-qa="client"><ion-icon name="add-outline"></ion-icon>Client</button>
          <a href="/api/admin/export/data-js" class="adm-btn adm-btn-sm"><ion-icon name="download-outline"></ion-icon>Export data.js</a>
        </div>
      </div>

      <div class="adm-kpi-grid">
        <div class="adm-kpi">
          <div class="adm-kpi-label">Unread Submissions</div>
          <div class="adm-kpi-value">${kpis.totalUnread}</div>
          <div class="adm-kpi-sub">Contact ${kpis.sourceCounts.contact} · Popup ${kpis.sourceCounts.popup} · Quote ${kpis.sourceCounts.quote} · Call ${kpis.sourceCounts.consultation}</div>
        </div>
        <div class="adm-kpi">
          <div class="adm-kpi-label">Consultations</div>
          <div class="adm-kpi-value">${kpis.upcomingConsultationsCount}</div>
          <div class="adm-kpi-sub">Active booked calls awaiting follow-up</div>
        </div>
        <div class="adm-kpi">
          <div class="adm-kpi-label">Active Clients</div>
          <div class="adm-kpi-value">${kpis.activeClients}</div>
          <div class="adm-kpi-sub">${ui.esc(valueLine)}</div>
        </div>
        <div class="adm-kpi">
          <div class="adm-kpi-label">Published Content</div>
          <div class="adm-kpi-value">${kpis.publishedProjects}</div>
          <div class="adm-kpi-sub">${kpis.publishedProjects}/${kpis.totalProjects} projects · ${kpis.approvedReviews} reviews (${kpis.pendingReviewsCount} pending)</div>
        </div>
      </div>

      <div class="adm-panel" style="margin-bottom:20px;">
        <div class="adm-panel-head" style="margin-bottom:12px;">
          <h2 class="adm-panel-title">Client Pipeline</h2>
          <a href="#clients" class="adm-btn adm-btn-sm">Open Board →</a>
        </div>
        <div class="adm-pipeline-strip" style="margin-bottom:0;">
          ${pipeline.map((st) => `
            <button type="button" class="adm-stage-chip" style="--stage-color:${ui.esc(st.color)}" data-jump-stage="${ui.esc(st.key)}">
              <div class="count">${st.count}</div>
              <div class="label">${ui.esc(st.label)}</div>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="adm-grid-2">
        <div class="adm-panel">
          <div class="adm-panel-head">
            <h2 class="adm-panel-title">Latest Unread Submissions</h2>
            <a href="#submissions" class="adm-btn adm-btn-sm">View Inbox</a>
          </div>
          ${latestUnread.length ? latestUnread.map((s) => `
            <div class="adm-list-row">
              <div style="min-width:0;flex:1;">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <span class="adm-badge blue">${ui.esc(s.source)}</span>
                  <strong>${ui.esc(s.name || s.email || 'Unknown')}</strong>
                  <span class="adm-faint" style="font-size:11.5px;">${ui.relativeTime(s.createdAt)}</span>
                </div>
                <p class="adm-muted" style="font-size:12.5px;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                  ${ui.esc(s.preferredDate ? `${s.preferredDate} ${s.preferredTime} — ${s.message}` : (s.message || s.need || s.email))}
                </p>
              </div>
              <a href="#submissions" class="adm-btn adm-btn-sm">Open</a>
            </div>
          `).join('') : `<div class="adm-empty">All caught up — no unread inquiries.</div>`}
        </div>

        <div class="adm-panel">
          <div class="adm-panel-head">
            <h2 class="adm-panel-title">Follow-Ups &amp; Calls</h2>
            <a href="#clients" class="adm-btn adm-btn-sm">All Clients</a>
          </div>
          ${dueFollowups.length || upcomingConsultations.length ? `
            ${upcomingConsultations.slice(0, 3).map((s) => `
              <div class="adm-list-row">
                <div>
                  <div style="display:flex;align-items:center;gap:8px;">
                    <span class="adm-badge gold">Call</span>
                    <strong>${ui.esc(s.name || s.email || s.phone)}</strong>
                  </div>
                  <p class="adm-muted" style="font-size:12.5px;margin-top:3px;">${ui.esc(s.preferredDate || 'TBD')} · ${ui.esc(s.preferredTime || '')}</p>
                </div>
                <a href="#submissions" class="adm-btn adm-btn-sm">View</a>
              </div>
            `).join('')}
            ${dueFollowups.slice(0, 3).map((c) => `
              <div class="adm-list-row">
                <div>
                  <div style="display:flex;align-items:center;gap:8px;">
                    <span class="adm-badge">Follow-up</span>
                    <strong>${ui.esc(c.company || c.name)}</strong>
                  </div>
                  <p class="adm-muted" style="font-size:12.5px;margin-top:3px;">Due ${ui.esc(c.nextFollowupAt)} · ${ui.esc(c.projectTitle || c.stage)}</p>
                </div>
                <a href="#clients" class="adm-btn adm-btn-sm">Open</a>
              </div>
            `).join('')}
          ` : `<div class="adm-empty">No upcoming calls or follow-ups scheduled.</div>`}
        </div>
      </div>

      <div class="adm-grid-2">
        <div class="adm-panel">
          <div class="adm-panel-head">
            <h2 class="adm-panel-title">Pending Client Reviews</h2>
            <a href="#reviews" class="adm-btn adm-btn-sm">Manage Reviews</a>
          </div>
          ${pendingReviews.length ? pendingReviews.map((r) => `
            <div class="adm-list-row">
              <div style="min-width:0;flex:1;">
                <strong>${ui.esc(r.name)}</strong> <span class="adm-faint">${ui.esc(r.role)}</span>
                <p class="adm-muted" style="font-size:12.5px;margin-top:3px;">"${ui.esc(r.quote.slice(0, 110))}${r.quote.length > 110 ? '…' : ''}"</p>
              </div>
              <button type="button" class="adm-btn adm-btn-sm adm-btn-primary" data-approve-review="${r.id}">Approve</button>
            </div>
          `).join('') : `<div class="adm-empty">No pending reviews awaiting approval.</div>`}
        </div>

        <div class="adm-panel">
          <div class="adm-panel-head">
            <h2 class="adm-panel-title">Recent Activity</h2>
            <a href="#settings" class="adm-btn adm-btn-sm">Audit Log</a>
          </div>
          ${recentAudit.length ? recentAudit.map((a) => `
            <div class="adm-list-row">
              <div style="min-width:0;flex:1;">
                <span style="font-size:13px;">${ui.esc(a.summary || `${a.action} ${a.entity_type}`)}</span>
                <div class="adm-faint" style="font-size:11.5px;margin-top:2px;">${ui.esc(a.user_name)} · ${ui.relativeTime(a.created_at)}</div>
              </div>
              <span class="adm-badge">${ui.esc(a.action)}</span>
            </div>
          `).join('') : `<div class="adm-empty">No activity recorded yet.</div>`}
        </div>
      </div>
    `;

    bindSwitch(container);
    container.querySelectorAll('[data-jump-stage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        try { sessionStorage.setItem('adm_client_stage_filter', btn.dataset.jumpStage); } catch {}
        window.AdminApp.go('#clients');
      });
    });
    container.querySelectorAll('[data-qa]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.qa;
        if (target === 'project') { window.AdminApp.go('#projects'); setTimeout(() => window.AdminProjects.openEditor?.(null), 180); }
        if (target === 'review') { window.AdminApp.go('#reviews'); setTimeout(() => window.AdminReviews.openEditor?.(null), 180); }
        if (target === 'client') { window.AdminApp.go('#clients'); setTimeout(() => window.AdminClients.openEditor?.(null), 180); }
      });
    });
    container.querySelectorAll('[data-approve-review]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await api.patch(`/api/admin/testimonials/${btn.dataset.approveReview}/status`, { approvalStatus: 'approved' });
          ui.toast('Review approved and live.', 'success');
          renderOverview(container);
        } catch (err) { ui.toast(err.message, 'error'); }
      });
    });
  }

  async function loadPO() {
    const qs = new URLSearchParams({
      search: state.search,
      stage: state.stage,
      priority: state.priority,
      sort: state.sort
    });
    const res = await api.get(`/api/admin/active-projects?${qs}`);
    state.poItems = res.items || [];
    state.poStats = res.stats || state.poStats;
    paintPO();
  }

  function paintPO() {
    const el = state.root;
    if (!el) return;
    const st = state.poStats;

    el.innerHTML = `
      <div class="adm-toolbar" style="justify-content:space-between;margin-bottom:18px;">
        <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
          ${switchBarHtml()}
          <span class="adm-muted" style="font-size:13px;">Running projects across Planning → Launch.</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="adm-btn adm-btn-sm ${state.poView === 'bars' ? 'adm-btn-primary' : ''}" data-poview="bars">
            <ion-icon name="analytics-outline"></ion-icon>Stage Progress Bars
          </button>
          <button type="button" class="adm-btn adm-btn-sm ${state.poView === 'kanban' ? 'adm-btn-primary' : ''}" data-poview="kanban">
            <ion-icon name="albums-outline"></ion-icon>Kanban Board
          </button>
          <button type="button" class="adm-btn adm-btn-primary" data-po-new>
            <ion-icon name="add-outline"></ion-icon>New Project
          </button>
        </div>
      </div>

      <div class="adm-kpi-grid" style="margin-bottom:18px;">
        <div class="adm-kpi">
          <div class="adm-kpi-label">Running Projects</div>
          <div class="adm-kpi-value">${st.total}</div>
          <div class="adm-kpi-sub">${st.dueSoon} due within 7 days</div>
        </div>
        <div class="adm-kpi">
          <div class="adm-kpi-label">Average Progress</div>
          <div class="adm-kpi-value">${st.avgProgress}%</div>
          <div class="adm-kpi-sub">Across all active builds</div>
        </div>
        <div class="adm-kpi">
          <div class="adm-kpi-label">On Track</div>
          <div class="adm-kpi-value">${st.onTrack}</div>
          <div class="adm-kpi-sub">Healthy delivery pace</div>
        </div>
        <div class="adm-kpi">
          <div class="adm-kpi-label">At Risk / Blocked</div>
          <div class="adm-kpi-value" style="color:${st.atRisk > 0 ? 'var(--adm-gold)' : 'inherit'};">${st.atRisk}</div>
          <div class="adm-kpi-sub">${st.overdue} overdue item(s)</div>
        </div>
      </div>

      <div class="adm-toolbar">
        <div class="adm-search">
          <ion-icon name="search-outline"></ion-icon>
          <input type="search" class="adm-input" placeholder="Search project, client, owner..." value="${ui.esc(state.search)}" data-po-search>
        </div>
        <select class="adm-select" style="width:auto;" data-po-stage>
          <option value="all" ${state.stage === 'all' ? 'selected' : ''}>All Stages</option>
          ${PO_STAGES.map((s) => `<option value="${s.key}" ${state.stage === s.key ? 'selected' : ''}>${s.label}</option>`).join('')}
        </select>
        <select class="adm-select" style="width:auto;" data-po-prio>
          <option value="all" ${state.priority === 'all' ? 'selected' : ''}>All Priorities</option>
          <option value="high" ${state.priority === 'high' ? 'selected' : ''}>High Priority</option>
          <option value="medium" ${state.priority === 'medium' ? 'selected' : ''}>Medium Priority</option>
          <option value="low" ${state.priority === 'low' ? 'selected' : ''}>Low Priority</option>
        </select>
        <select class="adm-select" style="width:auto;margin-left:auto;" data-po-sort>
          <option value="due_date" ${state.sort === 'due_date' ? 'selected' : ''}>Sort: Due Date</option>
          <option value="progress" ${state.sort === 'progress' ? 'selected' : ''}>Sort: Progress</option>
          <option value="priority" ${state.sort === 'priority' ? 'selected' : ''}>Sort: Priority</option>
          <option value="updated" ${state.sort === 'updated' ? 'selected' : ''}>Sort: Recently Updated</option>
        </select>
      </div>

      ${!state.poItems.length ? `<div class="adm-empty">No running projects match your filters.</div>` : (
        state.poView === 'bars' ? `
          <div class="adm-po-list">
            ${state.poItems.map((p) => {
              const stageIdx = PO_STAGES.findIndex((s) => s.key === p.stage);
              const overdue = isOverdue(p.dueDate, p.stage);
              return `
                <div class="adm-po-row">
                  <div style="display:flex;align-items:center;gap:12px;min-width:0;cursor:pointer;" data-po-open="${p.id}">
                    <div class="adm-user-avatar" style="width:36px;height:36px;font-size:12px;" title="${ui.esc(p.ownerName)}">${ui.esc(p.ownerInitials)}</div>
                    <div style="min-width:0;">
                      <div style="display:flex;align-items:center;gap:7px;">
                        <span class="adm-priority-dot ${ui.esc(p.priority)}" title="${ui.esc(p.priority)} priority"></span>
                        <strong style="font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ui.esc(p.title)}</strong>
                      </div>
                      <div class="adm-faint" style="font-size:12px;">${ui.esc(p.client || 'Internal')} · ${ui.esc(p.ownerName)}</div>
                    </div>
                  </div>

                  <div class="adm-po-segments" role="group" aria-label="Stage progress for ${ui.esc(p.title)}">
                    ${PO_STAGES.map((stObj, i) => `
                      <button type="button" class="adm-po-seg ${i < stageIdx ? 'done' : i === stageIdx ? 'current' : ''}" data-po-setstage="${p.id}:${stObj.key}" title="Move to ${stObj.label}">
                        <span class="adm-po-seg-bar"></span>
                        <span class="adm-po-seg-lbl">${stObj.label}</span>
                      </button>
                    `).join('')}
                  </div>

                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end;">
                    <span class="adm-mono" style="font-weight:700;min-width:36px;text-align:right;">${p.progress}%</span>
                    <span class="adm-badge ${badgeCls(p.badge)}">${ui.esc(p.badge)}</span>
                    ${p.dueDate ? `<span class="adm-badge ${overdue ? 'red' : ''}">${ui.esc(p.dueDate)}</span>` : ''}
                    <button type="button" class="adm-btn adm-btn-sm" data-po-open="${p.id}">Details</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `
          <div class="adm-po-kanban">
            ${PO_STAGES.map((stObj) => {
              const cols = state.poItems.filter((p) => p.stage === stObj.key);
              return `
                <div class="adm-po-col" style="--stage-color:${stObj.color}" data-po-drop="${stObj.key}">
                  <div class="adm-kanban-head">
                    <h3>${stObj.label}</h3>
                    <span class="adm-badge">${cols.length}</span>
                  </div>
                  <div class="adm-po-col-body">
                    ${cols.map((p) => {
                      const overdue = isOverdue(p.dueDate, p.stage);
                      return `
                        <div class="adm-client-card" draggable="true" data-po-drag="${p.id}" data-po-open="${p.id}">
                          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
                            <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                              <span class="adm-priority-dot ${ui.esc(p.priority)}"></span>
                              <strong style="font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ui.esc(p.title)}</strong>
                            </div>
                          </div>
                          <div class="adm-faint" style="font-size:11.5px;margin-bottom:8px;">${ui.esc(p.client)}</div>
                          <div style="height:4px;background:var(--adm-border);overflow:hidden;margin-bottom:8px;">
                            <div style="height:100%;width:${p.progress}%;background:${stObj.color};"></div>
                          </div>
                          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                            <div class="adm-user-avatar" style="width:24px;height:24px;font-size:10px;" title="${ui.esc(p.ownerName)}">${ui.esc(p.ownerInitials)}</div>
                            <div style="display:flex;gap:4px;align-items:center;">
                              <span class="adm-badge ${badgeCls(p.badge)}" style="font-size:10px;padding:1px 5px;">${ui.esc(p.badge)}</span>
                              ${p.dueDate ? `<span class="adm-badge ${overdue ? 'red' : ''}" style="font-size:10px;padding:1px 5px;">${ui.esc(p.dueDate.slice(5))}</span>` : ''}
                            </div>
                          </div>
                        </div>`;
                    }).join('')}
                    ${!cols.length ? `<div class="adm-faint" style="font-size:11.5px;text-align:center;margin:auto;padding:18px 4px;">Drop here</div>` : ''}
                  </div>
                </div>`;
            }).join('')}
          </div>
        `
      )}
    `;

    bindSwitch(el);
    el.querySelectorAll('[data-poview]').forEach((b) => b.addEventListener('click', () => {
      state.poView = b.dataset.poview;
      try { localStorage.setItem('adm_po_view', state.poView); } catch {}
      window.AdminApp.savePref?.('poView', state.poView);
      paintPO();
    }));
    el.querySelector('[data-po-search]')?.addEventListener('input', ui.debounce((e) => { state.search = e.target.value; loadPO(); }, 200));
    el.querySelector('[data-po-stage]')?.addEventListener('change', (e) => { state.stage = e.target.value; loadPO(); });
    el.querySelector('[data-po-prio]')?.addEventListener('change', (e) => { state.priority = e.target.value; loadPO(); });
    el.querySelector('[data-po-sort]')?.addEventListener('change', (e) => { state.sort = e.target.value; loadPO(); });
    el.querySelector('[data-po-new]')?.addEventListener('click', () => openPODrawer(null));
    el.querySelectorAll('[data-po-open]').forEach((b) => b.addEventListener('click', () => {
      const p = state.poItems.find((x) => x.id === Number(b.dataset.poOpen));
      if (p) openPODrawer(p);
    }));

    // Click any progress segment to jump stage & sync both views
    el.querySelectorAll('[data-po-setstage]').forEach((btn) => btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const [idStr, nextStage] = btn.dataset.poSetstage.split(':');
      try {
        await api.patch(`/api/admin/active-projects/${idStr}/stage`, { stage: nextStage });
        ui.toast(`Updated stage → ${PO_STAGES.find((s) => s.key === nextStage)?.label}`, 'success');
        loadPO();
      } catch (err) { ui.toast(err.message, 'error'); }
    }));

    // Kanban drag & drop
    let dragId = null;
    el.querySelectorAll('[data-po-drag]').forEach((card) => {
      card.addEventListener('dragstart', () => { dragId = Number(card.dataset.poDrag); card.classList.add('dragging'); });
      card.addEventListener('dragend', () => { card.classList.remove('dragging'); el.querySelectorAll('.drag-over').forEach((x) => x.classList.remove('drag-over')); });
    });
    el.querySelectorAll('[data-po-drop]').forEach((col) => {
      col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('drag-over'); });
      col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
      col.addEventListener('drop', async (e) => {
        e.preventDefault();
        col.classList.remove('drag-over');
        if (!dragId) return;
        const nextStage = col.dataset.poDrop;
        const item = state.poItems.find((x) => x.id === dragId);
        if (!item || item.stage === nextStage) return;
        try {
          await api.patch(`/api/admin/active-projects/${dragId}/stage`, { stage: nextStage });
          ui.toast(`Moved "${item.title}" → ${PO_STAGES.find((s) => s.key === nextStage)?.label}`, 'success');
          loadPO();
        } catch (err) { ui.toast(err.message, 'error'); }
      });
    });
  }

  function openPODrawer(existing) {
    const isNew = !existing;
    const d = JSON.parse(JSON.stringify(existing || {
      title: '', client: '', ownerName: 'Nitesh Yadav', stage: 'planning',
      progress: 15, priority: 'medium', badge: 'On Track', dueDate: '', notes: ''
    }));
    const { el, close } = ui.openDrawer({
      title: isNew ? 'New Running Project' : d.title,
      width: 580,
      bodyHtml: `
        <div class="adm-field"><label>Project Title *</label><input class="adm-input" data-f="title" value="${ui.esc(d.title)}" placeholder="e.g. Client Mobile App v2"></div>
        <div class="adm-form-row">
          <div class="adm-field"><label>Client</label><input class="adm-input" data-f="client" value="${ui.esc(d.client)}" placeholder="Company or Client"></div>
          <div class="adm-field"><label>Owner</label><input class="adm-input" data-f="ownerName" value="${ui.esc(d.ownerName)}" placeholder="Nitesh Yadav"></div>
        </div>
        <div class="adm-form-row-3">
          <div class="adm-field">
            <label>Stage</label>
            <select class="adm-select" data-f="stage">
              ${PO_STAGES.map((s) => `<option value="${s.key}" ${d.stage === s.key ? 'selected' : ''}>${s.label}</option>`).join('')}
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
          <div class="adm-field">
            <label>Status Badge</label>
            <select class="adm-select" data-f="badge">
              ${['On Track', 'At Risk', 'Blocked', 'Completed'].map((b) => `<option value="${b}" ${d.badge === b ? 'selected' : ''}>${b}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="adm-form-row">
          <div class="adm-field">
            <label>Progress: <strong data-prog-lbl>${d.progress}%</strong></label>
            <input type="range" min="0" max="100" step="1" data-f="progress" value="${d.progress}" style="accent-color:var(--adm-accent);margin-top:8px;">
          </div>
          <div class="adm-field"><label>Due Date</label><input type="date" class="adm-input" data-f="dueDate" value="${ui.esc(d.dueDate)}"></div>
        </div>
        <div class="adm-field"><label>Notes &amp; Next Milestone</label><textarea class="adm-textarea" data-f="notes">${ui.esc(d.notes)}</textarea></div>
      `,
      footHtml: `
        ${!isNew ? `<button type="button" class="adm-btn adm-btn-danger" style="margin-right:auto;" data-po-del>Delete</button>` : ''}
        <button type="button" class="adm-btn" data-close>Cancel</button>
        <button type="button" class="adm-btn adm-btn-primary" data-po-save>${isNew ? 'Create Project' : 'Save Changes'}</button>
      `
    });
    el.querySelectorAll('[data-f]').forEach((inp) => inp.addEventListener('input', () => {
      d[inp.dataset.f] = inp.dataset.f === 'progress' ? Number(inp.value) : inp.value;
      if (inp.dataset.f === 'progress') el.querySelector('[data-prog-lbl]').textContent = `${d.progress}%`;
    }));
    el.querySelector('[data-po-save]').addEventListener('click', async () => {
      try {
        if (isNew) await api.post('/api/admin/active-projects', d);
        else await api.put(`/api/admin/active-projects/${existing.id}`, d);
        ui.toast(isNew ? 'Project created.' : 'Project updated.', 'success');
        close(); loadPO();
      } catch (err) { ui.toast(err.message, 'error'); }
    });
    el.querySelector('[data-po-del]')?.addEventListener('click', async () => {
      const ok = await ui.confirmModal({ title: 'Delete Running Project', message: `Remove "${d.title}" from Projects Overview?` });
      if (!ok) return;
      try { await api.del(`/api/admin/active-projects/${existing.id}`); close(); loadPO(); }
      catch (err) { ui.toast(err.message, 'error'); }
    });
  }

  async function render(container) {
    state.root = container;
    if (window.AdminApp?.getPref) {
      state.screen = window.AdminApp.getPref('dashboardScreen', state.screen);
      state.poView = window.AdminApp.getPref('poView', state.poView);
    }
    if (state.screen === 'projects-overview') {
      await loadPO();
    } else {
      await renderOverview(container);
    }
  }

  return { render };
})();
