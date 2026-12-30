'use strict';

window.AdminApp = (function () {
  const api = window.AdminAPI;
  const ui = window.AdminUI;
  const root = document.getElementById('admin-root');

  let currentUser = null;
  let badges = { submissions: 0, reviews: 0 };

  function getPref(key, fallback) {
    const val = currentUser?.preferences?.[key];
    if (val !== undefined && val !== null && val !== '') return val;
    try { return localStorage.getItem(`adm_pref_${key}`) || fallback; } catch { return fallback; }
  }

  function savePref(key, value) {
    if (currentUser) {
      currentUser.preferences = { ...(currentUser.preferences || {}), [key]: value };
    }
    try { localStorage.setItem(`adm_pref_${key}`, value); } catch {}
    api.patch('/api/auth/preferences', { [key]: value }).catch(() => {});
  }

  function applySavedTheme() {
    const pref = currentUser?.preferences?.theme;
    if (pref === 'light') {
      document.documentElement.setAttribute('data-theme', 'light');
      try { localStorage.setItem('nitesh_theme_v1', 'light'); } catch {}
    } else if (pref === 'dark') {
      document.documentElement.removeAttribute('data-theme');
      try { localStorage.setItem('nitesh_theme_v1', 'dark'); } catch {}
    }
  }

  const ROUTES = {
    dashboard: { title: 'Dashboard', render: () => window.AdminDashboard.render },
    projects: { title: 'Case Studies', render: () => window.AdminProjects.render },
    reviews: { title: 'Reviews', render: () => window.AdminReviews.render },
    services: { title: 'Services', render: () => window.AdminServices.render },
    team: { title: 'Team Members', render: () => window.AdminTeam.render },
    media: { title: 'Media Gallery', render: () => window.AdminMedia.render },
    submissions: { title: 'Submissions Inbox', render: () => window.AdminSubmissions.render },
    companies: { title: 'Companies', render: () => window.AdminCompanies.render },
    clients: { title: 'Client Pipeline', render: () => window.AdminClients.render },
    settings: { title: 'Settings & Backup', render: () => window.AdminSettings.render }
  };

  function getRoute() {
    const raw = (window.location.hash || '#dashboard').replace(/^#\/?/, '').split('?')[0];
    return ROUTES[raw] ? raw : 'dashboard';
  }

  function toggleTheme() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const next = isLight ? 'dark' : 'light';
    if (next === 'light') document.documentElement.setAttribute('data-theme', 'light');
    else document.documentElement.removeAttribute('data-theme');
    try { localStorage.setItem('nitesh_theme_v1', next); } catch {}
    savePref('theme', next);
    const icon = document.querySelector('[data-theme-icon]');
    if (icon) icon.setAttribute('name', next === 'light' ? 'moon-outline' : 'sunny-outline');
  }

  function updateBadges(next = {}) {
    if (next.submissions !== undefined) badges.submissions = next.submissions;
    if (next.reviews !== undefined) badges.reviews = next.reviews;
    const subEl = document.querySelector('[data-badge="submissions"]');
    const revEl = document.querySelector('[data-badge="reviews"]');
    if (subEl) { subEl.textContent = badges.submissions; subEl.style.display = badges.submissions > 0 ? 'inline-flex' : 'none'; }
    if (revEl) { revEl.textContent = badges.reviews; revEl.style.display = badges.reviews > 0 ? 'inline-flex' : 'none'; }
  }

  function renderForgotPassword() {
    root.className = '';
    root.innerHTML = `
      <main class="adm-login-page">
        <form class="adm-login-card" data-forgot-form>
          <span class="adm-eyebrow"><span class="adm-eyebrow-dot"></span>Password Recovery</span>
          <h1>Forgot password?</h1>
          <p class="adm-login-sub">Enter your admin email and we'll send a 30-minute reset link via SMTP.</p>
          <div class="adm-field">
            <label for="adm-forgot-email">Admin Email</label>
            <input id="adm-forgot-email" class="adm-input" type="email" name="email" autocomplete="email" placeholder="admin@developers.w3share.in" required>
          </div>
          <button type="submit" class="adm-btn adm-btn-primary" style="width:100%;height:42px;margin-top:6px;">
            <span>Send Reset Link</span>
            <ion-icon name="mail-outline"></ion-icon>
          </button>
          <div data-forgot-msg></div>
          <p class="adm-faint" style="margin-top:18px;font-size:12px;text-align:center;">
            <a href="#login" data-back-login style="text-decoration:underline;text-underline-offset:3px;">← Back to sign in</a>
          </p>
        </form>
      </main>
    `;
    root.querySelector('[data-back-login]')?.addEventListener('click', (e) => { e.preventDefault(); renderLogin(); });
    const form = root.querySelector('[data-forgot-form]');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msgBox = root.querySelector('[data-forgot-msg]');
      const btn = form.querySelector('button[type="submit"]');
      msgBox.innerHTML = '';
      btn.disabled = true;
      try {
        const res = await api.post('/api/auth/forgot-password', { email: form.elements.email.value.trim() });
        msgBox.innerHTML = `<div style="margin-top:12px;padding:10px 12px;border:1px solid rgba(16,185,129,.4);color:#6ee7b7;font-size:12.5px;">${ui.esc(res.message || 'Check your inbox for the reset link.')}</div>`;
      } catch (err) {
        msgBox.innerHTML = `<div class="adm-login-error">${ui.esc(err.message)}</div>`;
      } finally {
        btn.disabled = false;
      }
    });
  }

  function renderResetPassword(token) {
    root.className = '';
    root.innerHTML = `
      <main class="adm-login-page">
        <form class="adm-login-card" data-reset-form>
          <span class="adm-eyebrow"><span class="adm-eyebrow-dot"></span>Set New Password</span>
          <h1>Reset password</h1>
          <p class="adm-login-sub">Choose a strong password (at least 8 characters). All other sessions will be signed out.</p>
          <div class="adm-field">
            <label for="adm-reset-pw">New Password</label>
            <input id="adm-reset-pw" class="adm-input" type="password" name="newPassword" minlength="8" autocomplete="new-password" placeholder="••••••••••••" required>
          </div>
          <div class="adm-field">
            <label for="adm-reset-pw2">Confirm New Password</label>
            <input id="adm-reset-pw2" class="adm-input" type="password" name="confirmPassword" minlength="8" autocomplete="new-password" placeholder="••••••••••••" required>
          </div>
          <button type="submit" class="adm-btn adm-btn-primary" style="width:100%;height:42px;margin-top:6px;">
            <span>Update Password</span>
            <ion-icon name="checkmark-outline"></ion-icon>
          </button>
          <div data-reset-msg></div>
          <p class="adm-faint" style="margin-top:18px;font-size:12px;text-align:center;">
            <a href="#login" data-back-login style="text-decoration:underline;text-underline-offset:3px;">← Back to sign in</a>
          </p>
        </form>
      </main>
    `;
    root.querySelector('[data-back-login]')?.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.hash = '';
      renderLogin();
    });
    const form = root.querySelector('[data-reset-form]');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msgBox = root.querySelector('[data-reset-msg]');
      const pw1 = form.elements.newPassword.value;
      const pw2 = form.elements.confirmPassword.value;
      if (pw1 !== pw2) {
        msgBox.innerHTML = `<div class="adm-login-error">Passwords do not match.</div>`;
        return;
      }
      const btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      msgBox.innerHTML = '';
      try {
        await api.post('/api/auth/reset-password', { token, newPassword: pw1 });
        ui.toast('Password updated! Please sign in.', 'success');
        window.location.hash = '';
        renderLogin();
      } catch (err) {
        msgBox.innerHTML = `<div class="adm-login-error">${ui.esc(err.message)}</div>`;
      } finally {
        btn.disabled = false;
      }
    });
  }

  function renderLogin() {
    root.className = '';
    root.innerHTML = `
      <main class="adm-login-page">
        <form class="adm-login-card" data-login-form>
          <span class="adm-eyebrow"><span class="adm-eyebrow-dot"></span>Admin Access</span>
          <h1>Sign in</h1>
          <p class="adm-login-sub">Manage case studies, reviews, inquiries, and client pipeline.</p>
          <div class="adm-field">
            <label for="adm-email">Email</label>
            <input id="adm-email" class="adm-input" type="email" name="email" autocomplete="email" placeholder="admin@developers.w3share.in" required>
          </div>
          <div class="adm-field">
            <label for="adm-password">Password</label>
            <div style="position:relative;">
              <input id="adm-password" class="adm-input" type="password" name="password" autocomplete="current-password" placeholder="••••••••••••" required style="padding-right:40px;">
              <button type="button" data-pw-toggle aria-label="Toggle password" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);color:var(--adm-faint);font-size:18px;display:grid;place-items:center;">
                <ion-icon name="eye-outline"></ion-icon>
              </button>
            </div>
          </div>
          <button type="submit" class="adm-btn adm-btn-primary" style="width:100%;height:42px;margin-top:6px;">
            <span>Sign in to Admin</span>
            <ion-icon name="arrow-forward-outline"></ion-icon>
          </button>
          <div data-login-error></div>
          <p class="adm-faint" style="margin-top:14px;font-size:12px;text-align:center;">
            <a href="#forgot" data-go-forgot style="color:var(--adm-accent,#60a5fa);text-decoration:underline;text-underline-offset:3px;">Forgot password?</a>
          </p>
          <p class="adm-faint" style="margin-top:10px;font-size:12px;text-align:center;">
            <a href="./" style="text-decoration:underline;text-underline-offset:3px;">← Back to public portfolio</a>
          </p>
        </form>
      </main>
    `;

    root.querySelector('[data-go-forgot]')?.addEventListener('click', (e) => {
      e.preventDefault();
      renderForgotPassword();
    });

    const form = root.querySelector('[data-login-form]');
    const pw = root.querySelector('#adm-password');
    const toggle = root.querySelector('[data-pw-toggle]');
    toggle.addEventListener('click', () => {
      const show = pw.type === 'password';
      pw.type = show ? 'text' : 'password';
      toggle.querySelector('ion-icon').setAttribute('name', show ? 'eye-off-outline' : 'eye-outline');
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = root.querySelector('[data-login-error]');
      const btn = form.querySelector('button[type="submit"]');
      errBox.innerHTML = '';
      btn.disabled = true;
      try {
        const res = await api.post('/api/auth/login', {
          email: form.elements.email.value.trim(),
          password: form.elements.password.value
        });
        currentUser = res.user;
        applySavedTheme();
        renderShell();
        const targetRoute = window.location.hash ? getRoute() : (currentUser?.preferences?.defaultRoute || 'dashboard');
        navigate(targetRoute);
      } catch (err) {
        errBox.innerHTML = `<div class="adm-login-error">${ui.esc(err.message)}</div>`;
      } finally {
        btn.disabled = false;
      }
    });
  }

  function renderShell() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const initials = (currentUser?.name || 'A').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    root.className = '';
    root.innerHTML = `
      <div class="adm-shell">
        <div class="adm-sidebar-overlay" data-sidebar-overlay></div>
        <aside class="adm-sidebar" data-sidebar>
          <div class="adm-brand">
            <div>
              <div class="adm-brand-title"><span>Nitesh</span><span class="adm-brand-dot"></span></div>
              <div class="adm-brand-sub">Portfolio Admin</div>
            </div>
            <button type="button" class="adm-btn adm-btn-icon sm" data-sidebar-close style="display:none;" aria-label="Close menu">
              <ion-icon name="close-outline"></ion-icon>
            </button>
          </div>
          <nav class="adm-nav" aria-label="Admin navigation">
            <div>
              <div class="adm-nav-group-label">Overview</div>
              <a href="#dashboard" class="adm-nav-link" data-route="dashboard"><ion-icon name="grid-outline"></ion-icon><span>Dashboard</span></a>
            </div>
            <div>
              <div class="adm-nav-group-label">Content</div>
              <a href="#projects" class="adm-nav-link" data-route="projects"><ion-icon name="briefcase-outline"></ion-icon><span>Case Studies</span></a>
              <a href="#reviews" class="adm-nav-link" data-route="reviews"><ion-icon name="star-outline"></ion-icon><span>Reviews</span><span class="adm-nav-badge" data-badge="reviews" style="display:none;">0</span></a>
              <a href="#services" class="adm-nav-link" data-route="services"><ion-icon name="layers-outline"></ion-icon><span>Services</span></a>
              <a href="#team" class="adm-nav-link" data-route="team"><ion-icon name="people-circle-outline"></ion-icon><span>Team Members</span></a>
              <a href="#media" class="adm-nav-link" data-route="media"><ion-icon name="images-outline"></ion-icon><span>Media Gallery</span></a>
            </div>
            <div>
              <div class="adm-nav-group-label">Inbox &amp; CRM</div>
              <a href="#submissions" class="adm-nav-link" data-route="submissions"><ion-icon name="mail-unread-outline"></ion-icon><span>Submissions</span><span class="adm-nav-badge" data-badge="submissions" style="display:none;">0</span></a>
              <a href="#companies" class="adm-nav-link" data-route="companies"><ion-icon name="business-outline"></ion-icon><span>Companies</span></a>
              <a href="#clients" class="adm-nav-link" data-route="clients"><ion-icon name="people-outline"></ion-icon><span>Clients</span></a>
            </div>
            <div>
              <div class="adm-nav-group-label">System</div>
              <a href="#settings" class="adm-nav-link" data-route="settings"><ion-icon name="settings-outline"></ion-icon><span>Settings &amp; Backup</span></a>
            </div>
          </nav>
          <div class="adm-sidebar-foot">
            <div class="adm-user-avatar">${ui.esc(initials)}</div>
            <div class="adm-user-meta">
              <div class="adm-user-name">${ui.esc(currentUser?.name || 'Admin')}</div>
              <div class="adm-user-email">${ui.esc(currentUser?.email || '')}</div>
            </div>
            <button type="button" class="adm-btn adm-btn-icon sm" data-logout title="Sign out" aria-label="Sign out">
              <ion-icon name="log-out-outline"></ion-icon>
            </button>
          </div>
        </aside>
        <div class="adm-main">
          <header class="adm-topbar">
            <button type="button" class="adm-menu-btn" data-menu-open aria-label="Open menu">
              <ion-icon name="menu-outline" style="font-size:20px;"></ion-icon>
            </button>
            <h1 class="adm-topbar-title" data-page-title>Dashboard</h1>
            <div class="adm-topbar-actions">
              <div class="adm-notif-wrap" data-notif-wrap>
                <button type="button" class="adm-btn adm-btn-icon" data-notif-btn title="Consultation & follow-up reminders" aria-label="Reminders">
                  <ion-icon name="notifications-outline"></ion-icon>
                  <span class="adm-notif-badge" data-notif-badge style="display:none;">0</span>
                </button>
                <div class="adm-notif-panel" data-notif-panel role="region" aria-label="Reminders">
                  <div class="adm-notif-head">
                    <span>Reminders</span>
                    <span class="adm-faint" data-notif-sub>0 upcoming</span>
                  </div>
                  <div class="adm-notif-body" data-notif-body>
                    <div class="adm-empty" style="border:none;padding:24px 14px;">Loading...</div>
                  </div>
                </div>
              </div>
              <button type="button" class="adm-btn adm-btn-icon" data-theme-toggle title="Toggle light/dark mode" aria-label="Toggle theme">
                <ion-icon data-theme-icon name="${isLight ? 'moon-outline' : 'sunny-outline'}"></ion-icon>
              </button>
              <a href="./" target="_blank" rel="noopener" class="adm-btn adm-btn-sm">
                <span>Live Site</span>
                <ion-icon name="open-outline"></ion-icon>
              </a>
            </div>
          </header>
          <main class="adm-content" id="admin-view"></main>
        </div>
      </div>
    `;

    const sidebar = root.querySelector('[data-sidebar]');
    const overlay = root.querySelector('[data-sidebar-overlay]');
    const closeMenu = () => { sidebar.classList.remove('open'); overlay.classList.remove('open'); };
    root.querySelector('[data-menu-open]')?.addEventListener('click', () => {
      sidebar.classList.add('open'); overlay.classList.add('open');
    });
    overlay?.addEventListener('click', closeMenu);
    root.querySelectorAll('[data-route]').forEach((a) => a.addEventListener('click', closeMenu));
    root.querySelector('[data-theme-toggle]')?.addEventListener('click', toggleTheme);
    const notifWrap = root.querySelector('[data-notif-wrap]');
    const notifPanel = root.querySelector('[data-notif-panel]');
    root.querySelector('[data-notif-btn]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      notifPanel?.classList.toggle('open');
    });
    document.addEventListener('click', (e) => {
      if (notifWrap && !notifWrap.contains(e.target)) notifPanel?.classList.remove('open');
    });
    root.querySelector('[data-logout]')?.addEventListener('click', async () => {
      try { await api.post('/api/auth/logout'); } catch {}
      currentUser = null;
      renderLogin();
    });
  }

  async function refreshBadges() {
    try {
      const dash = await api.get('/api/admin/dashboard');
      updateBadges({
        submissions: dash.kpis.totalUnread,
        reviews: dash.kpis.pendingReviewsCount
      });
      renderReminders(dash.reminders || []);
    } catch {}
  }

  function renderReminders(list) {
    const badge = document.querySelector('[data-notif-badge]');
    const sub = document.querySelector('[data-notif-sub]');
    const body = document.querySelector('[data-notif-body]');
    if (badge) {
      badge.textContent = list.length;
      badge.style.display = list.length > 0 ? 'inline-flex' : 'none';
    }
    if (sub) sub.textContent = `${list.length} active`;
    if (!body) return;
    if (!list.length) {
      body.innerHTML = `<div class="adm-empty" style="border:none;padding:24px 14px;">No reminders right now.</div>`;
      return;
    }
    const cls = (u) => u === 'overdue' ? 'red' : u === 'today' ? 'gold' : u === 'tomorrow' ? 'blue' : '';
    const lbl = (u) => u === 'overdue' ? 'Overdue' : u === 'today' ? 'Today' : u === 'tomorrow' ? 'Tomorrow' : 'Upcoming';
    body.innerHTML = list.map((r) => `
      <a href="${ui.esc(r.href)}" class="adm-notif-item" data-notif-link="${ui.esc(r.source || '')}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <strong style="font-size:13px;">${ui.esc(r.title)}</strong>
          <span class="adm-badge ${cls(r.urgency)}" style="font-size:10px;padding:1px 6px;">${lbl(r.urgency)}</span>
        </div>
        <div class="adm-muted" style="font-size:12px;">${ui.esc(r.meta)}</div>
        ${r.note ? `<div class="adm-faint" style="font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${ui.esc(r.note)}</div>` : ''}
      </a>
    `).join('');
    body.querySelectorAll('[data-notif-link]').forEach((a) => {
      a.addEventListener('click', () => {
        document.querySelector('[data-notif-panel]')?.classList.remove('open');
      });
    });
  }

  async function navigate(route) {
    const key = ROUTES[route] ? route : 'dashboard';
    const def = ROUTES[key];
    const titleEl = document.querySelector('[data-page-title]');
    const viewEl = document.getElementById('admin-view');
    if (titleEl) titleEl.textContent = def.title;
    document.querySelectorAll('[data-route]').forEach((a) => {
      a.classList.toggle('active', a.dataset.route === key);
    });
    if (!viewEl) return;
    viewEl.innerHTML = `<div class="adm-empty"><div class="admin-spinner" style="margin:0 auto;"></div></div>`;
    try {
      const renderer = def.render();
      await renderer(viewEl);
    } catch (err) {
      viewEl.innerHTML = `<div class="adm-panel"><p class="adm-muted">Error loading view: ${ui.esc(err.message)}</p></div>`;
    }
    refreshBadges();
  }

  function go(hash) {
    if (window.location.hash === hash) navigate(getRoute());
    else window.location.hash = hash;
  }

  function getResetTokenFromHash() {
    const h = window.location.hash || '';
    if (!h.startsWith('#reset')) return '';
    const q = h.includes('?') ? h.slice(h.indexOf('?') + 1) : '';
    return new URLSearchParams(q).get('token') || '';
  }

  async function boot() {
    api.setUnauthorizedHandler(() => {
      currentUser = null;
      renderLogin();
    });
    window.addEventListener('hashchange', () => {
      const rt = getResetTokenFromHash();
      if (rt) { renderResetPassword(rt); return; }
      if (currentUser) navigate(getRoute());
    });
    const resetToken = getResetTokenFromHash();
    if (resetToken) {
      renderResetPassword(resetToken);
      return;
    }
    try {
      const res = await api.get('/api/auth/me');
      currentUser = res.user;
      applySavedTheme();
      renderShell();
      const targetRoute = window.location.hash ? getRoute() : (currentUser?.preferences?.defaultRoute || 'dashboard');
      navigate(targetRoute);
    } catch {
      renderLogin();
    }
  }

  document.addEventListener('DOMContentLoaded', boot);

  return {
    getUser: () => currentUser,
    setUser: (u) => { currentUser = u; },
    getPref,
    savePref,
    refreshBadges,
    updateBadges,
    go,
    navigate
  };
})();
