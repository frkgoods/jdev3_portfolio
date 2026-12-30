'use strict';

window.AdminTeam = (function () {
  const api = window.AdminAPI;
  const ui = window.AdminUI;

  let state = {
    items: [],
    stats: { total: 0, featured: 0, withPhoto: 0 },
    search: '',
    viewMode: localStorage.getItem('adm_team_view') || 'grid',
    page: 1,
    pageSize: 10,
    selected: new Set(),
    root: null
  };

  async function load() {
    const res = await api.get(`/api/admin/team?search=${encodeURIComponent(state.search)}`);
    state.items = res.items || [];
    state.stats = res.stats || state.stats;
    paint();
  }

  function avatarEl(m, size = 54) {
    if (m.image) {
      return `<img src="${ui.esc(m.image)}" alt="${ui.esc(m.name)}" style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;object-position:${ui.esc(m.imagePos || 'center top')};border:1px solid var(--adm-border-strong);flex-shrink:0;">`;
    }
    const initials = (m.name || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
    return `<div class="adm-user-avatar" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.34)}px;">${ui.esc(initials)}</div>`;
  }

  function paint() {
    const el = state.root;
    if (!el) return;
    const pg = ui.paginate(state.items, state.page, state.pageSize);
    state.page = pg.page;
    const allSel = pg.slice.length > 0 && pg.slice.every((m) => state.selected.has(m.id));
    const st = state.stats;

    el.innerHTML = `
      <div class="adm-kpi-grid" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:18px;">
        <div class="adm-kpi">
          <div class="adm-kpi-label">Team Members</div>
          <div class="adm-kpi-value">${st.total}</div>
          <div class="adm-kpi-sub">Shown on your portfolio team section</div>
        </div>
        <div class="adm-kpi">
          <div class="adm-kpi-label">Featured</div>
          <div class="adm-kpi-value">${st.featured}</div>
          <div class="adm-kpi-sub">Highlighted lead profile(s)</div>
        </div>
        <div class="adm-kpi">
          <div class="adm-kpi-label">With Photos</div>
          <div class="adm-kpi-value">${st.withPhoto}</div>
          <div class="adm-kpi-sub">Of ${st.total} member(s)</div>
        </div>
      </div>

      <div class="adm-toolbar">
        <div class="adm-search">
          <ion-icon name="search-outline"></ion-icon>
          <input type="search" class="adm-input" placeholder="Search name, role, skills..." value="${ui.esc(state.search)}" data-team-search>
        </div>
        <div style="margin-left:auto;display:flex;gap:8px;">
          <button type="button" class="adm-btn adm-btn-sm ${state.viewMode === 'table' ? 'adm-btn-primary' : ''}" data-tview="table"><ion-icon name="list-outline"></ion-icon>List</button>
          <button type="button" class="adm-btn adm-btn-sm ${state.viewMode === 'grid' ? 'adm-btn-primary' : ''}" data-tview="grid"><ion-icon name="grid-outline"></ion-icon>Grid</button>
          <button type="button" class="adm-btn adm-btn-primary" data-new-member><ion-icon name="add-outline"></ion-icon>Add Member</button>
        </div>
      </div>

      ${state.selected.size > 0 ? `
        <div class="adm-bulk-bar">
          <span class="adm-bulk-count">${state.selected.size} selected</span>
          <button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-bulk-team-del>Delete Selected</button>
          <button type="button" class="adm-btn adm-btn-sm" style="margin-left:auto;" data-bulk-team-clear>Clear</button>
        </div>
      ` : ''}

      ${!pg.slice.length ? `<div class="adm-empty">No team members match this search.</div>` : (
        state.viewMode === 'grid' ? `
          <div class="adm-grid-2">
            ${pg.slice.map((m, i) => {
              const idx = (pg.page - 1) * pg.pageSize + i;
              return `
                <div class="adm-panel" style="display:flex;flex-direction:column;gap:12px;">
                  <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;">
                    <div style="display:flex;align-items:center;gap:12px;min-width:0;">
                      <input type="checkbox" class="adm-check" data-tsel="${m.id}" ${state.selected.has(m.id) ? 'checked' : ''}>
                      ${avatarEl(m, 56)}
                      <div style="min-width:0;">
                        <div style="font-family:var(--adm-font-display);font-size:20px;">${ui.esc(m.name)}</div>
                        <div class="adm-muted" style="font-size:13px;">${ui.esc(m.role)}</div>
                      </div>
                    </div>
                    ${m.featured ? `<span class="adm-badge gold">Featured</span>` : ''}
                  </div>
                  <p class="adm-muted" style="font-size:13px;line-height:1.5;">${ui.esc(m.bio || 'No bio yet.')}</p>
                  <div class="adm-chips" style="margin-top:0;">
                    ${(m.skills || []).map((sk) => `<span class="adm-badge">${ui.esc(sk)}</span>`).join('')}
                  </div>
                  <div style="display:flex;align-items:center;gap:6px;margin-top:auto;padding-top:10px;border-top:1px solid var(--adm-border);">
                    <button type="button" class="adm-btn adm-btn-icon sm" data-tmove="up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move up"><ion-icon name="arrow-up-outline"></ion-icon></button>
                    <button type="button" class="adm-btn adm-btn-icon sm" data-tmove="down" data-idx="${idx}" ${idx === state.items.length - 1 ? 'disabled' : ''} title="Move down"><ion-icon name="arrow-down-outline"></ion-icon></button>
                    <button type="button" class="adm-btn adm-btn-sm adm-btn-primary" style="margin-left:auto;" data-edit-member="${m.id}">Edit</button>
                    <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-member="${m.id}"><ion-icon name="trash-outline"></ion-icon></button>
                  </div>
                </div>`;
            }).join('')}
          </div>
        ` : `
          <div class="adm-table-wrap">
            <table class="adm-table">
              <thead>
                <tr>
                  <th style="width:36px;"><input type="checkbox" class="adm-check" data-team-all ${allSel ? 'checked' : ''}></th>
                  <th style="width:40px;">#</th>
                  <th>Member</th>
                  <th>Role</th>
                  <th>Skills</th>
                  <th>Featured</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${pg.slice.map((m, i) => {
                  const idx = (pg.page - 1) * pg.pageSize + i;
                  const checked = state.selected.has(m.id);
                  return `
                    <tr class="${checked ? 'selected' : ''}">
                      <td><input type="checkbox" class="adm-check" data-tsel="${m.id}" ${checked ? 'checked' : ''}></td>
                      <td class="adm-faint">${idx + 1}</td>
                      <td>
                        <div style="display:flex;align-items:center;gap:10px;">
                          ${avatarEl(m, 36)}
                          <span style="font-weight:500;">${ui.esc(m.name)}</span>
                        </div>
                      </td>
                      <td class="adm-muted">${ui.esc(m.role)}</td>
                      <td>${(m.skills || []).map((sk) => `<span class="adm-badge" style="margin:2px;">${ui.esc(sk)}</span>`).join('') || '—'}</td>
                      <td>${m.featured ? '<span class="adm-badge gold">Featured</span>' : '<span class="adm-faint">—</span>'}</td>
                      <td>
                        <div class="adm-row-actions">
                          <button type="button" class="adm-btn adm-btn-icon sm" data-tmove="up" data-idx="${idx}" ${idx === 0 ? 'disabled' : ''}><ion-icon name="arrow-up-outline"></ion-icon></button>
                          <button type="button" class="adm-btn adm-btn-icon sm" data-tmove="down" data-idx="${idx}" ${idx === state.items.length - 1 ? 'disabled' : ''}><ion-icon name="arrow-down-outline"></ion-icon></button>
                          <button type="button" class="adm-btn adm-btn-sm" data-edit-member="${m.id}">Edit</button>
                          <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-member="${m.id}"><ion-icon name="trash-outline"></ion-icon></button>
                        </div>
                      </td>
                    </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        `
      )}
      ${ui.paginationHtml(pg, 'teampg')}
    `;

    ui.bindPagination(el, 'teampg', (p) => { state.page = p; paint(); }, (sz) => { state.pageSize = sz; state.page = 1; paint(); });
    el.querySelector('[data-team-search]')?.addEventListener('input', ui.debounce((e) => { state.search = e.target.value; state.page = 1; load(); }, 200));
    el.querySelectorAll('[data-tview]').forEach((b) => b.addEventListener('click', () => {
      state.viewMode = b.dataset.tview;
      try { localStorage.setItem('adm_team_view', state.viewMode); } catch {}
      paint();
    }));
    el.querySelector('[data-new-member]')?.addEventListener('click', () => openEditor(null));
    el.querySelectorAll('[data-edit-member]').forEach((b) => b.addEventListener('click', () => {
      const m = state.items.find((x) => x.id === Number(b.dataset.editMember));
      if (m) openEditor(m);
    }));
    el.querySelectorAll('[data-del-member]').forEach((b) => b.addEventListener('click', async () => {
      const m = state.items.find((x) => x.id === Number(b.dataset.delMember));
      const ok = await ui.confirmModal({ title: 'Remove Team Member', message: `Remove "${m?.name}" from the portfolio team?` });
      if (!ok) return;
      try { await api.del(`/api/admin/team/${b.dataset.delMember}`); ui.toast('Member removed.', 'success'); load(); }
      catch (err) { ui.toast(err.message, 'error'); }
    }));
    el.querySelectorAll('[data-tmove]').forEach((b) => b.addEventListener('click', async () => {
      const idx = Number(b.dataset.idx);
      const t = b.dataset.tmove === 'up' ? idx - 1 : idx + 1;
      if (t < 0 || t >= state.items.length) return;
      const arr = [...state.items];
      const [moved] = arr.splice(idx, 1);
      arr.splice(t, 0, moved);
      try { await api.patch('/api/admin/team/reorder', { ids: arr.map((x) => x.id) }); ui.toast('Order saved.', 'success'); load(); }
      catch (err) { ui.toast(err.message, 'error'); }
    }));
    el.querySelector('[data-team-all]')?.addEventListener('change', (e) => {
      pg.slice.forEach((m) => { if (e.target.checked) state.selected.add(m.id); else state.selected.delete(m.id); });
      paint();
    });
    el.querySelectorAll('[data-tsel]').forEach((cb) => cb.addEventListener('change', () => {
      const id = Number(cb.dataset.tsel);
      if (cb.checked) state.selected.add(id); else state.selected.delete(id);
      paint();
    }));
    el.querySelector('[data-bulk-team-clear]')?.addEventListener('click', () => { state.selected.clear(); paint(); });
    el.querySelector('[data-bulk-team-del]')?.addEventListener('click', async () => {
      const ids = [...state.selected];
      const ok = await ui.confirmModal({ title: 'Remove Selected Members', message: `Remove ${ids.length} selected team member(s)?` });
      if (!ok) return;
      try { await Promise.all(ids.map((id) => api.del(`/api/admin/team/${id}`))); state.selected.clear(); ui.toast(`Removed ${ids.length} member(s).`, 'success'); load(); }
      catch (err) { ui.toast(err.message, 'error'); }
    });
  }

  function openEditor(existing) {
    const isNew = !existing;
    const d = JSON.parse(JSON.stringify(existing || {
      name: '', role: '', bio: '', image: '', imagePos: 'center top',
      skills: [], featured: false, socials: []
    }));

    const { el, close } = ui.openDrawer({
      title: isNew ? 'Add Team Member' : `Edit — ${d.name}`,
      width: 640,
      bodyHtml: `<div data-tm-mount></div>`,
      footHtml: `
        ${!isNew ? `<button type="button" class="adm-btn adm-btn-danger" style="margin-right:auto;" data-tm-del>Delete</button>` : ''}
        <button type="button" class="adm-btn" data-close>Cancel</button>
        <button type="button" class="adm-btn adm-btn-primary" data-tm-save>${isNew ? 'Add Member' : 'Save Changes'}</button>
      `
    });
    const mount = el.querySelector('[data-tm-mount]');

    function renderForm() {
      mount.innerHTML = `
        <div style="display:flex;gap:14px;align-items:center;padding:12px;margin-bottom:16px;border:1px solid var(--adm-border);background:var(--adm-surface);">
          <div>${avatarEl(d, 64)}</div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            <span class="adm-faint" style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">Profile Photo</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <label class="adm-btn adm-btn-sm adm-btn-primary" style="cursor:pointer;">
                <ion-icon name="cloud-upload-outline"></ion-icon>Upload
                <input type="file" accept="image/png,image/jpeg,image/webp" data-tm-up hidden>
              </label>
              <button type="button" class="adm-btn adm-btn-sm" data-tm-pick><ion-icon name="images-outline"></ion-icon>Gallery</button>
              ${d.image ? `<button type="button" class="adm-btn adm-btn-sm" data-tm-crop><ion-icon name="crop-outline"></ion-icon>Adjust</button>` : ''}
              ${d.image ? `<button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-tm-clr><ion-icon name="close-outline"></ion-icon></button>` : ''}
            </div>
          </div>
        </div>
        <div class="adm-form-row">
          <div class="adm-field"><label>Name *</label><input class="adm-input" data-f="name" value="${ui.esc(d.name)}"></div>
          <div class="adm-field"><label>Role *</label><input class="adm-input" data-f="role" value="${ui.esc(d.role)}" placeholder="e.g. React Native Developer"></div>
        </div>
        <div class="adm-field"><label>Bio</label><textarea class="adm-textarea" data-f="bio">${ui.esc(d.bio)}</textarea></div>
        <div class="adm-form-row">
          <div class="adm-field"><label>Skills (comma separated)</label><input class="adm-input" data-skills value="${ui.esc((d.skills || []).join(', '))}" placeholder="React Native, iOS, Android"></div>
          <div class="adm-field">
            <label>Photo Framing</label>
            <select class="adm-select" data-f="imagePos">
              ${['center top', 'center 20%', 'center center', 'center bottom'].map((pos) => `<option value="${pos}" ${d.imagePos === pos ? 'selected' : ''}>${pos}</option>`).join('')}
            </select>
          </div>
        </div>
        <label class="adm-switch-row" style="margin-bottom:16px;">
          <input type="checkbox" data-feat ${d.featured ? 'checked' : ''}><span>Featured lead member</span>
        </label>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <label style="font-size:11.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:var(--adm-muted);">Social Links</label>
          <button type="button" class="adm-btn adm-btn-sm" data-add-soc><ion-icon name="add-outline"></ion-icon>Add Link</button>
        </div>
        ${(d.socials || []).map((s, i) => `
          <div class="adm-repeater-item" style="display:grid;grid-template-columns:130px 110px 1fr 32px;gap:8px;align-items:center;">
            <select class="adm-select" data-soc-icon="${i}">
              ${['logo-linkedin', 'logo-github', 'mail-outline', 'globe-outline', 'document-text-outline', 'logo-twitter'].map((ic) => `<option value="${ic}" ${s.icon === ic ? 'selected' : ''}>${ic.replace(/^logo-|-outline$/g, '')}</option>`).join('')}
            </select>
            <input class="adm-input" placeholder="Label" data-soc-lbl="${i}" value="${ui.esc(s.label || '')}">
            <input class="adm-input" placeholder="https:// or mailto:" data-soc-url="${i}" value="${ui.esc(s.url || '')}">
            <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-soc="${i}"><ion-icon name="trash-outline"></ion-icon></button>
          </div>
        `).join('')}
      `;

      mount.querySelectorAll('[data-f]').forEach((inp) => inp.addEventListener('input', () => { d[inp.dataset.f] = inp.value; }));
      mount.querySelector('[data-skills]')?.addEventListener('input', (e) => { d.skills = e.target.value.split(',').map((s) => s.trim()).filter(Boolean); });
      mount.querySelector('[data-feat]')?.addEventListener('change', (e) => { d.featured = e.target.checked; });
      mount.querySelector('[data-tm-up]')?.addEventListener('change', async (e) => {
        if (!e.target.files.length) return;
        const cropped = await ui.openImageCropper(e.target.files[0], { title: 'Crop & Zoom Team Photo', shape: 'square', outputSize: 600 });
        e.target.value = '';
        if (!cropped) return;
        try { const res = await api.uploadFiles([cropped]); d.image = res.files[0].url; renderForm(); ui.toast('Photo saved.', 'success'); }
        catch (err) { ui.toast(err.message, 'error'); }
      });
      mount.querySelector('[data-tm-crop]')?.addEventListener('click', async () => {
        if (!d.image) return;
        const cropped = await ui.openImageCropper(d.image, { title: 'Adjust Team Photo', shape: 'square', outputSize: 600 });
        if (!cropped) return;
        try { const res = await api.uploadFiles([cropped]); d.image = res.files[0].url; renderForm(); ui.toast('Photo adjusted.', 'success'); }
        catch (err) { ui.toast(err.message, 'error'); }
      });
      mount.querySelector('[data-tm-pick]')?.addEventListener('click', () => {
        ui.openMediaPicker({ title: 'Select Member Photo', onSelect: (url) => { d.image = url; renderForm(); } });
      });
      mount.querySelector('[data-tm-clr]')?.addEventListener('click', () => { d.image = ''; renderForm(); });

      mount.querySelector('[data-add-soc]')?.addEventListener('click', () => {
        d.socials = d.socials || [];
        d.socials.push({ icon: 'logo-linkedin', label: 'LinkedIn', url: '' });
        renderForm();
      });
      mount.querySelectorAll('[data-soc-icon]').forEach((s) => s.addEventListener('change', () => { d.socials[s.dataset.socIcon].icon = s.value; }));
      mount.querySelectorAll('[data-soc-lbl]').forEach((i) => i.addEventListener('input', () => { d.socials[i.dataset.socLbl].label = i.value; }));
      mount.querySelectorAll('[data-soc-url]').forEach((i) => i.addEventListener('input', () => { d.socials[i.dataset.socUrl].url = i.value; }));
      mount.querySelectorAll('[data-del-soc]').forEach((b) => b.addEventListener('click', () => { d.socials.splice(Number(b.dataset.delSoc), 1); renderForm(); }));
    }

    renderForm();

    el.querySelector('[data-tm-save]').addEventListener('click', async () => {
      try {
        if (isNew) await api.post('/api/admin/team', d);
        else await api.put(`/api/admin/team/${existing.id}`, d);
        ui.toast(isNew ? 'Team member added.' : 'Team member saved.', 'success');
        close(); load();
      } catch (err) { ui.toast(err.message, 'error'); }
    });
    el.querySelector('[data-tm-del]')?.addEventListener('click', async () => {
      const ok = await ui.confirmModal({ title: 'Remove Team Member', message: `Remove "${d.name}"?` });
      if (!ok) return;
      try { await api.del(`/api/admin/team/${existing.id}`); close(); load(); }
      catch (err) { ui.toast(err.message, 'error'); }
    });
  }

  async function render(container) {
    state.root = container;
    await load();
  }

  return { render };
})();
