'use strict';

/**
 * Ultra-lightweight client-side hash router & app bootstrap.
 * Instant zero-reload transitions across all portfolio pages on any static host.
 *
 * Routes:
 *   #/                  -> Home
 *   #/home|service|about|project|review|contact -> Home + smooth scroll to section
 *   #/services          -> Services overview
 *   #/services/:slug    -> Service detail
 *   #/projects          -> Projects archive (filter + search)
 *   #/projects/:slug    -> Project case study
 *   #/reviews           -> All client reviews (filter + search)
 *   #/cv                -> Nitesh Yadav interactive resume + real PDF print/download
 *   #/quote?...         -> Live estimate quote builder + saved inquiries
 */

(function () {
  const ui = window.PortfolioUI;
  const views = window.PortfolioViews;
  const appRoot = document.getElementById('app');
  const header = document.querySelector('[data-header]');
  const navbar = document.querySelector('[data-navbar]');
  const overlay = document.querySelector('[data-overlay]');
  const navLinks = document.querySelectorAll('[data-nav-link]');
  const routeBar = document.querySelector('[data-route-bar]');

  if (!appRoot || !views || !ui) return;

  const homeSections = new Set(['home', 'service', 'project', 'review', 'team', 'contact']);
  let currentRouteKey = null;
  let currentCleanup = null;

  /* ---- Mobile drawer ---- */
  const closeNav = () => {
    navbar?.classList.remove('active');
    overlay?.classList.remove('active');
    document.body.classList.remove('nav-active');
  };

  document.querySelectorAll('[data-nav-toggler]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navbar?.classList.toggle('active');
      overlay?.classList.toggle('active');
      document.body.classList.toggle('nav-active');
    });
  });

  navLinks.forEach((link) => link.addEventListener('click', closeNav));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeNav(); });

  /* ---- Sticky header & scroll-spy ---- */
  const updateHeaderAndSpy = () => {
    header?.classList[window.scrollY > 70 ? 'add' : 'remove']('active');

    if (currentRouteKey === 'home') {
      const secs = [...appRoot.querySelectorAll('section[id], div.hero[id]')];
      if (!secs.length) return;
      const pos = window.scrollY + 180;
      let activeId = secs[0].id;
      for (const s of secs) {
        if (s.offsetTop <= pos) activeId = s.id;
      }
      navLinks.forEach((link) => {
        const key = link.dataset.navKey;
        link.classList.toggle('active', key === activeId);
      });
    }
  };

  window.addEventListener('scroll', updateHeaderAndSpy, { passive: true });

  /* ---- Back To Top ---- */
  document.querySelector('[data-back-top]')?.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ---- Footer Legal Dropdown (mobile tap + Escape close) ---- */
  const legalDropdown = document.querySelector('[data-footer-dropdown]');
  if (legalDropdown) {
    const trigger = legalDropdown.querySelector('.footer-dropdown-trigger');
    const setOpen = (open) => {
      legalDropdown.classList.toggle('open', open);
      trigger?.setAttribute('aria-expanded', String(open));
    };
    trigger?.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(!legalDropdown.classList.contains('open'));
    });
    legalDropdown.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('click', (e) => {
      if (!legalDropdown.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setOpen(false);
    });
  }

  /* ---- Parse hash route ---- */
  function parseHash() {
    const raw = (window.location.hash || '#/').replace(/^#/, '');
    const [pathPart, queryPart = ''] = raw.split('?');
    const clean = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
    const segments = clean.split('/').filter(Boolean);
    const query = new URLSearchParams(queryPart);

    if (segments.length === 0) {
      return { key: 'home', param: null, section: null, query };
    }
    if (segments.length === 1 && homeSections.has(segments[0])) {
      return { key: 'home', param: null, section: segments[0], query };
    }
    if (segments[0] === 'about' || segments[0] === 'about-us') {
      return { key: 'about', param: null, section: null, query };
    }
    if (segments[0] === 'services') {
      return segments[1]
        ? { key: 'serviceDetail', param: decodeURIComponent(segments[1]), section: null, query }
        : { key: 'services', param: null, section: null, query };
    }
    if (segments[0] === 'projects') {
      return segments[1]
        ? { key: 'projectDetail', param: decodeURIComponent(segments[1]), section: null, query }
        : { key: 'projects', param: null, section: null, query };
    }
    if (segments[0] === 'reviews') {
      return { key: 'reviews', param: null, section: null, query };
    }
    if (segments[0] === 'cv' || segments[0] === 'resume') {
      return { key: 'cv', param: null, section: null, query };
    }
    if (segments[0] === 'quote') {
      return { key: 'quote', param: null, section: null, query };
    }
    if (segments[0] === 'book' || segments[0] === 'schedule' || segments[0] === 'consultation') {
      return { key: 'book', param: null, section: null, query };
    }
    if (segments[0] === 'legal' || segments[0] === 'privacy' || segments[0] === 'privacy-policy') {
      return { key: 'privacy', param: null, section: null, query };
    }
    if (segments[0] === 'terms' || segments[0] === 'terms-and-conditions') {
      return { key: 'terms', param: null, section: null, query };
    }
    if (segments[0] === 'cookies' || segments[0] === 'cookie-policy') {
      return { key: 'cookies', param: null, section: null, query };
    }
    if (segments[0] === 'disclaimer') {
      return { key: 'disclaimer', param: null, section: null, query };
    }
    return { key: 'home', param: null, section: null, query };
  }

  function syncNavActive(routeKey, section) {
    const target = routeKey === 'home'
      ? (section || 'home')
      : routeKey === 'serviceDetail' ? 'service'
      : routeKey === 'services' ? 'service'
      : routeKey === 'projectDetail' ? 'project'
      : routeKey === 'projects' ? 'project'
      : routeKey === 'reviews' ? 'review'
      : routeKey;

    navLinks.forEach((link) => {
      link.classList.toggle('active', link.dataset.navKey === target);
    });
  }

  function flashRouteBar() {
    if (!routeBar) return;
    routeBar.classList.remove('is-running');
    void routeBar.offsetWidth;
    routeBar.classList.add('is-running');
  }

  function scrollToSection(sectionId) {
    const el = appRoot.querySelector(`#${CSS.escape(sectionId)}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ---- CTA banner typewriter ---- */
  let ctaCleanup = null;

  function initCtaTypewriter(root) {
    const title = root.querySelector('.cta .section-title');
    if (!title || !('IntersectionObserver' in window)) return null;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;

    const text = title.textContent.trim();
    if (!text) return null;

    const wrap = document.createElement('span');
    wrap.className = 'cta-type';
    wrap.setAttribute('aria-hidden', 'true');
    const typed = document.createElement('span');
    const caret = document.createElement('span');
    caret.className = 'cta-caret';
    const rest = document.createElement('span');
    rest.className = 'cta-rest';
    wrap.append(typed, caret, rest);
    title.setAttribute('aria-label', text);
    title.replaceChildren(wrap);

    let count = 0;
    let timer = null;
    const draw = () => {
      typed.textContent = text.slice(0, count);
      rest.textContent = text.slice(count);
    };
    const type = () => {
      count += 1;
      draw();
      timer = count < text.length ? setTimeout(type, 55) : setTimeout(erase, 5000);
    };
    const erase = () => {
      count -= 1;
      draw();
      timer = count > 0 ? setTimeout(erase, 22) : setTimeout(type, 500);
    };
    draw();

    const observer = new IntersectionObserver(([entry]) => {
      clearTimeout(timer);
      if (entry.isIntersecting) {
        count = 0;
        draw();
        timer = setTimeout(type, 250);
      }
    }, { threshold: 0.6 });
    observer.observe(title);

    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }

  /* ---- Route Renderer ---- */
  function navigate() {
    closeNav();
    ui.closeModal();

    const route = parseHash();
    const view = views[route.key] || views.home;

    // Fast path: already on Home and jumping to a section anchor
    if (route.key === 'home' && currentRouteKey === 'home' && route.section) {
      syncNavActive('home', route.section);
      scrollToSection(route.section);
      return;
    }

    if (typeof currentCleanup === 'function') {
      currentCleanup();
      currentCleanup = null;
    }

    flashRouteBar();

    // Update page title & dynamic SEO metadata (description, OG, Twitter, canonical)
    const pageTitle = typeof view.title === 'function' ? view.title(route.param) : view.title;
    const pageDesc = typeof view.description === 'function'
      ? view.description(route.param)
      : (view.description || window.PORTFOLIO_DATA?.seo?.defaultDescription || '');
    const siteUrl = (window.PORTFOLIO_DATA?.seo?.siteUrl || window.location.origin).replace(/\/$/, '');
    const canonicalUrl = `${siteUrl}/${window.location.hash || ''}`;

    document.title = pageTitle;
    const setMeta = (sel, val) => {
      const el = document.querySelector(sel);
      if (el && val) el.setAttribute('content', val);
    };
    setMeta('meta[name="description"]', pageDesc);
    setMeta('meta[property="og:title"]', pageTitle);
    setMeta('meta[property="og:description"]', pageDesc);
    setMeta('meta[property="og:url"]', canonicalUrl);
    setMeta('meta[name="twitter:title"]', pageTitle);
    setMeta('meta[name="twitter:description"]', pageDesc);
    const canonEl = document.querySelector('link[rel="canonical"]');
    if (canonEl) canonEl.setAttribute('href', canonicalUrl);

    document.body.dataset.page = route.key;
    currentRouteKey = route.key;

    // Swap DOM instantaneously with subtle enter animation
    appRoot.classList.remove('view-enter');
    appRoot.innerHTML = view.render(route.param);
    void appRoot.offsetWidth;
    appRoot.classList.add('view-enter');

    syncNavActive(route.key, route.section);

    // Hydrate route interactions
    if (typeof view.hydrate === 'function') {
      const cleanup = view.hydrate(appRoot, route.key === 'quote' ? route.query : route.param);
      if (typeof cleanup === 'function') currentCleanup = cleanup;
    }

    ui.initTilt(appRoot);
    ctaCleanup?.();
    ctaCleanup = initCtaTypewriter(appRoot);

    if (route.section) {
      requestAnimationFrame(() => scrollToSection(route.section));
    } else if (route.key !== 'quote' || route.query.get('section') !== 'saved') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    updateHeaderAndSpy();
  }

  /* ---- Optional live CMS hydration (falls back seamlessly to assets/js/data.js) ---- */
  async function hydrateFromBackend() {
    if (!window.fetch || !window.PORTFOLIO_DATA) return;
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const t = ctrl ? setTimeout(() => ctrl.abort(), 2500) : null;
    try {
      const res = await fetch('/api/public/bootstrap', {
        headers: { Accept: 'application/json' },
        signal: ctrl?.signal
      });
      if (!res.ok) return;
      const json = await res.json().catch(() => null);
      if (!json || !json.ok || !json.data) return;
      const d = json.data;
      if (d.seo && Object.keys(d.seo).length) window.PORTFOLIO_DATA.seo = d.seo;
      if (d.profile && Object.keys(d.profile).length) window.PORTFOLIO_DATA.profile = d.profile;
      if (Array.isArray(d.services) && d.services.length) window.PORTFOLIO_DATA.services = d.services;
      if (Array.isArray(d.projects) && d.projects.length) window.PORTFOLIO_DATA.projects = d.projects;
      if (Array.isArray(d.testimonials)) window.PORTFOLIO_DATA.testimonials = d.testimonials;
      if (Array.isArray(d.team) && d.team.length) window.PORTFOLIO_DATA.team = d.team;
      if (d.resume && Object.keys(d.resume).length) window.PORTFOLIO_DATA.resume = d.resume;
      navigate();
    } catch {
      /* Static hosting / offline — keep data.js untouched */
    } finally {
      if (t) clearTimeout(t);
    }
  }

  /* ---- Boot instantly ---- */
  document.body.classList.add('loaded');
  ui.bindGlobalEvents();
  ui.initThemeToggle();
  ui.initCursor();
  window.addEventListener('hashchange', navigate);
  navigate();
  hydrateFromBackend();
  setTimeout(() => ui.initCookieBanner(), 450);
  ui.initInquiryPopup({ initialDelayMs: 8000, repeatIntervalMs: 60000 });
})();
