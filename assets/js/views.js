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
      { value: '4+ Years', label: 'Development Experience' },
      { value: 'Full-Stack', label: '& Backend Engineering' },
      { value: 'Direct', label: 'Client Collaboration' },
      { value: 'Team-Backed', label: 'Project Delivery' }
    ];

    const solveItems = [
      {
        num: '01',
        title: 'Manual & Repetitive Work',
        problem: 'Your team spends too much time on spreadsheets, repetitive data entry, manual follow-ups and routine tasks.',
        solution: 'Custom workflows, automation, centralized systems and integrations.'
      },
      {
        num: '02',
        title: 'Disconnected Business Tools',
        problem: "Your business depends on multiple tools that don't communicate with each other.",
        solution: 'API integrations, centralized dashboards and connected business systems.'
      },
      {
        num: '03',
        title: 'Managing Customers & Leads',
        problem: 'Leads get lost, customer information is scattered and follow-ups are difficult to manage.',
        solution: 'Custom CRM, lead management, WhatsApp integrations and automated communication.'
      },
      {
        num: '04',
        title: 'Business Operations & Management',
        problem: 'Managing employees, inventory, orders, tasks and daily operations becomes complicated.',
        solution: 'Custom management platforms, role-based access and operational dashboards.'
      },
      {
        num: '05',
        title: 'Existing Software Limitations',
        problem: 'Your current software cannot support your requirements or forces you to adapt your processes around its limitations.',
        solution: 'Custom applications, system extensions, migrations and improved workflows.'
      },
      {
        num: '06',
        title: 'Ideas That Need Technical Execution',
        problem: 'You have a business idea or product concept but need someone who can figure out how to build it.',
        solution: 'Technical planning, architecture, MVP development and complete product engineering.'
      }
    ];

    const capabilityGroups = [
      {
        num: '01',
        title: 'Product & Application Engineering',
        items: ['Custom web applications', 'SaaS platforms', 'Multi-tenant systems', 'Admin dashboards', 'Customer-facing portals', 'MVP development']
      },
      {
        num: '02',
        title: 'Backend & API Engineering',
        items: ['REST APIs', 'Authentication and authorization', 'Database architecture', 'Business logic', 'Performance optimization', 'Third-party API integrations']
      },
      {
        num: '03',
        title: 'CRM & Business Systems',
        items: ['Lead management', 'Customer management', 'WhatsApp Business API', 'Employee management', 'Workflow management', 'Reporting systems']
      },
      {
        num: '04',
        title: 'AI & Automation',
        items: ['AI API integrations', 'RAG applications', 'OCR and document processing', 'Data extraction', 'Workflow automation', 'Web scraping']
      },
      {
        num: '05',
        title: 'Payments & Integrations',
        items: ['Payment gateway integrations', 'Stripe', 'Google APIs', 'Meta APIs', 'WhatsApp integrations', 'External service integrations']
      },
      {
        num: '06',
        title: 'Infrastructure & Deployment',
        items: ['VPS and cloud infrastructure', 'AWS', 'Nginx', 'Production deployment', 'CI/CD', 'Server configuration and troubleshooting']
      }
    ];

    const techStack = [
      { group: 'Frontend', items: ['JavaScript', 'TypeScript', 'React', 'Next.js'] },
      { group: 'Backend', items: ['Node.js', 'Express.js', 'NestJS', 'Python', 'FastAPI', 'Django'] },
      { group: 'Database', items: ['MySQL', 'PostgreSQL', 'NoSQL', 'Prisma ORM'] },
      { group: 'Infrastructure', items: ['AWS', 'Docker', 'Linux', 'Git', 'CI/CD'] }
    ];

    const processSteps = [
      {
        num: '01',
        title: 'Understand',
        paragraphs: [
          'We start with your business, requirements, existing processes and the actual problem.',
          'The objective is to understand what needs to change before deciding what needs to be built.'
        ]
      },
      {
        num: '02',
        title: 'Think & Plan',
        paragraphs: [
          'I evaluate possible solutions, identify technical requirements and plan the architecture, integrations and implementation approach.',
          'The focus is finding the right solution, not making things unnecessarily complicated.'
        ]
      },
      {
        num: '03',
        title: 'Build',
        paragraphs: [
          'Development begins with clear priorities and practical milestones.',
          'I handle the technical execution and involve supporting team members where the project requires additional expertise.'
        ]
      },
      {
        num: '04',
        title: 'Test & Refine',
        paragraphs: [
          'We validate functionality, review feedback, resolve issues and refine the product.',
          'The objective is to deliver something reliable and genuinely useful.'
        ]
      },
      {
        num: '05',
        title: 'Deploy & Support',
        paragraphs: [
          'The solution is deployed into its intended environment.',
          'I assist with production setup, technical handover and ongoing improvements or support as agreed.'
        ]
      }
    ];

    const differentiators = [
      {
        num: '01',
        title: 'Direct Communication',
        lines: [
          'Discuss your requirements directly with the developer responsible for understanding and engineering the solution.',
          'No unnecessary communication layers.'
        ]
      },
      {
        num: '02',
        title: 'Technical Ownership',
        lines: [
          'I stay involved from the initial discussion through architecture, development and deployment.',
          'You have a clear technical point of contact.'
        ]
      },
      {
        num: '03',
        title: 'Team-Backed Delivery',
        lines: [
          'You get direct collaboration with me, backed by additional development resources when the project needs them.',
          'The team can scale around project requirements.'
        ]
      },
      {
        num: '04',
        title: 'Business-First Decisions',
        lines: [
          "I don't push unnecessary technologies or complicated systems.",
          'Recommendations are based on your actual requirements, budget and long-term needs.'
        ]
      },
      {
        num: '05',
        title: 'Practical Execution',
        lines: [
          'The focus stays on solving the problem and delivering working software.',
          'Clear communication, sensible planning and practical implementation.'
        ]
      }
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
            <h2 class="title ptab-heading">More than a developer. A technology partner.</h2>
          </header>

          <div class="ptab-prose-grid">
            <div class="ptab-prose-col">
              <p>I'm Nitesh, an independent Full-Stack Product Engineer working at the intersection of business requirements and technology.</p>
              <p>I work directly with businesses to understand their challenges, identify the right technical approach and turn ideas into working software.</p>
              <p>My work spans custom business applications, SaaS platforms, CRM systems, backend engineering, integrations and automation.</p>
            </div>
            <div class="ptab-prose-col">
              <p>I believe good technology starts with understanding the problem &mdash; not immediately choosing a framework or writing code.</p>
              <p>With a supporting development team behind me, I can take ownership of projects while bringing in the right expertise when the requirements demand it.</p>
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
                <img src="./assets/images/workspace-studio.jpg" width="1280" height="960" loading="lazy" decoding="async" alt="Nitesh Yadav and w3share Dev Team workspace studio in Chandigarh, Punjab, India" class="ptab-workspace-img">
              </div>
              <figcaption class="ptab-workspace-caption">Workspace &middot; Chandigarh, Punjab, India</figcaption>
            </figure>
          </div>
        </div>

        <!-- TAB 02: WHAT I SOLVE -->
        <div id="ptab-panel-solve" class="tab-content ptab-panel" data-tab-content="solve" role="tabpanel" aria-labelledby="ptab-btn-solve" tabindex="0" hidden>
          <header class="ptab-head">
            <p class="ptab-eyebrow">02 &middot; What I Solve</p>
            <h2 class="title ptab-heading">Business problems don't always need off-the-shelf solutions.</h2>
            <p class="ptab-lead">Every business operates differently. I help identify where technology can make things simpler, connect disconnected processes and build solutions around the way your business actually works.</p>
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
            <p class="ptab-closing">Not sure what technology you need? That's part of what I help figure out.</p>
            <a href="#/quote" class="btn-outline btn-sm"><span>Discuss Your Challenge</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
          </div>
        </div>

        <!-- TAB 03: TECHNICAL EXPERTISE -->
        <div id="ptab-panel-expertise" class="tab-content ptab-panel" data-tab-content="expertise" role="tabpanel" aria-labelledby="ptab-btn-expertise" tabindex="0" hidden>
          <header class="ptab-head">
            <p class="ptab-eyebrow">03 &middot; Technical Expertise</p>
            <h2 class="title ptab-heading">Choosing the right technology is part of solving the problem.</h2>
            <p class="ptab-lead">From architecture and backend engineering to integrations and deployment, I work across the technical layers needed to bring digital products and business systems to life.</p>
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
            <h2 class="title ptab-heading">From a business challenge to a working solution.</h2>
            <p class="ptab-lead">I keep the process straightforward. You explain what needs to improve, I help figure out the right approach, and we work towards getting it built.</p>
          </header>

          <ol class="ptab-timeline">
            ${processSteps.map((step) => `
              <li class="ptab-step">
                <div class="ptab-step-marker" aria-hidden="true"><span>${step.num}</span></div>
                <div class="ptab-step-body">
                  <h3 class="title ptab-step-title">${u.escapeHtml(step.title)}</h3>
                  ${step.paragraphs.map((p) => `<p class="ptab-step-text">${u.escapeHtml(p)}</p>`).join('')}
                </div>
              </li>`).join('')}
          </ol>

          <div class="ptab-foot-bar">
            <p class="ptab-closing">You stay connected to the person responsible for the technical direction throughout the process.</p>
          </div>
        </div>

        <!-- TAB 05: WHY WORK WITH ME -->
        <div id="ptab-panel-why" class="tab-content ptab-panel" data-tab-content="why" role="tabpanel" aria-labelledby="ptab-btn-why" tabindex="0" hidden>
          <header class="ptab-head">
            <p class="ptab-eyebrow">05 &middot; Why Work With Me</p>
            <h2 class="title ptab-heading">Direct collaboration. Team-backed execution.</h2>
            <p class="ptab-lead">You don't need to navigate multiple layers of communication to get your technology built. Work directly with the person who understands your requirements, makes technical decisions and takes responsibility for delivery.</p>
          </header>

          <div class="ptab-why-grid">
            ${differentiators.map((d) => `
              <article class="ptab-why-card">
                <span class="ptab-num">${d.num}</span>
                <h3 class="title ptab-card-title">${u.escapeHtml(d.title)}</h3>
                ${d.lines.map((ln) => `<p class="ptab-why-text">${u.escapeHtml(ln)}</p>`).join('')}
              </article>`).join('')}
          </div>

          <blockquote class="ptab-quote ptab-quote-strong">
            <p class="ptab-quote-text title">&ldquo;Think of me as your direct technology partner &mdash; someone who understands the problem, figures out the solution and brings together the right people to build it.&rdquo;</p>
          </blockquote>

          <div class="ptab-cta-bar">
            <div>
              <p class="ptab-eyebrow" style="margin-bottom:6px;">Next Step</p>
              <h3 class="title ptab-cta-title">Have a business challenge or product idea?</h3>
            </div>
            <div class="ptab-cta-actions">
              <a href="#/quote" class="btn-primary-solid"><span>Let's Discuss Your Project</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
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

    const teamHtml = (data.team || []).map((m) => `
      <article class="team-card${m.featured ? ' is-lead' : ''}">
        <figure class="team-avatar img-holder" style="--width: 4; --height: 5;">
          <img src="${u.escapeHtml(m.image)}" loading="lazy" decoding="async" alt="${u.escapeHtml(m.name)}" class="img-cover" style="object-position: ${u.escapeHtml(m.imagePos || 'center top')};">
        </figure>
        <div class="team-body">
          <p class="team-role">${u.escapeHtml(m.role)}</p>
          <h3 class="title h5 team-name">${u.escapeHtml(m.name)}</h3>
          <p class="team-bio">${u.escapeHtml(m.bio)}</p>
          <div class="team-skills">
            ${(m.skills || []).map((sk) => `<span class="tag-pill">${u.escapeHtml(sk)}</span>`).join('')}
          </div>
          <div class="team-socials">
            ${(m.socials || []).map((s) => `
              <a href="${u.escapeHtml(s.url)}" ${s.url.startsWith('mailto:') ? '' : 'target="_blank" rel="noopener noreferrer"'} class="team-social-link" aria-label="${u.escapeHtml(m.name)} on ${u.escapeHtml(s.label)}" title="${u.escapeHtml(s.label)}">
                <ion-icon name="${u.escapeHtml(s.icon)}" aria-hidden="true"></ion-icon>
              </a>`).join('')}
          </div>
        </div>
      </article>`).join('');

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
              <span class="badge hero-eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>Product Engineer &middot; Direct &amp; Agencies</span>
              <h1 class="h1 title hero-display-title">Have a problem? <span class="hero-accent-phrase" data-hero-typewriter="Let's figure out how to solve it.">Let's figure out how to solve it.</span></h1>
              <p class="hero-subline">With the right technology, and a thoughtful approach.</p>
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
                <p class="hero-text">I help businesses turn technical challenges and ideas into practical software solutions — from custom applications and business systems to integrations and automation.</p>
              </div>
              <ul class="hero-proof-list" aria-label="Key highlights">
                <li><strong>4+ Yrs</strong><span>Product &amp; Backend Engineering</span></li>
                <li><strong>End-to-End</strong><span>Architecture → Deployment</span></li>
                <li><strong>Direct &amp; B2B</strong><span>Businesses &amp; Agency Partners</span></li>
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

        <section class="section cta" aria-label="work with me">
          <div class="container">
            <h2 class="title h2 section-title text-center">Let's Work Together On Your Next Project!</h2>
            <a href="#/quote" class="btn btn:hover"><span class="span">Hire Me Now</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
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
                  <button type="button" class="btn-outline btn-sm" data-add-review><ion-icon name="create-outline" aria-hidden="true"></ion-icon><span>Leave a Review</span></button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section class="section team" aria-label="people behind the tech" id="team">
          <div class="container">
            <div class="section-head">
              <div>
                <p class="section-subtitle">w3share Dev Team</p>
                <h2 class="title h2">People Behind The Tech</h2>
              </div>
              <p class="team-intro">Engineers, designers, and problem-solvers shipping reliable digital products together.</p>
            </div>
            <div class="team-grid">${teamHtml}</div>
          </div>
        </section>

        <section class="section contact" aria-label="contact me" id="contact">
          <div class="container">
            <h2 class="title h2 section-title">Get In Touch</h2>
            <div class="contact-content">
              <form action="https://api.web3forms.com/submit" method="post" class="contact-form" data-contact-form novalidate>
                <input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" style="display:none;" aria-hidden="true">
                <div class="field-group"><input type="text" name="name" placeholder="Full name" autocomplete="name" required class="input-field"><span class="field-error"></span></div>
                <div class="field-group"><input type="email" name="email_address" placeholder="Email address" autocomplete="email" required class="input-field"><span class="field-error"></span></div>
                <div class="field-group phone-field-group"><input type="tel" name="phone" placeholder="Phone (optional, e.g. +916239049899)" inputmode="numeric" maxlength="14" pattern="\+[0-9]{1,13}" autocomplete="tel" class="input-field"><span class="field-hint">Please don't forget to add your country code (e.g. +91).</span><span class="field-error"></span></div>
                <div class="field-group"><textarea name="message" placeholder="Enter message" required class="input-field"></textarea><span class="field-error"></span></div>
                <button type="submit" class="btn btn:hover"><span class="span">Send Message</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></button>
                <div class="form-status" data-form-status role="status" aria-live="polite"></div>
              </form>

              <div class="map-wrapper">
                <iframe src="https://maps.google.com/maps?q=Chandigarh,+Punjab,+India&t=&z=11&ie=UTF8&iwloc=&output=embed" width="600" height="400" style="border:0;" allowfullscreen="" loading="lazy" title="Location: Chandigarh, Punjab, India" referrerpolicy="no-referrer-when-downgrade" class="map"></iframe>
                <div class="map-fallback-note">
                  <span>${u.escapeHtml(data.profile.location)}</span>
                  <a href="https://maps.google.com/?q=Chandigarh,+Punjab,+India" target="_blank" rel="noopener noreferrer">Open in Maps ↗</a>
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
                  <div><a href="https://maps.google.com/?q=Chandigarh,+Punjab,+India" target="_blank" rel="noopener noreferrer" class="title h6"><address>${u.escapeHtml(data.profile.location)}</address></a></div>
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
      const getReviews = () => [...data.testimonials, ...u.getStored(ui.STORAGE_KEYS.reviews, [])];
      let idx = 0;
      let autoTimer = null;
      let isHovered = false;
      let isExpanded = false;

      const restart = () => {
        clearInterval(autoTimer);
        if (!isHovered && !isExpanded && getReviews().length > 1) autoTimer = setInterval(() => show(idx + 1), 1900);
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
          avatarEl.src = r.avatar || './assets/images/client-amit-mehta.jpg';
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

      testi.querySelector('[data-add-review]')?.addEventListener('click', () => {
        ui.openModal({
          eyebrow: 'Client Feedback',
          title: 'Leave a Testimonial',
          bodyHtml: `
            <form class="contact-form" data-review-form novalidate>
              <div class="field-group"><input type="text" name="name" placeholder="Your name" required class="input-field"></div>
              <div class="field-group"><input type="text" name="role" placeholder="Role & company" required class="input-field"></div>
              <div class="field-group"><select name="rating" class="input-field" style="background:var(--bg-smoky-black);"><option value="5">5 Stars — Outstanding</option><option value="4">4 Stars — Great</option><option value="3">3 Stars — Good</option></select></div>
              <div class="field-group"><textarea name="quote" placeholder="Share your experience..." required class="input-field" style="min-height:110px;"></textarea></div>
              <button type="submit" class="btn btn:hover"><span class="span">Publish Review</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></button>
            </form>`,
          onMount(body) {
            body.querySelector('[data-review-form]').addEventListener('submit', (e) => {
              e.preventDefault();
              const fd = new FormData(e.target);
              const name = String(fd.get('name') || '').trim();
              const role = String(fd.get('role') || '').trim();
              const quote = String(fd.get('quote') || '').trim();
              if (!name || !role || !quote) return ui.showToast('Please fill out all fields.', 'alert-circle-outline');
              const existing = u.getStored(ui.STORAGE_KEYS.reviews, []);
              existing.push({ id: `user-rev-${Date.now()}`, name, role, quote, rating: Number(fd.get('rating') || 5), avatar: './assets/images/client.png' });
              u.setStored(ui.STORAGE_KEYS.reviews, existing);
              ui.closeModal();
              show(getReviews().length - 1);
              ui.showToast('Review added! (Saved locally)');
            });
          }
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

          form.reset();
          statusEl.className = 'form-status show success';
          statusEl.textContent = emailed
            ? 'Thanks! Your message has been sent directly to my email inbox. I will get back to you within 24 hours.'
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
     ABOUT US PAGE  (#/about) — Vision, Story & Agency vs Collective
  ========================================================= */
  function renderAbout() {
    const teamCards = (data.team || []).map((m) => `
      <article class="team-card${m.featured ? ' is-lead' : ''}">
        <figure class="team-avatar img-holder" style="--width: 4; --height: 5;">
          <img src="${u.escapeHtml(m.image)}" loading="lazy" decoding="async" alt="${u.escapeHtml(m.name)}" class="img-cover" style="object-position: ${u.escapeHtml(m.imagePos || 'center top')};">
        </figure>
        <div class="team-body">
          <p class="team-role">${u.escapeHtml(m.role)}</p>
          <h3 class="title h5 team-name">${u.escapeHtml(m.name)}</h3>
          <p class="team-bio">${u.escapeHtml(m.bio)}</p>
          <div class="team-skills">
            ${(m.skills || []).map((sk) => `<span class="tag-pill">${u.escapeHtml(sk)}</span>`).join('')}
          </div>
          <div class="team-socials">
            ${(m.socials || []).map((s) => `
              <a href="${u.escapeHtml(s.url)}" ${s.url.startsWith('mailto:') ? '' : 'target="_blank" rel="noopener noreferrer"'} class="team-social-link" aria-label="${u.escapeHtml(m.name)} on ${u.escapeHtml(s.label)}" title="${u.escapeHtml(s.label)}">
                <ion-icon name="${u.escapeHtml(s.icon)}" aria-hidden="true"></ion-icon>
              </a>`).join('')}
          </div>
        </div>
      </article>`).join('');

    return `
      <section class="page-hero">
        <div class="container">
          <p class="breadcrumb"><a href="#/">Home</a> / About Us</p>
          <span class="badge" style="margin-bottom:14px;">w3share Dev Team · Independent Collective</span>
          <h1 class="title">Specialists without the agency overhead.</h1>
          <p class="lead">We are a tight-knit group of independent specialists who excel in our respective fields—delivering sharper, faster, and more reliable digital products at nominal cost for <strong>direct businesses</strong>, while also partnering seamlessly with <strong>agencies</strong> needing dependable technical execution.</p>
          <div style="margin-top:32px;display:flex;flex-wrap:wrap;gap:14px;">
            <a href="#/quote" class="btn-primary-solid"><span>Start a Project</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
            <a href="#/projects" class="btn-outline">Explore Our Work</a>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="cards-grid-2" style="align-items:center;">
            <figure class="img-holder" style="--width: 1280; --height: 960;" data-tilt>
              <img src="./assets/images/workspace-studio.jpg" width="1280" height="960" decoding="async" alt="w3share Dev Team workspace studio in Chandigarh, Punjab, India" class="img-cover">
            </figure>
            <div>
              <span class="badge" style="margin-bottom:14px;">Our Story</span>
              <h2 class="title h3" style="margin-bottom:18px;">Built to fix what’s broken in traditional agencies.</h2>
              <p style="margin-bottom:16px;">Too often, businesses pay premium agency retainers only to get passed from a polished sales call down to overworked juniors—with layers of account managers slowing down feedback and inflating invoices.</p>
              <p>We started <strong>w3share Dev Team</strong> with a simpler promise: put clients in direct touch with the actual backend engineers, full-stack builders, UI/UX designers, and mobile specialists doing the work. No middlemen, no bloated office overhead—just honest engineering and measurable value.</p>
            </div>
          </div>

          <div class="stats-grid" style="margin-top:44px;">
            <div class="stat-box">
              <p class="metric">0</p>
              <p class="label">Middlemen or account layers</p>
            </div>
            <div class="stat-box">
              <p class="metric">100%</p>
              <p class="label">Direct access to your builders</p>
            </div>
            <div class="stat-box">
              <p class="metric">Nominal</p>
              <p class="label">Transparent, fair pricing</p>
            </div>
            <div class="stat-box">
              <p class="metric">End-to-End</p>
              <p class="label">From concept to live launch</p>
            </div>
          </div>
        </div>
      </section>

      <section class="section" style="border-top:1px solid var(--border-eerie-black);">
        <div class="container">
          <div class="section-head">
            <div>
              <p class="section-subtitle">Our Vision</p>
              <h2 class="title h2">Direct craft beats inflated layers.</h2>
            </div>
          </div>
          <div class="panel-card" style="padding:36px;">
            <p class="title h4" style="line-height:1.45;">&ldquo;To give startups, founders, and growing businesses access to senior, specialist-level product engineering—with complete transparency, genuine ownership, and pricing that reflects real work instead of agency margins.&rdquo;</p>
          </div>
        </div>
      </section>

      <section class="section" style="border-top:1px solid var(--border-eerie-black);">
        <div class="container">
          <div class="section-head">
            <div>
              <p class="section-subtitle">Why We Deliver More Value</p>
              <h2 class="title h2">Freelance Collective vs. Traditional Agency</h2>
            </div>
          </div>
          <div class="cards-grid-2">
            <article class="panel-card">
              <span class="badge" style="opacity:0.75;">Traditional Agency</span>
              <h3 class="title h4">Layers that cost time &amp; budget</h3>
              <ul class="check-list">
                <li><ion-icon name="close-circle-outline" aria-hidden="true"></ion-icon><span>High markups covering sales reps, offices, and retainers</span></li>
                <li><ion-icon name="close-circle-outline" aria-hidden="true"></ion-icon><span>Messages diluted through account managers and mediators</span></li>
                <li><ion-icon name="close-circle-outline" aria-hidden="true"></ion-icon><span>Senior pitch team hands work off to junior developers</span></li>
                <li><ion-icon name="close-circle-outline" aria-hidden="true"></ion-icon><span>Rigid timelines and slow change-request approvals</span></li>
              </ul>
            </article>
            <article class="panel-card featured">
              <span class="badge">w3share Dev Team</span>
              <h3 class="title h4">Lean, specialist-led execution</h3>
              <ul class="check-list">
                <li><ion-icon name="checkmark-circle-outline" aria-hidden="true"></ion-icon><span>Nominal, direct pricing—zero mediator commission</span></li>
                <li><ion-icon name="checkmark-circle-outline" aria-hidden="true"></ion-icon><span>Talk straight to the engineer or designer shipping your feature</span></li>
                <li><ion-icon name="checkmark-circle-outline" aria-hidden="true"></ion-icon><span>Every member is a proven specialist in their discipline</span></li>
                <li><ion-icon name="checkmark-circle-outline" aria-hidden="true"></ion-icon><span>Fast iteration, clear weekly demos, and full ownership</span></li>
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
              <h2 class="title h2">Principles We Stand By</h2>
            </div>
          </div>
          <div class="cards-grid-2">
            <div class="panel-card">
              <span class="badge">01</span>
              <h3 class="title h4">Direct Communication</h3>
              <p>Clear requirements, honest timelines, and rapid feedback loops directly with the people writing code and crafting screens.</p>
            </div>
            <div class="panel-card">
              <span class="badge">02</span>
              <h3 class="title h4">Specialists Only</h3>
              <p>Instead of one generalist stretching across every layer, each part of your build is handled by someone focused on doing it best.</p>
            </div>
            <div class="panel-card">
              <span class="badge">03</span>
              <h3 class="title h4">Zero Mediator Tax</h3>
              <p>Cutting out middlemen keeps costs nominal while letting us invest more effort into architecture, security, performance, and polish.</p>
            </div>
            <div class="panel-card">
              <span class="badge">04</span>
              <h3 class="title h4">Long-Term Ownership</h3>
              <p>We care about outcomes after launch—clean documentation, maintainable code, reliable deployment, and dependable support.</p>
            </div>
          </div>
        </div>
      </section>

      <section class="section" style="border-top:1px solid var(--border-eerie-black);">
        <div class="container">
          <div class="section-head">
            <div>
              <p class="section-subtitle">The Collective</p>
              <h2 class="title h2">Meet The Freelancers</h2>
            </div>
            <a href="#/cv" class="btn-outline btn-sm">View Lead CV</a>
          </div>
          <div class="team-grid">${teamCards}</div>
        </div>
      </section>

      <section class="section cta">
        <div class="container">
          <h2 class="title h2 section-title text-center">Ready to work directly with the builders?</h2>
          <a href="#/quote" class="btn btn:hover"><span class="span">Get A Quote</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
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
          <h1 class="title">Services built for ambitious products.</h1>
          <p class="lead">Every engagement pairs clear visual direction with resilient, measurable engineering—from early identity exploration through launch and ongoing support.</p>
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
          <a href="#/quote" class="btn btn:hover"><span class="span">Build a Custom Quote</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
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
            <div><p class="label">Starting Investment</p><p class="value">$${s.startingPrice.toLocaleString()}</p></div>
            <div><p class="label">Typical Timeline</p><p class="value">${u.escapeHtml(s.turnaround)}</p></div>
            <div><p class="label">Deliverables</p><p class="value">${s.deliverables.length} Key Items</p></div>
            <div><p class="label">Availability</p><p class="value">Q1 2027</p></div>
          </div>
          <div style="margin-top:32px;display:flex;flex-wrap:wrap;gap:14px;">
            <a href="#/quote?service=${encodeURIComponent(s.slug)}" class="btn-primary-solid"><span>Request ${u.escapeHtml(s.title)} Quote</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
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
              <h2 class="title h3" style="margin-bottom:18px;">Built for clarity, speed, and measurable impact.</h2>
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
          <div class="section-head"><div><p class="section-subtitle">Transparent Options</p><h2 class="title h2">Packages</h2></div></div>
          <div class="cards-grid-3">${s.packages.map((pkg) => `
            <div class="panel-card${pkg.featured ? ' featured' : ''}">
              <span class="badge">${pkg.featured ? 'Most Popular' : 'Option'}</span>
              <h3 class="title h4">${u.escapeHtml(pkg.name)}</h3>
              <p class="title h2" style="color:var(--text-white);">${u.escapeHtml(pkg.price)}</p>
              <p style="font-size:1.35rem;opacity:0.8;">Estimated timeline: ${u.escapeHtml(pkg.timeline)}</p>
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
          <p class="lead">Filter by industry or search by client, title, or technology stack to explore how each product was scoped, designed, and shipped.</p>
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
              <input type="search" placeholder="Search client, industry or tech..." aria-label="Search projects" data-archive-search>
            </div>
          </div>
          <p style="font-size:1.35rem;opacity:0.75;margin-bottom:28px;" data-archive-count></p>
          <div class="cards-grid-3" data-archive-grid></div>
        </div>
      </section>
      <section class="section cta">
        <div class="container">
          <h2 class="title h2 section-title text-center">Have a project in mind? Let's build it together.</h2>
          <a href="#/quote" class="btn btn:hover"><span class="span">Hire Me Now</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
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
                  <div class="case-hero-logo-wrap ${p.logoStyle === 'mark-light' ? 'is-mark-light' : p.logoStyle === 'wordmark-light' ? 'is-wordmark-light' : 'is-app-icon'}">
                    <img src="${u.escapeHtml(p.logo)}" alt="${u.escapeHtml(p.logoAlt || p.client + ' logo')}" class="case-hero-logo" decoding="async">
                  </div>
                  ${p.logoName ? `<p class="case-hero-logo-caption">${u.escapeHtml(p.logoName)}</p>` : ''}
                </div>`
              : ''}
          </div>
          <div class="meta-strip">
            <div><p class="label">Client</p><p class="value">${u.escapeHtml(p.client)}</p></div>
            <div><p class="label">Role</p><p class="value">${u.escapeHtml(p.role)}</p></div>
            <div><p class="label">Duration</p><p class="value">${u.escapeHtml(p.duration)}</p></div>
            <div><p class="label">Year</p><p class="value">${u.escapeHtml(p.year)}</p></div>
          </div>
        </div>
      </section>
      <section class="section">
        <div class="container">
          <figure class="case-hero-media" data-gallery-open="0" role="button" tabindex="0" aria-label="Open full-screen screenshot of ${u.escapeHtml(p.client)}">
            <img src="${u.escapeHtml(p.image)}" decoding="async" alt="${u.escapeHtml(p.title)}" class="case-hero-img">
          </figure>
          <p style="font-size:1.3rem;opacity:0.7;margin-top:12px;text-align:center;">Click any screenshot to open the full-screen gallery lightbox.</p>
        </div>
      </section>
      <section class="section" style="border-top:1px solid var(--border-eerie-black);">
        <div class="container">
          <div class="cards-grid-2">
            <div class="panel-card"><span class="badge">The Challenge</span><h2 class="title h4">What needed solving</h2><p>${u.escapeHtml(p.challenge)}</p></div>
            <div class="panel-card"><span class="badge">The Approach</span><h2 class="title h4">How we built it</h2><p>${u.escapeHtml(p.approach)}</p></div>
          </div>
          <div style="margin-top:40px;">
            <p class="section-subtitle" style="font-size:1.2rem;text-transform:uppercase;letter-spacing:2px;margin-bottom:14px;">Measured Outcomes</p>
            <div class="stats-grid">${p.results.map((r) => `<div class="stat-box"><p class="metric">${u.escapeHtml(r.metric)}</p><p class="label">${u.escapeHtml(r.label)}</p></div>`).join('')}</div>
          </div>
          <div style="margin-top:40px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:20px;">
            <div>
              <p style="font-size:1.2rem;text-transform:uppercase;letter-spacing:2px;margin-bottom:10px;opacity:0.7;">Stack &amp; Capabilities</p>
              <div class="tag-list">${p.stack.map((t) => `<span class="tag-pill">${u.escapeHtml(t)}</span>`).join('')}</div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:12px;">
              ${p.isPublicLive
                ? `<a href="${u.escapeHtml(p.liveUrl)}" target="_blank" rel="noopener noreferrer" class="btn-outline"><ion-icon name="open-outline" aria-hidden="true"></ion-icon><span>${u.escapeHtml(p.liveLabel || 'Visit Live Site')}</span></a>`
                : `<button type="button" class="btn-outline" data-demo-preview><ion-icon name="open-outline" aria-hidden="true"></ion-icon><span>Project Overview</span></button>`}
              ${p.secondaryLiveUrl
                ? `<a href="${u.escapeHtml(p.secondaryLiveUrl)}" target="_blank" rel="noopener noreferrer" class="btn-outline"><ion-icon name="logo-google-playstore" aria-hidden="true"></ion-icon><span>${u.escapeHtml(p.secondaryLiveLabel || 'View App')}</span></a>`
                : ''}
              <a href="#/quote" class="btn-primary-solid"><span>Start Similar Project</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
            </div>
          </div>

          ${Array.isArray(p.highlights) && p.highlights.length ? `
            <div style="margin-top:56px;padding-top:44px;border-top:1px solid var(--border-eerie-black);">
              <p class="section-subtitle" style="font-size:1.2rem;text-transform:uppercase;letter-spacing:2px;margin-bottom:8px;">Inside The Product</p>
              <h2 class="title h3" style="margin-bottom:26px;">Key Modules &amp; Product Architecture</h2>
              <div class="cards-grid-3">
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
          <div class="case-gallery-header">
            <h2 class="title h3">Project Gallery</h2>
            <span class="case-gallery-mode-pill" data-gallery-mode-label>${initialGalleryLayout === 'mobile' ? 'Mobile Views' : initialGalleryLayout === 'masonry' ? 'Mixed · Masonry' : 'Web Views'}</span>
          </div>
          <div class="case-gallery-grid" data-gallery-layout="${u.escapeHtml(initialGalleryLayout)}" data-case-gallery>${galleryItems.map((item, i) => `<figure class="case-gallery-item${item.type ? ' is-' + u.escapeHtml(item.type) : ''}" data-gallery-open="${i}"${item.type ? ` data-orientation="${item.type === 'mobile' ? 'portrait' : 'landscape'}"` : ''} role="button" tabindex="0" aria-label="Open screenshot ${i + 1} of ${u.escapeHtml(p.client)}"><img src="${u.escapeHtml(item.src)}" loading="lazy" decoding="async" alt="${u.escapeHtml(item.caption || `${p.title} screenshot ${i + 1}`)}" class="case-gallery-img"><span class="case-gallery-type-chip" aria-hidden="true">${item.type === 'mobile' ? 'Mobile' : item.type === 'web' ? 'Web' : ''}</span></figure>`).join('')}</div>
          <nav class="pager-nav" aria-label="Adjacent projects">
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
    root.querySelector('[data-demo-preview]')?.addEventListener('click', () => {
      ui.openModal({
        eyebrow: 'Project Overview',
        title: p.client,
        bodyHtml: `<p style="margin-bottom:18px;">Detailed architecture notes and walkthroughs for <strong>${u.escapeHtml(p.client)}</strong> are available on request due to client confidentiality.</p><figure class="img-holder" style="--width: 1000; --height: 560;"><img src="${u.escapeHtml(p.image)}" alt="${u.escapeHtml(p.title)}" class="img-cover"></figure><div style="margin-top:20px;display:flex;flex-wrap:wrap;gap:12px;"><a href="#/quote" class="btn-primary-solid" data-modal-close>Request Similar Build</a><button type="button" class="btn-outline" data-modal-close>Close Preview</button></div>`
      });
    });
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
            <a href="${u.escapeHtml(data.profile.cvPath)}" download="Nitesh-Yadav-CV.pdf" class="btn-primary-solid" data-download-cv><ion-icon name="cloud-download-outline" aria-hidden="true"></ion-icon><span>Download Real PDF CV</span></a>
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
              <a href="#/quote" class="btn-primary-solid"><span>Start a Project</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></a>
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
          <h1 class="title">Estimate your next project.</h1>
          <p class="lead">Select services, scope, and timeline below to get an instant estimate and send your request straight to my inbox.</p>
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
                <label class="choice-card"><input type="radio" name="scope" value="starter"><strong>Starter / MVP</strong><span>Focused core launch</span></label>
                <label class="choice-card selected"><input type="radio" name="scope" value="standard" checked><strong>Growth / Custom</strong><span>Design system + APIs</span></label>
                <label class="choice-card"><input type="radio" name="scope" value="enterprise"><strong>Full Suite</strong><span>Web + mobile + cloud</span></label>
              </div>
              <h2 class="title h4">3. Delivery pace</h2>
              <div class="choice-grid">
                <label class="choice-card selected"><input type="radio" name="speed" value="relaxed" checked><strong>Standard Pace</strong><span>Best value</span></label>
                <label class="choice-card"><input type="radio" name="speed" value="rush"><strong>Priority Rush</strong><span>+25% expedited</span></label>
              </div>
              <h2 class="title h4" style="margin-bottom:14px;">4. Your details</h2>
              <div class="field-group"><input type="text" name="name" placeholder="Full name" required class="input-field"></div>
              <div class="field-group"><input type="email" name="email" placeholder="Work email address" required class="input-field"></div>
              <div class="field-group"><textarea name="details" placeholder="Briefly describe your goals, pages, or target launch date..." class="input-field"></textarea></div>
              <button type="submit" class="btn-primary-solid"><span>Submit Quote Request</span><ion-icon name="arrow-forward" aria-hidden="true"></ion-icon></button>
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
              <p style="font-size:1.25rem;opacity:0.65;margin-top:20px;">Your inquiry is sent privately to my email inbox and is never displayed publicly on this website.</p>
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
    const scopeMap = { starter: { mult: 1.0, label: 'Starter / MVP' }, standard: { mult: 1.65, label: 'Growth / Custom' }, enterprise: { mult: 2.5, label: 'Full Suite' } };
    const speedMap = { relaxed: { mult: 1.0, label: 'Standard Pace' }, rush: { mult: 1.25, label: 'Priority Rush (+25%)' } };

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
        estBreakdown.textContent = 'Select at least one service to calculate an estimate.';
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
      if (!est.services.length) { statusEl.className = 'form-status show error'; statusEl.textContent = 'Please select at least one service above.'; return; }
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { statusEl.className = 'form-status show error'; statusEl.textContent = 'Please enter your name and a valid email address.'; return; }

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

        statusEl.className = 'form-status show success';
        statusEl.textContent = emailed
          ? `Quote request sent directly to my email inbox! Estimated range: $${est.total.toLocaleString()}–$${est.high.toLocaleString()}. I will reply within 24 hours.`
          : 'Email service is not configured yet. Please add your Web3Forms key in assets/js/data.js.';
        ui.showToast(emailed ? 'Quote request sent!' : 'Web3Forms key required.');
        form.elements.details.value = '';
      } catch (err) {
        statusEl.className = 'form-status show error';
        statusEl.textContent = `Could not send quote: ${err.message || 'Network error'}. Please try again.`;
        ui.showToast('Failed to send quote.', 'alert-circle-outline');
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
  const LEGAL_UPDATED = 'December 26, 2026';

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
          body: '<p>This website links to external platforms such as LinkedIn, GitHub, Behance, Dribbble, Facebook, and Google Maps. We do not control and are not responsible for the content, availability, or privacy practices of external sites.</p>'
        },
        {
          heading: 'Limitation of Liability',
          body: '<p>This portfolio is provided on an “as-is” and “as-available” basis without warranties of any kind. To the maximum extent permitted by law, Nitesh Yadav shall not be liable for any indirect, incidental, or consequential damages arising from your use of, or inability to use, this website.</p>'
        },
        {
          heading: 'Governing Law',
          body: '<p>These Terms &amp; Conditions are governed by and construed in accordance with the laws of <strong>India</strong>, with jurisdiction in the competent courts of <strong>Chandigarh, Punjab, India</strong>.</p>'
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
          heading: 'Portfolio Showcase & Demo Content',
          body: '<p>Certain template showcase cards, sample case-study metrics, interviews, awards, and testimonials serve illustrative presentation purposes alongside real experience and projects listed in the downloadable resume (<a href="#/cv" class="legal-link">View CV</a>).</p>'
        },
        {
          heading: 'No Professional Legal or Financial Advice',
          body: '<p>Content on this website is provided for general informational and portfolio purposes only and should not be construed as legal, financial, or tax advice.</p>'
        }
      ]
    });
  }

  /* =========================================================
     W3SHARE PRODUCT PAGE  (#/w3share)
  ========================================================= */
  function renderW3share() {
    const tickerItems = [
      { icon: 'flash-outline', label: 'Share files instantly' },
      { icon: 'document-text-outline', label: 'Send text & links' },
      { icon: 'laptop-outline', label: 'Works across devices' },
      { icon: 'link-outline', label: 'Quick share links' },
      { icon: 'lock-open-outline', label: 'No sign-up required' }
    ];

    return `
      <section class="w3s-page">
        <div class="w3s-hero-card">
          <div class="w3s-hero-inner">
            <div class="w3s-brand-pill">
              <span class="w3s-brand-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
                  <circle cx="12" cy="12" r="10" fill="currentColor"/>
                  <circle cx="12" cy="11.2" r="3.4" fill="#0a3abd"/>
                </svg>
              </span>
              <span class="w3s-brand-name">W3share</span>
            </div>

            <h1 class="title w3s-title">Share files &amp; text<br>without signing up</h1>
            <p class="w3s-subtitle">Send files, links, and text in seconds &mdash; no account, no login, and no app to install. Share from any device and let others open it instantly.</p>

            <div class="w3s-mode-switch" role="tablist" aria-label="W3share action mode">
              <button type="button" class="w3s-mode-btn" role="tab" aria-selected="false" data-w3s-mode="share">
                <ion-icon name="share-outline" aria-hidden="true"></ion-icon>
                <span>Share</span>
              </button>
              <button type="button" class="w3s-mode-btn active" role="tab" aria-selected="true" data-w3s-mode="subscribe">
                <ion-icon name="mail-outline" aria-hidden="true"></ion-icon>
                <span>Subscribe</span>
              </button>
            </div>

            <div class="w3s-panel active" data-w3s-panel="subscribe">
              <form class="w3s-input-bar" data-w3s-subscribe-form novalidate>
                <input type="email" name="email" required placeholder="Enter your email address to subscribe..." aria-label="Email address" class="w3s-input">
                <button type="submit" class="w3s-send-btn" aria-label="Subscribe for updates">
                  <ion-icon name="arrow-up-outline" aria-hidden="true"></ion-icon>
                </button>
              </form>
              <p class="w3s-hint">
                <ion-icon name="return-down-forward-outline" aria-hidden="true"></ion-icon>
                <span>Get updates straight to your inbox</span>
              </p>
              <p class="w3s-status" data-w3s-status aria-live="polite"></p>
            </div>

            <div class="w3s-panel" data-w3s-panel="share" hidden>
              <div class="w3s-share-box">
                <div class="w3s-share-copy">
                  <ion-icon name="cloud-upload-outline" aria-hidden="true"></ion-icon>
                  <span>Ready to share files, links, or text in seconds &mdash; no login needed.</span>
                </div>
                <a href="https://w3share.dev" target="_blank" rel="noopener noreferrer" class="w3s-share-cta">
                  <span>Open W3share</span>
                  <ion-icon name="arrow-forward" aria-hidden="true"></ion-icon>
                </a>
              </div>
              <p class="w3s-hint">
                <ion-icon name="link-outline" aria-hidden="true"></ion-icon>
                <span>One simple link across all your devices</span>
              </p>
            </div>
          </div>
        </div>

        <div class="w3s-strip">
          <p class="w3s-strip-lead">
            <span>One simple link</span>
            <span class="w3s-strip-pill">No login required</span>
            <span>to share across devices</span>
          </p>
          <div class="w3s-ticker" aria-label="W3share highlights">
            <div class="w3s-ticker-track">
              ${tickerItems.map((it) => `<span class="w3s-ticker-item"><ion-icon name="${it.icon}" aria-hidden="true"></ion-icon><span>${u.escapeHtml(it.label)}</span></span>`).join('')}
              ${tickerItems.map((it) => `<span class="w3s-ticker-item" aria-hidden="true"><ion-icon name="${it.icon}" aria-hidden="true"></ion-icon><span>${u.escapeHtml(it.label)}</span></span>`).join('')}
            </div>
          </div>
        </div>
      </section>`;
  }

  function hydrateW3share(root) {
    const modeBtns = Array.from(root.querySelectorAll('[data-w3s-mode]'));
    const panels = Array.from(root.querySelectorAll('[data-w3s-panel]'));
    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.w3sMode;
        modeBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        panels.forEach((p) => {
          const match = p.dataset.w3sPanel === mode;
          p.classList.toggle('active', match);
          p.hidden = !match;
        });
      });
    });

    const form = root.querySelector('[data-w3s-subscribe-form]');
    const statusEl = root.querySelector('[data-w3s-status]');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = form.email.value.trim();
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          if (statusEl) statusEl.textContent = 'Please enter a valid email address.';
          ui.showToast('Enter a valid email address.', 'alert-circle-outline');
          return;
        }
        const submitBtn = form.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        if (statusEl) statusEl.textContent = 'Subscribing...';
        try {
          const res = await fetch('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
              access_key: data.web3forms?.accessKey || 'c08c03d8-8a30-4a67-8826-162c4246c6d7',
              subject: 'New W3share Updates Subscriber',
              from_name: 'W3share Portfolio Page',
              email,
              message: `New W3share launch/updates subscriber: ${email}`
            })
          });
          const json = await res.json().catch(() => ({}));
          if (!res.ok || json.success === false) throw new Error(json.message || 'Could not subscribe.');
          form.reset();
          if (statusEl) statusEl.textContent = 'Subscribed! Updates will arrive in your inbox.';
          ui.showToast('Subscribed to W3share updates!', 'checkmark-circle-outline');
        } catch (err) {
          if (statusEl) statusEl.textContent = `Could not subscribe right now: ${err.message || 'Network error'}.`;
          ui.showToast('Subscription failed. Try again.', 'alert-circle-outline');
        } finally {
          submitBtn.disabled = false;
        }
      });
    }
  }

  window.PortfolioViews = {
    home: {
      title: 'Nitesh Yadav — Product Engineer | Business Tech Solutions, CRMs & AI | w3share Dev Team',
      description: 'Product Engineer helping businesses grow with custom CRM platforms, WhatsApp Business API automation, MCP & agentic AI workflows, and scalable web apps—delivered directly by w3share Dev Team.',
      render: renderHome,
      hydrate: hydrateHome
    },
    about: {
      title: 'About Us — w3share Dev Team | Direct Specialist Freelancers',
      description: 'Meet w3share Dev Team: a collective of specialist freelancers delivering agency-grade backend, AI, full stack, and design work directly with zero mediator cost.',
      render: renderAbout,
      hydrate: null
    },
    services: {
      title: 'Services — Full Stack, AI/MCP, Design & Mobile | w3share Dev Team',
      description: 'Explore custom backend engineering, WhatsApp Business API CRMs, MCP & OCR AI automation, UI/UX design, and Shopify/mobile integrations at nominal direct pricing.',
      render: renderServices,
      hydrate: null
    },
    serviceDetail: {
      title: (slug) => `${data.services.find((s) => s.slug === slug)?.title || 'Service'} — Nitesh Yadav | w3share Dev Team`,
      description: (slug) => data.services.find((s) => s.slug === slug)?.summary || data.seo.defaultDescription,
      render: renderServiceDetail,
      hydrate: null
    },
    projects: {
      title: 'Work & Case Studies — CRM, AI/MCP & SaaS | Nitesh Yadav',
      description: 'Browse real CRM, WhatsApp Business API, MCP integration, OCR card scanning, and SaaS platforms built by Nitesh Yadav and w3share Dev Team.',
      render: renderProjects,
      hydrate: hydrateProjects
    },
    projectDetail: {
      title: (slug) => `${data.projects.find((p) => p.slug === slug)?.title || 'Project'} — Case Study | Nitesh Yadav`,
      description: (slug) => data.projects.find((p) => p.slug === slug)?.summary || data.seo.defaultDescription,
      render: renderProjectDetail,
      hydrate: hydrateProjectDetail
    },
    cv: {
      title: 'Resume / CV — Nitesh Yadav | Full Stack & Backend Engineer',
      description: 'Download the official PDF resume of Nitesh Yadav: 4+ years experience in Node.js, Next.js, Python, PostgreSQL, AWS, WhatsApp CRMs, MCP & agentic AI.',
      render: renderCV,
      hydrate: hydrateCV
    },
    quote: {
      title: 'Get A Quote — Direct Freelance Estimate | w3share Dev Team',
      description: 'Calculate a transparent, nominal project estimate with zero agency markup and send your requirements privately to Nitesh Yadav and w3share Dev Team.',
      render: renderQuote,
      hydrate: hydrateQuote
    },
    privacy: {
      title: 'Privacy Policy — Nitesh Yadav | w3share Dev Team',
      description: 'Read how Nitesh Yadav and w3share Dev Team handle contact and quote inquiries privately via Web3Forms with zero public storage.',
      render: renderPrivacy,
      hydrate: null
    },
    terms: {
      title: 'Terms & Conditions — Nitesh Yadav | w3share Dev Team',
      description: 'Website usage terms, IP ownership, non-binding estimate terms, and governing law for w3share Dev Team.',
      render: renderTerms,
      hydrate: null
    },
    cookies: {
      title: 'Cookie & Storage Policy — Nitesh Yadav | w3share Dev Team',
      description: 'Clear breakdown of cookies and browser localStorage used on this lightweight portfolio website—no ad trackers.',
      render: renderCookies,
      hydrate(root) {
        root.querySelector('[data-reset-cookies]')?.addEventListener('click', () => {
          try { localStorage.removeItem(ui.STORAGE_KEYS.cookieConsent); } catch {}
          ui.initCookieBanner(true);
        });
      }
    },
    w3share: {
      title: 'W3share — Share Files & Text Without Signing Up | Nitesh Yadav',
      description: 'Send files, links, and text in seconds — no account, no login, and no app to install. Built by Nitesh Yadav and w3share Dev Team.',
      render: renderW3share,
      hydrate: hydrateW3share
    },
    disclaimer: {
      title: 'Disclaimer — Nitesh Yadav | w3share Dev Team',
      description: 'Important notes regarding project estimates, showcase content, and general informational use.',
      render: renderDisclaimer,
      hydrate: null
    }
  };
})();
