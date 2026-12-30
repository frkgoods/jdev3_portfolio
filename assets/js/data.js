'use strict';

/**
 * Centralized portfolio data — Nitesh Yadav & W3share Dev Team
 * Grounded in real resume experience, CRM platforms, AI/MCP automation, and direct freelance delivery.
 */

window.PORTFOLIO_DATA = {
  seo: {
    siteName: 'Nitesh Yadav · W3share Dev Team',
    siteUrl: 'https://developers.w3share.in',
    defaultTitle: 'Nitesh Yadav — Product Engineer | W3share Dev Team',
    defaultDescription: 'Custom software, CRMs, and mobile apps for businesses and agencies, built by Product Engineer Nitesh Yadav and the W3share Dev Team.',
    ogImage: './assets/images/hero-banner.jpg?v=3'
  },

  profile: {
    name: 'Nitesh Yadav',
    brand: 'W3share Dev Team',
    role: 'Product Engineer',
    tagline: 'Custom software for businesses and agencies.',
    location: 'Punjab, India',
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
      fromName: 'W3share Dev Team Portfolio'
    },
    socials: [
      { label: 'Ln.', name: 'LinkedIn', url: 'https://www.linkedin.com/in/nitesh-yadav-49859827b' }
    ]
  },

  services: [
    {
      slug: 'website-development',
      title: 'Website Development',
      shortTitle: 'Website<br>Development',
      icon: './assets/images/service-icon-web.png?v=4',
      heroImage: './assets/images/damicore-cover.jpg?v=1',
      summary: 'Fast, responsive websites and web apps that turn visitors into customers.',
      overviewTitle: 'A website built to perform.',
      description: 'We build marketing sites and web applications that load quickly, work on every screen, and are easy to maintain.',
      startingPrice: 900,
      turnaround: '2–6 Weeks',
      deliverables: [
        'Responsive design for desktop and mobile',
        'Dashboards, portals, and web apps',
        'SEO setup and fast loading',
        'Forms, payments, CRM, and analytics',
        'Hosting setup, SSL, and handover'
      ],
      process: [
        { step: '01', title: 'Discover', text: 'We agree on your goals, audience, and page structure.' },
        { step: '02', title: 'Design', text: 'We plan the layouts and content before building.' },
        { step: '03', title: 'Build', text: 'We develop the site and share previews along the way.' },
        { step: '04', title: 'Launch', text: 'We test across devices, go live, and support you after launch.' }
      ],
      packages: [
        { name: 'Business Website', price: '$900', timeline: '2–3 weeks', features: ['Multi-page responsive website', 'SEO setup and fast loading', 'Contact form with email delivery', 'Deployment and SSL'] },
        { name: 'Web App / SaaS Site', price: '$2,400', timeline: '4–6 weeks', featured: true, features: ['Custom React, Next.js, or Node.js build', 'Login, admin panel, and database', 'API and payment integrations', 'Testing and deployment'] },
        { name: 'Dedicated Partner', price: '$1,800/mo', timeline: 'Ongoing', features: ['Reserved monthly development time', 'New features and speed improvements', 'Fixes and updates', 'Direct access to your developer'] }
      ],
      faqs: [
        { q: 'Will the website work on mobile?', a: 'Yes. Every page is built and tested for phones, tablets, and desktops.' },
        { q: 'Do you handle hosting and deployment?', a: 'Yes. We set up hosting, SSL, and your domain, then launch the site.' }
      ],
      relatedProjects: ['damicore-freelance-os', 'leadserra-whatsapp-crm', 'drugventory-pharmacy-pms']
    },
    {
      slug: 'mobile-app-development',
      title: 'Mobile App Development',
      shortTitle: 'Mobile App<br>Development',
      icon: './assets/images/service-icon-mobile.png?v=4',
      heroImage: './assets/images/pookielove-cover.jpg?v=3',
      summary: 'iOS and Android apps built with React Native for smooth everyday use.',
      overviewTitle: 'One app for iOS and Android.',
      description: 'We design and build mobile apps for consumers and business teams, complete with the backend, notifications, and store release they need.',
      startingPrice: 1400,
      turnaround: '3–10 Weeks',
      deliverables: [
        'iOS and Android apps with React Native',
        'Sign-in, invites, and real-time sync',
        'Push notifications and widgets',
        'Secure backend and data storage',
        'App Store and Google Play release support'
      ],
      process: [
        { step: '01', title: 'Scope', text: 'We define the core screens and features.' },
        { step: '02', title: 'Prototype', text: 'We test the navigation and layout on real phones.' },
        { step: '03', title: 'Build', text: 'We develop the app and its backend together.' },
        { step: '04', title: 'Launch', text: 'We test on devices and guide the app through store release.' }
      ],
      packages: [
        { name: 'Companion App / MVP', price: '$1,400', timeline: '3–4 weeks', features: ['Focused mobile MVP', 'Sign-in and API integration', 'Clean mobile interface', 'Test builds for iOS and Android'] },
        { name: 'Full Mobile Product', price: '$2,900', timeline: '5–8 weeks', featured: true, features: ['Complete React Native app for iOS and Android', 'Backend, sync, and push notifications', 'Privacy and performance tuning', 'App Store and Google Play release support'] },
        { name: 'App + Web Admin Suite', price: '$4,900', timeline: '6–10 weeks', features: ['Mobile app and web admin panel', 'User roles and analytics', 'Custom integrations and payments', '30 days of launch support'] }
      ],
      faqs: [
        { q: 'Do you build for both iOS and Android?', a: 'Yes. Our team builds cross-platform apps with React Native and supports iOS and Android releases.' },
        { q: 'Can the app connect to an existing website?', a: 'Yes. We can connect the app to your current system or build the web and mobile versions together.' }
      ],
      relatedProjects: ['pookielove-couple-app', 'tia-insure-platform']
    },
    {
      slug: 'custom-software-ai',
      title: 'Custom Software & AI',
      shortTitle: 'Custom Software<br>&amp; AI',
      icon: './assets/images/service-icon-ai.png?v=4',
      heroImage: './assets/images/leadserra-cover.jpg?v=1',
      summary: 'Custom CRMs, business systems, and AI automation shaped around how you work.',
      overviewTitle: 'Software shaped around your business.',
      description: 'We replace spreadsheets and limiting tools with systems built for your team, adding automation and AI where they save real time.',
      startingPrice: 950,
      turnaround: '1–8 Weeks',
      deliverables: [
        'Custom CRMs and operations platforms',
        'Backend APIs with secure user roles',
        'WhatsApp and payment integrations',
        'AI, RAG, and OCR automation',
        'Data migration and cloud deployment'
      ],
      process: [
        { step: '01', title: 'Discover', text: 'We map your current workflow and find the bottlenecks.' },
        { step: '02', title: 'Plan', text: 'We design the data, integrations, and automation.' },
        { step: '03', title: 'Build', text: 'We deliver in milestones you can review.' },
        { step: '04', title: 'Launch', text: 'We deploy, hand over documentation, and support improvements.' }
      ],
      packages: [
        { name: 'Automation / API Sprint', price: '$950', timeline: '1–2 weeks', features: ['One API, OCR, or AI workflow', 'Data sync between tools', 'Validation and error handling', 'Technical documentation'] },
        { name: 'Custom Business System', price: '$2,600', timeline: '4–6 weeks', featured: true, features: ['Custom CRM or operations app', 'Multi-user roles and database', 'WhatsApp, payment, or AI integrations', 'Testing and deployment'] },
        { name: 'Full Automation Suite', price: '$4,200', timeline: '6–8 weeks', features: ['Multi-module system with AI workflows', 'Custom reporting and analytics', 'Third-party integrations', 'Ongoing optimization support'] }
      ],
      faqs: [
        { q: 'Can you replace our Excel-based workflows?', a: 'Yes. We have moved spreadsheet workflows, such as those behind TIA Insure, into web and mobile systems.' },
        { q: 'Do you only use AI where it fits?', a: 'Yes. We use standard software where accuracy matters and AI where it saves manual effort.' }
      ],
      relatedProjects: ['tia-insure-platform', 'leadserra-whatsapp-crm', 'drugventory-pharmacy-pms']
    },
    {
      slug: 'brand-building',
      title: 'Brand Building',
      shortTitle: 'Brand<br>Building',
      icon: './assets/images/service-icon-brand.png?v=4',
      heroImage: './assets/images/damicore-cover.jpg?v=1',
      summary: 'A clear, consistent brand identity that makes your business look credible.',
      overviewTitle: 'A brand people recognize and trust.',
      description: 'We bring your logo, colors, messaging, and launch visuals together into one consistent identity.',
      startingPrice: 750,
      turnaround: '1–6 Weeks',
      deliverables: [
        'Logo, icons, and favicon',
        'Colors, fonts, and brand guidelines',
        'Positioning and key messaging',
        'Launch and product visuals',
        'Brand rules for web, app, and social'
      ],
      process: [
        { step: '01', title: 'Position', text: 'We define what sets you apart and who you serve.' },
        { step: '02', title: 'Design', text: 'We create the logo, colors, and typography.' },
        { step: '03', title: 'Produce', text: 'We prepare assets for your website, app, and social channels.' },
        { step: '04', title: 'Roll Out', text: 'We apply the identity across your site and product.' }
      ],
      packages: [
        { name: 'Identity Starter', price: '$750', timeline: '1–2 weeks', features: ['Logo and icon', 'Colors and fonts', 'Favicon and social avatar', 'Light and dark usage guide'] },
        { name: 'Complete Brand System', price: '$1,900', timeline: '3–4 weeks', featured: true, features: ['Full visual identity and guidelines', 'Website messaging and positioning', 'Product and launch visuals', 'Revisions with your designer'] },
        { name: 'Brand + Website Launch', price: '$3,100', timeline: '4–6 weeks', features: ['Complete brand identity', 'Responsive marketing website', 'SEO setup and analytics', 'All source files'] }
      ],
      faqs: [
        { q: 'Can you refresh an existing brand?', a: 'Yes. We can update colors, fonts, layouts, and messaging while keeping your logo.' },
        { q: 'Will I receive editable source files?', a: 'Yes. You receive all final assets, including SVG and PNG files.' }
      ],
      relatedProjects: ['damicore-freelance-os', 'pookielove-couple-app']
    },
    {
      slug: 'ux-interface-design',
      title: 'UX & Interface Design',
      shortTitle: 'UX &amp; Interface<br>Design',
      icon: './assets/images/service-icon-ux.png?v=4',
      heroImage: './assets/images/drugventory-cover.jpg?v=1',
      summary: 'Clear, easy-to-use interfaces designed in Figma and ready for development.',
      overviewTitle: 'Interfaces people understand right away.',
      description: 'We turn complex workflows into simple, accessible screens that developers can build accurately.',
      startingPrice: 750,
      turnaround: '1–4 Weeks',
      deliverables: [
        'User flows and clickable Figma prototypes',
        'Dashboard and app interface design',
        'Light and dark themes',
        'Desktop, tablet, and mobile screens',
        'Developer-ready components'
      ],
      process: [
        { step: '01', title: 'Map', text: 'We simplify the steps your users take.' },
        { step: '02', title: 'Wireframe', text: 'We decide what matters most on each screen.' },
        { step: '03', title: 'Design', text: 'We create the visual design and an interactive prototype.' },
        { step: '04', title: 'Hand Off', text: 'We deliver reusable components ready for development.' }
      ],
      packages: [
        { name: 'Landing Page UI', price: '$750', timeline: '1–2 weeks', features: ['Desktop and mobile design', 'Conversion-focused layout', 'Clickable Figma preview', '2 revision rounds'] },
        { name: 'Product Design System', price: '$1,900', timeline: '3–4 weeks', featured: true, features: ['Up to 20 responsive screens', 'Reusable component library', 'Light and dark themes', 'Handoff with developers'] },
        { name: 'UX Audit & Redesign', price: '$1,400', timeline: '2–3 weeks', features: ['Usability review', 'Redesigned key screens', 'Accessibility and contrast fixes', 'Developer-ready specs'] }
      ],
      faqs: [
        { q: 'Will the designs be easy to build?', a: 'Yes. Our designers work alongside our developers, so layouts and states are practical from the start.' },
        { q: 'Do you design both dark and light interfaces?', a: 'Yes. We design dark-first tools like Drugventory as well as products with both themes.' }
      ],
      relatedProjects: ['drugventory-pharmacy-pms', 'damicore-freelance-os', 'pookielove-couple-app']
    }
  ],

  projects: [
    {
      slug: 'laavooce-brand-experience',
      title: 'LĀĀVOOCĒ — The Story Still in Shadow',
      category: '3D Experience',
      industry: 'Fashion & Streetwear',
      subtitle: 'Upcoming Suspense · Animated 3D Site',
      year: '2026',
      client: 'LĀĀVOOCĒ',
      role: 'Product Engineer & Creative Direction · w3share Dev Team',
      status: 'Delivered',
      duration: 'Upcoming Suspense 3D Landing Page',
      isPublicLive: true,
      liveUrl: 'https://laavooce.vercel.app/',
      liveLabel: 'Visit laavooce.vercel.app',
      galleryLayout: 'web',
      logo: './assets/images/logo-laavooce.png?v=2',
      logoAlt: 'LĀĀVOOCĒ logo',
      logoStyle: 'wordmark-dark',
      image: './assets/images/laavooce-cover.jpg?v=2',
      gallery: [
        './assets/images/laavooce-hero.jpg?v=1',
        './assets/images/laavooce-cut.jpg?v=1',
        './assets/images/laavooce-whisper.jpg?v=1',
        './assets/images/laavooce-story.jpg?v=1',
        './assets/images/laavooce-fragments.jpg?v=1',
        './assets/images/laavooce-chapters.jpg?v=1',
        './assets/images/laavooce-countdown.jpg?v=1',
        './assets/images/laavooce-ticket.jpg?v=1'
      ],
      summary: 'An upcoming suspense, animated 3D landing page for a streetwear label — built to tease the first oversized T-shirt drop through shadow, motion, and three unfolding chapters instead of a conventional online store.',
      challenge: 'Launching a new streetwear label with a standard product grid would spoil the mystery and exclusivity of its limited 300-piece first drop. The page needed to build anticipation ahead of launch, feel like an atmospheric 3D reveal rather than a catalog, and turn curious visitors into early listeners waiting for the drop.',
      approach: 'We prepared custom 3D garment assets in Blender and brought them to the web with Three.js and GSAP. Black charcoal surfaces and vivid red accents frame an interactive 3D showcase with scroll-driven camera motion, oversized typography, subtle grain textures, blurred shadow fragments, and ambient sound controls—revealing the story slowly from Whisper to Rumour to Voice.',
      highlights: [
        { title: 'Suspenseful 3D Hero Reveal', text: 'Opens in darkness with “The greatest story is still trapped in shadow,” staging a Blender-crafted oversized tee rendered in real time with Three.js, dramatic lighting, and GSAP entrance timelines.' },
        { title: 'Interactive 3D Garment Story', text: 'Scroll-choreographed GSAP transitions rotate and frame the 3D model across four story beats: The Cut (oversized silhouette), The Mark (puff-print branding), The Cloth (heavy cotton), and The Whisper (limited batch of 300 pieces).' },
        { title: 'Fragments From the Shadow', text: 'A hover-and-drag reveal section lets visitors brush aside blurred layers to glimpse concealed visuals—keeping the upcoming drop intentionally unfinished and mysterious.' },
        { title: 'Three Chapters. One Story.', text: 'Paces the teaser campaign across Chapter I — The Whisper (initial hints), Chapter II — The Rumour (closer look), and Chapter III — The Voice (final reveal).' },
        { title: 'Join the Journey — Waitlist Ticket', text: 'Closes with an interactive waitlist ticket where early visitors sign up to join the journey and claim their spot ahead of the final drop reveal.' },
        { title: 'Motion, Sound & Dark Atmosphere', text: 'Scroll-driven transitions, ambient audio controls, deep charcoal surfaces, and vivid red highlights combine into one cohesive, suspense-driven 3D landing experience.' }
      ],
      results: [
        { metric: 'Delivered', label: 'Upcoming suspense 3D landing page' },
        { metric: '3 Chapters', label: 'Whisper · Rumour · Voice teaser' },
        { metric: '300 Pieces', label: 'Limited first-drop narrative' }
      ],
      stack: ['Blender', 'Three.js', 'GSAP', 'WebGL', 'Scroll Animations', 'Interactive Reveals', 'Audio Controls', 'Dark Editorial UI']
    },
    {
      slug: 'damicore-freelance-os',
      title: 'Damicore — Freelancer Business Platform',
      category: 'SaaS',
      industry: 'FinTech',
      subtitle: 'SaaS · Finance & CRM',
      year: '2026',
      client: 'Damicore',
      role: 'Product Engineering · W3share Dev Team',
      status: 'Public Beta',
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
      summary: 'One platform for freelancers and small studios to manage clients, projects, GST invoices, and expenses.',
      challenge: 'Freelancers often juggle separate tools for leads, projects, invoices, and taxes. That makes it hard to see who owes money and what the business actually earns. Larger suites solve this, but they are costly and complex to set up.',
      approach: 'We built Damicore around the full client journey, from lead to paid invoice. Every record shares one data model, so revenue, balances, and budgets stay in sync. We also added GST and UPI support and full data export.',
      highlights: [
        { title: 'Revenue Overview', text: 'See collected revenue, overdue invoices, and due tasks in one dashboard.' },
        { title: 'Leads & Clients', text: 'Track prospects, deal values, and follow-ups alongside active clients.' },
        { title: 'GST Invoicing & Payments', text: 'Create GST invoices as PDFs, track partial payments, and accept UPI.' },
        { title: 'Expenses & Tax Records', text: 'Log expenses by category and see your net earnings.' }
      ],
      results: [
        { metric: 'All-in-One', label: 'From lead to payment' },
        { metric: 'GST + UPI', label: 'Ready for Indian billing' },
        { metric: 'Exportable', label: 'Your data in JSON or CSV' }
      ],
      stack: ['SaaS Platform', 'CRM', 'Project Management', 'GST Invoicing', 'UPI Payments', 'Client Portal'],
      liveUrl: 'https://damicore.com/',
      liveLabel: 'Visit damicore.com'
    },
    {
      slug: 'pookielove-couple-app',
      title: 'PookieLove — Private Couples App',
      category: 'Mobile',
      industry: 'Lifestyle',
      subtitle: 'Android App · Privacy-First',
      year: '2026',
      client: 'PookieLove',
      role: 'Product Engineering · W3share Dev Team',
      status: 'Live on Google Play',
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
      summary: 'A private Android app where couples share daily questions, games, notes, and memories in English or Hinglish.',
      challenge: 'Many couples apps rely on stressful streaks, ads, or cluttered feeds. Long-distance and Indian couples also face fixed time zones, no Hinglish support, and notifications that reveal private messages.',
      approach: 'We designed low-pressure daily activities with privacy built in. Partners pair through Google Sign-In and a WhatsApp invite, and answers stay hidden until both respond. Notifications hide message content, and a weekly Love Jar rewards time together without punishing missed days.',
      highlights: [
        { title: 'Questions & Games', text: 'Daily prompts and eight two-player games reveal answers only after both partners respond.' },
        { title: 'Private Notes & Photos', text: 'Send sealed love notes and view-once photos with screenshot protection.' },
        { title: 'Widgets & Memories', text: 'Keep hugs, photos, and shared memories on your home screen and map.' },
        { title: 'Hinglish & Privacy', text: 'Each partner chooses English or Hinglish, with no ads and data stored in India.' }
      ],
      results: [
        { metric: 'Android', label: 'Live on Google Play' },
        { metric: '8 Games', label: 'Played together' },
        { metric: 'Ad-Free', label: 'Data stored in India' }
      ],
      stack: ['Android App', 'Real-Time Sync', 'Google Sign-In', 'WhatsApp Invites', 'Home-Screen Widgets', 'English & Hinglish'],
      liveUrl: 'https://play.google.com/store/apps/details?id=com.pookielove.app'
    },
    {
      slug: 'tia-insure-platform',
      title: 'TIA Insure — Insurance Operations Platform',
      category: 'Web & Mobile',
      industry: 'Insurance & Finance',
      subtitle: 'Web Panel · Android App',
      year: '2026',
      client: 'TIA Infotech',
      role: 'Product Engineering · W3share Dev Team',
      status: 'Live',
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
      summary: 'A web panel and Android app that replaced scattered spreadsheets for industrial insurance quotes, agents, and clients.',
      challenge: 'TIA Infotech ran its insurance operations across dozens of Excel files. Quotes were calculated by hand, client records were scattered, and managers had little visibility into performance.',
      approach: 'We studied those spreadsheets and turned their rules into one system. A web panel handles policies, quotes, agents, and analytics, while the Android app lets agents work in the field.',
      highlights: [
        { title: 'Quote Calculator', text: 'Generate repeatable quotes for Fire, Business, and IAR policies.' },
        { title: 'Web Admin Panel', text: 'Manage users, plans, subscriptions, quotes, and billing in one place.' },
        { title: 'Android App', text: 'Agents can create quotes and look up history from the field.' },
        { title: 'Business Analytics', text: 'Track quote volume, active users, and plan usage.' }
      ],
      results: [
        { metric: 'Web + App', label: 'Admin panel and Android app' },
        { metric: 'Live', label: 'On the web and Google Play' },
        { metric: 'Centralized', label: 'Replaced scattered spreadsheets' }
      ],
      stack: ['Insurance Automation', 'Quote Calculator', 'Web Admin Panel', 'Android App', 'Agent Management', 'Analytics']
    },
    {
      slug: 'leadserra-whatsapp-crm',
      title: 'Leadserra — WhatsApp Sales CRM',
      category: 'SaaS · CRM',
      industry: 'Sales & Marketing',
      subtitle: 'WhatsApp Business API · CRM',
      year: '2026',
      client: 'TMD Software Pvt. Ltd.',
      role: 'Lead Project Developer',
      status: 'Live',
      isPublicLive: true,
      liveUrl: 'https://www.leadserra.com/',
      liveLabel: 'Visit leadserra.com',
      galleryLayout: 'web',
      image: './assets/images/leadserra-cover.jpg?v=1',
      gallery: ['./assets/images/leadserra-cover.jpg?v=1'],
      summary: 'A team CRM that brings WhatsApp conversations and website enquiries into one sales pipeline.',
      challenge: 'Teams selling on WhatsApp often have chats spread across personal phones. Enquiries get missed, follow-ups are inconsistent, and managers can’t see how sales are progressing.',
      approach: 'I built Leadserra as a full SaaS product in three parts: capturing leads from WhatsApp and websites, assigning and managing them across a team, and reporting on activity and conversions.',
      highlights: [
        { title: 'Shared WhatsApp Inbox', text: 'Teams handle customer conversations together inside the CRM.' },
        { title: 'Website Lead Capture', text: 'Website enquiries flow straight into the same pipeline.' },
        { title: 'Lead Assignment', text: 'Each enquiry is assigned to a team member with clear ownership.' },
        { title: 'Pipeline & Reporting', text: 'Follow leads to conversion and track team performance.' }
      ],
      results: [
        { metric: 'One Inbox', label: 'WhatsApp and website leads' },
        { metric: 'Multi-User', label: 'Role-based team access' },
        { metric: 'Live SaaS', label: 'Built at TMD Software' }
      ],
      stack: ['SaaS Platform', 'WhatsApp Business API', 'User Roles', 'Lead Capture', 'Sales Pipeline', 'Analytics']
    },
    {
      slug: 'drugventory-pharmacy-pms',
      title: 'Drugventory — Pharmacy Management & POS',
      category: 'SaaS · POS',
      industry: 'Healthcare',
      subtitle: 'Pharmacy POS · Inventory',
      year: '2026',
      client: 'Drugventory',
      role: 'Product Engineering · W3share Dev Team',
      status: 'Delivered',
      galleryLayout: 'web',
      logo: './assets/images/logo-drugventory.png',
      logoAlt: 'Drugventory logo',
      logoStyle: 'wordmark-light',
      image: './assets/images/drugventory-cover.jpg?v=1',
      gallery: ['./assets/images/drugventory-cover.jpg?v=1'],
      summary: 'A simple web app for pharmacies to handle billing, stock, expiry alerts, and daily accounts.',
      challenge: 'Older pharmacy software slowed down billing, hid low-stock and expiry warnings, and took time to learn. Sales, purchases, and balances were still tracked in spreadsheets and paper registers.',
      approach: 'We designed Drugventory around the counter workflow, with a calm dark interface suited to long shifts. Billing, stock alerts, and cash figures are always one click away.',
      highlights: [
        { title: 'Daily Overview', text: 'See today’s sales, purchases, profit, and payables at a glance.' },
        { title: 'Fast Billing', text: 'Check out with batch selection, discounts, GST, and multiple payment modes.' },
        { title: 'Stock & Expiry Alerts', text: 'Track batches and get alerts for low stock and near-expiry medicines.' },
        { title: 'Accounts & Closing', text: 'Track supplier balances and close the day without manual tallying.' }
      ],
      results: [
        { metric: 'All-in-One', label: 'Billing, stock, and accounts' },
        { metric: 'Alerts', label: 'Low stock and near expiry' },
        { metric: 'Web-Based', label: 'Access from desktop or tablet' }
      ],
      stack: ['Web App', 'POS & GST Billing', 'Batch & Expiry Tracking', 'Supplier Accounts', 'Financial Reports', 'Dark Interface']
    }
  ],

  testimonials: [
    {
      id: 'testi-damicore',
      category: 'Web & SaaS',
      quote: "It's been a really good experience working with the W3share team. They're always there whenever we have questions or need help, and they genuinely take the time to understand what we're trying to build. Special thanks to Nitesh, who's been really supportive, understands the product well, and always tries to find the right solution. Good people to work with, reliable, and focused on delivering value. I'm genuinely happy with their work and would happily recommend them.",
      name: 'Karan Verma',
      role: 'Founder, Damicore',
      website: 'https://damicore.com/',
      websiteLabel: 'damicore.com',
      caseStudyUrl: '#/projects/damicore-freelance-os',
      caseStudyLabel: 'Damicore Case Study →',
      avatar: './assets/images/client-karan-verma.svg',
      rating: 5
    },
    {
      id: 'testi-pookielove',
      category: 'Mobile Apps',
      quote: "Partnering with Nitesh and the W3share team on PookieLove made building a thoughtful, privacy-first couple app genuinely smooth. They cared about the details—from the blind-reveal games and sealed notes to Hinglish support and reliable daily performance—and always stayed proactive with the right product solutions.",
      name: 'Inderjeet Sharma',
      role: 'Creator, PookieLove',
      website: 'https://play.google.com/store/apps/details?id=com.pookielove.app',
      websiteLabel: 'Google Play Store',
      caseStudyUrl: '#/projects/pookielove-couple-app',
      caseStudyLabel: 'PookieLove Case Study →',
      avatar: './assets/images/client-inderjeet-sharma.svg',
      rating: 5
    },
    {
      id: 'testi-drugventory',
      category: 'Web & SaaS',
      quote: "Drugventory gave our pharmacy exactly what we needed—fast counter billing, clear low-stock and expiry alerts, and simple daily accounts without the clutter of old desktop software. Nitesh and the W3share team understood our workflow right away and delivered a clean system our staff picked up immediately.",
      name: 'Vishal Kumar',
      role: 'Owner, Drugventory',
      caseStudyUrl: '#/projects/drugventory-pharmacy-pms',
      caseStudyLabel: 'Drugventory Case Study →',
      avatar: './assets/images/client-vishal-kumar.svg',
      rating: 5
    },
    {
      id: 'testi-artilloit',
      category: 'Freelance',
      quote: "Nitesh is a reliable and trusted developer for freelance work. We can count on him to understand our requirements, communicate clearly, and deliver quality work on time. He has become our go-to source whenever we need dependable development support.",
      name: 'Suraj Parsad',
      role: 'Founder & CEO, Artilloit Solutions Pvt Ltd',
      website: 'https://in.linkedin.com/company/artilloit-solutions-pvt-ltd',
      websiteLabel: 'LinkedIn',
      avatar: './assets/images/client-suraj-parsad.svg',
      rating: 5
    }
  ],

  // Share a client's code with them so they can submit a review.
  reviewClients: [
    { code: 'DAM-7K2Q', project: 'damicore-freelance-os', company: 'Damicore', category: 'Web & SaaS' },
    { code: 'POO-4M9X', project: 'pookielove-couple-app', company: 'PookieLove', category: 'Mobile Apps' },
    { code: 'TIA-8R3L', project: 'tia-insure-platform', company: 'TIA Insure', category: 'Web & SaaS' },
    { code: 'LEA-5T6W', project: 'leadserra-whatsapp-crm', company: 'Leadserra', category: 'Web & SaaS' },
    { code: 'DRU-2H8N', project: 'drugventory-pharmacy-pms', company: 'Drugventory', category: 'Web & SaaS' },
    { code: 'ART-9C4P', company: 'Artilloit Solutions Pvt Ltd', category: 'Freelance' }
  ],

  team: [
    {
      name: 'Nitesh Yadav',
      role: 'Product Engineer',
      bio: 'Turns real business bottlenecks into scalable CRMs, WhatsApp automation, MCP tools, and AI-powered products.',
      image: './assets/images/hero-banner.jpg?v=3',
      imagePos: 'center 20%',
      skills: ['Node.js', 'Next.js', 'AI & MCP'],
      featured: true,
      socials: [
        { icon: 'logo-linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/in/nitesh-yadav-49859827b' },
        { icon: 'mail-outline', label: 'Email', url: 'mailto:write.niteshyadav@gmail.com' },
        { icon: 'document-text-outline', label: 'Resume', url: '#/cv' }
      ]
    },
    {
      name: 'Kanishk Sharma',
      role: 'React Native Developer',
      bio: 'Builds smooth, reliable React Native apps that bring product ideas to life on both Android and iOS.',
      image: './assets/images/team-kanishk-sharma.png',
      imagePos: 'center top',
      skills: ['React Native', 'Android', 'iOS'],
      socials: []
    },
    {
      name: 'Reepu Shah',
      role: 'Mobile & iOS Developer',
      bio: 'Crafts refined iOS and mobile apps with a native feel, fast performance, and thoughtful user experiences.',
      image: './assets/images/team-reepu-shah.png',
      imagePos: 'center top',
      skills: ['iOS', 'Mobile Apps', 'Native UX'],
      socials: []
    },
    {
      name: 'Amit Mehta',
      role: 'UI/UX & Full Stack',
      bio: 'Designs clean, intuitive interfaces and user flows, backed by full stack development to bring them to life.',
      image: './assets/images/client-amit-mehta.jpg',
      imagePos: 'center top',
      skills: ['UI/UX', 'Product Design', 'Full Stack'],
      socials: []
    }
  ],

  resume: {
    name: 'Nitesh Yadav',
    title: 'Full Stack Developer | Backend Engineer | AI & Automation',
    email: 'write.niteshyadav@gmail.com',
    phone: '+91 62390 49899',
    phoneHref: 'tel:+916239049899',
    location: 'Punjab, India',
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
