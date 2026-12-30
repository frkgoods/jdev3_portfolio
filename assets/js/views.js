'use strict';

/**
 * Pure JS view renderers & lightweight hydrators for all SPA routes:
 * home, services, serviceDetail, projects, projectDetail, cv, quote
 */

(function () {
  const data = window.PORTFOLIO_DATA;
  const ui = window.PortfolioUI;
  const u = ui.utils;
  let heroTypedOnce = false;

  const REVIEW_MAX_CHARS = 320;
  const REVIEW_TRUNCATE_CHARS = 324;

  function truncateReviewText(text, threshold = REVIEW_MAX_CHARS, cutAt = REVIEW_TRUNCATE_CHARS) {
    const clean = String(text || '').trim();
    if (clean.length <= threshold) return { text: clean, truncated: false };
    let cut = clean.slice(0, cutAt);
    const lastSpace = cut.lastIndexOf(' ');
    if (lastSpace > cutAt * 0.6) cut = cut.slice(0, lastSpace);
    cut = cut.replace(/[\s.,;:\-—]+$/, '');
    return { text: cut, truncated: true };
  }

  function renderReviewQuoteHtml(quoteText, expanded = false) {
    const clean = String(quoteText || '').trim();
    const { text: shortText, truncated } = truncateReviewText(clean);
    if (!truncated) return `&ldquo; ${u.escapeHtml(clean)} &rdquo;`;
    if (expanded) {
      return `&ldquo; ${u.escapeHtml(clean)} &rdquo; <button type="button" class="testi-read-more" data-review-toggle aria-expanded="true">Show less</button>`;
    }
    const parts = shortText.split(/\s+/);
    const lastWord = parts.pop() || '';
    const lead = parts.join(' ');
    const tail = `<span class="testi-inline-tail">${u.escapeHtml(lastWord)}... <button type="button" class="testi-read-more" data-review-toggle aria-expanded="false">Read more</button></span>`;
    return `&ldquo; ${lead ? u.escapeHtml(lead) + ' ' : ''}${tail}`;
  }

  /* Shared Review Component — reused identically on Home & Case Studies */
  function renderReviewSlide(review, opts = {}) {
    if (!review) return '';
    const rating = Math.max(1, Math.min(5, Number(review.rating) || 5));
    const interactive = Boolean(opts.interactive);
    const starsHtml = '<ion-icon name="star" aria-hidden="true"></ion-icon>'.repeat(rating);
    const siteStyle = `display:${review.website ? 'inline-flex' : 'none'};`;
    const attr = (name) => (interactive ? ` ${name}` : '');
    return `
      <div class="testi-slide"${attr('data-testi-slide')}>
        <div class="testi-stars"${attr('data-testi-stars')} aria-label="${rating} out of 5 stars">${starsHtml}</div>
        <blockquote class="title h4 section-text"${attr('data-testi-quote')} data-review-quote data-full-quote="${u.escapeHtml(review.quote)}">${renderReviewQuoteHtml(review.quote, false)}</blockquote>
        <div class="profile-card">
          <figure class="card-banner img-holder" style="--width: 70; --height: 70;">
            <img src="${u.escapeHtml(review.avatar)}" width="70" height="70" loading="lazy" decoding="async" alt="${u.escapeHtml(review.name)}" class="img-cover"${attr('data-testi-avatar')}>
          </figure>
          <div>
            <p class="title h5 card-title"${attr('data-testi-name')}>${u.escapeHtml(review.name)}</p>
            <p class="card-subtitle"${attr('data-testi-role')}>${u.escapeHtml(review.role)}</p>
            <a href="${u.escapeHtml(review.website || '#')}" target="_blank" rel="noopener noreferrer" class="testi-site-link"${attr('data-testi-site')} style="${siteStyle}">${u.escapeHtml(review.websiteLabel || '')} <ion-icon name="open-outline" aria-hidden="true"></ion-icon></a>
          </div>
        </div>
      </div>`;
  }

  /* Shared inline Read more / Show less handler for review quotes */
  function setupReviewClamp(quoteEl, onToggle) {
    if (!quoteEl) return { setQuote() {}, collapse() {}, destroy() {} };
    let fullQuote = quoteEl.dataset.fullQuote || '';
    let expanded = false;

    const paint = () => {
      quoteEl.innerHTML = renderReviewQuoteHtml(fullQuote, expanded);
    };

    const handleClick = (e) => {
      const btn = e.target.closest('[data-review-toggle]');
      if (!btn) return;
      expanded = !expanded;
      paint();
      if (typeof onToggle === 'function') onToggle(expanded);
    };

    quoteEl.addEventListener('click', handleClick);

    return {
      setQuote(nextQuote) {
        fullQuote = String(nextQuote || '').trim();
        quoteEl.dataset.fullQuote = fullQuote;
        expanded = false;
        paint();
      },
      collapse() {
        if (!expanded) return;
        expanded = false;
        paint();
        if (typeof onToggle === 'function') onToggle(false);
      },
      destroy() {
        quoteEl.removeEventListener('click', handleClick);
      }
    };
  }

  function getAllReviews() {
    return [...(data.testimonials || []), ...u.getStored(ui.STORAGE_KEYS.reviews, [])];
  }

  function getReviewRating(review) {
    return Math.max(1, Math.min(5, Math.round(Number(review.rating) || 5)));
  }

  function getReviewCategory(review) {
    return review.category || 'Other';
  }

  function getReviewStats(reviews) {
    const total = reviews.length;
    const sum = reviews.reduce((acc, r) => acc + getReviewRating(r), 0);
    return { total, average: total ? sum / total : 0 };
  }

  function renderRatingStars(value) {
    const filled = Math.round(value);
    return Array.from({ length: 5 }, (_, i) =>
      `<ion-icon name="${i < filled ? 'star' : 'star-outline'}" aria-hidden="true"></ion-icon>`
    ).join('');
  }

  function renderReviewSummary() {
    const { total, average } = getReviewStats(getAllReviews());
    return `
      <div class="review-summary-score">
        <span class="title review-summary-value">${average.toFixed(1)}</span>
        <div>
          <div class="testi-stars" aria-label="${average.toFixed(1)} out of 5 stars">${renderRatingStars(average)}</div>
          <p class="review-summary-meta">Overall rating from ${total} client review${total === 1 ? '' : 's'}</p>
        </div>
      </div>
      <div class="review-summary-actions">
        <a href="#/reviews" class="btn-outline btn-sm">Show All Reviews <ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
        <button type="button" class="btn-outline btn-sm" data-add-review><ion-icon name="create-outline" aria-hidden="true"></ion-icon><span>Leave a Review</span></button>
      </div>`;
  }

  function initialsAvatar(name) {
    const initials = name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140" width="140" height="140"><rect width="140" height="140" rx="70" fill="#151b28"/><text x="50%" y="53%" dominant-baseline="middle" text-anchor="middle" fill="#f5c542" font-family="Georgia, serif" font-size="52" font-weight="600" letter-spacing="2">${u.escapeHtml(initials)}</text></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function openReviewForm(onAdded) {
    const ratingLabels = ['Poor', 'Fair', 'Good', 'Great', 'Outstanding'];
    const highlights = [
      'Clear communication',
      'On-time delivery',
      'High quality work',
      'Understood our needs',
      'Great support',
      'Would recommend'
    ];
    const normalizeCode = (value) => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const findClient = (value) => {
      const code = normalizeCode(value);
      if (!code) return null;
      return (data.reviewClients || []).find((c) =>
        normalizeCode(c.code) === code && (!c.project || data.projects.some((p) => p.slug === c.project))
      ) || null;
    };

    ui.openModal({
      eyebrow: 'Client Feedback',
      title: 'Leave a Testimonial',
      bodyHtml: `
        <form class="contact-form review-form" data-review-form novalidate>
          <div class="review-field">
            <label for="review-code">Client code</label>
            <input id="review-code" type="text" name="code" placeholder="e.g. ABC-1234" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" required class="input-field review-code-input" aria-describedby="review-code-status">
            <p id="review-code-status" class="review-hint" data-code-status aria-live="polite">Enter the client code we shared with you to unlock this form.</p>
          </div>

          <fieldset class="review-form-body" data-review-fields disabled hidden>
            <div class="review-field-row">
              <div class="review-field">
                <label for="review-name">Your name</label>
                <input id="review-name" type="text" name="name" placeholder="Full name" autocomplete="name" maxlength="60" required class="input-field">
              </div>
              <div class="review-field">
                <label for="review-role">Your role <span>(optional)</span></label>
                <div class="review-role-input">
                  <input id="review-role" type="text" name="role" placeholder="Founder" autocomplete="organization-title" maxlength="60" class="input-field">
                  <span data-review-company></span>
                </div>
              </div>
            </div>

            <div class="review-field">
              <span class="review-label" id="review-rating-label">Your rating</span>
              <div class="review-rating">
                <div class="review-star-picker" role="radiogroup" aria-labelledby="review-rating-label">
                  ${ratingLabels.map((label, i) => `
                    <label title="${label}">
                      <input type="radio" name="rating" value="${i + 1}" aria-label="${i + 1} star${i ? 's' : ''} — ${label}"${i === 4 ? ' checked' : ''}>
                      <ion-icon name="star" aria-hidden="true"></ion-icon>
                    </label>`).join('')}
                </div>
                <span class="review-rating-text" data-rating-text></span>
              </div>
            </div>

            <div class="review-field">
              <span class="review-label">What stood out? <span>(tap to add)</span></span>
              <div class="filter-bar review-highlights">
                ${highlights.map((h) => `<button type="button" class="filter-chip" data-highlight="${u.escapeHtml(h)}" aria-pressed="false">${u.escapeHtml(h)}</button>`).join('')}
              </div>
            </div>

            <div class="review-field">
              <label for="review-quote">Your review</label>
              <textarea id="review-quote" name="quote" placeholder="Share your experience working with us..." maxlength="800" required class="input-field"></textarea>
              <p class="review-hint review-counter" data-review-counter>0 / 800</p>
            </div>

            <button type="submit" class="btn btn:hover"><span class="span">Publish Review</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></button>
          </fieldset>
        </form>`,
      onMount(body) {
        const form = body.querySelector('[data-review-form]');
        const fields = form.querySelector('[data-review-fields]');
        const status = form.querySelector('[data-code-status]');
        const company = form.querySelector('[data-review-company]');
        const picker = form.querySelector('.review-star-picker');
        const ratingText = form.querySelector('[data-rating-text]');
        const counter = form.querySelector('[data-review-counter]');
        const [code, name, role, quote] = ['code', 'name', 'role', 'quote'].map((key) => form.elements.namedItem(key));
        let client = null;

        const setStatus = (text, state = '') => {
          status.textContent = text;
          status.className = `review-hint${state ? ` is-${state}` : ''}`;
          code.classList.toggle('invalid', state === 'error');
        };

        const checkCode = (strict = false) => {
          const next = findClient(code.value);
          const wasLocked = !client;
          client = next;
          fields.disabled = !client;
          fields.hidden = !client;
          if (client) {
            company.textContent = `, ${client.company}`;
            setStatus(`Verified for ${client.company}.`, 'success');
            if (wasLocked) name.focus();
          } else if (strict && code.value.trim()) {
            setStatus('That client code was not recognised. Please check it and try again.', 'error');
          } else {
            setStatus('Enter the client code we shared with you to unlock this form.');
          }
        };

        code.addEventListener('input', () => checkCode(false));
        code.addEventListener('blur', () => checkCode(true));
        code.addEventListener('keydown', (e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          checkCode(true);
          if (client) name.focus();
        });

        const paintRating = (preview) => {
          const value = preview || Number(form.elements.rating.value);
          picker.querySelectorAll('label').forEach((label, i) => label.classList.toggle('on', i < value));
          ratingText.textContent = `${value}/5 · ${ratingLabels[value - 1]}`;
        };
        picker.addEventListener('change', () => paintRating());
        picker.addEventListener('mouseover', (e) => {
          const input = e.target.closest('label')?.querySelector('input');
          if (input) paintRating(Number(input.value));
        });
        picker.addEventListener('mouseleave', () => paintRating());
        paintRating();

        const updateCounter = () => { counter.textContent = `${quote.value.length} / 800`; };
        quote.addEventListener('input', updateCounter);

        form.querySelectorAll('[data-highlight]').forEach((chip) => {
          chip.addEventListener('click', () => {
            const sentence = `${chip.dataset.highlight}.`;
            const active = !chip.classList.contains('active');
            chip.classList.toggle('active', active);
            chip.setAttribute('aria-pressed', String(active));
            const current = quote.value.trim();
            quote.value = active
              ? (current ? `${current} ${sentence}` : sentence).slice(0, 800)
              : current.replace(sentence, '').replace(/\s{2,}/g, ' ').trim();
            updateCounter();
          });
        });

        [name, quote].forEach((el) => el.addEventListener('input', () => el.classList.remove('invalid')));

        form.addEventListener('submit', (e) => {
          e.preventDefault();
          checkCode(true);
          if (!client) return code.focus();

          const reviewer = name.value.trim();
          const text = quote.value.trim();
          name.classList.toggle('invalid', !reviewer);
          quote.classList.toggle('invalid', !text);
          if (!reviewer || !text) {
            (reviewer ? quote : name).focus();
            return ui.showToast('Please add your name and review.', 'alert-circle-outline');
          }

          const title = role.value.trim();
          const review = {
            id: `user-rev-${client.code}`,
            clientCode: client.code,
            category: client.category,
            name: reviewer,
            role: title ? `${title}, ${client.company}` : client.company,
            quote: text,
            rating: Number(form.elements.rating.value) || 5,
            avatar: initialsAvatar(reviewer)
          };
          if (client.project) {
            review.caseStudyUrl = `#/projects/${client.project}`;
            review.caseStudyLabel = `${client.company} Case Study →`;
          }

          const existing = u.getStored(ui.STORAGE_KEYS.reviews, []).filter((r) => r.clientCode !== client.code);
          existing.push(review);
          u.setStored(ui.STORAGE_KEYS.reviews, existing);
          fetch('/api/public/reviews/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              code: client.code,
              name: reviewer,
              role: review.role,
              quote: text,
              rating: review.rating
            })
          }).then((r) => {
            if (r.ok) ui.showToast('Review submitted for approval!');
          }).catch(() => {});
          ui.closeModal();
          onAdded();
          ui.showToast('Review received! Thank you.');
        });

        setTimeout(() => code.focus(), 50);
      }
    });
  }

  function renderTeamCards() {
    return (data.team || []).map((m) => {
      const initials = m.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase();
      const avatar = m.image
        ? `<img src="${u.escapeHtml(m.image)}" loading="lazy" decoding="async" alt="${u.escapeHtml(m.name)}" class="img-cover" style="object-position: ${u.escapeHtml(m.imagePos || 'center top')};">`
        : `<span class="team-initials" aria-hidden="true">${u.escapeHtml(initials)}</span>`;
      const socials = (m.socials || []).map((s) => `
              <a href="${u.escapeHtml(s.url)}" ${/^(mailto:|#)/.test(s.url) ? '' : 'target="_blank" rel="noopener noreferrer"'} class="team-social-link" aria-label="${u.escapeHtml(m.name)} ${s.url.startsWith('#') ? '' : 'on '}${u.escapeHtml(s.label)}" title="${u.escapeHtml(s.label)}">
                <ion-icon name="${u.escapeHtml(s.icon)}" aria-hidden="true"></ion-icon>
              </a>`).join('');

      return `
      <article class="team-card${m.featured ? ' is-lead' : ''}">
        <figure class="team-avatar img-holder" style="--width: 4; --height: 5;">
          ${avatar}
        </figure>
        <div class="team-body">
          <p class="team-role">${u.escapeHtml(m.role)}</p>
          <h3 class="title h5 team-name">${u.escapeHtml(m.name)}</h3>
          <p class="team-bio">${u.escapeHtml(m.bio)}</p>
          <div class="team-skills">
            ${(m.skills || []).map((sk) => `<span class="tag-pill">${u.escapeHtml(sk)}</span>`).join('')}
          </div>
          ${socials ? `<div class="team-socials">${socials}</div>` : ''}
        </div>
      </article>`;
    }).join('');
  }

  /* Dynamic unique list of project industries for shared filter pills */
  function getProjectIndustries() {
    const seen = new Set();
    const list = [];
    (data.projects || []).forEach((p) => {
      const ind = String(p.industry || p.category || '').trim();
      if (ind && !seen.has(ind)) {
        seen.add(ind);
        list.push(ind);
      }
    });
    return list;
  }

  /* =========================================================
     REDESIGNED FIVE-TAB PROFILE SECTION (#about)
  ========================================================= */
  function renderProfileTabs() {
    const tabs = [
      { id: 'about', label: 'About Me' },
      { id: 'solve', label: 'What I Solve' },
      { id: 'expertise', label: 'Technical Expertise' },
      { id: 'process', label: 'How I Work' },
      { id: 'why', label: 'Why Work With Me' }
    ];

    const aboutHighlights = [
      { value: '4+ Years', label: 'Building software' },
      { value: 'Full Stack', label: 'With a backend focus' },
      { value: 'Direct', label: 'Work with me' },
      { value: 'Team-Backed', label: 'Extra expertise when needed' }
    ];

    const solveItems = [
      { num: '01', title: 'Manual, Repetitive Work', problem: 'Your team loses hours to spreadsheets and data entry.', solution: 'Automated workflows and one central system.' },
      { num: '02', title: 'Disconnected Tools', problem: "Your tools don't talk to each other.", solution: 'Integrations and a single dashboard.' },
      { num: '03', title: 'Lost Leads', problem: 'Enquiries slip through and follow-ups are hard to track.', solution: 'A custom CRM with WhatsApp and automated follow-ups.' },
      { num: '04', title: 'Messy Operations', problem: 'Staff, stock, and orders are hard to manage.', solution: 'A management platform with clear roles and reports.' },
      { num: '05', title: 'Limiting Software', problem: 'Your current software forces you to work around it.', solution: 'Custom apps, extensions, or a smooth migration.' },
      { num: '06', title: 'Ideas Waiting to Launch', problem: 'You have a product idea but need help building it.', solution: 'Planning, an MVP, and full product development.' }
    ];

    const capabilityGroups = [
      { num: '01', title: 'Product Engineering', items: ['Custom web apps', 'SaaS platforms', 'Admin dashboards', 'MVP development'] },
      { num: '02', title: 'Backend & APIs', items: ['REST APIs', 'Authentication', 'Database design', 'Performance tuning'] },
      { num: '03', title: 'CRM & Business Systems', items: ['Lead management', 'Customer records', 'Workflow automation', 'Reporting'] },
      { num: '04', title: 'AI & Automation', items: ['AI integrations', 'RAG applications', 'OCR and document processing', 'Data extraction'] },
      { num: '05', title: 'Payments & Integrations', items: ['WhatsApp Business API', 'Payment gateways', 'Google APIs', 'Meta APIs'] },
      { num: '06', title: 'Cloud & Deployment', items: ['AWS and VPS hosting', 'Nginx', 'CI/CD', 'Server setup and support'] }
    ];

    const techStack = [
      { group: 'Frontend', items: ['JavaScript', 'TypeScript', 'React', 'Next.js'] },
      { group: 'Backend', items: ['Node.js', 'Express.js', 'NestJS', 'Python', 'FastAPI', 'Django'] },
      { group: 'Database', items: ['MySQL', 'PostgreSQL', 'NoSQL', 'Prisma ORM'] },
      { group: 'Infrastructure', items: ['AWS', 'Docker', 'Linux', 'Git', 'CI/CD'] }
    ];

    const processSteps = [
      { num: '01', title: 'Understand', text: 'I learn how your business works and what needs to improve.' },
      { num: '02', title: 'Plan', text: 'I map out the simplest approach that solves the problem.' },
      { num: '03', title: 'Build', text: 'I develop in clear milestones and bring in teammates when needed.' },
      { num: '04', title: 'Test & Refine', text: 'We review working software together and polish it.' },
      { num: '05', title: 'Launch & Support', text: 'I deploy the product and stay available for support.' }
    ];

    const differentiators = [
      { num: '01', title: 'One Point of Contact', text: 'You work directly with me from the first call through launch.' },
      { num: '02', title: 'Business-First Decisions', text: 'I recommend what fits your needs and budget, without unnecessary complexity.' },
      { num: '03', title: 'Team-Backed Delivery', text: 'Specialists from the W3share Dev Team join when your project needs them.' },
      { num: '04', title: 'Practical Execution', text: 'Clear plans and working software focused on solving your problem.' }
    ];

    return `
      <div class="tab-container ptab-shell">
        <div class="ptab-nav-wrap">
          <ul class="ptab-list" role="tablist" aria-label="About and capabilities">
            ${tabs.map((t, i) => `
              <li class="ptab-item" role="presentation">
                <button
                  type="button"
                  id="ptab-btn-${t.id}"
                  class="ptab-btn title${i === 0 ? ' active' : ''}"
                  data-tab-btn="${t.id}"
                  role="tab"
                  aria-selected="${i === 0 ? 'true' : 'false'}"
                  aria-controls="ptab-panel-${t.id}"
                  tabindex="${i === 0 ? '0' : '-1'}"
                >${u.escapeHtml(t.label)}</button>
              </li>`).join('')}
          </ul>
        </div>

        <!-- TAB 01: ABOUT ME -->
        <div id="ptab-panel-about" class="tab-content ptab-panel active" data-tab-content="about" role="tabpanel" aria-labelledby="ptab-btn-about" tabindex="0">
          <header class="ptab-head">
            <p class="ptab-eyebrow">01 &middot; About Me</p>
            <h2 class="title ptab-heading">Hi, I'm Nitesh, a Product Engineer.</h2>
          </header>

          <div class="ptab-prose-grid">
            <div class="ptab-prose-col">
              <p>I build custom business apps, SaaS platforms, CRMs, and automations that make day-to-day work simpler.</p>
            </div>
            <div class="ptab-prose-col">
              <p>I own the technical direction of each project, and the W3share Dev Team supports me with mobile and design expertise.</p>
            </div>
          </div>

          <ul class="ptab-highlights" aria-label="Key highlights">
            ${aboutHighlights.map((h) => `
              <li class="ptab-highlight-item">
                <span class="ptab-highlight-value title">${u.escapeHtml(h.value)}</span>
                <span class="ptab-highlight-label">${u.escapeHtml(h.label)}</span>
              </li>`).join('')}
          </ul>

          <div class="ptab-about-split">
            <div class="ptab-about-split-copy">
              <blockquote class="ptab-quote">
                <p class="ptab-quote-label">Philosophy</p>
                <p class="ptab-quote-text title">&ldquo;Understand the problem first. Choose the technology second. Build only what makes sense.&rdquo;</p>
              </blockquote>

              <div class="ptab-inline-actions">
                <a href="#/about" class="ptab-text-link"><span>Read Full Story</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
                <a href="#/quote" class="btn-outline btn-sm"><span>Discuss Your Project</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
              </div>
            </div>

            <figure class="ptab-workspace">
              <div class="ptab-workspace-frame">
                <img src="./assets/images/workspace-studio.jpg" width="1280" height="960" loading="lazy" decoding="async" alt="Nitesh Yadav and W3share Dev Team workspace studio in Punjab, India" class="ptab-workspace-img">
              </div>
              <figcaption class="ptab-workspace-caption">Workspace &middot; Punjab, India</figcaption>
            </figure>
          </div>
        </div>

        <!-- TAB 02: WHAT I SOLVE -->
        <div id="ptab-panel-solve" class="tab-content ptab-panel" data-tab-content="solve" role="tabpanel" aria-labelledby="ptab-btn-solve" tabindex="0" hidden>
          <header class="ptab-head">
            <p class="ptab-eyebrow">02 &middot; What I Solve</p>
            <h2 class="title ptab-heading">Software that fits how you work.</h2>
            <p class="ptab-lead">Here are the problems I help businesses solve most often.</p>
          </header>

          <div class="ptab-solve-grid">
            ${solveItems.map((item) => `
              <article class="ptab-solve-card">
                <span class="ptab-num">${item.num}</span>
                <h3 class="title ptab-card-title">${u.escapeHtml(item.title)}</h3>
                <div class="ptab-ps-block">
                  <p class="ptab-ps-label">Problem</p>
                  <p class="ptab-ps-text">${u.escapeHtml(item.problem)}</p>
                </div>
                <div class="ptab-ps-block is-solution">
                  <p class="ptab-ps-label">Solution</p>
                  <p class="ptab-ps-text">${u.escapeHtml(item.solution)}</p>
                </div>
              </article>`).join('')}
          </div>

          <div class="ptab-foot-bar">
            <p class="ptab-closing">Not sure what you need? I can help you figure it out.</p>
            <a href="#/quote" class="btn-outline btn-sm"><span>Discuss Your Project</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
          </div>
        </div>

        <!-- TAB 03: TECHNICAL EXPERTISE -->
        <div id="ptab-panel-expertise" class="tab-content ptab-panel" data-tab-content="expertise" role="tabpanel" aria-labelledby="ptab-btn-expertise" tabindex="0" hidden>
          <header class="ptab-head">
            <p class="ptab-eyebrow">03 &middot; Technical Expertise</p>
            <h2 class="title ptab-heading">What I can build for you.</h2>
            <p class="ptab-lead">I cover the full build, from architecture and integrations to deployment.</p>
          </header>

          <div class="ptab-cap-grid">
            ${capabilityGroups.map((cap) => `
              <article class="ptab-cap-block">
                <span class="ptab-num">${cap.num}</span>
                <h3 class="title ptab-card-title">${u.escapeHtml(cap.title)}</h3>
                <ul class="ptab-cap-list">
                  ${cap.items.map((it) => `<li>${u.escapeHtml(it)}</li>`).join('')}
                </ul>
              </article>`).join('')}
          </div>

          <div class="ptab-stack-wrap">
            <p class="ptab-eyebrow" style="margin-bottom:18px;">Technology Stack</p>
            <dl class="ptab-stack-rows">
              ${techStack.map((row) => `
                <div class="ptab-stack-row">
                  <dt>${u.escapeHtml(row.group)}</dt>
                  <dd>${row.items.map((tech) => `<span class="ptab-tech-label">${u.escapeHtml(tech)}</span>`).join('')}</dd>
                </div>`).join('')}
            </dl>
          </div>
        </div>

        <!-- TAB 04: HOW I WORK -->
        <div id="ptab-panel-process" class="tab-content ptab-panel" data-tab-content="process" role="tabpanel" aria-labelledby="ptab-btn-process" tabindex="0" hidden>
          <header class="ptab-head">
            <p class="ptab-eyebrow">04 &middot; How I Work</p>
            <h2 class="title ptab-heading">From idea to working software.</h2>
            <p class="ptab-lead">A straightforward process in five steps.</p>
          </header>

          <ol class="ptab-timeline">
            ${processSteps.map((step, i) => `
              <li class="ptab-step" style="--step: ${i};">
                <div class="ptab-step-marker" aria-hidden="true"><span>${step.num}</span></div>
                <div class="ptab-step-body">
                  <h3 class="title ptab-step-title">${u.escapeHtml(step.title)}</h3>
                  <p class="ptab-step-text">${u.escapeHtml(step.text)}</p>
                </div>
              </li>`).join('')}
          </ol>

          <div class="ptab-foot-bar">
            <p class="ptab-closing">You'll know what's happening at every stage.</p>
          </div>
        </div>

        <!-- TAB 05: WHY WORK WITH ME -->
        <div id="ptab-panel-why" class="tab-content ptab-panel" data-tab-content="why" role="tabpanel" aria-labelledby="ptab-btn-why" tabindex="0" hidden>
          <header class="ptab-head">
            <p class="ptab-eyebrow">05 &middot; Why Work With Me</p>
            <h2 class="title ptab-heading">A simpler way to build software.</h2>
            <p class="ptab-lead">Personal attention, with a team ready to back it up.</p>
          </header>

          <div class="ptab-why-grid">
            ${differentiators.map((d) => `
              <article class="ptab-why-card">
                <span class="ptab-num">${d.num}</span>
                <h3 class="title ptab-card-title">${u.escapeHtml(d.title)}</h3>
                <p class="ptab-why-text">${u.escapeHtml(d.text)}</p>
              </article>`).join('')}
          </div>

          <div class="ptab-cta-bar">
            <div>
              <p class="ptab-eyebrow" style="margin-bottom:6px;">Next Step</p>
              <h3 class="title ptab-cta-title">Have a problem to solve or an idea to build?</h3>
            </div>
            <div class="ptab-cta-actions">
              <a href="#/quote" class="btn-primary-solid"><span>Discuss Your Project</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
              <a href="#/projects" class="btn-outline"><span>Explore Selected Work</span></a>
            </div>
          </div>
        </div>
      </div>`;
  }

  /* =========================================================
     HOME VIEW  (#/)
  ========================================================= */
  function renderHome() {
    const servicesHtml = data.services.map((s) => `
      <li class="service-item">
        <div class="service-card">
          <a href="#/services/${encodeURIComponent(s.slug)}" class="service-card-link" aria-label="${u.escapeHtml(s.title)} details">
            <div class="card-icon">
              <img src="${u.escapeHtml(s.icon)}" width="80" height="80" loading="lazy" decoding="async" alt="${u.escapeHtml(s.title)} icon">
            </div>
            <h3 class="card-title">${s.shortTitle}</h3>
            <span class="card-hint">View Details →</span>
          </a>
        </div>
      </li>`).join('');

    const projectsHtml = data.projects.map((p) => `
      <li class="slider-item" data-project-category="${u.escapeHtml(p.industry || p.category)}">
        <div class="project-card text-center">
          <div class="card-banner img-holder has-before" style="--width: 1000; --height: 763;">
            <img src="${u.escapeHtml(p.image)}" width="1000" height="763" loading="lazy" decoding="async" alt="Project poster: ${u.escapeHtml(p.title)}" class="img-cover">
            <a href="#/projects/${encodeURIComponent(p.slug)}" class="btn btn:hover">
              <span class="span">Project Details</span>
              <ion-icon name="arrow-forward" aria-hidden="true"></ion-icon>
            </a>
          </div>
          <div class="card-content">
            <p class="card-subtitle">${u.escapeHtml(p.subtitle)}</p>
            <h3 class="title h3">
              <a href="#/projects/${encodeURIComponent(p.slug)}" class="card-title">${u.escapeHtml(p.title)}</a>
            </h3>
          </div>
        </div>
      </li>`).join('');

    const firstTesti = data.testimonials[0];

    const teamHtml = renderTeamCards();

    return `
      <article>
        <div class="hero text-center" id="home">
          <div class="container">
            <div class="banner-outline has-after">
              <div class="hero-banner img-holder has-after" style="--width: 500; --height: 680;" data-tilt data-color-spotlight>
                <img src="./assets/images/hero-banner.jpg?v=3" width="500" height="680" fetchpriority="high" decoding="async" alt="Nitesh Yadav" class="img-cover hero-portrait hero-portrait-bw">
                <img src="./assets/images/hero-banner.jpg?v=3" width="500" height="680" decoding="async" alt="" aria-hidden="true" class="img-cover hero-portrait hero-bottom-pulse">
                <img src="./assets/images/hero-banner.jpg?v=3" width="500" height="680" decoding="async" alt="" aria-hidden="true" class="img-cover hero-portrait hero-color-reveal">
              </div>
              <span class="span title hero-name-glass"><span class="hero-name-text">Nitesh Yadav.</span></span>
            </div>

            <div class="hero-content">
              <span class="badge hero-eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>Product Engineer &middot; For businesses &amp; agencies</span>
              <h1 class="h1 title hero-display-title">Have a problem? <span class="hero-accent-phrase" data-hero-typewriter="Let's figure out how to solve it.">Let's figure out how to solve it.</span></h1>
              <p class="hero-subline">I build custom software, CRMs, and automations for businesses and agencies.</p>
              <div class="wrapper hero-cta-wrapper">
                <div class="hero-actions">
                  <a href="#/quote" class="btn btn:hover" data-hero-primary-cta>
                    <span class="span">Discuss Your Project</span>
                    <ion-icon name="arrow-up-outline" class="icon-ne" aria-hidden="true"></ion-icon>
                  </a>
                  <a href="#/projects" class="btn-outline">
                    <span class="span">Explore My Work</span>
                    <ion-icon name="arrow-forward" aria-hidden="true"></ion-icon>
                  </a>
                </div>
              </div>
              <ul class="hero-proof-list" aria-label="Key highlights">
                <li><strong>4+ Yrs</strong><span>Product &amp; Backend Engineering</span></li>
                <li><strong>End-to-End</strong><span>Architecture → Deployment</span></li>
                <li><strong>Team-Backed</strong><span>W3share Dev Team</span></li>
              </ul>
            </div>

            <img src="./assets/images/hero-shape-1.png" width="559" height="232" decoding="async" alt="decorative shape" class="shape shape-1">
            <img src="./assets/images/hero-shape-2.png" width="1358" height="497" decoding="async" alt="decorative shape" class="shape shape-2">
          </div>
        </div>

        <section class="service text-center" aria-label="my services" id="service">
          <div class="container">
            <ul class="service-list">${servicesHtml}</ul>
          </div>
        </section>

        <section class="section about" aria-label="about and capabilities" id="about">
          <div class="container">
            ${renderProfileTabs()}
          </div>
        </section>

        <section class="section project" aria-label="my latest projects" id="project">
          <div class="container">
            <div class="section-head">
              <div>
                <p class="section-subtitle">Selected Case Studies</p>
                <h2 class="title h2">Featured Projects</h2>
              </div>
              <a href="#/projects" class="btn-outline btn-sm"><span>View All Projects</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
            </div>
            <div class="filter-bar" role="group" aria-label="Filter projects by industry">
              <button type="button" class="filter-chip active" data-filter-category="All">All</button>
              ${getProjectIndustries().map((ind) => `<button type="button" class="filter-chip" data-filter-category="${u.escapeHtml(ind)}">${u.escapeHtml(ind)}</button>`).join('')}
            </div>
          </div>

          <div class="slider-wrapper">
            <ul class="slider-list" data-project-slider>${projectsHtml}</ul>
          </div>

          <div class="slider-controls">
            <button type="button" class="icon-circle-btn" aria-label="Previous project" data-slider-prev><ion-icon name="arrow-back-outline" aria-hidden="true"></ion-icon></button>
            <div class="slider-dots" data-slider-dots></div>
            <button type="button" class="icon-circle-btn" aria-label="Next project" data-slider-next><ion-icon name="arrow-forward-outline" aria-hidden="true"></ion-icon></button>
          </div>
        </section>

        <section class="section testi" aria-label="what our client says" id="review">
          <div class="container">
            <div class="review-summary" data-review-summary>${renderReviewSummary()}</div>
            <div class="testi-content review-block" data-testi-carousel>
              ${renderReviewSlide(firstTesti, { interactive: true })}
              <div class="testi-footer">
                <div class="testi-controls">
                  <button type="button" class="icon-circle-btn" aria-label="Previous review" data-testi-prev><ion-icon name="arrow-back-outline" aria-hidden="true"></ion-icon></button>
                  <div class="slider-dots" data-testi-dots></div>
                  <button type="button" class="icon-circle-btn" aria-label="Next review" data-testi-next><ion-icon name="arrow-forward-outline" aria-hidden="true"></ion-icon></button>
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:10px;">
                  <a href="${u.escapeHtml(firstTesti.caseStudyUrl || '#/projects')}" class="btn-outline btn-sm" data-testi-case style="display:${firstTesti.caseStudyUrl ? 'inline-flex' : 'none'};">${u.escapeHtml(firstTesti.caseStudyLabel || 'View Case Study →')}</a>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="section team" aria-label="people behind the tech" id="team">
          <div class="container">
            <div class="section-head">
              <div>
                <p class="section-subtitle">W3share Dev Team</p>
                <h2 class="title h2">People Behind The Tech</h2>
              </div>
              <p class="team-intro">The engineers and designers who help bring your product to life.</p>
            </div>
            <div class="team-grid">${teamHtml}</div>
          </div>
        </section>

        <section class="section contact" aria-label="contact me" id="contact">
          <div class="container">
            <h2 class="title h2 section-title">Get In Touch</h2>
            <p class="contact-intro">Tell me what you're working on and I'll reply within 24 hours.</p>
            <div class="contact-content">
              <form action="https://api.web3forms.com/submit" method="post" class="contact-form" data-contact-form novalidate>
                <input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" style="display:none;" aria-hidden="true">
                <div class="field-group"><input type="text" name="name" placeholder="Your name" autocomplete="name" required class="input-field"><span class="field-error"></span></div>
                <div class="field-group"><input type="email" name="email_address" placeholder="Your email" autocomplete="email" required class="input-field"><span class="field-error"></span></div>
                <div class="field-group phone-field-group"><input type="tel" name="phone" placeholder="Phone (optional, e.g. +919876543210)" inputmode="numeric" maxlength="14" pattern="\+[0-9]{1,13}" autocomplete="tel" class="input-field"><span class="field-hint">Include your country code, such as +91.</span><span class="field-error"></span></div>
                <div class="field-group"><textarea name="message" placeholder="Tell me about your project" required class="input-field"></textarea><span class="field-error"></span></div>
                <button type="submit" class="btn btn:hover"><span class="span">Send Message</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></button>
                <div class="form-status" data-form-status role="status" aria-live="polite"></div>
              </form>

              <div class="map-wrapper">
                <iframe src="https://maps.google.com/maps?q=Punjab,+India&t=&z=7&ie=UTF8&iwloc=&output=embed" width="600" height="400" style="border:0;" allowfullscreen="" loading="lazy" title="Location: Punjab, India" referrerpolicy="no-referrer-when-downgrade" class="map"></iframe>
                <div class="map-fallback-note">
                  <span>${u.escapeHtml(data.profile.location)}</span>
                  <a href="https://maps.google.com/?q=Punjab,+India" target="_blank" rel="noopener noreferrer">Open in Maps ↗</a>
                </div>
              </div>

              <ul class="contact-list">
                <li class="contact-item">
                  <div class="item-icon"><img src="./assets/images/contact-icon-1.png" width="50" height="50" loading="lazy" decoding="async" alt="phone icon"></div>
                  <div class="contact-lines">
                    <a href="${data.profile.phonePrimaryHref}" class="title h6" data-copy="${u.escapeHtml(data.profile.phonePrimary)}">${u.escapeHtml(data.profile.phonePrimary)}</a>
                    ${data.profile.phoneSecondary ? `<a href="${data.profile.phoneSecondaryHref}" class="title h6" data-copy="${u.escapeHtml(data.profile.phoneSecondary)}">${u.escapeHtml(data.profile.phoneSecondary)}</a>` : ''}
                  </div>
                </li>
                <li class="contact-item">
                  <div class="item-icon"><img src="./assets/images/contact-icon-2.png" width="50" height="50" loading="lazy" decoding="async" alt="location icon"></div>
                  <div><a href="https://maps.google.com/?q=Punjab,+India" target="_blank" rel="noopener noreferrer" class="title h6"><address>${u.escapeHtml(data.profile.location)}<img src="./assets/images/india-flag.svg" width="21" height="14" loading="lazy" decoding="async" alt="Indian flag" class="location-flag"></address></a></div>
                </li>
                <li class="contact-item">
                  <div class="item-icon"><img src="./assets/images/contact-icon-3.png" width="50" height="50" loading="lazy" decoding="async" alt="email icon"></div>
                  <div class="contact-lines">
                    <a href="mailto:${u.escapeHtml(data.profile.emailPrimary)}" class="title h6" data-copy="${u.escapeHtml(data.profile.emailPrimary)}">${u.escapeHtml(data.profile.emailPrimary)}</a>
                    ${data.profile.emailSecondary ? `<a href="mailto:${u.escapeHtml(data.profile.emailSecondary)}" class="title h6" data-copy="${u.escapeHtml(data.profile.emailSecondary)}">${u.escapeHtml(data.profile.emailSecondary)}</a>` : ''}
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </section>
      </article>`;
  }

  function hydrateHome(root) {
    let cleanupFns = [];

    // 1. First-load typewriter effect for highlighted hero headline phrase
    const typeEl = root.querySelector('[data-hero-typewriter]');
    if (typeEl) {
      const fullText = typeEl.dataset.heroTypewriter || typeEl.textContent || '';
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (!reduce && !heroTypedOnce && fullText) {
        heroTypedOnce = true;
        typeEl.textContent = '';
        typeEl.classList.add('is-typing');
        let charIdx = 0;
        let typeTimer = null;

        const startTimer = setTimeout(() => {
          typeTimer = setInterval(() => {
            charIdx += 1;
            typeEl.textContent = fullText.slice(0, charIdx);
            if (charIdx >= fullText.length) {
              clearInterval(typeTimer);
              setTimeout(() => typeEl.classList.remove('is-typing'), 700);
              const ctaBtn = root.querySelector('[data-hero-primary-cta]');
              if (ctaBtn) {
                ctaBtn.classList.remove('is-attention');
                void ctaBtn.offsetWidth;
                ctaBtn.classList.add('is-attention');
                setTimeout(() => ctaBtn.classList.remove('is-attention'), 2200);
              }
            }
          }, 48);
        }, 420);

        cleanupFns.push(() => {
          clearTimeout(startTimer);
          clearInterval(typeTimer);
          typeEl.textContent = fullText;
          typeEl.classList.remove('is-typing');
        });
      }
    }

    // 1b. Hero portrait color spotlight
    root.querySelectorAll('[data-color-spotlight]').forEach((el) => {
      const updateSpot = (cx, cy) => {
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--cursor-x', `${((cx - rect.left) / rect.width) * 100}%`);
        el.style.setProperty('--cursor-y', `${((cy - rect.top) / rect.height) * 100}%`);
      };
      el.addEventListener('pointerenter', (e) => { updateSpot(e.clientX, e.clientY); el.classList.add('is-revealing'); });
      el.addEventListener('pointermove', (e) => { updateSpot(e.clientX, e.clientY); el.classList.add('is-revealing'); });
      el.addEventListener('pointerleave', () => el.classList.remove('is-revealing'));
      el.addEventListener('touchstart', (e) => { const t = e.touches[0]; if (t) { updateSpot(t.clientX, t.clientY); el.classList.add('is-revealing'); } }, { passive: true });
      el.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) updateSpot(t.clientX, t.clientY); }, { passive: true });
      el.addEventListener('touchend', () => el.classList.remove('is-revealing'));
    });

    // 2. Hero background shape parallax
    const hero = root.querySelector('.hero');
    if (hero && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const s1 = hero.querySelector('.shape-1');
      const s2 = hero.querySelector('.shape-2');
      hero.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const rect = hero.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        if (s1) s1.style.translate = `${nx * 32}px ${ny * 22}px`;
        if (s2) s2.style.translate = `${nx * -24}px ${ny * -18}px`;
      });
      hero.addEventListener('pointerleave', () => {
        if (s1) s1.style.translate = '0px 0px';
        if (s2) s2.style.translate = '0px 0px';
      });
    }

    // 3. Redesigned five-tab section with full keyboard navigation & ARIA state
    const tabBtns = Array.from(root.querySelectorAll('[data-tab-btn]'));
    const tabContents = Array.from(root.querySelectorAll('[data-tab-content]'));
    if (tabBtns.length) {
      const activateTab = (targetBtn, shouldFocus = false) => {
        const key = targetBtn.dataset.tabBtn;
        tabBtns.forEach((btn) => {
          const isCurrent = btn === targetBtn;
          btn.classList.toggle('active', isCurrent);
          btn.setAttribute('aria-selected', String(isCurrent));
          btn.setAttribute('tabindex', isCurrent ? '0' : '-1');
        });
        tabContents.forEach((panel) => {
          const isMatch = panel.dataset.tabContent === key;
          panel.classList.toggle('active', isMatch);
          panel.hidden = !isMatch;
        });
        if (shouldFocus) {
          targetBtn.focus();
          targetBtn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
        }
      };

      tabBtns.forEach((btn, i) => {
        btn.addEventListener('click', () => {
          if (btn.classList.contains('active')) return;
          activateTab(btn, false);
        });
        btn.addEventListener('keydown', (e) => {
          let nextIdx = -1;
          if (e.key === 'ArrowRight') nextIdx = (i + 1) % tabBtns.length;
          else if (e.key === 'ArrowLeft') nextIdx = (i - 1 + tabBtns.length) % tabBtns.length;
          else if (e.key === 'Home') nextIdx = 0;
          else if (e.key === 'End') nextIdx = tabBtns.length - 1;
          if (nextIdx !== -1) {
            e.preventDefault();
            activateTab(tabBtns[nextIdx], true);
          }
        });
      });
    }

    // 5. Project slider + filter + drag
    const slider = root.querySelector('[data-project-slider]');
    if (slider) {
      const items = [...slider.querySelectorAll('[data-project-category]')];
      const dotsWrap = root.querySelector('[data-slider-dots]');
      const getVisible = () => items.filter((el) => !el.classList.contains('is-hidden'));
      const getStep = () => { const f = getVisible()[0]; return f ? f.offsetWidth + 30 : slider.clientWidth; };

      const getOriginalItems = () => items;
      const clearClones = () => slider.querySelectorAll('[data-slider-clone]').forEach((el) => el.remove());

      const rebuildClones = () => {
        clearClones();
        const visible = getOriginalItems().filter((el) => !el.classList.contains('is-hidden'));
        const controls = root.querySelector('.slider-controls');
        slider.classList.toggle('is-single', visible.length === 1);
        controls?.classList.toggle('is-hidden', visible.length <= 1);
        if (visible.length >= 2) {
          visible.forEach((el) => {
            const clone = el.cloneNode(true);
            clone.dataset.sliderClone = '1';
            clone.setAttribute('aria-hidden', 'true');
            slider.appendChild(clone);
          });
        }
      };

      const renderDots = () => {
        if (!dotsWrap) return;
        dotsWrap.innerHTML = '';
        getOriginalItems().filter((el) => !el.classList.contains('is-hidden')).forEach((_, i) => {
          const d = document.createElement('button');
          d.type = 'button';
          d.className = `slider-dot${i === 0 ? ' active' : ''}`;
          d.setAttribute('aria-label', `Go to project ${i + 1}`);
          d.addEventListener('click', () => {
            pauseManual();
            slider.scrollTo({ left: i * getStep(), behavior: 'smooth' });
          });
          dotsWrap.appendChild(d);
        });
      };

      const getLoopWidth = () => {
        const hasClones = Boolean(slider.querySelector('[data-slider-clone]'));
        return hasClones ? slider.scrollWidth / 2 : 0;
      };

      const syncDot = () => {
        if (!dotsWrap) return;
        const dots = [...dotsWrap.querySelectorAll('.slider-dot')];
        if (!dots.length) return;
        const loopW = getLoopWidth();
        const pos = loopW > 0 ? slider.scrollLeft % loopW : slider.scrollLeft;
        const idx = Math.min(dots.length - 1, Math.max(0, Math.round(pos / getStep())));
        dots.forEach((d, i) => d.classList.toggle('active', i === idx));
      };

      // Continuous smooth infinite marquee auto-scroll (pauses on hover/drag)
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let isHovered = false;
      let isDown = false, startX = 0, startScroll = 0, dragged = false;
      let manualPauseUntil = 0;
      let rafId = null;
      let lastTs = 0;
      let exactScroll = 0;
      const speedPxPerSec = 72;

      const pauseManual = () => {
        manualPauseUntil = performance.now() + 2600;
        exactScroll = slider.scrollLeft;
      };

      const tick = (ts) => {
        if (!lastTs) lastTs = ts;
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;

        const loopW = getLoopWidth();
        const canScroll = !reduceMotion && !isHovered && !isDown && ts > manualPauseUntil && loopW > slider.clientWidth * 0.6;

        if (canScroll) {
          slider.classList.add('is-auto-scrolling');
          exactScroll += speedPxPerSec * dt;
          if (exactScroll >= loopW) exactScroll -= loopW;
          slider.scrollLeft = exactScroll;
        } else {
          exactScroll = slider.scrollLeft;
        }

        rafId = requestAnimationFrame(tick);
      };

      root.querySelector('[data-slider-prev]')?.addEventListener('click', () => { pauseManual(); slider.scrollBy({ left: -getStep(), behavior: 'smooth' }); });
      root.querySelector('[data-slider-next]')?.addEventListener('click', () => { pauseManual(); slider.scrollBy({ left: getStep(), behavior: 'smooth' }); });
      slider.addEventListener('scroll', syncDot, { passive: true });
      slider.addEventListener('mouseenter', () => { isHovered = true; });
      slider.addEventListener('mouseleave', () => { isHovered = false; exactScroll = slider.scrollLeft; });
      slider.addEventListener('touchstart', () => { isHovered = true; }, { passive: true });
      slider.addEventListener('touchend', () => { isHovered = false; pauseManual(); }, { passive: true });

      const onResize = () => { renderDots(); syncDot(); };
      window.addEventListener('resize', onResize, { passive: true });
      cleanupFns.push(() => {
        window.removeEventListener('resize', onResize);
        if (rafId) cancelAnimationFrame(rafId);
      });

      root.querySelectorAll('[data-filter-category]').forEach((btn) => btn.addEventListener('click', () => {
        root.querySelectorAll('[data-filter-category]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const cat = btn.dataset.filterCategory;
        items.forEach((item) => item.classList.toggle('is-hidden', cat !== 'All' && item.dataset.projectCategory !== cat));
        slider.scrollTo({ left: 0, behavior: 'auto' });
        exactScroll = 0;
        rebuildClones();
        renderDots();
      }));

      slider.addEventListener('mousedown', (e) => { if (e.target.closest('a, button')) return; isDown = true; dragged = false; startX = e.pageX; startScroll = slider.scrollLeft; slider.classList.add('is-dragging'); });
      const onMove = (e) => { if (!isDown) return; const dx = e.pageX - startX; if (Math.abs(dx) > 5) dragged = true; slider.scrollLeft = startScroll - dx; exactScroll = slider.scrollLeft; };
      const onUp = () => { if (!isDown) return; isDown = false; slider.classList.remove('is-dragging'); exactScroll = slider.scrollLeft; };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      cleanupFns.push(() => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); });
      slider.addEventListener('click', (e) => { if (dragged) { e.preventDefault(); dragged = false; } });

      rebuildClones();
      renderDots();
      rafId = requestAnimationFrame(tick);
    }

    // 6. Testimonials carousel + leave review
    const testi = root.querySelector('[data-testi-carousel]');
    if (testi) {
      const quoteEl = testi.querySelector('[data-testi-quote]');
      const nameEl = testi.querySelector('[data-testi-name]');
      const roleEl = testi.querySelector('[data-testi-role]');
      const siteEl = testi.querySelector('[data-testi-site]');
      const caseEl = testi.querySelector('[data-testi-case]');
      const avatarEl = testi.querySelector('[data-testi-avatar]');
      const starsEl = testi.querySelector('[data-testi-stars]');
      const slideEl = testi.querySelector('[data-testi-slide]');
      const dotsEl = testi.querySelector('[data-testi-dots]');
      const getReviews = getAllReviews;
      let idx = 0;
      let autoTimer = null;
      let isHovered = false;
      let isExpanded = false;

      const restart = () => {
        clearInterval(autoTimer);
        if (!isHovered && !isExpanded && getReviews().length > 1) autoTimer = setInterval(() => show(idx + 1), 8000);
      };

      const reviewClamp = setupReviewClamp(quoteEl, (nextExpanded) => {
        isExpanded = nextExpanded;
        restart();
      });
      cleanupFns.push(() => reviewClamp.destroy());

      const controlsWrap = testi.querySelector('.testi-controls');
      const syncControlsVisibility = () => {
        const hasMultiple = getReviews().length > 1;
        if (controlsWrap) controlsWrap.style.display = hasMultiple ? 'flex' : 'none';
        return hasMultiple;
      };

      const renderDots = () => {
        if (!dotsEl) return;
        dotsEl.innerHTML = '';
        if (!syncControlsVisibility()) return;
        getReviews().forEach((_, i) => {
          const d = document.createElement('button');
          d.type = 'button';
          d.className = `slider-dot${i === idx ? ' active' : ''}`;
          d.setAttribute('aria-label', `Show review ${i + 1}`);
          d.addEventListener('click', () => { show(i); restart(); });
          dotsEl.appendChild(d);
        });
      };

      const show = (nextIdx) => {
        const list = getReviews();
        idx = (nextIdx + list.length) % list.length;
        const r = list[idx];
        slideEl?.classList.add('is-switching');
        setTimeout(() => {
          reviewClamp.setQuote(r.quote);
          isExpanded = false;
          nameEl.textContent = r.name;
          roleEl.textContent = r.role;
          if (siteEl) {
            if (r.website) {
              siteEl.href = r.website;
              siteEl.innerHTML = `${u.escapeHtml(r.websiteLabel || r.website.replace(/^https?:\/\/|\/$/g, ''))} <ion-icon name="open-outline" aria-hidden="true"></ion-icon>`;
              siteEl.style.display = 'inline-flex';
            } else {
              siteEl.style.display = 'none';
            }
          }
          if (caseEl) {
            if (r.caseStudyUrl) {
              caseEl.href = r.caseStudyUrl;
              caseEl.textContent = r.caseStudyLabel || 'View Case Study →';
              caseEl.style.display = 'inline-flex';
            } else {
              caseEl.style.display = 'none';
            }
          }
          avatarEl.src = r.avatar || './assets/images/client.png';
          avatarEl.alt = r.name;
          starsEl.innerHTML = Array.from({ length: Math.min(5, Math.max(1, r.rating || 5)) }).map(() => '<ion-icon name="star" aria-hidden="true"></ion-icon>').join('');
          renderDots();
          slideEl?.classList.remove('is-switching');
        }, 100);
      };

      cleanupFns.push(() => clearInterval(autoTimer));

      testi.querySelector('[data-testi-prev]')?.addEventListener('click', () => { show(idx - 1); restart(); });
      testi.querySelector('[data-testi-next]')?.addEventListener('click', () => { show(idx + 1); restart(); });
      testi.addEventListener('mouseenter', () => { isHovered = true; clearInterval(autoTimer); });
      testi.addEventListener('mouseleave', () => { isHovered = false; restart(); });

      const summary = root.querySelector('[data-review-summary]');
      summary?.addEventListener('click', (e) => {
        if (!e.target.closest('[data-add-review]')) return;
        openReviewForm(() => {
          summary.innerHTML = renderReviewSummary();
          show(getReviews().length - 1);
        });
      });

      renderDots();
      restart();
    }

    // 7. Contact form (Web3Forms + local fallback history)
    const form = root.querySelector('[data-contact-form]');
    if (form) {
      const statusEl = form.querySelector('[data-form-status]');
      const submitBtn = form.querySelector('[type="submit"]');
      const setErr = (inp, msg) => {
        inp.classList.toggle('invalid', Boolean(msg));
        const el = inp.closest('.field-group')?.querySelector('.field-error');
        if (el) el.textContent = msg || '';
      };

      const phoneField = form.elements.phone;
      if (phoneField) {
        const phoneGroup = phoneField.closest('.phone-field-group');
        phoneField.addEventListener('input', () => {
          const digits = phoneField.value.replace(/\D/g, '').slice(0, 13);
          phoneField.value = digits ? `+${digits}` : '';
          phoneGroup?.classList.toggle('has-value', Boolean(digits));
        });
      }

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (form.elements.botcheck?.checked) return;

        const { name, email_address: email, phone, message } = form.elements;
        let ok = true;
        if (name.value.trim().length < 2) { setErr(name, 'Please enter your full name.'); ok = false; } else setErr(name, '');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { setErr(email, 'Please enter a valid email address.'); ok = false; } else setErr(email, '');
        if (phone.value.trim() && !/^\+\d{1,13}$/.test(phone.value.trim())) { setErr(phone, 'Only numbers allowed (max 13 digits).'); ok = false; } else setErr(phone, '');
        if (message.value.trim().length < 10) { setErr(message, 'Please enter at least 10 characters.'); ok = false; } else setErr(message, '');
        if (!ok) {
          statusEl.className = 'form-status show error';
          statusEl.textContent = 'Please fix the highlighted fields before sending.';
          return;
        }

        const payload = {
          name: name.value.trim(),
          email: email.value.trim(),
          phone: phone.value.trim() || '—',
          message: message.value.trim()
        };

        submitBtn.disabled = true;
        const orig = submitBtn.innerHTML;
        submitBtn.innerHTML = '<span class="span">Sending...</span>';

        const wf = data.profile.web3forms || {};
        const hasKey = Boolean(wf.accessKey && wf.accessKey !== 'YOUR_WEB3FORMS_ACCESS_KEY');

        try {
          let emailed = false;
          const adminSaved = ui.submitToAdmin ? ui.submitToAdmin({
            source: 'contact',
            name: payload.name,
            email: payload.email,
            phone: payload.phone === '—' ? '' : payload.phone,
            pageUrl: window.location.href,
            message: payload.message
          }) : Promise.resolve(false);
          if (hasKey) {
            const res = await fetch(wf.endpoint || 'https://api.web3forms.com/submit', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify({
                access_key: wf.accessKey,
                subject: `[Portfolio] New Inquiry — ${payload.name}`,
                from_name: 'Nitesh Portfolio · Contact Form',
                replyto: payload.email,
                'Form Source': 'Homepage Contact',
                'Client Name': payload.name,
                'Email Address': payload.email,
                'Phone Number': payload.phone,
                'Submitted At': new Date().toLocaleString(),
                Message: payload.message
              })
            });
            const json = await res.json();
            if (!res.ok || !json.success) {
              throw new Error(json.message || 'Could not send email.');
            }
            emailed = true;
          }
          await adminSaved;

          form.reset();
          statusEl.className = 'form-status show success';
          statusEl.textContent = emailed
            ? 'Thanks for reaching out! I\'ll reply within 24 hours.'
            : 'Email service is not configured yet. Please add your Web3Forms key in assets/js/data.js.';
          ui.showToast(emailed ? 'Message sent successfully!' : 'Web3Forms key required.');
        } catch (err) {
          statusEl.className = 'form-status show error';
          statusEl.textContent = `Could not send message: ${err.message || 'Network error'}. Please try again.`;
          ui.showToast('Failed to send message.', 'alert-circle-outline');
        } finally {
          submitBtn.disabled = false;
          submitBtn.innerHTML = orig;
        }
      });
    }

    return () => cleanupFns.forEach((fn) => fn());
  }

  /* =========================================================
     ABOUT PAGE  (#/about)
  ========================================================= */
  function renderAbout() {
    const teamCards = renderTeamCards();

    return `
      <section class="page-hero">
        <div class="container">
          <p class="breadcrumb"><a href="#/">Home</a> / About</p>
          <span class="badge" style="margin-bottom:14px;">W3share Dev Team</span>
          <h1 class="title">A small team that builds your product with you.</h1>
          <p class="lead">We're the engineers and designers behind Nitesh Yadav's work, building web and mobile products for businesses and agencies.</p>
          <div style="margin-top:32px;display:flex;flex-wrap:wrap;gap:14px;">
            <a href="#/quote" class="btn-primary-solid"><span>Discuss Your Project</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
            <a href="#/projects" class="btn-outline">Explore Our Work</a>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="cards-grid-2" style="align-items:center;">
            <figure class="img-holder" style="--width: 1280; --height: 960;" data-tilt>
              <img src="./assets/images/workspace-studio.jpg" width="1280" height="960" decoding="async" alt="W3share Dev Team workspace studio in Punjab, India" class="img-cover">
            </figure>
            <div>
              <span class="badge" style="margin-bottom:14px;">Our Story</span>
              <h2 class="title h3" style="margin-bottom:18px;">One lead, with the right specialists around them.</h2>
              <p style="margin-bottom:16px;">Nitesh leads each project and stays your main contact. Depending on what you need, our mobile, full-stack, and design specialists join the build.</p>
              <p>Our aim is to give growing businesses and their partners dependable product engineering, with clear communication and fair pricing.</p>
            </div>
          </div>

          <div class="stats-grid" style="margin-top:44px;">
            <div class="stat-box">
              <p class="metric">4</p>
              <p class="label">Specialists on the team</p>
            </div>
            <div class="stat-box">
              <p class="metric">5</p>
              <p class="label">Featured products</p>
            </div>
            <div class="stat-box">
              <p class="metric">2</p>
              <p class="label">Platforms: web and mobile</p>
            </div>
            <div class="stat-box">
              <p class="metric">24 hrs</p>
              <p class="label">Response time</p>
            </div>
          </div>
        </div>
      </section>

      <section class="section" style="border-top:1px solid var(--border-eerie-black);">
        <div class="container">
          <div class="section-head">
            <div>
              <p class="section-subtitle">Who We Work With</p>
              <h2 class="title h2">Two ways to work with us</h2>
            </div>
          </div>
          <div class="cards-grid-2">
            <article class="panel-card featured">
              <span class="badge">For businesses</span>
              <h3 class="title h4">Your product team</h3>
              <ul class="check-list">
                <li><ion-icon name="checkmark-circle-outline" aria-hidden="true"></ion-icon><span>Help shaping the idea and scope</span></li>
                <li><ion-icon name="checkmark-circle-outline" aria-hidden="true"></ion-icon><span>Design and development for web and mobile</span></li>
                <li><ion-icon name="checkmark-circle-outline" aria-hidden="true"></ion-icon><span>Launch, handover, and ongoing support</span></li>
              </ul>
            </article>
            <article class="panel-card featured">
              <span class="badge">For agencies</span>
              <h3 class="title h4">Your development partner</h3>
              <ul class="check-list">
                <li><ion-icon name="checkmark-circle-outline" aria-hidden="true"></ion-icon><span>Reliable builds for your client projects</span></li>
                <li><ion-icon name="checkmark-circle-outline" aria-hidden="true"></ion-icon><span>Extra capacity for backend, mobile, or design</span></li>
                <li><ion-icon name="checkmark-circle-outline" aria-hidden="true"></ion-icon><span>Clear updates that fit your workflow</span></li>
              </ul>
            </article>
          </div>
        </div>
      </section>

      <section class="section" style="border-top:1px solid var(--border-eerie-black);">
        <div class="container">
          <div class="section-head">
            <div>
              <p class="section-subtitle">How We Work</p>
              <h2 class="title h2">Our Principles</h2>
            </div>
          </div>
          <div class="cards-grid-2">
            <div class="panel-card">
              <span class="badge">01</span>
              <h3 class="title h4">Clear Communication</h3>
              <p>Honest timelines and regular updates from the people doing the work.</p>
            </div>
            <div class="panel-card">
              <span class="badge">02</span>
              <h3 class="title h4">The Right Specialist</h3>
              <p>Each part of your product is handled by someone focused on it.</p>
            </div>
            <div class="panel-card">
              <span class="badge">03</span>
              <h3 class="title h4">Fair Pricing</h3>
              <p>A clear scope and price agreed before work begins.</p>
            </div>
            <div class="panel-card">
              <span class="badge">04</span>
              <h3 class="title h4">Built for the Long Term</h3>
              <p>Maintainable code and support after launch.</p>
            </div>
          </div>
        </div>
      </section>

      <section class="section" style="border-top:1px solid var(--border-eerie-black);">
        <div class="container">
          <div class="section-head">
            <div>
              <p class="section-subtitle">W3share Dev Team</p>
              <h2 class="title h2">Meet The Team</h2>
            </div>
          </div>
          <div class="team-grid">${teamCards}</div>
        </div>
      </section>

      <section class="section cta">
        <div class="container">
          <h2 class="title h2 section-title text-center">Let's build your next product together.</h2>
          <a href="#/quote" class="btn btn:hover"><span class="span">Discuss Your Project</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
        </div>
      </section>`;
  }

  /* =========================================================
     SERVICES OVERVIEW  (#/services)
  ========================================================= */
  function renderServices() {
    return `
      <section class="page-hero">
        <div class="container">
          <p class="breadcrumb"><a href="#/">Home</a> / Services</p>
          <h1 class="title">What we can build for you.</h1>
          <p class="lead">Websites, mobile apps, custom software, and design, delivered by the W3share Dev Team.</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="cards-grid-2">
            ${data.services.map((s) => `
              <article class="panel-card">
                <img src="${u.escapeHtml(s.icon)}" width="56" height="56" decoding="async" alt="${u.escapeHtml(s.title)} icon">
                <span class="badge">From $${s.startingPrice.toLocaleString()} · ${u.escapeHtml(s.turnaround)}</span>
                <h2 class="title h4">${u.escapeHtml(s.title)}</h2>
                <p>${u.escapeHtml(s.summary)}</p>
                <ul class="check-list">
                  ${s.deliverables.slice(0, 3).map((d) => `<li><ion-icon name="checkmark-outline" aria-hidden="true"></ion-icon><span>${u.escapeHtml(d)}</span></li>`).join('')}
                </ul>
                <div style="margin-top:auto;padding-top:12px;display:flex;flex-wrap:wrap;gap:12px;">
                  <a href="#/services/${encodeURIComponent(s.slug)}" class="btn btn:hover btn-sm"><span class="span">Explore Service</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
                  <a href="#/quote?service=${encodeURIComponent(s.slug)}" class="btn-outline btn-sm">Get Quote</a>
                </div>
              </article>`).join('')}
          </div>
        </div>
      </section>
      <section class="section cta">
        <div class="container">
          <h2 class="title h2 section-title text-center">Not sure which service fits best?</h2>
          <a href="#/quote" class="btn btn:hover"><span class="span">Discuss Your Project</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
        </div>
      </section>`;
  }

  /* =========================================================
     SERVICE DETAIL  (#/services/:slug)
  ========================================================= */
  function renderServiceDetail(slug) {
    const s = data.services.find((item) => item.slug === slug);
    if (!s) {
      return `<section class="page-hero"><div class="container"><p class="breadcrumb"><a href="#/">Home</a> / <a href="#/services">Services</a> / Not Found</p><h1 class="title">Service not found.</h1><div style="margin-top:28px;"><a href="#/services" class="btn btn:hover"><span class="span">Browse Services</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a></div></div></section>`;
    }
    const related = data.projects.filter((p) => (s.relatedProjects || []).includes(p.slug));
    return `
      <section class="page-hero">
        <div class="container">
          <p class="breadcrumb"><a href="#/">Home</a> / <a href="#/services">Services</a> / ${u.escapeHtml(s.title)}</p>
          <h1 class="title">${u.escapeHtml(s.title)}</h1>
          <p class="lead">${u.escapeHtml(s.summary)}</p>
          <div class="meta-strip">
            <div><p class="label">Starting Price</p><p class="value">$${s.startingPrice.toLocaleString()}</p></div>
            <div><p class="label">Timeline</p><p class="value">${u.escapeHtml(s.turnaround)}</p></div>
            <div><p class="label">Availability</p><p class="value">Q1 2027</p></div>
          </div>
          <div style="margin-top:32px;display:flex;flex-wrap:wrap;gap:14px;">
            <a href="#/quote?service=${encodeURIComponent(s.slug)}" class="btn-primary-solid"><span>Discuss Your Project</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
            <a href="#/services" class="btn-outline">All Services</a>
          </div>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="cards-grid-2" style="align-items:center;">
            <figure class="img-holder" style="--width: 1000; --height: 763;" data-tilt><img src="${u.escapeHtml(s.heroImage)}" decoding="async" alt="${u.escapeHtml(s.title)}" class="img-cover"></figure>
            <div>
              <span class="badge" style="margin-bottom:14px;">Overview</span>
              <h2 class="title h3" style="margin-bottom:18px;">${u.escapeHtml(s.overviewTitle || s.title)}</h2>
              <p style="margin-bottom:24px;">${u.escapeHtml(s.description)}</p>
              <ul class="check-list">${s.deliverables.map((d) => `<li><ion-icon name="checkmark-circle-outline" aria-hidden="true"></ion-icon><span>${u.escapeHtml(d)}</span></li>`).join('')}</ul>
            </div>
          </div>
        </div>
      </section>
      <section class="section" style="border-top:1px solid var(--border-eerie-black);">
        <div class="container">
          <div class="section-head"><div><p class="section-subtitle">How It Works</p><h2 class="title h2">Process</h2></div></div>
          <div class="cards-grid-2">${s.process.map((st) => `<div class="panel-card"><span class="badge">Step ${u.escapeHtml(st.step)}</span><h3 class="title h4">${u.escapeHtml(st.title)}</h3><p>${u.escapeHtml(st.text)}</p></div>`).join('')}</div>
        </div>
      </section>
      <section class="section" style="border-top:1px solid var(--border-eerie-black);">
        <div class="container">
          <div class="section-head"><div><p class="section-subtitle">Pricing</p><h2 class="title h2">Packages</h2></div></div>
          <div class="cards-grid-3">${s.packages.map((pkg) => `
            <div class="panel-card package-card${pkg.featured ? ' featured' : ''}">
              ${pkg.featured ? '<span class="badge package-badge">Most Popular</span>' : ''}
              <h3 class="title h4">${u.escapeHtml(pkg.name)}</h3>
              <p class="title h2" style="color:var(--text-white);">${u.escapeHtml(pkg.price)}</p>
              <p style="font-size:1.35rem;opacity:0.8;">Timeline: ${u.escapeHtml(pkg.timeline)}</p>
              <ul class="check-list" style="margin-top:8px;">${pkg.features.map((f) => `<li><ion-icon name="checkmark-outline" aria-hidden="true"></ion-icon><span>${u.escapeHtml(f)}</span></li>`).join('')}</ul>
              <a href="#/quote?service=${encodeURIComponent(s.slug)}&package=${encodeURIComponent(pkg.name)}" class="btn btn:hover btn-sm" style="margin-top:auto;"><span class="span">Select Package</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
            </div>`).join('')}</div>
        </div>
      </section>
      <section class="section" style="border-top:1px solid var(--border-eerie-black);">
        <div class="container">
          <div class="section-head"><div><p class="section-subtitle">Common Questions</p><h2 class="title h2">FAQ</h2></div></div>
          <div class="faq-list">${s.faqs.map((faq, idx) => `<div class="faq-item${idx === 0 ? ' open' : ''}"><button type="button" class="faq-trigger" data-faq-trigger><span>${u.escapeHtml(faq.q)}</span><ion-icon name="add-outline" aria-hidden="true"></ion-icon></button><div class="faq-answer">${u.escapeHtml(faq.a)}</div></div>`).join('')}</div>
        </div>
      </section>
      ${related.length ? `<section class="section" style="border-top:1px solid var(--border-eerie-black);"><div class="container"><div class="section-head"><div><p class="section-subtitle">Case Studies</p><h2 class="title h2">Related Work</h2></div><a href="#/projects" class="btn-outline btn-sm">All Projects</a></div><div class="cards-grid-3">${related.map((p) => `<article class="project-card text-center"><div class="card-banner img-holder has-before" style="--width: 1000; --height: 763;"><img src="${u.escapeHtml(p.image)}" loading="lazy" decoding="async" alt="${u.escapeHtml(p.title)}" class="img-cover"><a href="#/projects/${encodeURIComponent(p.slug)}" class="btn btn:hover"><span class="span">Case Study</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a></div><div class="card-content"><p class="card-subtitle">${u.escapeHtml(p.subtitle)}</p><h3 class="title h4"><a href="#/projects/${encodeURIComponent(p.slug)}" class="card-title">${u.escapeHtml(p.title)}</a></h3></div></article>`).join('')}</div></div></section>` : ''}`;
  }

  /* =========================================================
     PROJECTS ARCHIVE  (#/projects)
  ========================================================= */
  function renderProjects() {
    return `
      <section class="page-hero">
        <div class="container">
          <p class="breadcrumb"><a href="#/">Home</a> / Projects</p>
          <h1 class="title">Selected Work &amp; Case Studies</h1>
          <p class="lead">Web and mobile products we've built for real businesses.</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="toolbar-row">
            <div class="filter-bar" style="margin-bottom:0;" role="group" aria-label="Filter projects by industry">
              <button type="button" class="filter-chip active" data-archive-filter="All">All</button>
              ${getProjectIndustries().map((ind) => `<button type="button" class="filter-chip" data-archive-filter="${u.escapeHtml(ind)}">${u.escapeHtml(ind)}</button>`).join('')}
            </div>
            <div class="search-box">
              <ion-icon name="search-outline" aria-hidden="true"></ion-icon>
              <input type="search" placeholder="Search projects..." aria-label="Search projects" data-archive-search>
            </div>
          </div>
          <p style="font-size:1.35rem;opacity:0.75;margin-bottom:28px;" data-archive-count></p>
          <div class="cards-grid-3" data-archive-grid></div>
        </div>
      </section>
      <section class="section cta">
        <div class="container">
          <h2 class="title h2 section-title text-center">Have a project in mind? Let's build it together.</h2>
          <a href="#/quote" class="btn btn:hover"><span class="span">Discuss Your Project</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
        </div>
      </section>`;
  }

  function hydrateProjects(root) {
    const grid = root.querySelector('[data-archive-grid]');
    const count = root.querySelector('[data-archive-count]');
    const search = root.querySelector('[data-archive-search]');
    const filters = root.querySelectorAll('[data-archive-filter]');
    let cat = 'All', query = '';

    const draw = () => {
      const q = query.toLowerCase();
      const list = data.projects.filter((p) => {
        const ind = p.industry || p.category;
        return (cat === 'All' || ind === cat) && (!q || p.title.toLowerCase().includes(q) || p.client.toLowerCase().includes(q) || ind.toLowerCase().includes(q) || p.stack.join(' ').toLowerCase().includes(q));
      });
      count.textContent = `${list.length} project${list.length === 1 ? '' : 's'} shown`;
      if (!list.length) {
        grid.innerHTML = '<div class="panel-card" style="grid-column:1/-1;text-align:center;"><h3 class="title h4">No matching projects found.</h3><p>Try clearing your search term or switching industries.</p></div>';
        return;
      }
      grid.innerHTML = list.map((p) => `
        <article class="project-card text-center">
          <div class="card-banner img-holder has-before" style="--width: 1000; --height: 763;">
            <img src="${u.escapeHtml(p.image)}" loading="lazy" decoding="async" alt="${u.escapeHtml(p.title)}" class="img-cover">
            <a href="#/projects/${encodeURIComponent(p.slug)}" class="btn btn:hover"><span class="span">Project Details</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
          </div>
          <div class="card-content">
            <p class="card-subtitle">${u.escapeHtml(p.industry || p.category)} · ${u.escapeHtml(p.year)}</p>
            <h2 class="title h4"><a href="#/projects/${encodeURIComponent(p.slug)}" class="card-title">${u.escapeHtml(p.title)}</a></h2>
            <p style="font-size:1.4rem;margin-top:8px;">${u.escapeHtml(p.summary)}</p>
          </div>
        </article>`).join('');
    };

    filters.forEach((btn) => btn.addEventListener('click', () => {
      filters.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      cat = btn.dataset.archiveFilter;
      draw();
    }));
    search?.addEventListener('input', () => { query = search.value.trim(); draw(); });
    draw();
  }

  /* =========================================================
     REVIEWS ARCHIVE  (#/reviews)
  ========================================================= */
  function renderReviews() {
    return `
      <section class="page-hero">
        <div class="container">
          <p class="breadcrumb"><a href="#/">Home</a> / Reviews</p>
          <h1 class="title">Client Reviews</h1>
          <p class="lead">What founders and teams say about working with Nitesh and the W3share Dev Team.</p>
        </div>
      </section>
      <section class="section reviews-page">
        <div class="container">
          <div class="panel-card reviews-overview">
            <div class="review-block reviews-overview-inner" data-reviews-overview></div>
          </div>

          <div class="toolbar-row reviews-toolbar">
            <div class="filter-bar" style="margin-bottom:0;" role="group" aria-label="Filter reviews by category" data-review-categories></div>
            <div class="search-box">
              <ion-icon name="search-outline" aria-hidden="true"></ion-icon>
              <input type="search" placeholder="Search name, company or keyword..." aria-label="Search reviews" data-review-search>
            </div>
          </div>

          <div class="reviews-controls">
            <p class="reviews-count" data-review-count aria-live="polite"></p>
            <div class="reviews-selects">
              <select class="reviews-select" aria-label="Filter by rating" data-review-rating>
                <option value="0">All ratings</option>
                <option value="5">5 stars</option>
                <option value="4">4 stars</option>
                <option value="3">3 stars</option>
                <option value="2">2 stars</option>
                <option value="1">1 star</option>
              </select>
              <select class="reviews-select" aria-label="Sort reviews" data-review-sort>
                <option value="featured">Featured</option>
                <option value="highest">Highest rated</option>
                <option value="lowest">Lowest rated</option>
                <option value="name">Name (A–Z)</option>
              </select>
              <div class="reviews-view-toggle" role="group" aria-label="Review layout">
                <button type="button" data-review-view="blocks" aria-label="Blocks view" title="Blocks view"><ion-icon name="grid-outline" aria-hidden="true"></ion-icon><span>Blocks</span></button>
                <button type="button" data-review-view="list" aria-label="List view" title="List view"><ion-icon name="list-outline" aria-hidden="true"></ion-icon><span>List</span></button>
              </div>
            </div>
          </div>

          <div class="reviews-grid" data-reviews-grid></div>
        </div>
      </section>
      <section class="section cta">
        <div class="container">
          <h2 class="title h2 section-title text-center">Have a project in mind? Let's build it together.</h2>
          <a href="#/quote" class="btn btn:hover"><span class="span">Discuss Your Project</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
        </div>
      </section>`;
  }

  function hydrateReviews(root) {
    const overview = root.querySelector('[data-reviews-overview]');
    const categoriesEl = root.querySelector('[data-review-categories]');
    const grid = root.querySelector('[data-reviews-grid]');
    const count = root.querySelector('[data-review-count]');
    const search = root.querySelector('[data-review-search]');
    const ratingSelect = root.querySelector('[data-review-rating]');
    const sortSelect = root.querySelector('[data-review-sort]');
    const viewButtons = root.querySelectorAll('[data-review-view]');
    let category = 'All';
    let view = 'blocks';

    const applyView = () => {
      grid.classList.toggle('is-list', view === 'list');
      viewButtons.forEach((btn) => {
        const active = btn.dataset.reviewView === view;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
    };
    viewButtons.forEach((btn) => btn.addEventListener('click', () => {
      view = btn.dataset.reviewView;
      applyView();
    }));
    applyView();

    const drawOverview = () => {
      const reviews = getAllReviews();
      const { total, average } = getReviewStats(reviews);
      const activeRating = Number(ratingSelect.value);
      const bars = [5, 4, 3, 2, 1].map((stars) => {
        const n = reviews.filter((r) => getReviewRating(r) === stars).length;
        const pct = total ? Math.round((n / total) * 100) : 0;
        return `
          <button type="button" class="rating-bar${activeRating === stars ? ' active' : ''}" data-rating-bar="${stars}" ${n ? '' : 'disabled'} aria-pressed="${activeRating === stars}" aria-label="Show ${stars} star reviews (${n})">
            <span>${stars}★</span>
            <span class="rating-bar-track"><span class="rating-bar-fill" style="width:${pct}%"></span></span>
            <span>${n}</span>
          </button>`;
      }).join('');

      overview.innerHTML = `
        <div class="reviews-overview-score">
          <span class="title review-summary-value">${average.toFixed(1)}</span>
          <div class="testi-stars" aria-label="${average.toFixed(1)} out of 5 stars">${renderRatingStars(average)}</div>
          <p class="review-summary-meta">Based on ${total} review${total === 1 ? '' : 's'}</p>
        </div>
        <div class="rating-bars">${bars}</div>
        <button type="button" class="btn-outline btn-sm" data-add-review><ion-icon name="create-outline" aria-hidden="true"></ion-icon><span>Leave a Review</span></button>`;
    };

    const drawCategories = () => {
      const reviews = getAllReviews();
      const categories = ['All', ...new Set(reviews.map(getReviewCategory))];
      if (!categories.includes(category)) category = 'All';
      categoriesEl.innerHTML = categories.map((c) => {
        const n = c === 'All' ? reviews.length : reviews.filter((r) => getReviewCategory(r) === c).length;
        return `<button type="button" class="filter-chip${c === category ? ' active' : ''}" data-review-category="${u.escapeHtml(c)}" aria-pressed="${c === category}">${u.escapeHtml(c)} (${n})</button>`;
      }).join('');
    };

    const drawGrid = () => {
      const q = search.value.trim().toLowerCase();
      const rating = Number(ratingSelect.value);
      const list = getAllReviews().filter((r) =>
        (category === 'All' || getReviewCategory(r) === category) &&
        (!rating || getReviewRating(r) === rating) &&
        (!q || [r.name, r.role, r.quote, getReviewCategory(r)].join(' ').toLowerCase().includes(q))
      );

      const sorters = {
        highest: (a, b) => getReviewRating(b) - getReviewRating(a),
        lowest: (a, b) => getReviewRating(a) - getReviewRating(b),
        name: (a, b) => String(a.name).localeCompare(String(b.name))
      };
      if (sorters[sortSelect.value]) list.sort(sorters[sortSelect.value]);

      count.textContent = `${list.length} review${list.length === 1 ? '' : 's'} shown`;
      if (!list.length) {
        grid.innerHTML = '<div class="panel-card reviews-empty"><h3 class="title h4">No matching reviews found.</h3><p>Try a different search term or clear your filters.</p><button type="button" class="btn-outline btn-sm" data-review-reset>Clear filters</button></div>';
        return;
      }

      grid.innerHTML = list.map((r) => {
        const stars = getReviewRating(r);
        return `
        <article class="panel-card review-card">
          <div class="review-block review-card-inner">
            <div class="review-card-top">
              <div class="testi-stars" aria-label="${stars} out of 5 stars">${renderRatingStars(stars)}</div>
              <span class="tag-pill">${u.escapeHtml(getReviewCategory(r))}</span>
            </div>
            <blockquote class="review-card-quote">&ldquo;${u.escapeHtml(r.quote)}&rdquo;</blockquote>
            <div class="profile-card">
              <figure class="card-banner img-holder" style="--width: 70; --height: 70;">
                <img src="${u.escapeHtml(r.avatar || './assets/images/client.png')}" width="70" height="70" loading="lazy" decoding="async" alt="${u.escapeHtml(r.name)}" class="img-cover">
              </figure>
              <div>
                <p class="title h5 card-title">${u.escapeHtml(r.name)}</p>
                <p class="card-subtitle">${u.escapeHtml(r.role)}</p>
                ${r.website ? `<a href="${u.escapeHtml(r.website)}" target="_blank" rel="noopener noreferrer" class="testi-site-link">${u.escapeHtml(r.websiteLabel || r.website)} <ion-icon name="open-outline" aria-hidden="true"></ion-icon></a>` : ''}
              </div>
            </div>
            ${r.caseStudyUrl ? `<a href="${u.escapeHtml(r.caseStudyUrl)}" class="btn-outline btn-sm review-card-case">${u.escapeHtml(r.caseStudyLabel || 'View Case Study →')}</a>` : ''}
          </div>
        </article>`;
      }).join('');
    };

    const drawAll = () => {
      drawOverview();
      drawCategories();
      drawGrid();
    };

    overview.addEventListener('click', (e) => {
      if (e.target.closest('[data-add-review]')) {
        openReviewForm(drawAll);
        return;
      }
      const bar = e.target.closest('[data-rating-bar]');
      if (!bar) return;
      ratingSelect.value = ratingSelect.value === bar.dataset.ratingBar ? '0' : bar.dataset.ratingBar;
      drawOverview();
      drawGrid();
    });

    categoriesEl.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-review-category]');
      if (!chip) return;
      category = chip.dataset.reviewCategory;
      drawCategories();
      drawGrid();
    });

    grid.addEventListener('click', (e) => {
      if (!e.target.closest('[data-review-reset]')) return;
      category = 'All';
      search.value = '';
      ratingSelect.value = '0';
      drawAll();
    });

    search.addEventListener('input', drawGrid);
    sortSelect.addEventListener('change', drawGrid);
    ratingSelect.addEventListener('change', () => { drawOverview(); drawGrid(); });

    drawAll();
  }

  /* =========================================================
     PROJECT DETAIL  (#/projects/:slug)
  ========================================================= */
  function renderProjectDetail(slug) {
    const idx = data.projects.findIndex((p) => p.slug === slug);
    if (idx === -1) {
      return `<section class="page-hero"><div class="container"><p class="breadcrumb"><a href="#/">Home</a> / <a href="#/projects">Projects</a> / Not Found</p><h1 class="title">Case study not found.</h1><div style="margin-top:28px;"><a href="#/projects" class="btn btn:hover"><span class="span">All Projects</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a></div></div></section>`;
    }
    const p = data.projects[idx];
    const prev = data.projects[(idx - 1 + data.projects.length) % data.projects.length];
    const next = data.projects[(idx + 1) % data.projects.length];
    const galleryItems = (p.gallery || []).map((entry) =>
      typeof entry === 'string' ? { src: entry } : entry
    );
    const imagePath = (src) => String(src || '').split('?')[0];
    const hasGallery = galleryItems.some((item) => imagePath(item.src) !== imagePath(p.image));
    const initialGalleryLayout = p.galleryLayout || (String(p.category || '').toLowerCase() === 'mobile' ? 'mobile' : 'web');
    const clientReview = (data.testimonials || []).find(
      (t) => t.caseStudyUrl === `#/projects/${p.slug}` || (p.testimonialId && t.id === p.testimonialId)
    );
    return `
      <section class="page-hero">
        <div class="container">
          <div class="${p.logo ? 'case-hero-grid' : ''}">
            <div class="case-hero-copy">
              <p class="breadcrumb"><a href="#/">Home</a> / <a href="#/projects">Projects</a> / ${u.escapeHtml(p.client)}</p>
              <span class="badge" style="margin-bottom:14px;">${u.escapeHtml(p.category)} · ${u.escapeHtml(p.year)}</span>
              <h1 class="title">${u.escapeHtml(p.title)}</h1>
              <p class="lead">${u.escapeHtml(p.summary)}</p>
            </div>
            ${p.logo
              ? `<div class="case-hero-visual">
                  <div class="case-hero-logo-wrap ${p.logoStyle === 'mark-light' ? 'is-mark-light' : p.logoStyle === 'wordmark-light' ? 'is-wordmark-light' : p.logoStyle === 'wordmark-dark' ? 'is-wordmark-dark' : 'is-app-icon'}">
                    <img src="${u.escapeHtml(p.logo)}" alt="${u.escapeHtml(p.logoAlt || p.client + ' logo')}" class="case-hero-logo" decoding="async">
                  </div>
                  ${p.logoName ? `<p class="case-hero-logo-caption">${u.escapeHtml(p.logoName)}</p>` : ''}
                </div>`
              : ''}
          </div>
          <div class="meta-strip">
            <div><p class="label">Client</p><p class="value">${u.escapeHtml(p.client)}</p></div>
            <div><p class="label">Role</p><p class="value">${u.escapeHtml(p.role)}</p></div>
            <div><p class="label">Status</p><p class="value">${u.escapeHtml(p.status)}</p></div>
            <div><p class="label">Year</p><p class="value">${u.escapeHtml(p.year)}</p></div>
          </div>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <figure class="case-hero-media" data-gallery-open="0" role="button" tabindex="0" aria-label="Open full-screen screenshot of ${u.escapeHtml(p.client)}">
            <img src="${u.escapeHtml(p.image)}" decoding="async" alt="${u.escapeHtml(p.title)}" class="case-hero-img">
          </figure>
          <p style="font-size:1.3rem;opacity:0.7;margin-top:12px;text-align:center;">Click to view full screen.</p>
        </div>
      </section>
      <section class="section" style="border-top:1px solid var(--border-eerie-black);">
        <div class="container">
          <div class="cards-grid-2">
            <div class="panel-card"><span class="badge">The Challenge</span><h2 class="title h4">What needed solving</h2><p>${u.escapeHtml(p.challenge)}</p></div>
            <div class="panel-card"><span class="badge">The Approach</span><h2 class="title h4">How we built it</h2><p>${u.escapeHtml(p.approach)}</p></div>
          </div>
          <div style="margin-top:40px;">
            <p class="section-subtitle" style="font-size:1.2rem;text-transform:uppercase;letter-spacing:2px;margin-bottom:14px;">At a Glance</p>
            <div class="stats-grid">${p.results.map((r) => `<div class="stat-box"><p class="metric">${u.escapeHtml(r.metric)}</p><p class="label">${u.escapeHtml(r.label)}</p></div>`).join('')}</div>
          </div>
          <div style="margin-top:40px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:20px;">
            <div>
              <p style="font-size:1.2rem;text-transform:uppercase;letter-spacing:2px;margin-bottom:10px;opacity:0.7;">Capabilities</p>
              <div class="tag-list">${p.stack.map((t) => `<span class="tag-pill">${u.escapeHtml(t)}</span>`).join('')}</div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:12px;">
              ${p.isPublicLive
                ? `<a href="${u.escapeHtml(p.liveUrl)}" target="_blank" rel="noopener noreferrer" class="btn-outline"><ion-icon name="open-outline" aria-hidden="true"></ion-icon><span>${u.escapeHtml(p.liveLabel || 'Visit Live Site')}</span></a>`
                : ''}
              ${p.secondaryLiveUrl
                ? `<a href="${u.escapeHtml(p.secondaryLiveUrl)}" target="_blank" rel="noopener noreferrer" class="btn-outline"><ion-icon name="logo-google-playstore" aria-hidden="true"></ion-icon><span>${u.escapeHtml(p.secondaryLiveLabel || 'View App')}</span></a>`
                : ''}
              <a href="#/quote" class="btn-primary-solid"><span>Discuss Your Project</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
            </div>
          </div>

          ${Array.isArray(p.highlights) && p.highlights.length ? `
            <div style="margin-top:56px;padding-top:44px;border-top:1px solid var(--border-eerie-black);">
              <p class="section-subtitle" style="font-size:1.2rem;text-transform:uppercase;letter-spacing:2px;margin-bottom:8px;">Inside The Product</p>
              <h2 class="title h3" style="margin-bottom:26px;">Key Features</h2>
              <div class="cards-grid-2">
                ${p.highlights.map((h, hIdx) => `
                  <article class="panel-card">
                    <span class="badge">0${hIdx + 1}</span>
                    <h3 class="title h5">${u.escapeHtml(h.title)}</h3>
                    <p style="font-size:1.45rem;">${u.escapeHtml(h.text)}</p>
                  </article>`).join('')}
              </div>
            </div>` : ''}

          ${clientReview ? `
            <div class="case-review-wrap">
              <p class="section-subtitle" style="font-size:1.2rem;text-transform:uppercase;letter-spacing:2px;margin-bottom:16px;">Client Feedback</p>
              <div class="testi-content review-block">
                ${renderReviewSlide(clientReview)}
              </div>
            </div>` : ''}
        </div>
      </section>
      <section class="section" style="border-top:1px solid var(--border-eerie-black);">
        <div class="container">
          ${hasGallery ? `<div class="case-gallery-header">
            <h2 class="title h3">Project Gallery</h2>
            <span class="case-gallery-mode-pill" data-gallery-mode-label>${initialGalleryLayout === 'mobile' ? 'Mobile Views' : initialGalleryLayout === 'masonry' ? 'Mixed · Masonry' : 'Web Views'}</span>
          </div>
          <div class="case-gallery-grid" data-gallery-layout="${u.escapeHtml(initialGalleryLayout)}" data-case-gallery>${galleryItems.map((item, i) => `<figure class="case-gallery-item${item.type ? ' is-' + u.escapeHtml(item.type) : ''}" data-gallery-open="${i}"${item.type ? ` data-orientation="${item.type === 'mobile' ? 'portrait' : 'landscape'}"` : ''} role="button" tabindex="0" aria-label="Open screenshot ${i + 1} of ${u.escapeHtml(p.client)}"><img src="${u.escapeHtml(item.src)}" loading="lazy" decoding="async" alt="${u.escapeHtml(item.caption || `${p.title} screenshot ${i + 1}`)}" class="case-gallery-img"><span class="case-gallery-type-chip" aria-hidden="true">${item.type === 'mobile' ? 'Mobile' : item.type === 'web' ? 'Web' : ''}</span></figure>`).join('')}</div>` : ''}
          <nav class="pager-nav" aria-label="Adjacent projects"${hasGallery ? '' : ' style="margin-top:0;"'}>
            <a href="#/projects/${encodeURIComponent(prev.slug)}" class="pager-link"><span style="font-size:1.2rem;text-transform:uppercase;letter-spacing:1.8px;opacity:0.7;">← Previous Project</span><span class="title h5">${u.escapeHtml(prev.title)}</span></a>
            <a href="#/projects/${encodeURIComponent(next.slug)}" class="pager-link next"><span style="font-size:1.2rem;text-transform:uppercase;letter-spacing:1.8px;opacity:0.7;">Next Project →</span><span class="title h5">${u.escapeHtml(next.title)}</span></a>
          </nav>
        </div>
      </section>`;
  }

  function hydrateProjectDetail(root, slug) {
    const p = data.projects.find((item) => item.slug === slug);
    if (!p) return;
    const galleryItems = (p.gallery || []).map((entry) =>
      typeof entry === 'string' ? { src: entry } : entry
    );
    const gallery = galleryItems.map((item, i) => ({
      image: item.src,
      title: item.caption || `${p.client} — View ${i + 1}`,
      eyebrow: `${p.category} · ${p.year}${item.type ? ` · ${item.type === 'mobile' ? 'Mobile' : 'Web'}` : ''}`,
      description: p.title,
      meta: `${i + 1} of ${galleryItems.length}`
    }));
    root.querySelectorAll('[data-gallery-open]').forEach((el) => {
      const openItem = () => ui.openLightbox(gallery, Number(el.dataset.galleryOpen));
      el.addEventListener('click', openItem);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openItem();
        }
      });
    });

    // Adaptive gallery layout: web grid, mobile 4-up portrait grid, or Pinterest masonry when mixed
    const galleryGrid = root.querySelector('[data-case-gallery]');
    const modeLabel = root.querySelector('[data-gallery-mode-label]');
    if (galleryGrid) {
      const figs = Array.from(galleryGrid.querySelectorAll('.case-gallery-item'));
      const updateGalleryLayout = () => {
        let portraitCount = 0;
        let landscapeCount = 0;
        figs.forEach((fig) => {
          const img = fig.querySelector('img');
          const explicit = fig.dataset.orientation;
          let orientation = explicit || '';
          if (!orientation && img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
            orientation = img.naturalHeight > img.naturalWidth * 1.05 ? 'portrait' : 'landscape';
            fig.dataset.orientation = orientation;
          }
          const chip = fig.querySelector('.case-gallery-type-chip');
          if (chip && orientation) {
            chip.textContent = orientation === 'portrait' ? 'Mobile' : 'Web';
          }
          if (orientation === 'portrait') portraitCount += 1;
          else if (orientation === 'landscape') landscapeCount += 1;
        });

        let layout = galleryGrid.dataset.galleryLayout;
        if (portraitCount > 0 && landscapeCount > 0) {
          layout = 'masonry';
        } else if (portraitCount > 0 && landscapeCount === 0) {
          layout = 'mobile';
        } else if (landscapeCount > 0 && portraitCount === 0) {
          layout = 'web';
        }
        galleryGrid.dataset.galleryLayout = layout;
        if (modeLabel) {
          modeLabel.textContent =
            layout === 'masonry'
              ? 'Web & Mobile · Masonry'
              : layout === 'mobile'
              ? 'Mobile Views'
              : 'Web Views';
        }
      };

      figs.forEach((fig) => {
        const img = fig.querySelector('img');
        if (img && !img.complete) {
          img.addEventListener('load', updateGalleryLayout, { once: true });
        }
      });
      updateGalleryLayout();
    }

    // Initialize shared inline Read more / Show less on embedded client review
    root.querySelectorAll('[data-review-quote]').forEach((quoteEl) => setupReviewClamp(quoteEl));
  }

  /* =========================================================
     RESUME / CV  (#/cv)
  ========================================================= */
  function renderCV() {
    const r = data.resume;
    const projCards = (list) => list.map((proj) => `
      <article class="panel-card">
        <h3 class="title h5">${u.escapeHtml(proj.name)}</h3>
        <p style="font-size:1.45rem;opacity:0.85;">${u.escapeHtml(proj.subtitle)}</p>
        <ul class="check-list">${proj.bullets.map((b) => `<li><ion-icon name="chevron-forward-outline" aria-hidden="true"></ion-icon><span>${u.escapeHtml(b)}</span></li>`).join('')}</ul>
      </article>`).join('');

    return `
      <section class="page-hero">
        <div class="container">
          <p class="breadcrumb no-print"><a href="#/">Home</a> / Resume</p>
          <span class="badge" style="margin-bottom:14px;">${u.escapeHtml(r.title)}</span>
          <h1 class="title">${u.escapeHtml(r.name)}</h1>
          <p class="lead">${u.escapeHtml(r.summary)}</p>
          <div class="meta-strip">
            <div><p class="label">Location</p><p class="value">${u.escapeHtml(r.location)}</p></div>
            <div><p class="label">Email</p><p class="value"><a href="mailto:${u.escapeHtml(r.email)}" data-copy="${u.escapeHtml(r.email)}">${u.escapeHtml(r.email)}</a></p></div>
            <div><p class="label">Phone</p><p class="value"><a href="${r.phoneHref}" data-copy="${u.escapeHtml(r.phone)}">${u.escapeHtml(r.phone)}</a></p></div>
            <div><p class="label">LinkedIn</p><p class="value"><a href="${r.linkedin}" target="_blank" rel="noopener noreferrer">View Profile ↗</a></p></div>
          </div>
          <div class="no-print" style="margin-top:32px;display:flex;flex-wrap:wrap;gap:14px;">
            <a href="${u.escapeHtml(data.profile.cvPath)}" download="Nitesh-Yadav-CV.pdf" class="btn-primary-solid" data-download-cv><ion-icon name="cloud-download-outline" aria-hidden="true"></ion-icon><span>Download CV</span></a>
            <a href="${u.escapeHtml(data.profile.cvPath)}" target="_blank" rel="noopener noreferrer" class="btn-outline"><ion-icon name="document-text-outline" aria-hidden="true"></ion-icon><span>Open PDF in New Tab</span></a>
            <button type="button" class="btn-outline" data-print-cv><ion-icon name="print-outline" aria-hidden="true"></ion-icon><span>Print PDF</span></button>
          </div>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="cards-grid-2" style="align-items:start;">
            <div>
              <span class="badge" style="margin-bottom:18px;">Work Experience</span>
              ${r.experience.map((job) => `
                <div class="timeline-item">
                  <span class="badge" style="margin-bottom:10px;">${u.escapeHtml(job.period)}</span>
                  <h3 class="title h4">${u.escapeHtml(job.role)}</h3>
                  <p style="color:var(--text-light-gray);margin-bottom:12px;">${u.escapeHtml(job.company)}</p>
                  <ul class="check-list">${job.highlights.map((h) => `<li><ion-icon name="chevron-forward-outline" aria-hidden="true"></ion-icon><span>${u.escapeHtml(h)}</span></li>`).join('')}</ul>
                </div>`).join('')}
            </div>
            <div style="display:grid;gap:30px;">
              <div class="panel-card">
                <span class="badge">Core Technical Skills</span>
                <div style="display:grid;gap:14px;">${r.skillGroups.map((g) => `<div style="border-bottom:1px solid var(--border-eerie-black);padding-bottom:14px;"><h4 class="title h6" style="margin-bottom:4px;">${u.escapeHtml(g.category)}</h4><p style="font-size:1.45rem;color:var(--text-light-gray);">${u.escapeHtml(g.items)}</p></div>`).join('')}</div>
              </div>
              <div class="panel-card">
                <span class="badge">Education</span>
                <div style="display:grid;gap:16px;">${r.education.map((ed) => `<div><h4 class="title h5">${u.escapeHtml(ed.degree)}</h4><p style="font-size:1.45rem;">${u.escapeHtml(ed.school)}</p></div>`).join('')}</div>
              </div>
              <div class="panel-card">
                <span class="badge">Additional Engineering Capabilities</span>
                <ul class="check-list">${r.capabilities.map((c) => `<li><ion-icon name="checkmark-circle-outline" aria-hidden="true"></ion-icon><span>${u.escapeHtml(c)}</span></li>`).join('')}</ul>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section class="section" style="border-top:1px solid var(--border-eerie-black);">
        <div class="container">
          <div class="section-head"><div><p class="section-subtitle">Delivered Systems</p><h2 class="title h2">Selected Projects</h2></div></div>
          <div class="cards-grid-3">${projCards(r.selectedProjects)}</div>
        </div>
      </section>
      <section class="section" style="border-top:1px solid var(--border-eerie-black);">
        <div class="container">
          <div class="section-head"><div><p class="section-subtitle">LLM, MCP &amp; OCR</p><h2 class="title h2">AI &amp; Advanced Engineering Projects</h2></div></div>
          <div class="cards-grid-3">${projCards(r.aiProjects)}</div>
        </div>
      </section>
      <section class="section" style="border-top:1px solid var(--border-eerie-black);">
        <div class="container">
          <div class="panel-card">
            <span class="badge">Collaboration</span>
            <h2 class="title h4">Let's build reliable software together.</h2>
            <p>${u.escapeHtml(r.collaboration)}</p>
            <div class="no-print" style="display:flex;flex-wrap:wrap;gap:12px;margin-top:8px;">
              <a href="#/quote" class="btn-primary-solid"><span>Discuss Your Project</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
              <a href="mailto:${u.escapeHtml(r.email)}" class="btn-outline">Email Nitesh</a>
            </div>
          </div>
        </div>
      </section>`;
  }

  function hydrateCV(root) {
    root.querySelector('[data-print-cv]')?.addEventListener('click', () => {
      const pdfUrl = data.profile.cvPath || './assets/Nitesh-Yadav-CV.pdf';
      if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
        window.open(pdfUrl, '_blank', 'noopener,noreferrer');
        ui.showToast('Opened PDF — use Share or Menu → Print.', 'print-outline');
        return;
      }
      document.getElementById('cv-print-frame')?.remove();
      const frame = document.createElement('iframe');
      frame.id = 'cv-print-frame';
      Object.assign(frame.style, { position: 'fixed', right: '0', bottom: '0', width: '0', height: '0', border: '0' });
      frame.src = pdfUrl;
      frame.addEventListener('load', () => {
        try {
          frame.contentWindow.focus();
          frame.contentWindow.print();
        } catch {
          window.open(pdfUrl, '_blank', 'noopener,noreferrer');
          ui.showToast('Opened PDF — press Ctrl+P / Cmd+P to print.', 'print-outline');
        }
      });
      document.body.appendChild(frame);
      ui.showToast('Preparing PDF for printing...', 'print-outline');
    });
  }

  /* =========================================================
     QUOTE BUILDER  (#/quote)
  ========================================================= */
  function renderQuote() {
    return `
      <section class="page-hero">
        <div class="container">
          <p class="breadcrumb"><a href="#/">Home</a> / Get A Quote</p>
          <h1 class="title">Tell me about your project.</h1>
          <p class="lead">Choose what you need to see an instant estimate, then send me the details.</p>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <form class="quote-layout contact-form" data-quote-form novalidate>
            <input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" style="display:none;" aria-hidden="true">
            <div>
              <h2 class="title h4">1. Choose services</h2>
              <div class="choice-grid">
                ${data.services.map((s, idx) => `<label class="choice-card${idx === 0 ? ' selected' : ''}"><input type="checkbox" name="services" value="${u.escapeHtml(s.slug)}"${idx === 0 ? ' checked' : ''}><strong>${u.escapeHtml(s.title)}</strong><span>From $${Number(s.startingPrice || 0).toLocaleString('en-US')}</span></label>`).join('')}
              </div>
              <h2 class="title h4">2. Project scope</h2>
              <div class="choice-grid">
                <label class="choice-card"><input type="radio" name="scope" value="starter"><strong>Starter</strong><span>A small launch with core features</span></label>
                <label class="choice-card selected"><input type="radio" name="scope" value="standard" checked><strong>Standard</strong><span>A complete custom product</span></label>
                <label class="choice-card"><input type="radio" name="scope" value="enterprise"><strong>Complete</strong><span>A larger, multi-part build</span></label>
              </div>
              <h2 class="title h4">3. Delivery pace</h2>
              <div class="choice-grid">
                <label class="choice-card selected"><input type="radio" name="speed" value="relaxed" checked><strong>Regular</strong><span>Normal timeline</span></label>
                <label class="choice-card"><input type="radio" name="speed" value="rush"><strong>Priority</strong><span>Faster delivery (+25%)</span></label>
              </div>
              <h2 class="title h4" style="margin-bottom:14px;">4. Your details</h2>
              <div class="field-group"><input type="text" name="name" placeholder="Your name" required class="input-field"></div>
              <div class="field-group"><input type="email" name="email" placeholder="Your email" required class="input-field"></div>
              <div class="field-group"><textarea name="details" placeholder="What would you like to build?" class="input-field"></textarea></div>
              <button type="submit" class="btn-primary-solid"><span>Send Request</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></button>
              <div class="form-status" data-quote-status role="status" aria-live="polite"></div>
            </div>
            <aside class="estimate-box" aria-label="Live estimate summary">
              <span class="badge">Live Estimate</span>
              <p class="estimate-total" data-est-price>$4,600–$5,500</p>
              <p style="font-size:1.4rem;margin-bottom:18px;" data-est-breakdown></p>
              <div style="border-top:1px solid var(--border-eerie-black);padding-top:16px;display:grid;gap:10px;font-size:1.4rem;">
                <div style="display:flex;justify-content:space-between;gap:12px;"><span style="opacity:0.7;">Estimated Timeline</span><strong style="color:var(--text-white);" data-est-timeline>3–6 weeks</strong></div>
                <div style="display:flex;justify-content:space-between;gap:12px;"><span style="opacity:0.7;">Response Time</span><strong style="color:var(--text-white);">Within 24 hours</strong></div>
                <div style="display:flex;justify-content:space-between;gap:12px;"><span style="opacity:0.7;">Revisions Included</span><strong style="color:var(--text-white);">3 rounds</strong></div>
              </div>
              <p style="font-size:1.25rem;opacity:0.65;margin-top:20px;">Your details are sent privately to me.</p>
            </aside>
          </form>
        </div>
      </section>`;
  }

  function hydrateQuote(root, query) {
    const form = root.querySelector('[data-quote-form]');
    const estPrice = root.querySelector('[data-est-price]');
    const estBreakdown = root.querySelector('[data-est-breakdown]');
    const estTimeline = root.querySelector('[data-est-timeline]');
    const statusEl = root.querySelector('[data-quote-status]');

    const svcMap = Object.fromEntries(data.services.map((s) => [s.slug, { base: s.startingPrice, label: s.title, weeks: s.turnaround }]));
    const scopeMap = { starter: { mult: 1.0, label: 'Starter' }, standard: { mult: 1.65, label: 'Standard' }, enterprise: { mult: 2.5, label: 'Complete' } };
    const speedMap = { relaxed: { mult: 1.0, label: 'Regular pace' }, rush: { mult: 1.25, label: 'Priority (+25%)' } };

    if (query.get('service') && svcMap[query.get('service')]) {
      form.querySelectorAll('input[name="services"]').forEach((cb) => { cb.checked = cb.value === query.get('service'); });
    }
    if (query.get('package')) form.elements.details.value = `Interested in the "${query.get('package')}" package. `;

    const compute = () => {
      form.querySelectorAll('label.choice-card').forEach((card) => card.classList.toggle('selected', Boolean(card.querySelector('input')?.checked)));
      const selected = [...form.querySelectorAll('input[name="services"]:checked')].map((i) => i.value);
      const scope = form.querySelector('input[name="scope"]:checked')?.value || 'standard';
      const speed = form.querySelector('input[name="speed"]:checked')?.value || 'relaxed';
      if (!selected.length) {
        estPrice.textContent = '$0';
        estBreakdown.textContent = 'Choose a service to see an estimate.';
        estTimeline.textContent = '—';
        return { total: 0, high: 0, services: [] };
      }
      const base = selected.reduce((sum, k) => sum + svcMap[k].base, 0);
      const raw = base * scopeMap[scope].mult * speedMap[speed].mult;
      const low = Math.round(raw / 100) * 100;
      const high = Math.round((raw * 1.2) / 100) * 100;
      estPrice.textContent = `$${low.toLocaleString()}–$${high.toLocaleString()}`;
      estBreakdown.textContent = `${selected.map((k) => svcMap[k].label).join(' + ')} · ${scopeMap[scope].label} · ${speedMap[speed].label}`;
      estTimeline.textContent = speed === 'rush' ? '2–5 weeks (expedited)' : svcMap[selected[0]].weeks;
      return { total: low, high, services: selected.map((k) => svcMap[k].label) };
    };

    try { localStorage.removeItem(ui.STORAGE_KEYS.inquiries); } catch {}
    form.addEventListener('change', compute);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (form.elements.botcheck?.checked) return;
      const est = compute();
      const name = form.elements.name.value.trim();
      const email = form.elements.email.value.trim();
      const details = form.elements.details.value.trim();
      if (!est.services.length) { statusEl.className = 'form-status show error'; statusEl.textContent = 'Please choose at least one service.'; return; }
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { statusEl.className = 'form-status show error'; statusEl.textContent = 'Please enter your name and a valid email.'; return; }

      const submitBtn = form.querySelector('[type="submit"]');
      const orig = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span>Sending...</span>';

      const estimateStr = `$${est.total.toLocaleString()}–$${est.high.toLocaleString()} (${est.services.join(', ')})`;
      const messageText = details || 'Requested scope estimate.';
      const wf = data.profile.web3forms || {};
      const hasKey = Boolean(wf.accessKey && wf.accessKey !== 'YOUR_WEB3FORMS_ACCESS_KEY');

      try {
        let emailed = false;
        const adminSaved = ui.submitToAdmin ? ui.submitToAdmin({
          source: 'quote',
          name,
          email,
          need: est.services.join(', '),
          budget: `$${est.total.toLocaleString()}–$${est.high.toLocaleString()}`,
          timeline: speedMap[form.querySelector('input[name="speed"]:checked')?.value || 'relaxed'].label,
          pageUrl: window.location.href,
          message: messageText,
          payload: {
            services: est.services,
            scope: scopeMap[form.querySelector('input[name="scope"]:checked')?.value || 'standard'].label,
            estimateLow: est.total,
            estimateHigh: est.high
          }
        }) : Promise.resolve(false);
        if (hasKey) {
          const res = await fetch(wf.endpoint || 'https://api.web3forms.com/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              access_key: wf.accessKey,
              subject: `[Portfolio Quote] ${name} · ${estimateStr}`,
              from_name: 'Nitesh Portfolio · Quote Builder',
              replyto: email,
              'Form Source': 'Quote Builder (#/quote)',
              'Client Name': name,
              'Email Address': email,
              'Selected Services': est.services.join(', '),
              'Project Scope': scopeMap[form.querySelector('input[name="scope"]:checked')?.value || 'standard'].label,
              'Delivery Pace': speedMap[form.querySelector('input[name="speed"]:checked')?.value || 'relaxed'].label,
              'Estimated Range': `$${est.total.toLocaleString()}–$${est.high.toLocaleString()}`,
              'Submitted At': new Date().toLocaleString(),
              'Project Details': messageText
            })
          });
          const json = await res.json();
          if (!res.ok || !json.success) throw new Error(json.message || 'Could not send quote email.');
          emailed = true;
        }
        await adminSaved;

        statusEl.className = 'form-status show success';
        statusEl.textContent = emailed
          ? 'Thanks! I\'ll reply within 24 hours.'
          : 'Email service is not configured yet. Please add your Web3Forms key in assets/js/data.js.';
        ui.showToast(emailed ? 'Request sent!' : 'Web3Forms key required.');
        form.elements.details.value = '';
      } catch (err) {
        statusEl.className = 'form-status show error';
        statusEl.textContent = 'Your request couldn\'t be sent. Please try again.';
        ui.showToast('Request not sent.', 'alert-circle-outline');
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = orig;
      }
    });

    compute();
  }

  /* =========================================================
     LEGAL PAGES  (#/privacy, #/terms, #/cookies, #/disclaimer)
  ========================================================= */
  const LEGAL_UPDATED = 'December 28, 2026';

  function renderLegalShell({ slug, title, eyebrow, intro, sections }) {
    const navItems = [
      { key: 'privacy', label: 'Privacy Policy', href: '#/privacy' },
      { key: 'terms', label: 'Terms & Conditions', href: '#/terms' },
      { key: 'cookies', label: 'Cookie & Storage Policy', href: '#/cookies' },
      { key: 'disclaimer', label: 'Disclaimer', href: '#/disclaimer' }
    ];

    return `
      <section class="page-hero">
        <div class="container">
          <p class="breadcrumb"><a href="#/">Home</a> / ${u.escapeHtml(eyebrow)}</p>
          <span class="badge" style="margin-bottom:14px;">Last Updated · ${LEGAL_UPDATED}</span>
          <h1 class="title">${u.escapeHtml(title)}</h1>
          <p class="lead">${u.escapeHtml(intro)}</p>
          <div class="filter-bar" style="margin-top:28px;margin-bottom:0;" role="navigation" aria-label="Legal pages">
            ${navItems.map((n) => `<a href="${n.href}" class="filter-chip${n.key === slug ? ' active' : ''}">${n.label}</a>`).join('')}
          </div>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <div class="legal-doc">
            ${sections.map((sec, idx) => `
              <article class="panel-card legal-section">
                <h2 class="title h4"><span class="legal-num">${String(idx + 1).padStart(2, '0')}.</span> ${u.escapeHtml(sec.heading)}</h2>
                ${sec.body}
              </article>`).join('')}
            <div class="panel-card legal-contact">
              <span class="badge">Questions?</span>
              <h2 class="title h4">Contact regarding legal or privacy matters</h2>
              <p>If you have any questions about this document or want your submitted data updated or deleted, reach out directly at <a href="mailto:${u.escapeHtml(data.profile.emailPrimary)}" class="legal-link">${u.escapeHtml(data.profile.emailPrimary)}</a> or call <a href="${data.profile.phonePrimaryHref}" class="legal-link">${u.escapeHtml(data.profile.phonePrimary)}</a>.</p>
              <div style="margin-top:8px;">
                <a href="#/contact" class="btn-outline btn-sm">Go to Contact Form</a>
              </div>
            </div>
          </div>
        </div>
      </section>`;
  }

  function renderPrivacy() {
    return renderLegalShell({
      slug: 'privacy',
      eyebrow: 'Privacy Policy',
      title: 'Privacy Policy',
      intro: 'How Nitesh Yadav collects, uses, and protects information submitted through this portfolio website.',
      sections: [
        {
          heading: 'Information You Voluntarily Provide',
          body: '<p>When you submit the <strong>Get In Touch</strong> contact form or the <strong>Quote Builder</strong> form, you may provide your name, email address, optional phone number, selected services, estimated scope, and project message. We do not collect sensitive financial, health, or government identification data through this site.</p>'
        },
        {
          heading: 'How Form Submissions Are Processed',
          body: '<p>Form submissions are transmitted securely over HTTPS to <strong>Web3Forms</strong>, a third-party form-to-email processor, solely to deliver your inquiry to <strong>write.niteshyadav@gmail.com</strong> so we can respond to you. Inquiries are <strong>not</strong> displayed publicly and are <strong>not</strong> stored in public databases or browser history.</p>'
        },
        {
          heading: 'How Your Information Is Used',
          body: '<ul class="check-list"><li><ion-icon name="checkmark-outline" aria-hidden="true"></ion-icon><span>Respond to project inquiries, quotes, and collaboration requests.</span></li><li><ion-icon name="checkmark-outline" aria-hidden="true"></ion-icon><span>Prepare proposals, scopes, or follow-up communication related to your request.</span></li><li><ion-icon name="checkmark-outline" aria-hidden="true"></ion-icon><span>Prevent spam and automated abuse using basic honeypot protection.</span></li></ul><p style="margin-top:10px;">Your contact information is never sold, rented, or shared for third-party marketing.</p>'
        },
        {
          heading: 'Third-Party Services & Embeds',
          body: '<p>This website loads select external resources to function cleanly: <strong>Google Fonts</strong> (typography), <strong>Ionicons</strong> (UI icons), <strong>Google Maps</strong> (interactive location map in the Contact section), and <strong>Web3Forms</strong> (form email delivery). Those providers may process standard technical data such as IP address and browser headers under their respective privacy policies.</p>'
        },
        {
          heading: 'Browser Local Storage',
          body: '<p>If you choose to submit a testimonial via <em>Leave a Review</em>, it is saved only in your own browser’s <code>localStorage</code> and is never transmitted to other visitors. See the <a href="#/cookies" class="legal-link">Cookie &amp; Storage Policy</a> for details.</p>'
        },
        {
          heading: 'Your Rights & Data Deletion',
          body: '<p>You may request access to, correction of, or deletion of any inquiry email you have sent by emailing <a href="mailto:write.niteshyadav@gmail.com" class="legal-link">write.niteshyadav@gmail.com</a>. We respond promptly, typically within 7 business days.</p>'
        },
        {
          heading: 'Policy Updates',
          body: '<p>This Privacy Policy may be updated occasionally to reflect website improvements or legal requirements. The latest revision date is always shown at the top of this page.</p>'
        }
      ]
    });
  }

  function renderTerms() {
    return renderLegalShell({
      slug: 'terms',
      eyebrow: 'Terms & Conditions',
      title: 'Terms & Conditions',
      intro: 'Terms governing your access to and use of this portfolio website, downloadable resume, and project quote tools.',
      sections: [
        {
          heading: 'Acceptance of Terms',
          body: '<p>By accessing or using this website, you agree to be bound by these Terms &amp; Conditions. If you disagree with any part of these terms, please refrain from using the website.</p>'
        },
        {
          heading: 'Use of the Website',
          body: '<p>You agree to use this website only for lawful purposes—such as viewing work samples, downloading the resume, or submitting genuine project inquiries. You must not attempt to disrupt the site, submit automated spam, or bypass security/honeypot protections.</p>'
        },
        {
          heading: 'Intellectual Property',
          body: '<p>All original project write-ups, custom code, graphics, brand photography, resume content, and copy published on this site belong to their respective owners and may not be copied, redistributed, or repurposed commercially without written permission. Third-party open-source fonts, icons, and licenses remain governed by their respective licenses.</p>'
        },
        {
          heading: 'Quote Estimates & Service Engagements',
          body: '<p>Any price ranges or timelines generated by the <strong>Quote Builder (<code>#/quote</code>)</strong> are <strong>non-binding indicative estimates</strong> intended for initial planning only. Final pricing, deliverables, timelines, intellectual property transfer, and payment schedules are established solely through a mutually signed written proposal or Statement of Work (SOW).</p>'
        },
        {
          heading: 'Third-Party Links & Resources',
          body: '<p>This website links to external platforms such as LinkedIn, Google Play, Google Maps, and the websites of featured projects and clients. We do not control and are not responsible for the content, availability, or privacy practices of external sites.</p>'
        },
        {
          heading: 'Limitation of Liability',
          body: '<p>This portfolio is provided on an “as-is” and “as-available” basis without warranties of any kind. To the maximum extent permitted by law, Nitesh Yadav shall not be liable for any indirect, incidental, or consequential damages arising from your use of, or inability to use, this website.</p>'
        },
        {
          heading: 'Governing Law',
          body: '<p>These Terms &amp; Conditions are governed by and construed in accordance with the laws of <strong>India</strong>, with jurisdiction in the competent courts of <strong>Punjab, India</strong>.</p>'
        }
      ]
    });
  }

  function renderCookies() {
    return renderLegalShell({
      slug: 'cookies',
      eyebrow: 'Cookie & Storage Policy',
      title: 'Cookie & Storage Policy',
      intro: 'Transparent breakdown of cookies and browser storage used on this lightweight portfolio site.',
      sections: [
        {
          heading: 'No Advertising or Tracking Cookies',
          body: '<p>This website does <strong>not</strong> use advertising pixels, behavioral trackers, retargeting cookies, or invasive third-party analytics scripts.</p>'
        },
        {
          heading: 'Local Storage Usage',
          body: '<p>We use browser <code>localStorage</code> strictly for optional client-side preferences and features on your own device:</p><ul class="check-list"><li><ion-icon name="checkmark-outline" aria-hidden="true"></ion-icon><span><code>nitesh_theme_v1</code> — remembers your Light / Dark mode preference.</span></li><li><ion-icon name="checkmark-outline" aria-hidden="true"></ion-icon><span><code>w3share_cookie_consent_v1</code> — remembers your cookie banner choice.</span></li><li><ion-icon name="checkmark-outline" aria-hidden="true"></ion-icon><span><code>w3share_reviews_v1</code> — stores any testimonial you personally add via <em>Leave a Review</em>.</span></li></ul><p style="margin-top:10px;">Contact and Quote form submissions are <strong>not</strong> stored in <code>localStorage</code>.</p>'
        },
        {
          heading: 'Third-Party Embedded Content Cookies',
          body: '<p>The embedded <strong>Google Maps</strong> frame in the Contact section may set standard cookies managed by Google in accordance with Google’s own Cookie Policy.</p>'
        },
        {
          heading: 'Managing or Clearing Storage',
          body: '<p>You can clear cookies and <code>localStorage</code> at any time through your browser’s Privacy / Site Data settings without affecting core browsing of this portfolio.</p><div style="margin-top:14px;"><button type="button" class="btn-outline btn-sm" data-reset-cookies>Change Cookie Preferences</button></div>'
        }
      ]
    });
  }

  function renderDisclaimer() {
    return renderLegalShell({
      slug: 'disclaimer',
      eyebrow: 'Disclaimer',
      title: 'Disclaimer',
      intro: 'Important notes regarding portfolio content, pricing estimates, and external references.',
      sections: [
        {
          heading: 'Indicative Estimates Only',
          body: '<p>Figures displayed inside the Quote Builder (<code>#/quote</code>) and service package cards are rough planning estimates based on typical scope. Actual cost and schedule depend on final functional requirements, integrations, and written agreement.</p>'
        },
        {
          heading: 'Portfolio Content',
          body: '<p>Case studies describe work delivered by Nitesh Yadav, the W3share Dev Team, or Nitesh’s employers. Product names and logos belong to their respective owners. Experience details are also listed in the resume (<a href="#/cv" class="legal-link">View CV</a>).</p>'
        },
        {
          heading: 'No Professional Legal or Financial Advice',
          body: '<p>Content on this website is provided for general informational and portfolio purposes only and should not be construed as legal, financial, or tax advice.</p>'
        }
      ]
    });
  }

  /* =========================================================
     BOOK A FREE CONSULTATION  (#/book) — Interactive Calendar
  ========================================================= */
  function renderBook() {
    return `
      <section class="page-hero book-hero">
        <div class="container">
          <p class="breadcrumb"><a href="#/">Home</a> / Book a Free Consultation</p>
          <span class="badge" style="margin-bottom:14px;">30-Min Call &middot; Free &middot; Direct With Nitesh</span>
          <h1 class="title">Book a Free Consultation</h1>
          <p class="lead">Pick a date and time that works for you, share your contact details and a short note, and I'll confirm the call directly.</p>
        </div>
      </section>

      <section class="section book-section">
        <div class="container">
          <div class="book-shell">
            <!-- Left: Calendar + Time Slots -->
            <div class="book-calendar-pane">
              <div class="book-cal-header">
                <h2 class="title h5 book-month-label" data-book-month-label></h2>
                <div class="book-cal-nav">
                  <button type="button" class="book-nav-btn" data-book-prev aria-label="Previous month">
                    <ion-icon name="chevron-back-outline" aria-hidden="true"></ion-icon>
                  </button>
                  <button type="button" class="book-nav-btn" data-book-next aria-label="Next month">
                    <ion-icon name="chevron-forward-outline" aria-hidden="true"></ion-icon>
                  </button>
                </div>
              </div>

              <div class="book-weekdays" aria-hidden="true">
                <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
              </div>
              <div class="book-days-grid" role="grid" aria-label="Select consultation date" data-book-days></div>

              <div class="book-slots-wrap">
                <div class="book-slots-head">
                  <p class="book-slots-label">Select Time (IST &middot; Asia/Kolkata)</p>
                  <span class="book-tz-note" data-book-tz></span>
                </div>
                <div class="book-slots-grid" role="radiogroup" aria-label="Available time slots" data-book-slots></div>
              </div>
            </div>

            <!-- Right: Compact 3-Field Form -->
            <div class="book-form-pane">
              <div class="book-summary" data-book-summary>
                <div class="book-summary-row">
                  <ion-icon name="calendar-outline" aria-hidden="true"></ion-icon>
                  <span data-book-selected-date>Pick a date</span>
                </div>
                <div class="book-summary-row">
                  <ion-icon name="time-outline" aria-hidden="true"></ion-icon>
                  <span data-book-selected-time>Pick a time slot</span>
                </div>
                <div class="book-summary-row">
                  <ion-icon name="videocam-outline" aria-hidden="true"></ion-icon>
                  <span>30 min &middot; Google Meet / Phone Call</span>
                </div>
              </div>

              <form class="contact-form book-form" data-book-form novalidate>
                <input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" style="display:none;" aria-hidden="true">

                <div class="field-group phone-field-group">
                  <label class="book-field-label" for="book-phone">Phone Number</label>
                  <input id="book-phone" type="tel" name="phone" required placeholder="+919876543210" inputmode="numeric" maxlength="14" pattern="\\+[0-9]{1,13}" autocomplete="tel" class="input-field">
                  <span class="field-hint">Include country code (e.g. +91).</span>
                  <span class="field-error"></span>
                </div>

                <div class="field-group">
                  <label class="book-field-label" for="book-email">Email Address</label>
                  <input id="book-email" type="email" name="email" required placeholder="you@company.com" autocomplete="email" class="input-field">
                  <span class="field-error"></span>
                </div>

                <div class="field-group">
                  <label class="book-field-label" for="book-desc">Short Description</label>
                  <textarea id="book-desc" name="description" required placeholder="Briefly share what you'd like to discuss..." class="input-field book-textarea"></textarea>
                  <span class="field-error"></span>
                </div>

                <button type="submit" class="btn btn:hover book-submit-btn">
                  <span class="span">Confirm Booking</span>
                  <ion-icon name="arrow-forward" aria-hidden="true"></ion-icon>
                </button>
                <div class="form-status" data-book-status role="status" aria-live="polite"></div>
              </form>

              <div class="book-confirmed" data-book-confirmed hidden>
                <div class="book-confirmed-icon" aria-hidden="true">
                  <ion-icon name="checkmark-circle-outline"></ion-icon>
                </div>
                <h3 class="title h4">Consultation Requested</h3>
                <p class="book-confirmed-text" data-book-confirmed-text></p>
                <div class="book-confirmed-actions">
                  <a href="#" target="_blank" rel="noopener noreferrer" class="btn-primary-solid" data-book-gcal>
                    <ion-icon name="calendar-outline" aria-hidden="true"></ion-icon>
                    <span>Add to Google Calendar</span>
                  </a>
                  <button type="button" class="btn-outline" data-book-again>Book Another Slot</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>`;
  }

  function hydrateBook(root) {
    const monthLabelEl = root.querySelector('[data-book-month-label]');
    const daysEl = root.querySelector('[data-book-days]');
    const slotsEl = root.querySelector('[data-book-slots]');
    const prevBtn = root.querySelector('[data-book-prev]');
    const nextBtn = root.querySelector('[data-book-next]');
    const tzEl = root.querySelector('[data-book-tz]');
    const selDateEl = root.querySelector('[data-book-selected-date]');
    const selTimeEl = root.querySelector('[data-book-selected-time]');
    const form = root.querySelector('[data-book-form]');
    const statusEl = root.querySelector('[data-book-status]');
    const confirmedEl = root.querySelector('[data-book-confirmed]');
    const confirmedTextEl = root.querySelector('[data-book-confirmed-text]');
    const gcalLink = root.querySelector('[data-book-gcal]');
    const againBtn = root.querySelector('[data-book-again]');
    if (!daysEl || !slotsEl || !form) return;

    const DEFAULT_SLOTS = [
      '10:00 AM', '11:00 AM', '12:00 PM',
      '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM', '6:00 PM'
    ];

    const parseSlot = (raw) => {
      const label = String(raw || '').trim();
      const m = label.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
      if (!m) return { label, hour: 10, min: 0 };
      let hour = Number(m[1]) % 12;
      if (m[3].toUpperCase() === 'PM') hour += 12;
      return { label, hour, min: Number(m[2]) };
    };

    const normSlot = (raw) => String(raw || '').replace(/\s*IST\s*$/i, '').replace(/^0(?=\d:)/, '').trim().toLowerCase();

    const toIsoDate = (d) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };

    let avail = {
      workingDays: [1, 2, 3, 4, 5, 6],
      slots: DEFAULT_SLOTS.map(parseSlot),
      blockedDates: new Set(),
      bookedByDate: {},
      timezone: 'IST (UTC+05:30)'
    };

    const isDayAvailable = (d) => {
      if (d < today) return false;
      if (!avail.workingDays.includes(d.getDay())) return false;
      if (avail.blockedDates.has(toIsoDate(d))) return false;
      return true;
    };

    const getBookedSet = (d) => {
      const list = avail.bookedByDate[toIsoDate(d)] || [];
      return new Set(list.map(normSlot));
    };

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const findNextAvailableDay = (from) => {
      const d = new Date(from);
      for (let i = 0; i < 60; i += 1) {
        if (isDayAvailable(d)) return d;
        d.setDate(d.getDate() + 1);
      }
      return d;
    };

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const defaultDate = findNextAvailableDay(tomorrow);

    let viewYear = defaultDate.getFullYear();
    let viewMonth = defaultDate.getMonth();
    let selectedDate = new Date(defaultDate);
    let selectedSlot = avail.slots[1] || avail.slots[0];

    const pickFirstOpenSlot = () => {
      const booked = getBookedSet(selectedDate);
      const open = avail.slots.find((s) => !booked.has(normSlot(s.label)));
      if (open) selectedSlot = open;
    };

    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tzEl && tz && tz !== 'Asia/Kolkata') tzEl.textContent = `Your zone: ${tz}`;
    } catch {}

    const formatFullDate = (d) =>
      d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });

    const syncSummary = () => {
      if (selDateEl) selDateEl.textContent = formatFullDate(selectedDate);
      if (selTimeEl) selTimeEl.textContent = selectedSlot ? `${selectedSlot.label} IST` : 'No slot available';
    };

    const renderSlots = () => {
      const booked = getBookedSet(selectedDate);
      if (selectedSlot && booked.has(normSlot(selectedSlot.label))) {
        selectedSlot = avail.slots.find((s) => !booked.has(normSlot(s.label))) || null;
      }
      slotsEl.innerHTML = avail.slots.map((sl) => {
        const isBooked = booked.has(normSlot(sl.label));
        const active = !isBooked && selectedSlot && sl.label === selectedSlot.label;
        return `<button type="button" class="book-slot-btn${active ? ' active' : ''}" role="radio" aria-checked="${active}" data-slot-label="${sl.label}"${isBooked ? ' disabled aria-label="' + sl.label + ' (Booked)"' : ''}>${sl.label}${isBooked ? ' (Booked)' : ''}</button>`;
      }).join('');
      slotsEl.querySelectorAll('[data-slot-label]:not(:disabled)').forEach((btn) => {
        btn.addEventListener('click', () => {
          const found = avail.slots.find((s) => s.label === btn.dataset.slotLabel);
          if (!found) return;
          selectedSlot = found;
          renderSlots();
          syncSummary();
        });
      });
    };

    const isSameDay = (a, b) =>
      a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

    const renderCalendar = () => {
      const monthStart = new Date(viewYear, viewMonth, 1);
      if (monthLabelEl) {
        monthLabelEl.textContent = monthStart.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      }
      if (prevBtn) {
        const isCurrentOrPast = viewYear < today.getFullYear() || (viewYear === today.getFullYear() && viewMonth <= today.getMonth());
        prevBtn.disabled = isCurrentOrPast;
      }

      const firstDow = monthStart.getDay();
      const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
      const cells = [];

      for (let i = 0; i < firstDow; i += 1) {
        cells.push('<span class="book-day-empty" aria-hidden="true"></span>');
      }

      for (let day = 1; day <= totalDays; day += 1) {
        const d = new Date(viewYear, viewMonth, day);
        const available = isDayAvailable(d);
        const isDisabled = !available;
        const isToday = isSameDay(d, today);
        const isSelected = isSameDay(d, selectedDate);
        const cls = [
          'book-day-btn',
          isToday ? 'is-today' : '',
          isSelected ? 'is-selected' : '',
          !available && d >= today ? 'is-sunday' : ''
        ].filter(Boolean).join(' ');
        cells.push(
          `<button type="button" class="${cls}" data-day="${day}"${isDisabled ? ' disabled' : ''} aria-label="${formatFullDate(d)}${isDisabled ? ' (Unavailable)' : ''}" aria-pressed="${isSelected}">${day}</button>`
        );
      }

      daysEl.innerHTML = cells.join('');
      daysEl.querySelectorAll('[data-day]:not(:disabled)').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedDate = new Date(viewYear, viewMonth, Number(btn.dataset.day));
          pickFirstOpenSlot();
          renderCalendar();
          renderSlots();
          syncSummary();
        });
      });
    };

    const loadAvailability = async () => {
      try {
        const res = await fetch('/api/public/availability', { headers: { Accept: 'application/json' } });
        if (!res.ok) return;
        const json = await res.json();
        if (!json?.ok || !json.data) return;
        const d = json.data;
        if (Array.isArray(d.workingDays) && d.workingDays.length) avail.workingDays = d.workingDays.map(Number);
        if (Array.isArray(d.slots) && d.slots.length) avail.slots = d.slots.map(parseSlot);
        avail.blockedDates = new Set(Array.isArray(d.blockedDates) ? d.blockedDates : []);
        avail.bookedByDate = d.bookedByDate && typeof d.bookedByDate === 'object' ? d.bookedByDate : {};
        if (d.timezone) avail.timezone = d.timezone;
        if (!isDayAvailable(selectedDate)) {
          selectedDate = findNextAvailableDay(tomorrow);
          viewYear = selectedDate.getFullYear();
          viewMonth = selectedDate.getMonth();
        }
        pickFirstOpenSlot();
        renderCalendar();
        renderSlots();
        syncSummary();
      } catch {}
    };

    prevBtn?.addEventListener('click', () => {
      viewMonth -= 1;
      if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
      renderCalendar();
    });

    nextBtn?.addEventListener('click', () => {
      viewMonth += 1;
      if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
      renderCalendar();
    });

    // Phone auto-+ formatting (digits only, max 13)
    const phoneField = form.elements.phone;
    if (phoneField) {
      const phoneGroup = phoneField.closest('.phone-field-group');
      phoneField.addEventListener('input', () => {
        const digits = phoneField.value.replace(/\D/g, '').slice(0, 13);
        phoneField.value = digits ? `+${digits}` : '';
        phoneGroup?.classList.toggle('has-value', Boolean(digits));
      });
    }

    const setErr = (inp, msg) => {
      const el = inp?.closest('.field-group')?.querySelector('.field-error');
      if (el) el.textContent = msg || '';
    };

    const buildGoogleCalUrl = (d, slot, email, phone, desc) => {
      // IST is UTC+05:30
      const startUtc = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), slot.hour - 5, slot.min - 30));
      const endUtc = new Date(startUtc.getTime() + 30 * 60 * 1000);
      const fmt = (dt) => dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
      const params = new URLSearchParams({
        action: 'TEMPLATE',
        text: 'Free Consultation — Nitesh Yadav (w3share Dev Team)',
        dates: `${fmt(startUtc)}/${fmt(endUtc)}`,
        details: `Phone: ${phone}\nEmail: ${email}\n\nDiscussion:\n${desc}`
      });
      return `https://calendar.google.com/calendar/render?${params.toString()}`;
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (form.elements.botcheck?.checked) return;

      const phone = form.elements.phone.value.trim();
      const email = form.elements.email.value.trim();
      const description = form.elements.description.value.trim();

      let valid = true;
      const okPhone = /^\+[0-9]{6,13}$/.test(phone);
      setErr(form.elements.phone, okPhone ? '' : 'Enter a valid phone number with country code (e.g. +919876543210).');
      if (!okPhone) valid = false;

      const okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      setErr(form.elements.email, okEmail ? '' : 'Enter a valid email address.');
      if (!okEmail) valid = false;

      const okDesc = description.length >= 6;
      setErr(form.elements.description, okDesc ? '' : 'Please add a short description of your project or question.');
      if (!okDesc) valid = false;

      if (!selectedSlot) {
        statusEl.textContent = 'No time slots available for this date. Please pick another day.';
        return;
      }

      if (!valid) {
        statusEl.textContent = 'Please check the highlighted fields.';
        return;
      }

      const dateText = formatFullDate(selectedDate);
      const isoDate = toIsoDate(selectedDate);
      const timeText = `${selectedSlot.label} IST`;
      const cfg = data.profile?.web3forms || {
        endpoint: 'https://api.web3forms.com/submit',
        accessKey: 'c08c03d8-8a30-4a67-8826-162c4246c6d7',
        fromName: 'W3share Dev Team Portfolio'
      };

      const submitBtn = form.querySelector('button[type="submit"]');
      const origHtml = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span class="span">Booking...</span>';
      statusEl.textContent = 'Sending your consultation request...';

      try {
        const calendarUrl = buildGoogleCalUrl(selectedDate, selectedSlot, email, phone, description);
        const adminSaved = ui.submitToAdmin ? ui.submitToAdmin({
          source: 'consultation',
          name: email.split('@')[0],
          email,
          phone,
          preferredDate: dateText,
          preferredTime: timeText,
          timezone: avail.timezone || 'IST (UTC+05:30)',
          pageUrl: window.location.href,
          message: description,
          payload: { calendarUrl, isoDate }
        }) : Promise.resolve(false);
        const res = await fetch(cfg.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: cfg.accessKey,
            subject: `Free Consultation: ${dateText} at ${timeText}`,
            from_name: cfg.fromName || 'W3share Dev Team Portfolio',
            consultation_date: dateText,
            consultation_time: timeText,
            phone,
            email,
            message: description
          })
        });
        const json = await res.json().catch(() => ({}));
        await adminSaved;
        if (!res.ok || json.success === false) {
          throw new Error(json.message || 'Could not confirm booking.');
        }
        if (!avail.bookedByDate[isoDate]) avail.bookedByDate[isoDate] = [];
        avail.bookedByDate[isoDate].push(selectedSlot.label);
        form.hidden = true;
        if (confirmedEl) confirmedEl.hidden = false;
        if (confirmedTextEl) {
          confirmedTextEl.textContent = `Your request for ${dateText} at ${timeText} has been sent to Nitesh. I'll confirm via ${email} or ${phone}.`;
        }
        if (gcalLink) gcalLink.href = calendarUrl;
        ui.showToast('Consultation request sent!', 'checkmark-circle-outline');
      } catch (err) {
        statusEl.textContent = `Could not send booking: ${err.message || 'Network error'}. Please try again.`;
        ui.showToast('Booking failed. Please try again.', 'alert-circle-outline');
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = origHtml;
      }
    });

    againBtn?.addEventListener('click', () => {
      form.reset();
      form.querySelector('.phone-field-group')?.classList.remove('has-value');
      statusEl.textContent = '';
      if (confirmedEl) confirmedEl.hidden = true;
      form.hidden = false;
      pickFirstOpenSlot();
      renderSlots();
      syncSummary();
    });

    renderCalendar();
    renderSlots();
    syncSummary();
    loadAvailability();
  }

  window.PortfolioViews = {
    home: {
      title: 'Nitesh Yadav — Product Engineer | W3share Dev Team',
      description: 'Custom software, CRMs, and mobile apps for businesses and agencies, built by Product Engineer Nitesh Yadav and the W3share Dev Team.',
      render: renderHome,
      hydrate: hydrateHome
    },
    about: {
      title: 'About — W3share Dev Team',
      description: 'Meet the W3share Dev Team, the engineers and designers building web and mobile products for businesses and agencies.',
      render: renderAbout,
      hydrate: null
    },
    services: {
      title: 'Services — W3share Dev Team',
      description: 'Website development, mobile apps, custom software and AI, branding, and UX design from the W3share Dev Team.',
      render: renderServices,
      hydrate: null
    },
    serviceDetail: {
      title: (slug) => `${data.services.find((s) => s.slug === slug)?.title || 'Service'} — W3share Dev Team`,
      description: (slug) => data.services.find((s) => s.slug === slug)?.summary || data.seo.defaultDescription,
      render: renderServiceDetail,
      hydrate: null
    },
    projects: {
      title: 'Projects — Nitesh Yadav | W3share Dev Team',
      description: 'Case studies of web and mobile products built by Nitesh Yadav and the W3share Dev Team.',
      render: renderProjects,
      hydrate: hydrateProjects
    },
    reviews: {
      title: 'Client Reviews — Nitesh Yadav',
      description: 'What clients say about working with Nitesh Yadav and the W3share Dev Team.',
      render: renderReviews,
      hydrate: hydrateReviews
    },
    projectDetail: {
      title: (slug) => `${data.projects.find((p) => p.slug === slug)?.title || 'Project'} | Nitesh Yadav`,
      description: (slug) => data.projects.find((p) => p.slug === slug)?.summary || data.seo.defaultDescription,
      render: renderProjectDetail,
      hydrate: hydrateProjectDetail
    },
    cv: {
      title: 'Resume — Nitesh Yadav',
      description: 'Resume of Nitesh Yadav, a software developer with 4+ years of experience in backend, web, and AI automation.',
      render: renderCV,
      hydrate: hydrateCV
    },
    book: {
      title: 'Book a Free Consultation — Nitesh Yadav',
      description: 'Schedule a free 30-minute consultation call directly with Nitesh Yadav to discuss your website, app, or custom software project.',
      render: renderBook,
      hydrate: hydrateBook
    },
    quote: {
      title: 'Get a Quote — Nitesh Yadav',
      description: 'Get an instant estimate for your project and send the details to Nitesh Yadav.',
      render: renderQuote,
      hydrate: hydrateQuote
    },
    privacy: {
      title: 'Privacy Policy — Nitesh Yadav',
      description: 'How contact and quote submissions on this website are handled.',
      render: renderPrivacy,
      hydrate: null
    },
    terms: {
      title: 'Terms & Conditions — Nitesh Yadav',
      description: 'Terms for using this portfolio website.',
      render: renderTerms,
      hydrate: null
    },
    cookies: {
      title: 'Cookie Policy — Nitesh Yadav',
      description: 'How this website uses cookies and browser storage.',
      render: renderCookies,
      hydrate(root) {
        root.querySelector('[data-reset-cookies]')?.addEventListener('click', () => {
          try { localStorage.removeItem(ui.STORAGE_KEYS.cookieConsent); } catch {}
          ui.initCookieBanner(true);
        });
      }
    },
    disclaimer: {
      title: 'Disclaimer — Nitesh Yadav',
      description: 'Notes on pricing estimates and portfolio content.',
      render: renderDisclaimer,
      hydrate: null
    }
  };
})();
