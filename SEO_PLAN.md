# Content & SEO Execution Plan — Nitesh Yadav / w3share Dev Team

## 1. Content Audit Findings (Before)
- Remaining template placeholders (`Drew Hays`, `Queens, NY`, `Alexis Brown Jr.`, `8+ years`, `Dummy Live Demo`, `drew_hays_reviews_v1`) appeared inside `data.js`, `views.js`, and `ui.js`.
- Featured case studies did not yet reflect Nitesh Yadav's real delivered work (**Leadserra**, **Estorra.io**, **Alumetal**, **UNINQ University**, **MCP Integrations**, **OCR Card Scanning**).
- Homepage **About Me** & **Skillset** tabs still used generic design-agency wording instead of real Full Stack, Backend, WhatsApp CRM, AI/MCP, and Cloud capabilities.

## 2. Content Overhaul Strategy
- **Core Positioning**: Senior Full Stack, Backend & AI Automation specialist (**Nitesh Yadav**) leading **w3share Dev Team**—an independent freelance collective delivering agency-grade engineering directly with zero mediator cost.
- **Target Keywords**:
  - Primary: `Nitesh Yadav`, `w3share Dev Team`, `Full Stack Developer India`, `Backend Engineer`, `AI & Automation Developer`
  - Service: `WhatsApp Business API CRM developer`, `MCP integration developer`, `Agentic AI CRM`, `Node.js Next.js freelancer`, `Custom CRM development`, `OCR automation`, `Affordable freelance dev team`
- **Voice & Copy Rules**: Specific, outcome-driven, zero fluff, direct founder-to-builder tone, clear CTAs leading to `#/quote` or `#/contact`.

## 3. Technical & On-Page SEO Plan
- Complete `<head>` meta tags: title, description, keywords, author, robots, theme-color, Open Graph, Twitter/X Cards.
- Valid `application/ld+json` `@graph`: `Person`, `Organization`, `WebSite`, and `FAQPage`.
- Per-route dynamic meta updater inside `app.js` (title, description, OG, Twitter, canonical) for all 11+ routes.
- `<noscript>` semantic HTML summary so crawlers without JS execution still index core bio, services, projects, and contact info.
- Add `robots.txt`, `sitemap.xml` (update domain placeholder upon deployment), and `site.webmanifest`.
- Clean image `alt` descriptions, proper single `<h1>` per view, logical `<h2>`/`<h3>` hierarchy, and descriptive internal anchor text.

## 4. Post-Deployment Recommendations (Next Steps)
1. Replace `https://w3share.dev/` in `index.html`, `robots.txt`, and `sitemap.xml` with your live custom domain.
2. Submit `sitemap.xml` in **Google Search Console** and **Bing Webmaster Tools**.
3. If deploying on Vercel, Netlify, Cloudflare Pages, or Nginx, consider switching `#/` hash routes to clean History API URLs (`/about`, `/services`, `/projects/...`) with a static fallback or build-time prerendering for peak crawlability.
4. Swap placeholder team member photos/names (`Rohan Verma`, `Ananya Sharma`, `Karan Mehta`) with real teammates as they join.
5. Add verified client names/logos and real project URLs/screenshots as you receive permission.
