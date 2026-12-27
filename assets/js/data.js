'use strict';

/**
 * Centralized portfolio data — Nitesh Yadav & w3share Dev Team
 * Grounded in real resume experience, CRM platforms, AI/MCP automation, and direct freelance delivery.
 */

window.PORTFOLIO_DATA = {
  seo: {
    siteName: 'Nitesh Yadav · w3share Dev Team',
    siteUrl: 'https://w3share.dev',
    defaultTitle: 'Nitesh Yadav — Product Engineer | Business Tech Solutions, CRMs & AI | w3share Dev Team',
    defaultDescription: 'Product Engineer helping businesses grow with custom CRM platforms, WhatsApp Business API automation, MCP & agentic AI workflows, and scalable web apps—delivered directly by w3share Dev Team with zero agency overhead.',
    ogImage: './assets/images/hero-banner.jpg?v=3'
  },

  profile: {
    name: 'Nitesh Yadav',
    brand: 'w3share Dev Team',
    role: 'Product Engineer | Backend, AI & Business Automation',
    tagline: 'Get Your Product Identity From Me.',
    location: 'Chandigarh, Punjab, India',
    phonePrimary: '+91 62390 49899',
    phonePrimaryHref: 'tel:+916239049899',
    phoneSecondary: '',
    phoneSecondaryHref: '',
    emailPrimary: 'write.niteshyadav@gmail.com',
    emailSecondary: '',
    availability: 'Available for Q1 2027 projects',
    cvPath: './assets/Nitesh-Yadav-CV.pdf',
    web3forms: {
      endpoint: 'https://api.web3forms.com/submit',
      accessKey: 'c08c03d8-8a30-4a67-8826-162c4246c6d7',
      fromName: 'w3share Dev Team Portfolio'
    },
    socials: [
      { label: 'Ln.', name: 'LinkedIn', url: 'https://www.linkedin.com/in/nitesh-yadav-49859827b' },
      { label: 'Gh.', name: 'GitHub', url: 'https://github.com/' },
      { label: 'Be.', name: 'Behance', url: 'https://www.behance.net/' },
      { label: 'Dr.', name: 'Dribbble', url: 'https://dribbble.com/' }
    ]
  },

  services: [
    {
      slug: 'website-development',
      title: 'Website Development',
      shortTitle: 'Website<br>Development',
      icon: './assets/images/service-icon-web.png?v=4',
      heroImage: './assets/images/damicore-cover.jpg?v=1',
      summary: 'Fast, responsive business websites, SaaS web applications, landing pages, and conversion-focused front ends built for speed and maintainability.',
      description: 'From high-converting marketing sites to multi-user web applications, every build combines clean architecture, responsive layouts, strong technical SEO, and direct collaboration with the engineer shipping it.',
      startingPrice: 900,
      turnaround: '2–5 Weeks',
      deliverables: [
        'Responsive desktop, tablet & mobile web engineering',
        'SaaS dashboards, portals & interactive web apps',
        'Technical SEO, semantic markup & fast Core Web Vitals',
        'Form, payment, CRM & analytics integrations',
        'Production deployment, SSL, Nginx & handover'
      ],
      process: [
        { step: '01', title: 'Discovery & Structure', text: 'Clarify your business goals, target audience, page structure, and core actions.' },
        { step: '02', title: 'Architecture & UI', text: 'Plan responsive layouts, content hierarchy, and reusable components before building.' },
        { step: '03', title: 'Development', text: 'Build fast, accessible code with regular live previews and direct communication.' },
        { step: '04', title: 'Launch & Support', text: 'Deploy to production, verify performance across devices, and support post-launch refinements.' }
      ],
      packages: [
        { name: 'Business Website', price: '$900', timeline: '2–3 weeks', features: ['Multi-page responsive website', 'SEO metadata & fast load times', 'Contact / quote form with email delivery', 'Deployment & SSL setup'] },
        { name: 'Web App / SaaS Site', price: '$2,400', timeline: '4–6 weeks', featured: true, features: ['Custom React / Next.js / Node.js build', 'Auth, admin panel & database schema', 'API & payment integrations', 'Production deployment & QA'] },
        { name: 'Dedicated Partner', price: '$1,800/mo', timeline: 'Ongoing', features: ['Direct engineering sprint capacity', 'New features & performance tuning', 'Ongoing fixes & updates', 'Zero agency retainer markup'] }
      ],
      faqs: [
        { q: 'Will the website work smoothly on mobile and desktop?', a: 'Yes — every page is built responsive-first and tuned for clean readability, spacing, and fast loading on phones, tablets, and desktops.' },
        { q: 'Do you handle hosting and deployment?', a: 'Yes — we handle VPS/AWS setup, Nginx, SSL certificates, domain configuration, and clean production deploys.' }
      ],
      relatedProjects: ['damicore-freelance-os', 'leadserra-whatsapp-crm', 'drugventory-pharmacy-pms']
    },
    {
      slug: 'mobile-app-development',
      title: 'Mobile App Development',
      shortTitle: 'Mobile App<br>Development',
      icon: './assets/images/service-icon-mobile.png?v=4',
      heroImage: './assets/images/pookielove-cover.jpg?v=3',
      summary: 'Production Android and cross-platform mobile apps engineered for smooth daily use, real-time sync, privacy, and Google Play release.',
      description: 'From consumer relationship apps to field-agent business companions, we design and ship reliable mobile applications paired with clean backend APIs, push notifications, widgets, and offline-ready workflows.',
      startingPrice: 1400,
      turnaround: '4–8 Weeks',
      deliverables: [
        'Android & cross-platform mobile app development',
        'Authentication, WhatsApp invites & real-time sync',
        'Home-screen widgets, push notifications & haptics',
        'Secure REST API backend & privacy-first storage',
        'Google Play Store submission & release checklist'
      ],
      process: [
        { step: '01', title: 'Flow & Feature Scoping', text: 'Define core screens, state transitions, notifications, and offline behavior.' },
        { step: '02', title: 'Mobile UX & Prototype', text: 'Validate ergonomics, tap targets, and navigation directly on mobile viewports.' },
        { step: '03', title: 'App & API Build', text: 'Develop frontend screens alongside resilient backend APIs and data synchronization.' },
        { step: '04', title: 'QA & Store Launch', text: 'Test across devices, tune performance, and guide the app smoothly into production.' }
      ],
      packages: [
        { name: 'Companion App / MVP', price: '$1,400', timeline: '3–4 weeks', features: ['Focused mobile MVP workflow', 'Auth + REST API integration', 'Clean responsive UI', 'APK / testing build delivery'] },
        { name: 'Full Mobile Product', price: '$2,900', timeline: '5–8 weeks', featured: true, features: ['Complete Android / cross-platform app', 'Backend APIs, sync & push notifications', 'Privacy & performance hardening', 'Google Play release support'] },
        { name: 'App + Web Admin Suite', price: '$4,900', timeline: '6–10 weeks', features: ['Mobile app + web management panel', 'Role-based workflows & analytics', 'Custom integrations & payments', '30 days launch support'] }
      ],
      faqs: [
        { q: 'Have you shipped live apps on Google Play?', a: 'Yes — including consumer products like PookieLove and business field-agent apps like TIA Insure.' },
        { q: 'Can the app connect to an existing web panel?', a: 'Yes — we regularly build mobile companions on top of existing REST APIs or architect both web and mobile together.' }
      ],
      relatedProjects: ['pookielove-couple-app', 'tia-insure-platform']
    },
    {
      slug: 'custom-software-ai',
      title: 'Custom Software & AI',
      shortTitle: 'Custom Software<br>&amp; AI',
      icon: './assets/images/service-icon-ai.png?v=4',
      heroImage: './assets/images/leadserra-cover.jpg?v=1',
      summary: 'Tailored CRMs, internal business systems, backend APIs, WhatsApp automation, AI integrations, RAG workflows, and spreadsheet-to-software migrations.',
      description: 'When off-the-shelf software forces your team to work around its limitations, we engineer custom systems built strictly around your operations—combining robust backends, smart automation, and practical AI capabilities.',
      startingPrice: 1200,
      turnaround: '3–6 Weeks',
      deliverables: [
        'Custom CRMs, ERPs, POS & operations platforms',
        'Backend architecture, REST APIs & RBAC security',
        'WhatsApp Business API, webhooks & payment flows',
        'AI API integrations, RAG pipelines & OCR automation',
        'Database design, migration & AWS/Linux deployment'
      ],
      process: [
        { step: '01', title: 'Workflow Discovery', text: 'Analyze existing spreadsheets, bottlenecks, roles, and integration points.' },
        { step: '02', title: 'Architecture & Plan', text: 'Design clean relational schemas, APIs, and pragmatic automation boundaries.' },
        { step: '03', title: 'Iterative Delivery', text: 'Build in focused milestones with direct access to the engineer owning the system.' },
        { step: '04', title: 'Deploy & Support', text: 'Ship reliably to production with documentation, handover, and ongoing improvements.' }
      ],
      packages: [
        { name: 'Automation / API Sprint', price: '$950', timeline: '1–2 weeks', features: ['Focused API, OCR or AI workflow', 'Structured JSON & webhook sync', 'Validation & error handling', 'Clean technical documentation'] },
        { name: 'Custom Business System', price: '$2,600', timeline: '4–6 weeks', featured: true, features: ['Tailored CRM / operations web app', 'Multi-user RBAC & database model', 'WhatsApp / payment / AI integrations', 'Production deployment & QA'] },
        { name: 'Full Automation Suite', price: '$4,200', timeline: '6–8 weeks', features: ['Multi-module system + AI workflows', 'Custom reporting & analytics', 'Third-party API ecosystem sync', 'Ongoing optimization support'] }
      ],
      faqs: [
        { q: 'Can you replace our Excel-based workflows?', a: 'Yes — we frequently turn multi-sheet manual workflows (such as TIA Insure and custom CRMs) into clean, centralized web and mobile systems.' },
        { q: 'Do you only use AI where it genuinely fits?', a: 'Always. We apply deterministic software where accuracy matters and AI/OCR/RAG where it saves real manual effort.' }
      ],
      relatedProjects: ['tia-insure-platform', 'leadserra-whatsapp-crm', 'drugventory-pharmacy-pms']
    },
    {
      slug: 'brand-building',
      title: 'Brand Building',
      shortTitle: 'Brand<br>Building',
      icon: './assets/images/service-icon-brand.png?v=4',
      heroImage: './assets/images/damicore-cover.jpg?v=1',
      summary: 'Cohesive digital brand positioning, visual identities, typography systems, messaging clarity, and launch-ready assets that make businesses look credible.',
      description: 'Before a visitor reads your features, they judge how clear and trustworthy your brand feels. We align visual identity, product positioning, copy direction, and digital presentation into one consistent system.',
      startingPrice: 750,
      turnaround: '2–4 Weeks',
      deliverables: [
        'Logo direction, mark lockups & favicon kits',
        'Color palettes, typography & visual guidelines',
        'Positioning copy, value propositions & case-study stories',
        'Product showcase visuals & launch collateral',
        'Consistent brand rules across web, app & social'
      ],
      process: [
        { step: '01', title: 'Positioning Audit', text: 'Clarify what sets your business apart and who you need to convince.' },
        { step: '02', title: 'Visual Direction', text: 'Craft distinct typography, color systems, and logo/icon applications.' },
        { step: '03', title: 'Asset System', text: 'Produce web, app icon, social, and pitch-ready presentation assets.' },
        { step: '04', title: 'Brand Rollout', text: 'Apply the unified identity consistently across your site and product.' }
      ],
      packages: [
        { name: 'Identity Starter', price: '$750', timeline: '1–2 weeks', features: ['Primary logo & icon lockups', 'Color palette & font pairing', 'Favicon & social avatar kit', 'Light & dark usage sheet'] },
        { name: 'Complete Brand System', price: '$1,900', timeline: '3–4 weeks', featured: true, features: ['Full visual identity & guidelines', 'Website messaging & positioning', 'Product cover & launch visuals', 'Direct collaboration & revisions'] },
        { name: 'Brand + Website Launch', price: '$3,100', timeline: '4–6 weeks', features: ['End-to-end brand identity', 'Responsive marketing website', 'SEO foundation & analytics', 'Unified handoff package'] }
      ],
      faqs: [
        { q: 'Can you refresh an existing brand without starting over?', a: 'Yes — we often refine typography, color contrast, layouts, and messaging around your existing logo and audience.' },
        { q: 'Will I receive editable source files?', a: '100%. All final assets, SVGs, PNGs, and brand tokens are handed over cleanly.' }
      ],
      relatedProjects: ['damicore-freelance-os', 'pookielove-couple-app']
    },
    {
      slug: 'ux-interface-design',
      title: 'UX & Interface Design',
      shortTitle: 'UX &amp; Interface<br>Design',
      icon: './assets/images/service-icon-ux.png?v=4',
      heroImage: './assets/images/drugventory-cover.jpg?v=1',
      summary: 'Calm, intuitive interfaces, Figma prototypes, dashboard UX, and dark/light design systems engineered for real users and clean development handoff.',
      description: 'Complex software should still feel straightforward to use. We turn crowded operational workflows into crisp, accessible interfaces built with real responsiveness, visual hierarchy, and developer-ready components.',
      startingPrice: 750,
      turnaround: '2–4 Weeks',
      deliverables: [
        'User flows, wireframes & clickable Figma prototypes',
        'SaaS, CRM & operational dashboard UI design',
        'Accessible dark & light theme token systems',
        'Responsive desktop, tablet & mobile screen kits',
        'Developer-ready specs, states & component handoff'
      ],
      process: [
        { step: '01', title: 'UX Mapping', text: 'Simplify multi-step user journeys into clear, low-friction flows.' },
        { step: '02', title: 'Wireframes & Hierarchy', text: 'Prioritize what users need to see and act on first.' },
        { step: '03', title: 'Visual UI & Prototype', text: 'Craft sharp typography, spacing, dark/light contrast, and interactive states.' },
        { step: '04', title: 'Design-to-Dev Handoff', text: 'Deliver structured tokens and reusable components built for real CSS and code.' }
      ],
      packages: [
        { name: 'Landing Page UI', price: '$750', timeline: '1–2 weeks', features: ['Desktop + mobile high-fidelity UI', 'Clear conversion hierarchy', 'Clickable Figma preview', '2 focused revision rounds'] },
        { name: 'Product Design System', price: '$1,900', timeline: '3–4 weeks', featured: true, features: ['Up to 20 responsive app screens', 'Reusable component library', 'Dark & light mode tokens', 'Direct engineering alignment'] },
        { name: 'UX Audit & Redesign', price: '$1,400', timeline: '2–3 weeks', features: ['Workflow & usability review', 'Redesigned critical screens', 'Accessibility & contrast fixes', 'Implementation-ready specs'] }
      ],
      faqs: [
        { q: 'Will the designs translate cleanly into real code?', a: 'Yes — our UI/UX process works directly alongside engineering so grids, breakpoints, typography, and edge states are realistic from day one.' },
        { q: 'Do you design both dark and light interfaces?', a: 'Yes — we regularly ship cohesive dark-first operational tools (like Drugventory) and balanced dual-theme products.' }
      ],
      relatedProjects: ['drugventory-pharmacy-pms', 'damicore-freelance-os', 'pookielove-couple-app']
    }
  ],

  projects: [
    {
      slug: 'damicore-freelance-os',
      title: 'Damicore — Business Operations Platform for Freelancers',
      category: 'SaaS',
      industry: 'FinTech',
      subtitle: 'SaaS Product, Financial Operations & CRM',
      year: '2026',
      client: 'Damicore (Amit Mehta, Founder)',
      role: 'Product Engineering Partner · w3share Dev Team',
      duration: 'Public Beta · Live',
      isPublicLive: true,
      galleryLayout: 'web',
      logo: './assets/images/logo-damicore.svg',
      logoAlt: 'Damicore logo',
      logoName: 'Damicore',
      logoStyle: 'mark-light',
      image: './assets/images/damicore-cover.jpg?v=1',
      gallery: [
        './assets/images/damicore-dashboard.jpg',
        './assets/images/damicore-clients.jpg',
        './assets/images/damicore-projects.jpg',
        './assets/images/damicore-invoices.jpg',
        './assets/images/damicore-expenses.jpg'
      ],
      summary: 'A unified SaaS platform built for independent consultants, freelancers, and boutique studios to run client acquisition, project execution, GST-compliant invoicing, expense accounting, and financial reporting inside one connected system.',
      challenge: 'Most independent practitioners manage core business operations across disconnected tools—CRM sheets for leads, task boards for delivery, separate billing software for invoices, and manual records for taxes. As client volume grows, this fragmentation creates blind spots around overdue receivables, unpaid work, follow-up accountability, and true net profitability. Enterprise suites solve the integration gap, yet introduce heavy setup cost, per-seat bloat, and opaque ownership of private financial records.',
      approach: 'In close partnership with Founder Amit Mehta, we structured Damicore around the real lifecycle of a service business: Lead → Client → Project → Invoice → Cash Collected → Tax-Ready Expense Record. Rather than bolting features together as isolated screens, every entity shares one relational model so revenue totals, outstanding balances, project budgets, and follow-up queues stay reconciled automatically. We prioritized strict financial clarity, GST and UPI readiness for Indian businesses, clean client collaboration, and unconditional data portability.',
      highlights: [
        { title: 'Revenue & Operations Overview', text: 'Real-time reconciliation of collected revenue, billed totals, overdue invoices, and due tasks—segmented by reporting period, client, and active engagement.' },
        { title: 'Lead Pipeline & Client Accounts', text: 'Structured directory linking prospects, active contracts, deal value estimates, communication context, and scheduled follow-ups so revenue opportunities never slip.' },
        { title: 'Project Delivery & Task Control', text: 'Scope-to-delivery workspace organizing active engagements, review stages, planned work, allocated budgets, target deadlines, and milestone tasks.' },
        { title: 'GST-Compliant Invoicing & Payments', text: 'End-to-end billing workflow featuring sequential invoice numbering, PDF generation, partial-payment balance tracking, overdue monitoring, and UPI payment integration.' },
        { title: 'Expense Ledger & Tax Tracking', text: 'Centralized record of software, infrastructure, contractor, equipment, and compliance expenses with category attribution, deductible tagging, and net cash surplus visibility.' },
        { title: 'Client Portal & Data Ownership', text: 'Dedicated client-facing space for deliverables and updates, launched in free Public Beta with zero data monetization and full JSON/CSV export rights.' }
      ],
      results: [
        { metric: 'Unified', label: 'Lead-to-cash operational data model' },
        { metric: 'GST + UPI', label: 'Built for real Indian billing compliance' },
        { metric: '100%', label: 'Customer data ownership & exportability' }
      ],
      stack: ['Full Stack SaaS', 'Relational Data Modeling', 'GST Invoicing & PDF', 'UPI Payments', 'Financial Reporting', 'Client Portal'],
      liveUrl: 'https://damicore.com/',
      liveLabel: 'Visit damicore.com'
    },
    {
      slug: 'pookielove-couple-app',
      title: 'PookieLove — Private Couple App, Games & Shared Memories',
      category: 'Mobile',
      industry: 'Lifestyle',
      subtitle: 'Consumer Mobile App, Privacy-First & Android Widgets',
      year: '2026',
      client: 'PookieLove (Amit Mehta)',
      role: 'Product Engineering Partner · w3share Dev Team',
      duration: 'Live on Google Play',
      isPublicLive: true,
      liveLabel: 'View on Google Play',
      galleryLayout: 'mobile',
      logo: './assets/images/logo-pookielove.png',
      logoAlt: 'PookieLove app logo',
      logoName: 'PookieLove',
      logoStyle: 'app-icon',
      image: './assets/images/pookielove-cover.jpg?v=3',
      gallery: [
        './assets/images/pookielove-home.jpg',
        './assets/images/pookielove-question.jpg',
        './assets/images/pookielove-hug.jpg',
        './assets/images/pookielove-games.jpg',
        './assets/images/pookielove-notes.jpg',
        './assets/images/pookielove-map.jpg',
        './assets/images/pookielove-memories.jpg',
        './assets/images/pookielove-widgets.jpg'
      ],
      summary: 'A private two-person Android application built for dating, married, and long-distance couples—combining mutual-reveal daily prompts, eight two-player games, sealed love notes, screenshot-blocked view-once photos, haptic check-ins, shared memory maps, home-screen widgets, and bilingual English/Hinglish support.',
      challenge: 'Most relationship apps rely on aggressive streak penalties, cluttered social feeds, or ad-supported business models that clash with intimate communication. For long-distance couples and Indian audiences in particular, common gaps include rigid single-timezone resets, lack of Hinglish support, privacy leaks inside push notification previews, and high friction when pairing two partner accounts.',
      approach: 'Working alongside Amit Mehta, we designed the product around low-pressure daily rituals, symmetric privacy, and effortless onboarding (Google Sign-In paired with a WhatsApp invite code or link). Core interactions—daily questions, photo prompts, and all eight two-player games—follow a server-enforced blind-reveal state machine so neither partner sees an answer until both respond. Sensitive notes use masked push payloads and screenshot-restricted ephemeral media, while a non-punitive weekly Love Jar rewards shared consistency without penalizing missed days.',
      highlights: [
        { title: 'Mutual-Reveal Prompts & Games', text: 'Daily relationship questions, side-by-side photo prompts, custom AMA guesses, shared drawings, and eight five-tap couple games unlocked only after both partners submit.' },
        { title: 'Sealed Notes & View-Once Media', text: 'Threaded love notes delivered inside sealed envelopes, scheduled Open-When notes, reply quoting, and screenshot-restricted view-once photos for sensitive exchanges.' },
        { title: 'Rate-Limited Haptics & Long Distance', text: 'Press-and-hold touch signals (hug, kiss, miss you) capped at one buzz per hour to avoid notification fatigue, plus selectable shared time zones for partners in different cities.' },
        { title: 'Non-Punitive Love Jar Retention', text: 'Replaces anxiety-driven streaks with daily stars and gold stars earned through shared activity, sealing each Sunday onto a keepsake shelf alongside Love Road milestones.' },
        { title: 'Android Widgets, Memories & Map', text: 'Home-screen widgets for latest hugs, days together, favourite photos, and live partner doodles—paired with memory albums, date countdowns, bucket lists, and a shared map.' },
        { title: 'Hinglish Localization & Privacy', text: 'Independent per-partner English or Hinglish language settings, content-free push notifications, zero advertising, India-resident data storage, and self-serve in-app account deletion.' }
      ],
      results: [
        { metric: 'Live', label: 'Published on Google Play Store' },
        { metric: '8 Games', label: 'Two-player blind-reveal game suite' },
        { metric: 'India', label: 'Resident storage, zero ads & no data sales' }
      ],
      stack: ['Android Mobile App', 'Blind-Reveal State Sync', 'Google Sign-In & WhatsApp Invites', 'Home-Screen Widgets', 'English / Hinglish i18n', 'Privacy-First Backend'],
      liveUrl: 'https://play.google.com/store/apps/details?id=com.pookielove.app'
    },
    {
      slug: 'tia-insure-platform',
      title: 'TIA Insure — Bringing Industrial Insurance Operations Into One Digital Ecosystem',
      category: 'Web & Mobile',
      industry: 'Insurance & Finance',
      subtitle: 'Web Management Panel · Android App · Automation',
      year: '2026',
      client: 'TIA Infotech',
      role: 'Product Engineering Partner · w3share Dev Team',
      duration: 'Web & Android · Live',
      isPublicLive: true,
      liveUrl: 'https://tiainfotech.com',
      liveLabel: 'Visit tiainfotech.com',
      secondaryLiveUrl: 'https://play.google.com/store/apps/details?id=com.tiainsure',
      secondaryLiveLabel: 'View on Google Play',
      galleryLayout: 'web',
      logo: './assets/images/logo-tia-icon.png',
      logoAlt: 'TIA Insure app logo',
      logoName: 'TIA Insure',
      logoStyle: 'app-icon',
      image: './assets/images/tia-cover.jpg?v=1',
      gallery: [
        './assets/images/tia-cover.jpg?v=1'
      ],
      summary: 'A centralized industrial insurance ecosystem uniting a comprehensive web management panel and the TIA Insure Android application—replacing scattered Excel workflows with streamlined policy quotations, agent coordination, client record management, and business analytics.',
      challenge: 'Before TIA Insure, growing industrial insurance operations depended on dozens of disconnected Excel spreadsheets. Managing policy details, running repetitive quotation calculations, tracking client records, and coordinating agents across multiple files was slow, error-prone, and offered limited centralized visibility into business performance.',
      approach: 'We studied TIA Infotech’s real day-to-day workflows and analyzed dozens of existing spreadsheets before architecting one unified digital ecosystem. By pairing a full-featured web management panel with the TIA Insure Android app, we delivered centralized policy and quotation management, structured agent and client records, mobile field access away from the office, and consolidated productivity analytics.',
      highlights: [
        { title: 'Spreadsheet-to-System Migration', text: 'Analyzed dozens of existing industrial insurance Excel files to codify complex policy rules, occupancy categories, locations, and calculation workflows into structured software.' },
        { title: 'Streamlined Quotation Engine', text: 'Replaces manual spreadsheet math with fast, repeatable quotation workflows across industrial policy calculators including Fire, Business, and IAR policies.' },
        { title: 'Web Admin & Control Panel', text: 'Centralized back-office dashboard covering user administration, occupancy and location masters, plans, subscriptions, quotations, billing, policy add-ons, and email history.' },
        { title: 'TIA Insure Android App', text: 'Puts essential quotation generation, history lookup, and policy operations directly inside field agents’ and managers’ hands—anywhere outside the office.' },
        { title: 'Agent & Client Management', text: 'Organizes partner agents, role permissions, client accounts, and historical records in one searchable system instead of fragmented files.' },
        { title: 'Business & Productivity Analytics', text: 'Consolidates calculation volumes, calculator usage, active users, and plan distribution into clear dashboards for faster operational decisions.' }
      ],
      results: [
        { metric: 'Web + App', label: 'Unified management panel & Android app' },
        { metric: 'Live', label: 'Published on Google Play & web' },
        { metric: 'Zero', label: 'Scattered spreadsheet handoffs required' }
      ],
      stack: ['Insurance Automation', 'Policy Quotation Engine', 'Web Admin Panel', 'Android Application', 'Agent & Client Management', 'Business Analytics']
    },
    {
      slug: 'leadserra-whatsapp-crm',
      title: 'Leadserra — Turning WhatsApp Conversations Into a Structured Sales & Lead Management System',
      category: 'SaaS · CRM',
      industry: 'Sales & Marketing',
      subtitle: 'WhatsApp Business API · Multi-Agent CRM · Automation',
      year: '2026',
      client: 'TMD Software Pvt. Ltd. (Leadserra)',
      role: 'Lead Project Developer · TMD Software Pvt. Ltd.',
      duration: 'Web SaaS · Live',
      isPublicLive: true,
      liveUrl: 'https://www.leadserra.com/',
      liveLabel: 'Visit leadserra.com',
      galleryLayout: 'web',
      image: './assets/images/leadserra-cover.jpg?v=1',
      gallery: ['./assets/images/leadserra-cover.jpg?v=1'],
      summary: 'A centralized multi-user CRM platform that brings WhatsApp Business communication, website enquiries, lead assignment, sales pipelines, and performance monitoring together—turning fragmented conversations into a structured conversion workflow.',
      challenge: 'Businesses relying heavily on WhatsApp often face scattered conversations across individual phones, missed enquiries without structured follow-ups, fragmented customer histories, manual agent coordination, disconnected website lead sources, and poor visibility into sales progress and team performance.',
      approach: 'Approaching Leadserra as a complete SaaS product rather than a simple messaging integration, we architected it across three core layers: Lead Acquisition (capturing enquiries from websites and connected channels), Lead Operations (centralized lead records, agent assignment, and WhatsApp conversations), and Business Intelligence (activity, conversion, and productivity monitoring).',
      highlights: [
        { title: 'WhatsApp Business API Integration', text: 'Integrates WhatsApp Business communication directly into the CRM so teams manage customer conversations inside one shared, centralized environment.' },
        { title: 'Multi-Agent Management', text: 'Role-based multi-user workspace where employees collaborate, handle assigned prospects, and coordinate customer follow-ups without overlapping accounts.' },
        { title: 'Website Lead Capture', text: 'Captures enquiries from connected website forms and funnels them directly into the CRM workflow alongside messaging leads.' },
        { title: 'Centralized Lead Management', text: 'Structured lead records combining contact information, full conversation history, lead stages, and sales progress in one place.' },
        { title: 'Lead Distribution & Assignment', text: 'Organized workflows for assigning incoming enquiries across team members so every prospect has clear ownership and accountability.' },
        { title: 'Sales Pipeline & Performance', text: 'Structured progression from first enquiry to follow-up and conversion, backed by consolidated dashboards for team productivity and revenue tracking.' }
      ],
      results: [
        { metric: 'Unified', label: 'Conversations, leads & website enquiries' },
        { metric: 'Multi-Agent', label: 'Role-based team CRM workspace' },
        { metric: 'Live SaaS', label: 'Built & deployed at TMD Software Pvt. Ltd.' }
      ],
      stack: ['SaaS Product Engineering', 'WhatsApp Business API', 'Multi-User RBAC', 'Website Lead Capture', 'Sales Pipeline & Automation', 'Business Analytics']
    },
    {
      slug: 'drugventory-pharmacy-pms',
      title: 'Drugventory — Simplified Web-Based Pharmacy Management & POS System',
      category: 'SaaS · POS',
      industry: 'Healthcare',
      subtitle: 'Pharmacy PMS · Inventory & Billing · Web SaaS',
      year: '2026',
      client: 'Drugventory (Vishal Kumar, Owner)',
      role: 'Product Engineering Partner · w3share Dev Team',
      duration: 'Custom Web SaaS',
      galleryLayout: 'web',
      logo: './assets/images/logo-drugventory.png',
      logoAlt: 'Drugventory logo',
      logoStyle: 'wordmark-light',
      image: './assets/images/drugventory-cover.jpg?v=1',
      gallery: ['./assets/images/drugventory-cover.jpg?v=1'],
      summary: 'A streamlined, dark-mode-first Pharmacy Management & POS web application built for independent and mid-sized pharmacies—unifying fast counter billing, batch and expiry tracking, supplier payables, and daily financial reporting without legacy desktop bloat.',
      challenge: 'Independent pharmacies often rely on outdated desktop software that slows down peak-hour billing, buries low-stock and near-expiry alerts, and requires heavy staff training. Tracking daily sales, purchase orders, receivables (AR), payables (AP), and estimated gross profit meant juggling disconnected spreadsheets and paper registers.',
      approach: 'We engineered Drugventory strictly around the client’s real counter workflow—replacing cluttered menus with a focused, high-contrast dark-mode workspace suited for 10–12 hour pharmacy shifts. Every screen maps cleanly across Dashboard, Operations (Inventory, Purchases, Parties), and Finance (Reports, Accounts), keeping critical billing, stock risk, and cash-position numbers one click away.',
      highlights: [
        { title: 'Command-Center Overview', text: 'Real-time KPI cards covering Today’s Sales, Today’s Purchases, Estimated Gross Profit, and Payables—paired with transaction comparisons, cash-position views, and live stock-alert badges.' },
        { title: 'High-Speed Billing & POS', text: 'Counter-focused checkout supporting batch selection, customer lookup, discounts, GST calculation, multiple payment modes (Cash, Card, Digital Pay), and instant Sales History lookups and returns.' },
        { title: 'Inventory & Batch Control', text: 'Centralized medicine catalog tracking manufacturers, batch numbers, expiry dates, and stock counts with automated visual alerts for critical expiry risks and reorder thresholds.' },
        { title: 'Purchases & Supplier Parties', text: 'Streamlined purchase-order logging connected directly to live inventory quantities and accounts payable, alongside a dedicated Parties directory for vendor balances and order histories.' },
        { title: 'Finance, Accounts & Daily Closing', text: 'Clear tracking of accounts receivable (AR), accounts payable (AP), daily sales revenue, and gross profit estimates—eliminating manual end-of-day tallying across registers and spreadsheets.' },
        { title: 'Dark-Mode Operational Design', text: 'Low-glare charcoal and slate UI with crisp status badges (risk, healthy, action) designed for tablet and desktop counters so new staff onboard rapidly with minimal training.' }
      ],
      results: [
        { metric: 'Unified', label: 'POS billing, stock & daily closing in one app' },
        { metric: 'Proactive', label: 'Live low-stock & near-expiry batch alerts' },
        { metric: 'Cloud Web', label: 'Monitor sales & payables remotely anytime' }
      ],
      stack: ['Web SaaS (Desktop & Tablet)', 'Pharmacy POS & GST Billing', 'Batch & Expiry Tracking', 'Supplier & AP/AR Ledger', 'Financial Reporting', 'Dark-Mode Operational UI']
    }
  ],

  skills: [
    { name: 'Backend Engineering & REST APIs (Node / Python)', value: 95 },
    { name: 'Full Stack Web (Next.js, React, TypeScript)', value: 92 },
    { name: 'AI, MCP, RAG & OCR Automation', value: 88 },
    { name: 'Databases, AWS, Linux & Nginx Deployment', value: 84 }
  ],

  interviews: [
    {
      id: 'interview-1',
      title: 'Why Direct Freelance Teams Outperform Traditional Agencies',
      show: 'w3share Talks · Episode 01',
      duration: '04:12',
      durationSec: 252,
      date: 'November 2026',
      image: './assets/images/interview-1.jpg',
      summary: 'Nitesh shares how removing account managers and agency overhead delivers stronger engineering at nominal, transparent cost.',
      transcript: [
        { time: '00:00', speaker: 'Host', text: 'Welcome! Today Nitesh Yadav breaks down why founders increasingly choose specialist freelance collectives.' },
        { time: '00:48', speaker: 'Nitesh', text: 'When a client explains a workflow directly to the backend engineer, nothing gets lost in translation—and the bill drops dramatically.' },
        { time: '01:55', speaker: 'Host', text: 'How do you maintain agency-level reliability as a lean team?' },
        { time: '02:40', speaker: 'Nitesh', text: 'Strict API contracts, weekly working demos, clean database modeling, and senior ownership all the way to deployment.' },
        { time: '03:32', speaker: 'Nitesh', text: 'Clients pay for working software and business clarity—not office rent or middlemen.' }
      ]
    },
    {
      id: 'interview-2',
      title: 'Bringing MCP & Agentic AI Into Real CRM Workflows',
      show: 'Backend & AI Notes · Session 08',
      duration: '03:45',
      durationSec: 225,
      date: 'September 2026',
      image: './assets/images/interview-2.jpg',
      summary: 'Practical lessons on connecting CRMs to AI assistants using Model Context Protocol (MCP) and OCR automation safely.',
      transcript: [
        { time: '00:00', speaker: 'Host', text: 'What makes MCP different from just bolting a chatbot onto a CRM?' },
        { time: '00:52', speaker: 'Nitesh', text: 'MCP exposes well-defined, permission-scoped tools so AI assistants read accurate live context and act safely.' },
        { time: '01:48', speaker: 'Nitesh', text: 'Combine that with OCR card scanning and WhatsApp API webhooks, and teams cut hours of manual data entry every week.' },
        { time: '02:55', speaker: 'Host', text: 'What is the biggest mistake teams make with AI projects?' },
        { time: '03:15', speaker: 'Nitesh', text: 'Starting with the model instead of the business workflow. Reliable data models always come first.' }
      ]
    },
    {
      id: 'interview-3',
      title: 'Scaling WhatsApp Business API CRMs for Global Clients',
      show: 'Engineering Stories · Episode 05',
      duration: '05:06',
      durationSec: 306,
      date: 'July 2026',
      image: './assets/images/interview-3.jpg',
      summary: 'Behind the architecture of Leadserra, Alumetal (Brazil), and UNINQ University (USA) CRM workflows.',
      transcript: [
        { time: '00:00', speaker: 'Host', text: 'How do you adapt CRM architectures across different countries and industries?' },
        { time: '01:12', speaker: 'Nitesh', text: 'Understand the real operations first—whether it is metal plate sales in Brazil or admissions in Florida.' },
        { time: '02:28', speaker: 'Nitesh', text: 'Role-based permissions, resilient webhook processing, and clean PostgreSQL schemas keep every system adaptable.' },
        { time: '03:50', speaker: 'Host', text: 'What advice do you give startups building their first custom CRM?' },
        { time: '04:22', speaker: 'Nitesh', text: 'Ship the core lead-to-followup loop cleanly first, test with real staff daily, then layer automation on top.' }
      ]
    }
  ],

  awards: [
    {
      id: 'award-1',
      title: 'WhatsApp CRM Engineering Highlight',
      org: 'w3share Showcase',
      year: '2026',
      project: 'Leadserra — WhatsApp Business API CRM',
      image: './assets/images/awward-1.jpg',
      description: 'Recognized for building resilient webhook-driven messaging and lead pipelines positioned against major SaaS platforms.'
    },
    {
      id: 'award-2',
      title: 'AI & MCP Integration Spotlight',
      org: 'Product Engineering Review',
      year: '2026',
      project: 'MCP Integrations for CRM Platforms',
      image: './assets/images/awward-2.jpg',
      description: 'Highlighted for clean, permission-scoped Model Context Protocol tooling connecting live CRM records to AI assistants.'
    },
    {
      id: 'award-3',
      title: 'International CRM Delivery',
      org: 'Global Client Delivery',
      year: '2025',
      project: 'Alumetal (Brazil) & UNINQ (USA)',
      image: './assets/images/awward-3.jpg',
      description: 'Trusted to engineer role-based business workflows and communication systems across India, Brazil, and the United States.'
    }
  ],

  exhibitions: [
    {
      id: 'ex-1',
      type: 'image',
      title: 'CRM Architecture & Data Modeling',
      venue: 'w3share Engineering Showcase',
      date: 'October 2026',
      image: './assets/images/exhibition-1.jpg',
      description: 'Structured relational schemas and role-based workflow diagrams behind Leadserra, Alumetal, and UNINQ CRMs.'
    },
    {
      id: 'ex-2',
      type: 'video',
      title: 'MCP & Agentic AI Demo Reel',
      venue: 'AI Automation Lab',
      date: 'August 2026',
      duration: '02:30',
      durationSec: 150,
      image: './assets/images/exhibition-2.jpg',
      description: 'Walkthrough preview showcasing structured AI assistant tool calls and OCR-to-CRM extraction pipelines.'
    },
    {
      id: 'ex-3',
      type: 'audio',
      title: 'Focus Soundscape — Builder Edition',
      venue: 'w3share Dev Team Studio',
      date: 'June 2026',
      duration: '01:48',
      durationSec: 108,
      artist: 'w3share Dev Team',
      image: './assets/images/exhibition-3.jpg',
      description: 'Calm ambient Web Audio synth loop generated right in your browser for deep coding and design sessions.'
    },
    {
      id: 'ex-4',
      type: 'image',
      title: 'WhatsApp Business API Pipelines',
      venue: 'Messaging Systems Archive',
      date: 'April 2026',
      image: './assets/images/exhibition-4.jpg',
      description: 'Webhook handling, template orchestration, and real-time inbox sync flows powering modern customer follow-ups.'
    },
    {
      id: 'ex-5',
      type: 'image',
      title: 'Performance & Lighthouse Audits',
      venue: 'Web Craft Standards',
      date: 'February 2026',
      image: './assets/images/exhibition-5.jpg',
      description: 'Zero-bloat vanilla JS and Next.js builds optimized for fast loading on mobile networks worldwide.'
    },
    {
      id: 'ex-6',
      type: 'image',
      title: 'Shopify & Mobile Prototyping',
      venue: 'Product Sprints',
      date: 'December 2025',
      image: './assets/images/exhibition-6.jpg',
      description: 'Snapshots from Shopify MVP apps, order tracking flows, and responsive mobile UX validations.'
    }
  ],

  testimonials: [
    {
      id: 'testi-damicore',
      quote: "It's been a really good experience working with the W3share team. They're always there whenever we have questions or need help, and they genuinely take the time to understand what we're trying to build. Special thanks to Nitesh, who's been really supportive, understands the product well, and always tries to find the right solution. Good people to work with, reliable, and focused on delivering value. I'm genuinely happy with their work and would happily recommend them.",
      name: 'Amit Mehta',
      role: 'Founder, Damicore',
      website: 'https://damicore.com/',
      websiteLabel: 'damicore.com',
      caseStudyUrl: '#/projects/damicore-freelance-os',
      caseStudyLabel: 'Damicore Case Study →',
      avatar: './assets/images/client-amit-mehta.jpg',
      rating: 5
    },
    {
      id: 'testi-pookielove',
      quote: "Partnering with Nitesh and the W3share team on PookieLove made building a thoughtful, privacy-first couple app genuinely smooth. They cared about the details—from the blind-reveal games and sealed notes to Hinglish support and reliable daily performance—and always stayed proactive with the right product solutions.",
      name: 'Amit Mehta',
      role: 'Creator, PookieLove',
      website: 'https://play.google.com/store/apps/details?id=com.pookielove.app',
      websiteLabel: 'Google Play Store',
      caseStudyUrl: '#/projects/pookielove-couple-app',
      caseStudyLabel: 'PookieLove Case Study →',
      avatar: './assets/images/client-amit-mehta.jpg',
      rating: 5
    },
    {
      id: 'testi-tia-insure',
      quote: "Working with Nitesh and the W3share team helped us move our industrial insurance operations out of scattered spreadsheets into one reliable ecosystem. From policy quotations on the web panel to the TIA Insure Android app for our team on the move, everything is faster, clearer, and far easier to manage.",
      name: 'Vaneet Bansal',
      role: 'Founder & CBO, Absolute Risk Care',
      website: 'https://tiainfotech.com',
      websiteLabel: 'tiainfotech.com',
      caseStudyUrl: '#/projects/tia-insure-platform',
      caseStudyLabel: 'TIA Insure Case Study →',
      avatar: './assets/images/client-vaneet-bansal.jpg?v=1',
      rating: 5
    },
    {
      id: 'testi-drugventory',
      quote: "Drugventory gave our pharmacy exactly what we needed—fast counter billing, clear low-stock and expiry alerts, and simple daily accounts without the clutter of old desktop software. Nitesh and the W3share team understood our workflow right away and delivered a clean system our staff picked up immediately.",
      name: 'Vishal Kumar',
      role: 'Owner, Drugventory',
      caseStudyUrl: '#/projects/drugventory-pharmacy-pms',
      caseStudyLabel: 'Drugventory Case Study →',
      avatar: './assets/images/client-vishal-kumar.svg',
      rating: 5
    }
  ],

  team: [
    {
      name: 'Nitesh Yadav',
      role: 'Product Engineer · Full Stack & AI',
      bio: 'Turns real business bottlenecks into scalable CRMs, WhatsApp automation, MCP tools, and AI-powered products.',
      image: './assets/images/hero-banner.jpg?v=3',
      imagePos: 'center 20%',
      skills: ['Node.js', 'Next.js', 'AI & MCP'],
      featured: true,
      socials: [
        { icon: 'logo-linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/nitesh-yadav-49859827b' },
        { icon: 'mail-outline', label: 'Email', url: 'mailto:write.niteshyadav@gmail.com' }
      ]
    },
    {
      name: 'Rohan Verma',
      role: 'Backend & Cloud Engineer',
      bio: 'Builds resilient APIs, PostgreSQL data models, and zero-downtime AWS deployments.',
      image: './assets/images/interview-1.jpg',
      imagePos: 'center top',
      skills: ['Python', 'AWS', 'PostgreSQL'],
      socials: [
        { icon: 'logo-linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/' },
        { icon: 'logo-github', label: 'GitHub', url: 'https://github.com/' }
      ]
    },
    {
      name: 'Ananya Sharma',
      role: 'UI/UX & Product Designer',
      bio: 'Crafts refined visual systems, editorial interfaces, and responsive product flows.',
      image: './assets/images/interview-2.jpg',
      imagePos: 'center top',
      skills: ['Figma', 'UI Systems', 'Prototyping'],
      socials: [
        { icon: 'logo-linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/' },
        { icon: 'logo-dribbble', label: 'Dribbble', url: 'https://dribbble.com/' }
      ]
    },
    {
      name: 'Karan Mehta',
      role: 'Mobile & QA Engineer',
      bio: 'Delivers smooth cross-platform apps, webhook integrations, and reliable release QA.',
      image: './assets/images/interview-3.jpg',
      imagePos: 'center top',
      skills: ['Flutter', 'REST APIs', 'Automation'],
      socials: [
        { icon: 'logo-linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/' },
        { icon: 'logo-github', label: 'GitHub', url: 'https://github.com/' }
      ]
    }
  ],

  resume: {
    name: 'Nitesh Yadav',
    title: 'Full Stack Developer | Backend Engineer | AI & Automation',
    email: 'write.niteshyadav@gmail.com',
    phone: '+91 6239049899',
    phoneHref: 'tel:+916239049899',
    location: 'Chandigarh, Punjab, India',
    linkedin: 'https://www.linkedin.com/in/nitesh-yadav-49859827b',
    summary: 'Full Stack Developer with 4+ years of software development experience building business applications, backend platforms, CRM systems and API-driven products. Strong backend engineering focus with the ability to understand business workflows and turn operational requirements into reliable software solutions. Experienced in JavaScript/TypeScript, Node.js, Next.js, Python, relational and NoSQL databases, third-party integrations and cloud deployment. Builds AI-enabled capabilities including Model Context Protocol (MCP) integrations, OCR-based card recognition, RAG workflows and agentic AI integrations for CRM platforms.',
    skillGroups: [
      { category: 'Backend Engineering', items: 'Node.js, Express.js, NestJS, Python, FastAPI, Django, REST APIs, API architecture, authentication and authorization' },
      { category: 'Frontend & Full Stack', items: 'JavaScript, TypeScript, React, Next.js, HTML5, CSS3, responsive web applications' },
      { category: 'Databases & ORM', items: 'PostgreSQL, MySQL, MongoDB, NoSQL, SQLite, Prisma ORM, data modelling and query optimization' },
      { category: 'AI, LLM & Automation', items: 'Generative AI, agentic AI integrations, RAG systems, MCP, prompt engineering, local AI models, OCR and text recognition' },
      { category: 'Integrations', items: 'WhatsApp Business API, Meta APIs, webhooks, payment integrations, third-party APIs and business system integrations' },
      { category: 'Cloud & Tools', items: 'AWS, Linux, Ubuntu, Nginx, VPS deployment, Git, GitHub, CI/CD, server configuration and troubleshooting' }
    ],
    experience: [
      {
        period: 'Jan 2025 — Present · 2Y+',
        role: 'Software Developer',
        company: 'TMD Software Pvt. Ltd.',
        highlights: [
          'Develop and maintain business applications with a strong focus on backend architecture, API development, database design and performance.',
          'Build full stack features using Next.js, PostgreSQL and ORM-based data access in a monolithic application architecture.',
          'Design backend workflows, business logic, integrations and data models based on real operational requirements.',
          'Integrate external platforms and services through REST APIs, webhooks and messaging interfaces.',
          'Contribute across the product lifecycle, from requirement analysis and solution design to development, debugging and deployment.'
        ]
      },
      {
        period: 'Nov 2023 — Dec 2024 · 1Y',
        role: 'Junior Software Developer',
        company: 'CNM Infotech',
        highlights: [
          'Developed Shopify MVPs, including order tracking, product reviews, cart recommendations and product restock notifications.',
          'Worked on web scraping and product-data extraction workflows, transforming collected information for application use.',
          'Implemented application features and supported API integrations, debugging and delivery against business requirements.'
        ]
      },
      {
        period: 'May 2023 — Oct 2023 · 6M',
        role: 'Software Development Intern',
        company: 'Artilloit Solutions Pvt. Ltd.',
        highlights: [
          'Built foundational experience in Python programming, Django fundamentals and backend web application development.'
        ]
      }
    ],
    selectedProjects: [
      {
        name: 'Leadserra – WhatsApp Business API CRM',
        subtitle: 'CRM platform built around WhatsApp Business API and business communication workflows.',
        bullets: [
          'Developed CRM capabilities for managing customer conversations, leads and business follow-ups.',
          'Positioned as a feature-rich alternative for businesses evaluating WhatsApp CRM platforms such as WATI and Interakt.'
        ]
      },
      {
        name: 'Estorra.io – Loyalty & Partner Program',
        subtitle: 'Loyalty and partner-program workflows for a SaaS business.',
        bullets: [
          'Worked on programme logic and workflows for customer/partner engagement and reward or commission tracking.'
        ]
      },
      {
        name: 'Alumetal – Custom CRM | Brazil',
        subtitle: 'CRM solution for a Brazil-based metal plate company.',
        bullets: [
          'Built role-based CRM workflows tailored to the company’s business and operational requirements.',
          'Integrated WhatsApp-based communication into the CRM workflow.'
        ]
      },
      {
        name: 'UNINQ University – CRM | Florida, USA',
        subtitle: 'CRM platform for a Florida-based educational institution.',
        bullets: [
          'Worked on CRM workflows to support institutional lead and relationship management processes.'
        ]
      },
      {
        name: 'TIA Insurance App',
        subtitle: 'Insurance business application.',
        bullets: [
          'Contributed to digitizing insurance-related workflows into a dedicated application experience.'
        ]
      }
    ],
    aiProjects: [
      {
        name: 'MCP Integrations for CRM Platforms',
        subtitle: 'Model Context Protocol (MCP) tools and integrations.',
        bullets: [
          'Built MCP capabilities to connect CRM data and actions with AI assistants and model-driven workflows.',
          'Enabled structured access to CRM context and supported tool-based interactions.'
        ]
      },
      {
        name: 'OCR & Text Recognition – Card Scanning',
        subtitle: 'Text extraction and recognition workflow for scanned cards.',
        bullets: [
          'Developed card-scanning flows using OCR/text recognition to extract and structure information from card images.',
          'Connected extracted data with application workflows to reduce manual data entry.'
        ]
      },
      {
        name: 'Agentic AI Integrations in CRM Systems',
        subtitle: 'AI agent integrations for CRM workflows.',
        bullets: [
          'Integrated agentic AI capabilities into CRM use cases to support context-aware assistance and workflow execution.',
          'Connected model interactions with business data and application APIs.'
        ]
      }
    ],
    capabilities: [
      'Business analysis: understand business operations and translate needs into clear product requirements and technical workflows.',
      'Backend ownership: API design, database structure, integrations, authentication, business logic, debugging and production support.',
      'Independent delivery: communicate directly with stakeholders and take ownership from requirement understanding through deployment.',
      'Additional project experience: Shopify applications, product-data scraping, delivery platforms, education systems and business process automation.'
    ],
    education: [
      { degree: 'Master of Computer Applications (MCA)', school: 'Chandigarh University' },
      { degree: 'Bachelor of Computer Applications (BCA)', school: 'CT University' }
    ],
    collaboration: 'Available for independent software development projects, technical partnerships and agency collaborations. Focused on dependable execution, clear communication, business understanding and long-term project ownership. More projects and implementation details available on request.'
  }
};
