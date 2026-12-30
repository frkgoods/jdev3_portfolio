'use strict';

window.AdminServices = (function () {
  const api = window.AdminAPI;
  const ui = window.AdminUI;

  let state = { items: [], projects: [], page: 1, pageSize: 10, selected: new Set(), root: null };

  async function load() {
    const [svcRes, projRes] = await Promise.all([
      api.get('/api/admin/services'),
      api.get('/api/admin/projects')
    ]);
    state.items = svcRes.items;
    state.projects = projRes.items;
    paint();
  }

  function paint() {
    const el = state.root;
    if (!el) return;
    const pg = ui.paginate(state.items, state.page, state.pageSize);
    state.page = pg.page;
    const allSel = pg.slice.length > 0 && pg.slice.every((s) => state.selected.has(s.id));

    el.innerHTML = `
      <div class="adm-toolbar" style="justify-content:space-between;">
        <p class="adm-muted" style="font-size:13px;">Manage service offerings, pricing packages, process steps, FAQs, deliverables, and linked projects.</p>
        <button type="button" class="adm-btn adm-btn-primary" data-new-svc><ion-icon name="add-outline"></ion-icon>New Service</button>
      </div>
      ${state.selected.size > 0 ? `
        <div class="adm-bulk-bar">
          <span class="adm-bulk-count">${state.selected.size} selected</span>
          <button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-bulk-svc-del>Delete</button>
          <button type="button" class="adm-btn adm-btn-sm" style="margin-left:auto;" data-bulk-svc-clear>Clear</button>
        </div>
      ` : ''}
      <div class="adm-table-wrap">
        <table class="adm-table">
          <thead>
            <tr>
              <th style="width:36px;"><input type="checkbox" class="adm-check" data-svc-all ${allSel ? 'checked' : ''} aria-label="Select all"></th>
              <th style="width:42px;">#</th>
              <th>Service</th>
              <th>Starting Price</th>
              <th>Turnaround</th>
              <th>Packages / FAQs</th>
              <th>Status</th>
              <th style="text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${pg.slice.map((s, i) => {
              const idx = (pg.page - 1) * pg.pageSize + i;
              const checked = state.selected.has(s.id);
              return `
              <tr class="${checked ? 'selected' : ''}">
                <td><input type="checkbox" class="adm-check" data-svc-sel="${s.id}" ${checked ? 'checked' : ''}></td>
                <td class="adm-faint">${idx + 1}</td>
                <td>
                  <div style="display:flex;align-items:center;gap:12px;">
                    ${s.icon ? `<img src="${ui.esc(s.icon)}" alt="" style="width:36px;height:36px;object-fit:contain;background:#000;padding:5px;border:1px solid var(--adm-border);">` : ''}
                    <div>
                      <div style="font-weight:500;">${ui.esc(s.title)}</div>
                      <div class="adm-faint adm-mono">${ui.esc(s.slug)}</div>
                    </div>
                  </div>
                </td>
                <td>${s.startingPrice ? ui.formatMoney(s.startingPrice, 'USD') : '—'}</td>
                <td class="adm-muted">${ui.esc(s.turnaround || '—')}</td>
                <td><span class="adm-badge">${(s.packages || []).length} pkg</span> <span class="adm-badge">${(s.faqs || []).length} faq</span></td>
                <td><span class="adm-badge ${s.isPublished ? 'blue' : ''}">${s.isPublished ? 'Published' : 'Hidden'}</span></td>
                <td>
                  <div class="adm-row-actions">
                    <a href="./#/services/${encodeURIComponent(s.slug)}" target="_blank" class="adm-btn adm-btn-icon sm"><ion-icon name="open-outline"></ion-icon></a>
                    <button type="button" class="adm-btn adm-btn-sm" data-edit-svc="${s.id}">Edit</button>
                    <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-svc="${s.id}"><ion-icon name="trash-outline"></ion-icon></button>
                  </div>
                </td>
              </tr>
            `; }).join('')}
          </tbody>
        </table>
      </div>
      ${ui.paginationHtml(pg, 'svcpg')}
    `;
    ui.bindPagination(el, 'svcpg', (p) => { state.page = p; paint(); }, (sz) => { state.pageSize = sz; state.page = 1; paint(); });
    el.querySelector('[data-svc-all]')?.addEventListener('change', (e) => {
      pg.slice.forEach((s) => { if (e.target.checked) state.selected.add(s.id); else state.selected.delete(s.id); });
      paint();
    });
    el.querySelectorAll('[data-svc-sel]').forEach((cb) => cb.addEventListener('change', () => {
      const id = Number(cb.dataset.svcSel);
      if (cb.checked) state.selected.add(id); else state.selected.delete(id);
      paint();
    }));
    el.querySelector('[data-bulk-svc-clear]')?.addEventListener('click', () => { state.selected.clear(); paint(); });
    el.querySelector('[data-bulk-svc-del]')?.addEventListener('click', async () => {
      const ids = [...state.selected];
      const ok = await ui.confirmModal({ title: 'Delete Selected Services', message: `Delete ${ids.length} selected service(s)?` });
      if (!ok) return;
      try { await Promise.all(ids.map((id) => api.del(`/api/admin/services/${id}`))); state.selected.clear(); ui.toast(`Deleted ${ids.length} service(s).`, 'success'); load(); }
      catch (err) { ui.toast(err.message, 'error'); }
    });
    el.querySelector('[data-new-svc]')?.addEventListener('click', () => openEditor(null));
    el.querySelectorAll('[data-edit-svc]').forEach((b) => b.addEventListener('click', () => {
      const s = state.items.find((x) => x.id === Number(b.dataset.editSvc));
      if (s) openEditor(s);
    }));
    el.querySelectorAll('[data-del-svc]').forEach((b) => b.addEventListener('click', async () => {
      const ok = await ui.confirmModal({ title: 'Delete Service', message: 'Remove this service permanently?' });
      if (!ok) return;
      try { await api.del(`/api/admin/services/${b.dataset.delSvc}`); ui.toast('Service deleted.', 'success'); load(); }
      catch (err) { ui.toast(err.message, 'error'); }
    }));
  }

  function openEditor(existing) {
    const isNew = !existing;
    const d = JSON.parse(JSON.stringify(existing || {
      slug: '', title: '', shortTitle: '', icon: '', heroImage: '', summary: '',
      overviewTitle: '', description: '', startingPrice: 900, turnaround: '2–6 Weeks',
      deliverables: [], process: [], packages: [], faqs: [], relatedProjects: [], isPublished: true
    }));
    d.deliverables = Array.isArray(d.deliverables) ? d.deliverables : [];
    d.process = Array.isArray(d.process) ? d.process : [];
    d.packages = Array.isArray(d.packages) ? d.packages : [];
    d.faqs = Array.isArray(d.faqs) ? d.faqs : [];
    d.relatedProjects = Array.isArray(d.relatedProjects) ? d.relatedProjects : [];

    const snapshot = () => JSON.stringify(d);
    const initialSnap = snapshot();
    let activeTab = 'basics';

    const { el, close } = ui.openDrawer({
      title: isNew ? 'New Service' : `Edit — ${d.title}`,
      width: 820,
      isDirty: () => snapshot() !== initialSnap,
      bodyHtml: `<div data-svc-mount></div>`,
      footHtml: `<button type="button" class="adm-btn" data-close>Cancel</button><button type="button" class="adm-btn adm-btn-primary" data-save-svc>Save Service</button>`
    });

    const mount = el.querySelector('[data-svc-mount]');

    function renderTab() {
      mount.innerHTML = `
        <div class="adm-tabs">
          <button type="button" class="adm-tab ${activeTab === 'basics' ? 'active' : ''}" data-stab="basics">1. Basics &amp; Media</button>
          <button type="button" class="adm-tab ${activeTab === 'packages' ? 'active' : ''}" data-stab="packages">2. Packages (${d.packages.length})</button>
          <button type="button" class="adm-tab ${activeTab === 'process' ? 'active' : ''}" data-stab="process">3. Process (${d.process.length})</button>
          <button type="button" class="adm-tab ${activeTab === 'faqs' ? 'active' : ''}" data-stab="faqs">4. FAQs (${d.faqs.length})</button>
        </div>

        <div style="display:${activeTab === 'basics' ? 'block' : 'none'}">
          <div class="adm-form-row">
            <div class="adm-field"><label>Title *</label><input class="adm-input" data-f="title" value="${ui.esc(d.title)}"></div>
            <div class="adm-field"><label>Slug *</label><input class="adm-input adm-mono" data-f="slug" value="${ui.esc(d.slug)}"></div>
          </div>
          <div class="adm-form-row-3">
            <div class="adm-field"><label>Short Title (&lt;br&gt; ok)</label><input class="adm-input" data-f="shortTitle" value="${ui.esc(d.shortTitle)}"></div>
            <div class="adm-field"><label>Starting Price (USD)</label><input type="number" class="adm-input" data-f="startingPrice" value="${ui.esc(d.startingPrice)}"></div>
            <div class="adm-field"><label>Turnaround</label><input class="adm-input" data-f="turnaround" value="${ui.esc(d.turnaround)}"></div>
          </div>
          <div class="adm-field"><label>Summary</label><input class="adm-input" data-f="summary" value="${ui.esc(d.summary)}"></div>
          <div class="adm-field"><label>Overview Heading</label><input class="adm-input" data-f="overviewTitle" value="${ui.esc(d.overviewTitle)}"></div>
          <div class="adm-field"><label>Description</label><textarea class="adm-textarea" data-f="description">${ui.esc(d.description)}</textarea></div>
          <div class="adm-form-row">
            <div class="adm-field">
              <label>Service Icon</label>
              <div style="display:flex;gap:12px;align-items:center;padding:10px;border:1px solid var(--adm-border);background:var(--adm-surface);">
                <div style="width:64px;height:64px;background:#000;border:1px solid var(--adm-border);display:grid;place-items:center;flex-shrink:0;">
                  ${d.icon ? `<img src="${ui.esc(d.icon)}" alt="" style="width:46px;height:46px;object-fit:contain;">` : '<span class="adm-faint" style="font-size:11px;">None</span>'}
                </div>
                <div style="display:flex;flex-direction:column;gap:6px;">
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <label class="adm-btn adm-btn-sm adm-btn-primary" style="cursor:pointer;"><ion-icon name="cloud-upload-outline"></ion-icon>Upload<input type="file" accept="image/png,image/jpeg,image/webp" data-up-icon hidden></label>
                    <button type="button" class="adm-btn adm-btn-sm" data-pick-icon><ion-icon name="images-outline"></ion-icon>Gallery</button>
                    ${d.icon ? `<button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-clr-icon><ion-icon name="close-outline"></ion-icon></button>` : ''}
                  </div>
                  <div class="adm-faint" style="font-size:11.5px;">${d.icon ? 'Icon selected' : 'No icon uploaded'}</div>
                </div>
              </div>
            </div>
            <div class="adm-field">
              <label>Hero Image</label>
              <div style="display:flex;gap:12px;align-items:center;padding:10px;border:1px solid var(--adm-border);background:var(--adm-surface);">
                <div style="width:96px;height:64px;background:#000;border:1px solid var(--adm-border);display:grid;place-items:center;overflow:hidden;flex-shrink:0;">
                  ${d.heroImage ? `<img src="${ui.esc(d.heroImage)}" alt="" style="width:100%;height:100%;object-fit:cover;">` : '<span class="adm-faint" style="font-size:11px;">None</span>'}
                </div>
                <div style="display:flex;flex-direction:column;gap:6px;">
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <label class="adm-btn adm-btn-sm adm-btn-primary" style="cursor:pointer;"><ion-icon name="cloud-upload-outline"></ion-icon>Upload<input type="file" accept="image/png,image/jpeg,image/webp" data-up-hero hidden></label>
                    <button type="button" class="adm-btn adm-btn-sm" data-pick-hero><ion-icon name="images-outline"></ion-icon>Gallery</button>
                    ${d.heroImage ? `<button type="button" class="adm-btn adm-btn-sm adm-btn-danger" data-clr-hero><ion-icon name="close-outline"></ion-icon></button>` : ''}
                  </div>
                  <div class="adm-faint" style="font-size:11.5px;">${d.heroImage ? 'Image selected' : 'No image uploaded'}</div>
                </div>
              </div>
            </div>
          </div>
          <div class="adm-field">
            <label>Deliverables (one per line)</label>
            <textarea class="adm-textarea" data-deliv>${ui.esc(d.deliverables.join('\n'))}</textarea>
          </div>
          <div class="adm-field">
            <label>Related Projects</label>
            <div class="adm-chips">
              ${state.projects.map((p) => `
                <label class="adm-chip" style="cursor:pointer;">
                  <input type="checkbox" data-rel="${ui.esc(p.slug)}" ${d.relatedProjects.includes(p.slug) ? 'checked' : ''}>
                  <span>${ui.esc(p.client || p.title)}</span>
                </label>
              `).join('')}
            </div>
          </div>
          <label class="adm-switch-row" style="margin-top:10px;">
            <input type="checkbox" data-pub ${d.isPublished ? 'checked' : ''}><span>Published on live site</span>
          </label>
        </div>

        <div style="display:${activeTab === 'packages' ? 'block' : 'none'}">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <p class="adm-muted" style="font-size:12.5px;">Pricing tiers shown on the service detail page.</p>
            <button type="button" class="adm-btn adm-btn-sm adm-btn-primary" data-add-pkg><ion-icon name="add-outline"></ion-icon>Add Package</button>
          </div>
          ${d.packages.length ? d.packages.map((pkg, i) => `
            <div class="adm-repeater-item">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
                <label class="adm-switch-row"><input type="checkbox" data-pkg-feat="${i}" ${pkg.featured ? 'checked' : ''}><span><strong>Featured tier</strong></span></label>
                <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-pkg="${i}"><ion-icon name="trash-outline"></ion-icon></button>
              </div>
              <div class="adm-form-row-3">
                <div class="adm-field" style="margin-bottom:8px;"><label>Name</label><input class="adm-input" data-pkg-f="name" data-i="${i}" value="${ui.esc(pkg.name || '')}" placeholder="Business Website"></div>
                <div class="adm-field" style="margin-bottom:8px;"><label>Price</label><input class="adm-input" data-pkg-f="price" data-i="${i}" value="${ui.esc(pkg.price || '')}" placeholder="$900"></div>
                <div class="adm-field" style="margin-bottom:8px;"><label>Timeline</label><input class="adm-input" data-pkg-f="timeline" data-i="${i}" value="${ui.esc(pkg.timeline || '')}" placeholder="2–3 weeks"></div>
              </div>
              <div class="adm-field" style="margin-bottom:0;">
                <label>Included Features (one per line)</label>
                <textarea class="adm-textarea" style="min-height:68px;" data-pkg-feats="${i}">${ui.esc((pkg.features || []).join('\n'))}</textarea>
              </div>
            </div>
          `).join('') : `<div class="adm-empty">No pricing packages added yet.</div>`}
        </div>

        <div style="display:${activeTab === 'process' ? 'block' : 'none'}">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <p class="adm-muted" style="font-size:12.5px;">Numbered delivery workflow shown on this service page.</p>
            <button type="button" class="adm-btn adm-btn-sm adm-btn-primary" data-add-step><ion-icon name="add-outline"></ion-icon>Add Step</button>
          </div>
          ${d.process.length ? d.process.map((st, i) => `
            <div class="adm-repeater-item">
              <div style="display:grid;grid-template-columns:70px 1fr 32px;gap:8px;margin-bottom:8px;align-items:center;">
                <input class="adm-input adm-mono" data-st-f="step" data-i="${i}" value="${ui.esc(st.step || String(i + 1).padStart(2, '0'))}">
                <input class="adm-input" placeholder="Step title" data-st-f="title" data-i="${i}" value="${ui.esc(st.title || '')}">
                <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-step="${i}"><ion-icon name="trash-outline"></ion-icon></button>
              </div>
              <textarea class="adm-textarea" style="min-height:56px;" placeholder="Step description" data-st-f="text" data-i="${i}">${ui.esc(st.text || '')}</textarea>
            </div>
          `).join('') : `<div class="adm-empty">No process steps added yet.</div>`}
        </div>

        <div style="display:${activeTab === 'faqs' ? 'block' : 'none'}">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <p class="adm-muted" style="font-size:12.5px;">Frequently asked questions displayed at the bottom of the service page.</p>
            <button type="button" class="adm-btn adm-btn-sm adm-btn-primary" data-add-faq><ion-icon name="add-outline"></ion-icon>Add FAQ</button>
          </div>
          ${d.faqs.length ? d.faqs.map((fq, i) => `
            <div class="adm-repeater-item">
              <div style="display:flex;gap:8px;margin-bottom:8px;align-items:center;">
                <input class="adm-input" placeholder="Question" data-fq-f="q" data-i="${i}" value="${ui.esc(fq.q || '')}">
                <button type="button" class="adm-btn adm-btn-icon sm adm-btn-danger" data-del-faq="${i}"><ion-icon name="trash-outline"></ion-icon></button>
              </div>
              <textarea class="adm-textarea" style="min-height:58px;" placeholder="Answer" data-fq-f="a" data-i="${i}">${ui.esc(fq.a || '')}</textarea>
            </div>
          `).join('') : `<div class="adm-empty">No FAQs added yet.</div>`}
        </div>
      `;

      mount.querySelectorAll('[data-stab]').forEach((b) => b.addEventListener('click', () => { activeTab = b.dataset.stab; renderTab(); }));
      mount.querySelectorAll('[data-f]').forEach((inp) => inp.addEventListener('input', () => {
        d[inp.dataset.f] = inp.dataset.f === 'startingPrice' ? Number(inp.value) : inp.value;
        if (isNew && inp.dataset.f === 'title' && !d._slugTouched) {
          d.slug = ui.slugify(inp.value);
          const slugInp = mount.querySelector('[data-f="slug"]');
          if (slugInp) slugInp.value = d.slug;
        }
        if (inp.dataset.f === 'slug') d._slugTouched = true;
      }));
      mount.querySelector('[data-deliv]')?.addEventListener('input', (e) => { d.deliverables = e.target.value.split('\n').map((s) => s.trim()).filter(Boolean); });
      mount.querySelectorAll('[data-rel]').forEach((cb) => cb.addEventListener('change', () => {
        d.relatedProjects = [...mount.querySelectorAll('[data-rel]:checked')].map((x) => x.dataset.rel);
      }));
      mount.querySelector('[data-pub]')?.addEventListener('change', (e) => { d.isPublished = e.target.checked; });

      // Uploads / gallery
      mount.querySelector('[data-up-icon]')?.addEventListener('change', async (e) => {
        if (!e.target.files.length) return;
        try { const res = await api.uploadFiles(e.target.files); d.icon = res.files[0].url; renderTab(); ui.toast('Icon uploaded.', 'success'); }
        catch (err) { ui.toast(err.message, 'error'); }
      });
      mount.querySelector('[data-up-hero]')?.addEventListener('change', async (e) => {
        if (!e.target.files.length) return;
        try { const res = await api.uploadFiles(e.target.files); d.heroImage = res.files[0].url; renderTab(); ui.toast('Hero image uploaded.', 'success'); }
        catch (err) { ui.toast(err.message, 'error'); }
      });
      mount.querySelector('[data-pick-icon]')?.addEventListener('click', () => ui.openMediaPicker({ title: 'Select Service Icon', onSelect: (u) => { d.icon = u; renderTab(); } }));
      mount.querySelector('[data-pick-hero]')?.addEventListener('click', () => ui.openMediaPicker({ title: 'Select Hero Image', onSelect: (u) => { d.heroImage = u; renderTab(); } }));
      mount.querySelector('[data-clr-icon]')?.addEventListener('click', () => { d.icon = ''; renderTab(); });
      mount.querySelector('[data-clr-hero]')?.addEventListener('click', () => { d.heroImage = ''; renderTab(); });

      // Packages repeater
      mount.querySelector('[data-add-pkg]')?.addEventListener('click', () => {
        d.packages.push({ name: '', price: '', timeline: '', featured: false, features: [] });
        renderTab();
      });
      mount.querySelectorAll('[data-del-pkg]').forEach((b) => b.addEventListener('click', () => { d.packages.splice(Number(b.dataset.delPkg), 1); renderTab(); }));
      mount.querySelectorAll('[data-pkg-feat]').forEach((cb) => cb.addEventListener('change', () => { d.packages[Number(cb.dataset.pkgFeat)].featured = cb.checked; }));
      mount.querySelectorAll('[data-pkg-f]').forEach((inp) => inp.addEventListener('input', () => { d.packages[Number(inp.dataset.i)][inp.dataset.pkgF] = inp.value; }));
      mount.querySelectorAll('[data-pkg-feats]').forEach((ta) => ta.addEventListener('input', () => {
        d.packages[Number(ta.dataset.pkgFeats)].features = ta.value.split('\n').map((s) => s.trim()).filter(Boolean);
      }));

      // Process repeater
      mount.querySelector('[data-add-step]')?.addEventListener('click', () => {
        d.process.push({ step: String(d.process.length + 1).padStart(2, '0'), title: '', text: '' });
        renderTab();
      });
      mount.querySelectorAll('[data-del-step]').forEach((b) => b.addEventListener('click', () => {
        d.process.splice(Number(b.dataset.delStep), 1);
        d.process.forEach((s, idx) => { s.step = String(idx + 1).padStart(2, '0'); });
        renderTab();
      }));
      mount.querySelectorAll('[data-st-f]').forEach((inp) => inp.addEventListener('input', () => { d.process[Number(inp.dataset.i)][inp.dataset.stF] = inp.value; }));

      // FAQs repeater
      mount.querySelector('[data-add-faq]')?.addEventListener('click', () => { d.faqs.push({ q: '', a: '' }); renderTab(); });
      mount.querySelectorAll('[data-del-faq]').forEach((b) => b.addEventListener('click', () => { d.faqs.splice(Number(b.dataset.delFaq), 1); renderTab(); }));
      mount.querySelectorAll('[data-fq-f]').forEach((inp) => inp.addEventListener('input', () => { d.faqs[Number(inp.dataset.i)][inp.dataset.fqF] = inp.value; }));
    }

    renderTab();

    el.querySelector('[data-save-svc]').addEventListener('click', async () => {
      try {
        if (isNew) await api.post('/api/admin/services', d);
        else await api.put(`/api/admin/services/${existing.id}`, d);
        ui.toast('Service saved.', 'success');
        close(true); load();
      } catch (err) { ui.toast(err.message, 'error'); }
    });
  }

  async function render(container) {
    state.root = container;
    await load();
  }

  return { render };
})();
