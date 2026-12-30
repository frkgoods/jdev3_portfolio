'use strict';

window.AdminSettings = (function () {
  const api = window.AdminAPI;
  const ui = window.AdminUI;

  const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const DEFAULT_AVAIL = {
    workingDays: [1, 2, 3, 4, 5, 6],
    slots: ['10:00 AM', '11:00 AM', '12:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM', '6:00 PM'],
    blockedDates: [],
    timezone: 'IST (UTC+05:30)'
  };

  let state = { tab: 'profile', seo: {}, profile: {}, pipelineStages: [], categories: [], resume: {}, availability: { ...DEFAULT_AVAIL }, smtp: {}, emailTemplates: {}, activeTpl: 'consultation', previewHtml: '', auditLogs: [], auditPage: 1, auditSize: 10, root: null };

  async function load() {
    const res = await api.get('/api/admin/settings');
    state.seo = res.seo || {};
    state.profile = res.profile || {};
    state.pipelineStages = res.pipelineStages || [];
    state.categories = res.categories || [];
    state.resume = res.resume || {};
    if (!Array.isArray(state.resume.skillGroups)) state.resume.skillGroups = [];
    if (!Array.isArray(state.resume.experience)) state.resume.experience = [];
    if (!Array.isArray(state.resume.education)) state.resume.education = [];
    if (!Array.isArray(state.resume.selectedProjects)) state.resume.selectedProjects = [];
    const av = res.availability || {};
    state.availability = {
      workingDays: Array.isArray(av.workingDays) ? [...av.workingDays] : [...DEFAULT_AVAIL.workingDays],
      slots: Array.isArray(av.slots) ? [...av.slots] : [...DEFAULT_AVAIL.slots],
      blockedDates: Array.isArray(av.blockedDates) ? [...av.blockedDates] : [],
      timezone: av.timezone || DEFAULT_AVAIL.timezone
    };
    state.smtp = res.smtp || { events: {} };
    state.emailTemplates = res.emailTemplates || {};
    state.auditLogs = res.auditLogs || [];
    paint();
    if (state.tab === 'smtp') loadPreview();
  }

  async function loadPreview() {
    try {
      const res = await api.post('/api/admin/settings/smtp/preview', { eventKey: state.activeTpl });
      state.previewHtml = res.html || '';
      const frame = state.root?.querySelector('[data-tpl-preview]');
      if (frame) frame.srcdoc = state.previewHtml;
    } catch {}
  }

  function paint() {
    const el = state.root;
    if (!el) return;
    const user = window.AdminApp.getUser() || {};

    el.innerHTML = `
      <div class="adm-tabs">
        <button type="button" class="adm-tab ${state.tab === 'profile' ? 'active' : ''}" data-stab="profile">Profile &amp; SEO</button>
        <button type="button" class="adm-tab ${state.tab === 'resume' ? 'active' : ''}" data-stab="resume">Resume &amp; CV</button>
        <button type="button" class="adm-tab ${state.tab === 'availability' ? 'active' : ''}" data-stab="availability">Availability</button>
        <button type="button" class="adm-tab ${state.tab === 'stages' ? 'active' : ''}" data-stab="stages">Pipeline Stages</button>
        <button type="button" class="adm-tab ${state.tab === 'categories' ? 'active' : ''}" data-stab="categories">Categories</button>
        <button type="button" class="adm-tab ${state.tab === 'smtp' ? 'active' : ''}" data-stab="smtp">SMTP &amp; Email</button>
        <button type="button" class="adm-tab ${state.tab === 'account' ? 'active' : ''}" data-stab="account">Account</button>
        <button type="button" class="adm-tab ${state.tab === 'backup' ? 'active' : ''}" data-stab="backup">Backup &amp; Restore</button>
        <button type="button" class="adm-tab ${state.tab === 'audit' ? 'active' : ''}" data-stab="audit">Audit Log</button>
      </div>

      ${state.tab === 'profile' ? `
        <div class="adm-panel" style="max-width:780px;">
          <h2 class="adm-panel-title" style="margin-bottom:16px;">Profile &amp; Site Metadata</h2>
          <div class="adm-form-row">
            <div class="adm-field"><label>Name</label><input class="adm-input" data-p="name" value="${ui.esc(state.profile.name)}"></div>
            <div class="adm-field"><label>Brand</label><input class="adm-input" data-p="brand" value="${ui.esc(state.profile.brand)}"></div>
          </div>
          <div class="adm-form-row">
            <div class="adm-field"><label>Role</label><input class="adm-input" data-p="role" value="${ui.esc(state.profile.role)}"></div>
            <div class="adm-field"><label>Location</label><input class="adm-input" data-p="location" value="${ui.esc(state.profile.location)}"></div>
          </div>
          <div class="adm-form-row">
            <div class="adm-field"><label>Primary Email</label><input class="adm-input" data-p="emailPrimary" value="${ui.esc(state.profile.emailPrimary)}"></div>
            <div class="adm-field"><label>Primary Phone</label><input class="adm-input" data-p="phonePrimary" value="${ui.esc(state.profile.phonePrimary)}"></div>
          </div>
          <div class="adm-field"><label>Availability Line</label><input class="adm-input" data-p="availability" value="${ui.esc(state.profile.availability)}"></div>
          <div class="adm-field"><label>Tagline</label><input class="adm-input" data-p="tagline" value="${ui.esc(state.profile.tagline)}"></div>
          <hr style="border:none;border-top:1px solid var(--adm-border);margin:20px 0;">
          <div class="adm-form-row">
            <div class="adm-field"><label>Site Title (SEO)</label><input class="adm-input" data-seo="defaultTitle" value="${ui.esc(state.seo.defaultTitle)}"></div>
            <div class="adm-field"><label>Site URL</label><input class="adm-input" data-seo="siteUrl" value="${ui.esc(state.seo.siteUrl)}"></div>
          </div>
          <div class="adm-field"><label>Default Meta Description</label><textarea class="adm-textarea" data-seo="defaultDescription">${ui.esc(state.seo.defaultDescription)}</textarea></div>
          <button type="button" class="adm-btn adm-btn-primary" data-save-profile>Save Profile &amp; SEO</button>
        </div>
      ` : ''}

      ${state.tab === 'resume' ? (() => {
        const r = state.resume || {};
        const cvHref = state.profile?.cvPath || './assets/Nitesh-Yadav-CV.pdf';
        return `
        <div class="adm-panel" style="max-width:860px;margin-bottom:18px;">
          <div class="adm-panel-head" style="flex-wrap:wrap;gap:12px;">
            <div>
              <h2 class="adm-panel-title">Resume / CV PDF File</h2>
              <p class="adm-muted" style="font-size:12.5px;margin-top:2px;">Upload a new PDF to replace the downloadable CV linked on your public portfolio (max 10 MB).</p>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <a href="${ui.esc(cvHref)}" target="_blank" rel="noopener" class="adm-btn adm-btn-sm"><ion-icon name="document-text-outline"></ion-icon>View Current PDF</a>
              <label class="adm-btn adm-btn-sm adm-btn-primary" style="cursor:pointer;">
                <ion-icon name="cloud-upload-outline"></ion-icon>Upload New PDF
                <input type="file" accept="application/pdf,.pdf" data-upload-cv hidden>
              </label>
            </div>
          </div>
          <p class="adm-faint" style="font-size:12px;" data-cv-status>Active file: <span class="adm-mono">${ui.esc(cvHref)}</span></p>
        </div>

        <div class="adm-panel" style="max-width:860px;">
          <h2 class="adm-panel-title" style="margin-bottom:16px;">Interactive Resume Content</h2>
          <div class="adm-form-row">
            <div class="adm-field"><label>Full Name</label><input class="adm-input" data-res="name" value="${ui.esc(r.name)}"></div>
            <div class="adm-field"><label>Headline / Title</label><input class="adm-input" data-res="title" value="${ui.esc(r.title)}"></div>
          </div>
          <div class="adm-form-row-3">
            <div class="adm-field"><label>Email</label><input class="adm-input" data-res="email" value="${ui.esc(r.email)}"></div>
            <div class="adm-field"><label>Phone</label><input class="adm-input" data-res="phone" value="${ui.esc(r.phone)}"></div>
            <div class="adm-field"><label>Location</label><input class="adm-input" data-res="location" value="${ui.esc(r.location)}"></div>
          </div>
          <div class="adm-field"><label>LinkedIn URL</label><input class="adm-input" data-res="linkedin" value="${ui.esc(r.linkedin)}"></div>
          <div class="adm-field"><label>Professional Summary</label><textarea class="adm-textarea" style="min-height:95px;" data-res="summary">${ui.esc(r.summary)}</textarea></div>
          <div class="adm-field"><label>Collaboration / Availability Note</label><textarea class="adm-textarea" style="min-height:68px;" data-res="collaboration">${ui.esc(r.collaboration)}</textarea></div>

          <hr style="border:none;border-top:1px solid var(--adm-border);margin:20px 0;">
          <div class="adm-panel-head" style="margin-bottom:10px;">
            <h3 class="adm-panel-title" style="font-size:15px;">Skill Groups (${(r.skillGroups || []).length})</h3>
            <button type="button" class="adm-btn adm-btn-sm" data-add-skill><ion-icon name="add-outline"></ion-icon>Add Group</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:18px;">
            ${(r.skillGroups || []).map((sg, i) => `
              <div class="adm-repeater-item" style="display:flex;gap:8px;align-items:flex-start;">
                <input class="adm-input" style="width:200px;" data-sk-cat="${i}" value="${ui.esc(sg.category)}" placeholder="Category">
                <input class="adm-input" style="flex:1;" data-sk-items="${i}" value="${ui.esc(sg.items)}" placeholder="Node.js, Python, PostgreSQL...">
                <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-skill="${i}"><ion-icon name="trash-outline"></ion-icon></button>
              </div>
            `).join('') || `<p class="adm-faint" style="font-size:12.5px;">No skill groups added yet.</p>`}
          </div>

          <hr style="border:none;border-top:1px solid var(--adm-border);margin:20px 0;">
          <div class="adm-panel-head" style="margin-bottom:10px;">
            <h3 class="adm-panel-title" style="font-size:15px;">Experience (${(r.experience || []).length})</h3>
            <button type="button" class="adm-btn adm-btn-sm" data-add-exp><ion-icon name="add-outline"></ion-icon>Add Role</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px;margin-bottom:18px;">
            ${(r.experience || []).map((ex, i) => `
              <div class="adm-repeater-item" style="display:flex;flex-direction:column;gap:8px;">
                <div style="display:flex;gap:8px;align-items:center;">
                  <input class="adm-input" style="flex:1;" data-ex-role="${i}" value="${ui.esc(ex.role)}" placeholder="Role / Position">
                  <input class="adm-input" style="flex:1;" data-ex-company="${i}" value="${ui.esc(ex.company)}" placeholder="Company">
                  <input class="adm-input" style="width:190px;" data-ex-period="${i}" value="${ui.esc(ex.period)}" placeholder="Jan 2025 — Present">
                  <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-exp="${i}"><ion-icon name="trash-outline"></ion-icon></button>
                </div>
                <textarea class="adm-textarea" style="min-height:76px;" data-ex-hl="${i}" placeholder="One highlight per line...">${ui.esc((ex.highlights || []).join('\n'))}</textarea>
              </div>
            `).join('') || `<p class="adm-faint" style="font-size:12.5px;">No experience entries added yet.</p>`}
          </div>

          <hr style="border:none;border-top:1px solid var(--adm-border);margin:20px 0;">
          <div class="adm-panel-head" style="margin-bottom:10px;">
            <h3 class="adm-panel-title" style="font-size:15px;">Education (${(r.education || []).length})</h3>
            <button type="button" class="adm-btn adm-btn-sm" data-add-edu><ion-icon name="add-outline"></ion-icon>Add Degree</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:18px;">
            ${(r.education || []).map((ed, i) => `
              <div class="adm-repeater-item" style="display:flex;gap:8px;align-items:center;">
                <input class="adm-input" style="flex:1;" data-ed-deg="${i}" value="${ui.esc(ed.degree)}" placeholder="Degree">
                <input class="adm-input" style="flex:1;" data-ed-sch="${i}" value="${ui.esc(ed.school)}" placeholder="University / School">
                <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-edu="${i}"><ion-icon name="trash-outline"></ion-icon></button>
              </div>
            `).join('') || `<p class="adm-faint" style="font-size:12.5px;">No education entries added yet.</p>`}
          </div>

          <button type="button" class="adm-btn adm-btn-primary" data-save-resume>Save Resume Content</button>
        </div>`;
      })() : ''}

      ${state.tab === 'availability' ? (() => {
        const av = state.availability;
        return `
        <div class="adm-panel" style="max-width:780px;">
          <div class="adm-panel-head">
            <div>
              <h2 class="adm-panel-title">Consultation Availability</h2>
              <p class="adm-muted" style="font-size:12.5px;margin-top:2px;">Controls selectable dates and time slots on the public <code>#/book</code> calendar. Already-booked slots are automatically disabled.</p>
            </div>
          </div>

          <div class="adm-field">
            <label>Working Days</label>
            <div class="adm-chips" style="gap:8px;margin-top:4px;">
              ${DAY_NAMES.map((lbl, idx) => `
                <label class="adm-chip" style="cursor:pointer;">
                  <input type="checkbox" data-av-day="${idx}" ${av.workingDays.includes(idx) ? 'checked' : ''}>
                  <span>${lbl}</span>
                </label>
              `).join('')}
            </div>
          </div>

          <div class="adm-field" style="max-width:280px;">
            <label>Display Timezone Label</label>
            <input class="adm-input" data-av-tz value="${ui.esc(av.timezone)}" placeholder="IST (UTC+05:30)">
          </div>

          <div class="adm-field">
            <label>Time Slots</label>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
              ${av.slots.map((sl, i) => `
                <span class="adm-badge" style="gap:6px;padding:5px 10px;">
                  <span>${ui.esc(sl)}</span>
                  <button type="button" data-del-slot="${i}" aria-label="Remove slot" style="color:var(--adm-faint);display:inline-flex;"><ion-icon name="close-outline"></ion-icon></button>
                </span>
              `).join('') || `<span class="adm-faint" style="font-size:12.5px;">No slots configured.</span>`}
            </div>
            <div style="display:flex;gap:8px;max-width:340px;">
              <input class="adm-input" data-new-slot placeholder="e.g. 07:00 PM">
              <button type="button" class="adm-btn adm-btn-sm" data-add-slot><ion-icon name="add-outline"></ion-icon>Add</button>
            </div>
          </div>

          <div class="adm-field">
            <label>Blocked / Vacation Dates</label>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
              ${av.blockedDates.map((d, i) => `
                <span class="adm-badge red adm-mono" style="gap:6px;padding:5px 10px;">
                  <span>${ui.esc(d)}</span>
                  <button type="button" data-del-bdate="${i}" aria-label="Remove date" style="color:inherit;display:inline-flex;"><ion-icon name="close-outline"></ion-icon></button>
                </span>
              `).join('') || `<span class="adm-faint" style="font-size:12.5px;">No blocked dates.</span>`}
            </div>
            <div style="display:flex;gap:8px;max-width:340px;">
              <input type="date" class="adm-input" data-new-bdate>
              <button type="button" class="adm-btn adm-btn-sm" data-add-bdate><ion-icon name="add-outline"></ion-icon>Block Date</button>
            </div>
          </div>

          <button type="button" class="adm-btn adm-btn-primary" style="margin-top:8px;" data-save-av>Save Availability</button>
        </div>`;
      })() : ''}

      ${state.tab === 'stages' ? `
        <div class="adm-panel" style="max-width:720px;">
          <div class="adm-panel-head">
            <h2 class="adm-panel-title">Client Pipeline Stages</h2>
            <button type="button" class="adm-btn adm-btn-sm" data-add-stage><ion-icon name="add-outline"></ion-icon>Add Stage</button>
          </div>
          <div data-stages-list>
            ${state.pipelineStages.map((st, i) => `
              <div class="adm-repeater-item" style="display:flex;gap:8px;align-items:center;">
                <input type="color" data-st-col="${i}" value="${ui.esc(st.color || '#0a3abd')}" style="width:36px;height:34px;background:none;border:1px solid var(--adm-border);padding:2px;">
                <input class="adm-input adm-mono" style="width:140px;" data-st-key="${i}" value="${ui.esc(st.key)}" placeholder="stage_key">
                <input class="adm-input" style="flex:1;" data-st-lbl="${i}" value="${ui.esc(st.label)}" placeholder="Display Label">
                <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-stage="${i}"><ion-icon name="trash-outline"></ion-icon></button>
              </div>
            `).join('')}
          </div>
          <button type="button" class="adm-btn adm-btn-primary" style="margin-top:8px;" data-save-stages>Save Stages</button>
        </div>
      ` : ''}

      ${state.tab === 'categories' ? `
        <div class="adm-panel" style="max-width:720px;">
          <div class="adm-panel-head">
            <div>
              <h2 class="adm-panel-title">Service &amp; Review Categories</h2>
              <p class="adm-muted" style="font-size:12.5px;margin-top:2px;">Used in dropdowns across Case Studies, Reviews, and Invite Codes.</p>
            </div>
            <button type="button" class="adm-btn adm-btn-sm" data-add-cat><ion-icon name="add-outline"></ion-icon>Add Category</button>
          </div>
          <div>
            ${state.categories.map((c, i) => `
              <div class="adm-repeater-item" style="display:flex;gap:8px;align-items:center;">
                <input type="color" data-cat-col="${i}" value="${ui.esc(c.color || '#0a3abd')}" style="width:36px;height:34px;background:none;border:1px solid var(--adm-border);padding:2px;">
                <input class="adm-input adm-mono" style="width:150px;" data-cat-key="${i}" value="${ui.esc(c.key)}" placeholder="category_key">
                <input class="adm-input" style="flex:1;" data-cat-lbl="${i}" value="${ui.esc(c.label)}" placeholder="Display Label">
                <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-cat="${i}"><ion-icon name="trash-outline"></ion-icon></button>
              </div>
            `).join('')}
          </div>
          <button type="button" class="adm-btn adm-btn-primary" style="margin-top:8px;" data-save-cats>Save Categories</button>
        </div>
      ` : ''}

      ${state.tab === 'smtp' ? (() => {
        const s = state.smtp || {};
        const ev = s.events || {};
        const tplKeys = Object.keys(state.emailTemplates || {});
        const curTpl = state.emailTemplates[state.activeTpl] || {};
        return `
        <div class="adm-panel" style="margin-bottom:18px;">
          <div class="adm-panel-head">
            <div>
              <h2 class="adm-panel-title">SMTP Credentials &amp; Alerts</h2>
              <p class="adm-muted" style="font-size:12.5px;margin-top:2px;">Send instant themed HTML notifications whenever important events happen on your site.</p>
            </div>
            <label class="adm-switch-row">
              <input type="checkbox" data-smtp-cb="enabled" ${s.enabled ? 'checked' : ''}>
              <span><strong>Enable SMTP Alerts</strong></span>
            </label>
          </div>
          <div class="adm-form-row-3">
            <div class="adm-field"><label>SMTP Host</label><input class="adm-input" data-smtp="host" value="${ui.esc(s.host)}" placeholder="smtp.gmail.com"></div>
            <div class="adm-field"><label>Port</label><input type="number" class="adm-input" data-smtp="port" value="${ui.esc(s.port || 587)}"></div>
            <div class="adm-field" style="justify-content:flex-end;padding-bottom:8px;">
              <label class="adm-switch-row"><input type="checkbox" data-smtp-cb="secure" ${s.secure ? 'checked' : ''}><span>Use SSL / TLS (port 465)</span></label>
            </div>
          </div>
          <div class="adm-form-row">
            <div class="adm-field"><label>SMTP Username</label><input class="adm-input" data-smtp="user" value="${ui.esc(s.user)}" placeholder="you@gmail.com"></div>
            <div class="adm-field"><label>SMTP Password / App Password</label><input type="password" class="adm-input" data-smtp="pass" placeholder="${s.hasPassword ? 'Saved • leave blank to keep' : 'Enter password / app password'}"></div>
          </div>
          <div class="adm-form-row-3">
            <div class="adm-field"><label>From Name</label><input class="adm-input" data-smtp="fromName" value="${ui.esc(s.fromName)}"></div>
            <div class="adm-field"><label>From Email</label><input type="email" class="adm-input" data-smtp="fromEmail" value="${ui.esc(s.fromEmail)}" placeholder="alerts@developers.w3share.in"></div>
            <div class="adm-field"><label>Send Alerts To (Recipient)</label><input type="email" class="adm-input" data-smtp="toEmail" value="${ui.esc(s.toEmail)}" placeholder="write.niteshyadav@gmail.com"></div>
          </div>
          <div class="adm-field"><label>Admin Panel URL (used in email CTA buttons)</label><input class="adm-input" data-smtp="adminBaseUrl" value="${ui.esc(s.adminBaseUrl || 'http://127.0.0.1:3000/admin')}"></div>
          <div class="adm-field">
            <label>Send Email On These Events</label>
            <div class="adm-chips" style="gap:10px;">
              ${[
                ['contact', 'Contact Form'],
                ['popup', 'Quick Inquiry Popup'],
                ['quote', 'Quote Builder'],
                ['consultation', 'Consultation Booking'],
                ['review_pending', 'Client Review Submitted'],
                ['client_stage', 'Client Stage Changed']
              ].map(([k, lbl]) => `
                <label class="adm-chip" style="cursor:pointer;">
                  <input type="checkbox" data-smtp-ev="${k}" ${ev[k] !== false ? 'checked' : ''}>
                  <span>${lbl}</span>
                </label>
              `).join('')}
            </div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px;">
            <button type="button" class="adm-btn adm-btn-primary" data-save-smtp>Save SMTP Settings</button>
            <button type="button" class="adm-btn" data-test-smtp><ion-icon name="paper-plane-outline"></ion-icon>Send Test Email</button>
          </div>
        </div>

        <div class="adm-grid-2">
          <div class="adm-panel">
            <div class="adm-panel-head">
              <h2 class="adm-panel-title">Custom Email Templates</h2>
              <select class="adm-select" style="width:auto;" data-tpl-pick>
                ${tplKeys.map((k) => `<option value="${ui.esc(k)}" ${state.activeTpl === k ? 'selected' : ''}>${ui.esc(state.emailTemplates[k].label || k)}</option>`).join('')}
              </select>
            </div>
            <div class="adm-form-row">
              <div class="adm-field"><label>Eyebrow Label</label><input class="adm-input" data-tpl-f="eyebrow" value="${ui.esc(curTpl.eyebrow)}"></div>
              <div class="adm-field"><label>Accent Color</label><input type="color" data-tpl-f="accent" value="${ui.esc(curTpl.accent || '#0a3abd')}" style="width:100%;height:38px;background:none;border:1px solid var(--adm-border-strong);padding:2px;"></div>
            </div>
            <div class="adm-field"><label>Email Subject</label><input class="adm-input" data-tpl-f="subject" value="${ui.esc(curTpl.subject)}"></div>
            <div class="adm-field"><label>Heading</label><input class="adm-input" data-tpl-f="heading" value="${ui.esc(curTpl.heading)}"></div>
            <div class="adm-field"><label>Intro Text</label><textarea class="adm-textarea" style="min-height:70px;" data-tpl-f="intro">${ui.esc(curTpl.intro)}</textarea></div>
            <div class="adm-field"><label>Button Label</label><input class="adm-input" data-tpl-f="ctaLabel" value="${ui.esc(curTpl.ctaLabel)}"></div>
            <p class="adm-faint" style="font-size:11.5px;margin-bottom:12px;">Variables: <code>{{name}}</code> <code>{{company}}</code> <code>{{email}}</code> <code>{{need}}</code> <code>{{budget}}</code> <code>{{date}}</code> <code>{{time}}</code> <code>{{stage}}</code> <code>{{rating}}</code></p>
            <button type="button" class="adm-btn adm-btn-primary" data-save-tpls>Save Templates &amp; Refresh Preview</button>
          </div>
          <div class="adm-panel" style="padding:12px;">
            <div class="adm-panel-head" style="margin-bottom:10px;padding:4px 4px 0;">
              <h2 class="adm-panel-title">Live Theme Preview</h2>
              <span class="adm-badge gold">HTML Email</span>
            </div>
            <iframe data-tpl-preview title="Email template preview" style="width:100%;height:520px;border:1px solid var(--adm-border);background:#000;"></iframe>
          </div>
        </div>`;
      })() : ''}

      ${state.tab === 'account' ? `
        <div class="adm-grid-2" style="max-width:860px;">
          <div class="adm-panel">
            <h2 class="adm-panel-title" style="margin-bottom:14px;">Admin Profile</h2>
            <div class="adm-field"><label>Display Name</label><input class="adm-input" data-acc-name value="${ui.esc(user.name)}"></div>
            <div class="adm-field"><label>Email</label><input type="email" class="adm-input" data-acc-email value="${ui.esc(user.email)}"></div>
            <button type="button" class="adm-btn adm-btn-primary" data-save-acc>Update Account</button>
          </div>
          <div class="adm-panel">
            <h2 class="adm-panel-title" style="margin-bottom:14px;">Change Password</h2>
            <div class="adm-field"><label>Current Password</label><input type="password" class="adm-input" data-pw-cur></div>
            <div class="adm-field"><label>New Password (min 8 chars)</label><input type="password" class="adm-input" data-pw-new></div>
            <button type="button" class="adm-btn adm-btn-primary" data-save-pw>Update Password</button>
          </div>
        </div>
      ` : ''}

      ${state.tab === 'backup' ? `
        <div class="adm-grid-2" style="max-width:860px;">
          <div class="adm-panel">
            <h2 class="adm-panel-title" style="margin-bottom:6px;">SQLite Database Backup</h2>
            <p class="adm-muted" style="font-size:13px;margin-bottom:14px;">Safe live snapshot of <code>portfolio.db</code> containing all content, inquiries, clients, and audit history.</p>
            <a href="/api/admin/export/db" class="adm-btn adm-btn-primary"><ion-icon name="server-outline"></ion-icon>Download .db Backup</a>
          </div>
          <div class="adm-panel">
            <h2 class="adm-panel-title" style="margin-bottom:6px;">Static Fallback (<code>data.js</code>)</h2>
            <p class="adm-muted" style="font-size:13px;margin-bottom:14px;">Export a drop-in <code>assets/js/data.js</code> snapshot for Git commits or static hosting.</p>
            <a href="/api/admin/export/data-js" class="adm-btn"><ion-icon name="code-download-outline"></ion-icon>Download data.js</a>
          </div>
          <div class="adm-panel">
            <h2 class="adm-panel-title" style="margin-bottom:6px;">Full JSON Export</h2>
            <p class="adm-muted" style="font-size:13px;margin-bottom:14px;">All content, reviews, invite codes, submissions, and clients (excludes password hashes).</p>
            <a href="/api/admin/export/json" class="adm-btn"><ion-icon name="download-outline"></ion-icon>Download JSON</a>
          </div>
          <div class="adm-panel">
            <h2 class="adm-panel-title" style="margin-bottom:6px;">CSV Spreadsheets</h2>
            <p class="adm-muted" style="font-size:13px;margin-bottom:14px;">Open directly in Excel or Google Sheets.</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <a href="/api/admin/export/csv/clients" class="adm-btn adm-btn-sm">Clients CSV</a>
              <a href="/api/admin/export/csv/submissions" class="adm-btn adm-btn-sm">Submissions CSV</a>
            </div>
          </div>
          <div class="adm-panel" style="grid-column:1 / -1;border-color:rgba(212,168,67,.35);">
            <h2 class="adm-panel-title" style="margin-bottom:6px;">Restore from JSON Backup</h2>
            <p class="adm-muted" style="font-size:13px;margin-bottom:14px;">Upload a previously exported <code>w3share-backup-YYYY-MM-DD.json</code> file to restore SEO, Profile, Resume, Availability, Stages, Categories, Case Studies, Services, and Reviews inside a single transaction. Existing rows for restored tables are replaced.</p>
            <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
              <label class="adm-btn adm-btn-primary" style="cursor:pointer;">
                <ion-icon name="cloud-upload-outline"></ion-icon>Select JSON Backup &amp; Restore
                <input type="file" accept="application/json,.json" data-restore-json hidden>
              </label>
              <span class="adm-faint" style="font-size:12px;">Tip: Download a fresh <code>.db</code> or JSON backup before restoring.</span>
            </div>
          </div>
        </div>
      ` : ''}

      ${state.tab === 'audit' ? (() => {
        const pg = ui.paginate(state.auditLogs, state.auditPage, state.auditSize);
        state.auditPage = pg.page;
        return `
        <div class="adm-table-wrap">
          <table class="adm-table">
            <thead>
              <tr><th>When</th><th>User</th><th>Action</th><th>Entity</th><th>Summary</th></tr>
            </thead>
            <tbody>
              ${pg.slice.map((a) => `
                <tr>
                  <td class="adm-faint" style="white-space:nowrap;">${ui.relativeTime(a.created_at)}</td>
                  <td>${ui.esc(a.user_name)}</td>
                  <td><span class="adm-badge">${ui.esc(a.action)}</span></td>
                  <td class="adm-mono adm-muted">${ui.esc(a.entity_type)}${a.entity_id ? ` #${ui.esc(a.entity_id)}` : ''}</td>
                  <td>${ui.esc(a.summary)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        ${ui.paginationHtml(pg, 'audpg')}`;
      })() : ''}
    `;

    ui.bindPagination(el, 'audpg', (p) => { state.auditPage = p; paint(); }, (sz) => { state.auditSize = sz; state.auditPage = 1; paint(); });

    el.querySelectorAll('[data-stab]').forEach((b) => b.addEventListener('click', () => {
      state.tab = b.dataset.stab;
      paint();
      if (state.tab === 'smtp') loadPreview();
    }));

    el.querySelector('[data-save-profile]')?.addEventListener('click', async () => {
      el.querySelectorAll('[data-p]').forEach((i) => { state.profile[i.dataset.p] = i.value.trim(); });
      el.querySelectorAll('[data-seo]').forEach((i) => { state.seo[i.dataset.seo] = i.value.trim(); });
      try {
        await api.put('/api/admin/settings/profile', { profile: state.profile, seo: state.seo });
        ui.toast('Profile & SEO saved.', 'success');
      } catch (err) { ui.toast(err.message, 'error'); }
    });

    // Resume / CV handlers
    el.querySelector('[data-upload-cv]')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const fd = new FormData();
      fd.append('pdf', file);
      try {
        const res = await api.post('/api/admin/settings/resume/upload-pdf', fd);
        state.profile.cvPath = res.cvPath;
        ui.toast(`CV PDF uploaded (${Math.round(res.size / 1024)} KB).`, 'success');
        paint();
      } catch (err) { ui.toast(err.message, 'error'); }
    });
    el.querySelectorAll('[data-res]').forEach((inp) => inp.addEventListener('input', () => { state.resume[inp.dataset.res] = inp.value; }));
    el.querySelector('[data-add-skill]')?.addEventListener('click', () => { state.resume.skillGroups.push({ category: '', items: '' }); paint(); });
    el.querySelectorAll('[data-sk-cat]').forEach((i) => i.addEventListener('input', () => { state.resume.skillGroups[i.dataset.skCat].category = i.value; }));
    el.querySelectorAll('[data-sk-items]').forEach((i) => i.addEventListener('input', () => { state.resume.skillGroups[i.dataset.skItems].items = i.value; }));
    el.querySelectorAll('[data-del-skill]').forEach((b) => b.addEventListener('click', () => { state.resume.skillGroups.splice(Number(b.dataset.delSkill), 1); paint(); }));

    el.querySelector('[data-add-exp]')?.addEventListener('click', () => { state.resume.experience.push({ period: '', role: '', company: '', highlights: [] }); paint(); });
    el.querySelectorAll('[data-ex-role]').forEach((i) => i.addEventListener('input', () => { state.resume.experience[i.dataset.exRole].role = i.value; }));
    el.querySelectorAll('[data-ex-company]').forEach((i) => i.addEventListener('input', () => { state.resume.experience[i.dataset.exCompany].company = i.value; }));
    el.querySelectorAll('[data-ex-period]').forEach((i) => i.addEventListener('input', () => { state.resume.experience[i.dataset.exPeriod].period = i.value; }));
    el.querySelectorAll('[data-ex-hl]').forEach((t) => t.addEventListener('input', () => {
      state.resume.experience[t.dataset.exHl].highlights = t.value.split('\n').map((s) => s.trim()).filter(Boolean);
    }));
    el.querySelectorAll('[data-del-exp]').forEach((b) => b.addEventListener('click', () => { state.resume.experience.splice(Number(b.dataset.delExp), 1); paint(); }));

    el.querySelector('[data-add-edu]')?.addEventListener('click', () => { state.resume.education.push({ degree: '', school: '' }); paint(); });
    el.querySelectorAll('[data-ed-deg]').forEach((i) => i.addEventListener('input', () => { state.resume.education[i.dataset.edDeg].degree = i.value; }));
    el.querySelectorAll('[data-ed-sch]').forEach((i) => i.addEventListener('input', () => { state.resume.education[i.dataset.edSch].school = i.value; }));
    el.querySelectorAll('[data-del-edu]').forEach((b) => b.addEventListener('click', () => { state.resume.education.splice(Number(b.dataset.delEdu), 1); paint(); }));

    el.querySelector('[data-save-resume]')?.addEventListener('click', async () => {
      el.querySelectorAll('[data-res]').forEach((inp) => { state.resume[inp.dataset.res] = inp.value.trim(); });
      if (state.resume.phone) state.resume.phoneHref = `tel:${state.resume.phone.replace(/[^\d+]/g, '')}`;
      try {
        const res = await api.put('/api/admin/settings/resume', { resume: state.resume });
        state.resume = res.resume || state.resume;
        ui.toast('Resume content saved.', 'success');
      } catch (err) { ui.toast(err.message, 'error'); }
    });

    // Availability handlers
    el.querySelectorAll('[data-av-day]').forEach((cb) => cb.addEventListener('change', () => {
      const d = Number(cb.dataset.avDay);
      const set = new Set(state.availability.workingDays);
      if (cb.checked) set.add(d); else set.delete(d);
      state.availability.workingDays = [...set].sort((a, b) => a - b);
    }));
    el.querySelector('[data-av-tz]')?.addEventListener('input', (e) => { state.availability.timezone = e.target.value; });
    el.querySelector('[data-add-slot]')?.addEventListener('click', () => {
      const inp = el.querySelector('[data-new-slot]');
      const val = (inp?.value || '').trim();
      if (!val) return;
      if (!state.availability.slots.includes(val)) state.availability.slots.push(val);
      paint();
    });
    el.querySelector('[data-new-slot]')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); el.querySelector('[data-add-slot]')?.click(); }
    });
    el.querySelectorAll('[data-del-slot]').forEach((b) => b.addEventListener('click', () => {
      state.availability.slots.splice(Number(b.dataset.delSlot), 1); paint();
    }));
    el.querySelector('[data-add-bdate]')?.addEventListener('click', () => {
      const val = (el.querySelector('[data-new-bdate]')?.value || '').trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return;
      if (!state.availability.blockedDates.includes(val)) {
        state.availability.blockedDates.push(val);
        state.availability.blockedDates.sort();
      }
      paint();
    });
    el.querySelectorAll('[data-del-bdate]').forEach((b) => b.addEventListener('click', () => {
      state.availability.blockedDates.splice(Number(b.dataset.delBdate), 1); paint();
    }));
    el.querySelector('[data-save-av]')?.addEventListener('click', async () => {
      try {
        const res = await api.put('/api/admin/settings/availability', state.availability);
        state.availability = res.availability;
        ui.toast('Consultation availability saved.', 'success');
        paint();
      } catch (err) { ui.toast(err.message, 'error'); }
    });

    // JSON Backup Restore handler
    el.querySelector('[data-restore-json]')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      let parsed = null;
      try {
        parsed = JSON.parse(await file.text());
      } catch {
        ui.toast('Selected file is not valid JSON.', 'error');
        return;
      }
      const counts = [
        Array.isArray(parsed.projects) ? `${parsed.projects.length} case studies` : null,
        Array.isArray(parsed.services) ? `${parsed.services.length} services` : null,
        Array.isArray(parsed.testimonials) ? `${parsed.testimonials.length} reviews` : null,
        parsed.resume ? 'resume' : null,
        parsed.availability ? 'availability' : null
      ].filter(Boolean).join(', ');
      const ok = await ui.confirmModal({
        title: 'Restore JSON Backup',
        message: `Restore ${file.name}${counts ? ` (${counts})` : ''}? Matching tables will be replaced in a single transaction.`,
        confirmText: 'Restore Now',
        danger: true
      });
      if (!ok) return;
      try {
        await api.post('/api/admin/export/restore-json', parsed);
        ui.toast('Backup restored successfully!', 'success');
        await load();
      } catch (err) { ui.toast(err.message, 'error'); }
    });

    el.querySelector('[data-add-stage]')?.addEventListener('click', () => {
      state.pipelineStages.push({ key: `stage_${state.pipelineStages.length + 1}`, label: 'New Stage', color: '#6b7280' });
      paint();
    });
    el.querySelectorAll('[data-st-col]').forEach((i) => i.addEventListener('input', () => { state.pipelineStages[i.dataset.stCol].color = i.value; }));
    el.querySelectorAll('[data-st-key]').forEach((i) => i.addEventListener('input', () => { state.pipelineStages[i.dataset.stKey].key = i.value; }));
    el.querySelectorAll('[data-st-lbl]').forEach((i) => i.addEventListener('input', () => { state.pipelineStages[i.dataset.stLbl].label = i.value; }));
    el.querySelectorAll('[data-del-stage]').forEach((b) => b.addEventListener('click', () => {
      state.pipelineStages.splice(Number(b.dataset.delStage), 1); paint();
    }));
    el.querySelector('[data-save-stages]')?.addEventListener('click', async () => {
      try {
        const res = await api.put('/api/admin/settings/pipeline-stages', { stages: state.pipelineStages });
        state.pipelineStages = res.pipelineStages;
        ui.toast('Pipeline stages saved.', 'success');
        paint();
      } catch (err) { ui.toast(err.message, 'error'); }
    });

    el.querySelector('[data-add-cat]')?.addEventListener('click', () => {
      state.categories.push({ key: `cat_${state.categories.length + 1}`, label: 'New Category', color: '#0a3abd' });
      paint();
    });
    el.querySelectorAll('[data-cat-col]').forEach((i) => i.addEventListener('input', () => { state.categories[i.dataset.catCol].color = i.value; }));
    el.querySelectorAll('[data-cat-key]').forEach((i) => i.addEventListener('input', () => { state.categories[i.dataset.catKey].key = i.value; }));
    el.querySelectorAll('[data-cat-lbl]').forEach((i) => i.addEventListener('input', () => { state.categories[i.dataset.catLbl].label = i.value; }));
    el.querySelectorAll('[data-del-cat]').forEach((b) => b.addEventListener('click', () => {
      state.categories.splice(Number(b.dataset.delCat), 1); paint();
    }));
    el.querySelector('[data-save-cats]')?.addEventListener('click', async () => {
      try {
        const res = await api.put('/api/admin/settings/categories', { categories: state.categories });
        state.categories = res.categories;
        ui.toast('Categories saved.', 'success');
        paint();
      } catch (err) { ui.toast(err.message, 'error'); }
    });

    el.querySelector('[data-save-smtp]')?.addEventListener('click', async () => {
      const payload = { ...state.smtp, events: { ...(state.smtp.events || {}) } };
      el.querySelectorAll('[data-smtp]').forEach((i) => {
        payload[i.dataset.smtp] = i.dataset.smtp === 'port' ? Number(i.value) : i.value;
      });
      el.querySelectorAll('[data-smtp-cb]').forEach((cb) => { payload[cb.dataset.smtpCb] = cb.checked; });
      el.querySelectorAll('[data-smtp-ev]').forEach((cb) => { payload.events[cb.dataset.smtpEv] = cb.checked; });
      try {
        const res = await api.put('/api/admin/settings/smtp', payload);
        state.smtp = res.smtp;
        ui.toast('SMTP settings saved.', 'success');
        paint();
        loadPreview();
      } catch (err) { ui.toast(err.message, 'error'); }
    });

    el.querySelector('[data-test-smtp]')?.addEventListener('click', async () => {
      const btn = el.querySelector('[data-test-smtp]');
      btn.disabled = true;
      try {
        await api.post('/api/admin/settings/smtp/test', {});
        ui.toast('Test email sent successfully!', 'success');
      } catch (err) {
        ui.toast(err.message, 'error');
      } finally {
        btn.disabled = false;
      }
    });

    el.querySelector('[data-tpl-pick]')?.addEventListener('change', (e) => {
      state.activeTpl = e.target.value;
      paint();
      loadPreview();
    });

    el.querySelectorAll('[data-tpl-f]').forEach((inp) => inp.addEventListener('input', () => {
      if (!state.emailTemplates[state.activeTpl]) return;
      state.emailTemplates[state.activeTpl][inp.dataset.tplF] = inp.value;
    }));

    el.querySelector('[data-save-tpls]')?.addEventListener('click', async () => {
      try {
        const res = await api.put('/api/admin/settings/email-templates', { templates: state.emailTemplates });
        state.emailTemplates = res.emailTemplates;
        ui.toast('Email templates saved.', 'success');
        loadPreview();
      } catch (err) { ui.toast(err.message, 'error'); }
    });

    el.querySelector('[data-save-acc]')?.addEventListener('click', async () => {
      try {
        const res = await api.put('/api/auth/account', {
          name: el.querySelector('[data-acc-name]').value.trim(),
          email: el.querySelector('[data-acc-email]').value.trim()
        });
        window.AdminApp.setUser(res.user);
        ui.toast('Account updated.', 'success');
      } catch (err) { ui.toast(err.message, 'error'); }
    });

    el.querySelector('[data-save-pw]')?.addEventListener('click', async () => {
      try {
        await api.post('/api/auth/change-password', {
          currentPassword: el.querySelector('[data-pw-cur]').value,
          newPassword: el.querySelector('[data-pw-new]').value
        });
        el.querySelector('[data-pw-cur]').value = '';
        el.querySelector('[data-pw-new]').value = '';
        ui.toast('Password changed. Other sessions logged out.', 'success');
      } catch (err) { ui.toast(err.message, 'error'); }
    });
  }

  async function render(container) {
    state.root = container;
    await load();
  }

  return { render };
})();
