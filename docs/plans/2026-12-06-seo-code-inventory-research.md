# Tri Pros SEO + AI-answers: what the code actually ships (2026-12-06)

Read-only inventory of `main` at `8e008573d`, checked against production (`curl`, 2026-12-07 00:40 UTC).
Paths are relative to the repo root the repo root; `SITE` = `src/app/(frontend)/(site)`.
Status key: **built** · **partial** · **missing** · **broken** (built, but it hurts today).

## 0. The five things production does right now

| What prod does | Evidence | Status |
|---|---|---|
| Every public page says its canonical is the homepage: `<link rel="canonical" href="https://triprosremodeling.com"/>` on `/`, `/blog`, a trade page, a project page, `/community/join` and `/test` | Root layout sets `alternates.canonical` once ([layout.tsx:102-104](<../../src/app/(frontend)/layout.tsx#L102>)); only the funnel page overrides it | **broken** |
| The apex redirects to www with a **307** (temporary): `triprosremodeling.com/` → `www.triprosremodeling.com/` | `curl -I`, header `x-vercel-id`, so it is a Vercel domain setting, not code. `http://` apex → 308 to the https apex, then 307 to www (a chain) | **broken** |
| The code names the apex everywhere, prod serves www: `metadataBase`, canonical, `og:url`, robots `Host:` and `Sitemap:` say apex, while the served sitemap lists `https://www…` URLs | [layout.tsx:43](<../../src/app/(frontend)/layout.tsx#L43>), [robots.ts:22-23](../../src/app/robots.ts#L22); the sitemap reads `NEXT_PUBLIC_BASE_URL` ([sitemap.ts:6](../../src/app/sitemap.ts#L6)), which prod sets to www | **broken** |
| robots.txt is **Cloudflare Managed robots.txt**, prepended to ours. It blocks GPTBot, ClaudeBot, Google-Extended, CCBot, Applebot-Extended, meta-externalagent and others, and sets `Content-Signal: search=yes,ai-train=no,use=reference`. On the apex host Cloudflare serves *only* its block, with no `Sitemap:` line | `curl /robots.txt` on both hosts. Nothing in the repo; it is a Cloudflare dashboard setting | **partial** (see §3) |
| No structured data anywhere: 0 `application/ld+json` in any fetched page; no `schema.org` string in `src/` | `grep -rn "ld+json\|schema.org" src` → only unrelated hits | **missing** |

## 1. Public routes

| Route | File | Data source and page count | Metadata | Indexable / in sitemap |
|---|---|---|---|---|
| `/` | [SITE/page.tsx:9-10](<../../src/app/(frontend)/(site)/page.tsx#L9>) | static components; testimonials from constants | title `Home` → "Home \| Tri Pros Remodeling"; root description | yes / yes |
| `/about` | [SITE/about/page.tsx:10](<../../src/app/(frontend)/(site)/about/page.tsx#L10>) | constants (team, credentials) | own title + description | yes / yes |
| `/contact` | [SITE/contact/page.tsx:5](<../../src/app/(frontend)/(site)/contact/page.tsx#L5>) | constants (NAP) | own | yes / yes |
| `/experience` | [SITE/experience/page.tsx:4](<../../src/app/(frontend)/(site)/experience/page.tsx#L4>) | constants + lib | own | yes / yes |
| `/services` | [SITE/services/page.tsx:6](<../../src/app/(frontend)/(site)/services/page.tsx#L6>) | constants | title already ends in the brand → doubled | yes / yes |
| `/services/luxury-renovations` | [page.tsx:8](<../../src/app/(frontend)/(site)/services/luxury-renovations/page.tsx#L8>) | **Notion** construction catalog, ISR 180 s | doubled brand | yes / yes |
| `/services/energy-efficient-construction` | [page.tsx:8](<../../src/app/(frontend)/(site)/services/energy-efficient-construction/page.tsx#L8>) | Notion, ISR 180 s | doubled brand | yes / yes |
| `/services/luxury-renovations/[tradeSlug]` | [page.tsx:8-31](<../../src/app/(frontend)/(site)/services/luxury-renovations/%5BtradeSlug%5D/page.tsx#L8>) | Notion trades with category General Construction or Structural/Rough, minus hidden ADU ([notion-trade-helpers.ts:15-25](../../src/features/landing/lib/notion-trade-helpers.ts#L15)). **19 pages** in prod sitemap | templated: "{Trade} \| Luxury Renovations \| Tri Pros Remodeling \| Tri Pros Remodeling" (seen live); one boilerplate description for all; no canonical, no OG | yes / yes |
| `/services/energy-efficient-construction/[tradeSlug]` | [page.tsx:8-31](<../../src/app/(frontend)/(site)/services/energy-efficient-construction/%5BtradeSlug%5D/page.tsx#L8>) | Notion category Energy Efficiency. **7 pages** | same template, doubled brand | yes / yes |
| `/services/design-build`, `/services/commercial` | [design-build/page.tsx](<../../src/app/(frontend)/(site)/services/design-build/page.tsx>), [commercial/page.tsx](<../../src/app/(frontend)/(site)/services/commercial/page.tsx>) | "coming soon" shell | own title | **indexable**, not in sitemap, linked from nav ([marketing.ts:46-52](../../src/shared/constants/nav-items/marketing.ts#L46)). Commercial contradicts the residential-only requirement (R4) of the public-site epic |
| `/portfolio/projects` | [page.tsx:6](<../../src/app/(frontend)/(site)/portfolio/projects/page.tsx#L6>) | DB | own | yes / yes |
| `/portfolio/projects/[projectAccessor]` | [page.tsx:10-41](<../../src/app/(frontend)/(site)/portfolio/projects/%5BprojectAccessor%5D/page.tsx#L10>) | **DB** `projects` where `is_public` ([queries.ts:31](../../src/shared/modules/projects/core/dal/server/queries.ts#L31)), ISR 60 s. **44 pages** live | title = project code name ("Alchemy"); description = backstory; OG image = hero. No city or trade in the title | yes / yes |
| `/portfolio/testimonials` | [page.tsx](<../../src/app/(frontend)/(site)/portfolio/testimonials/page.tsx>) | coming soon | **none** → default title, root description | yes / yes |
| `/community`, `/community/commitment`, `/community/join` | [community/](<../../src/app/(frontend)/(site)/community/>) | coming soon | commitment and join have **none** (live title is just "Tri Pros Remodeling") | yes / commitment + join in sitemap |
| `/blog` | [blog/page.tsx:5](<../../src/app/(frontend)/(site)/blog/page.tsx#L5>) | hardcoded titles array ([blog.ts](../../src/features/landing/data/blog.ts)), snippets read "This is a modern house" ([blog-hero.tsx:50](../../src/features/landing/ui/components/blog/blog-hero.tsx#L50)); **no `/blog/[slug]` route**, cards link nowhere; no `<h1>` (live) | own | yes / yes (`daily`, 0.8) |
| `/privacy`, `/terms` | own pages | static | own | yes / yes |
| `/funnels/[trade]` and `{kitchens,bathrooms,complete-interior}.triprosremodeling.com` | [funnels/[trade]/page.tsx:13-37](<../../src/app/(frontend)/funnels/%5Btrade%5D/page.tsx#L13>), middleware rewrite ([middleware.ts:5-22](../../src/middleware.ts#L5)) | constants (`trade-facts`), **3 pages** | own title, OG, **self canonical to the subdomain** (the only correct canonical on the site); dynamic `opengraph-image.tsx` | indexable, not in sitemap; www path copies canonicalise to the subdomain. Meta Pixel prod-host only ([funnels/layout.tsx:15](<../../src/app/(frontend)/funnels/layout.tsx#L15>)) |
| `/test` | [test/page.tsx](<../../src/app/(frontend)/test/page.tsx>) (558-line design-system proof page) | n/a | none | **broken**: live 200, `index, follow`; robots disallows `/tests`, not `/test` |
| `/launch`, `/dev/pwa-probe`, `/proposal-flow/…` | each sets `robots: { index: false }` | | | noindex (correct) |
| `/intake`, `/auth/create-user`, `/dev/multi-step-flow` | no noindex meta; covered only by robots.txt disallow | | | partial |

No `/trades`, `/areas`, `/cities`, `/locations`, `/blog/[slug]`, `/faq` or cost-guide routes exist. City appears nowhere in any URL.

**Indexable URL count in the prod sitemap: 85** = 15 static (one is a 404) + 44 projects + 19 + 7 trades.

## 2. Metadata

| Item | Evidence | Status |
|---|---|---|
| `metadataBase` = apex | [layout.tsx:43](<../../src/app/(frontend)/layout.tsx#L43>) | built, but the wrong host while prod serves www |
| Title template `%s \| Tri Pros Remodeling` | [layout.tsx:44-47](<../../src/app/(frontend)/layout.tsx#L44>) | built; **5 pages + 26 trade pages put the brand in the title themselves**, so it appears twice (live: "Kitchen Remodel \| Luxury Renovations \| Tri Pros Remodeling \| Tri Pros Remodeling") |
| Canonical | root only, value = homepage ([layout.tsx:102-104](<../../src/app/(frontend)/layout.tsx#L102>)); no page sets its own except the funnels | **broken** |
| www vs apex | code = apex; Vercel = apex 307 → www; sitemap = www | **broken** (no single host) |
| OG / Twitter | one static 1200×630 `/company/logo/opengraph-image.png` ([layout.tsx:79-101](<../../src/app/(frontend)/layout.tsx#L79>)). Pages without their own `openGraph` inherit the homepage `og:title` and `og:url` (live on `/blog`, the trade pages and `/community/join`). Projects set only `og:image`. Funnels have a dynamic `opengraph-image.tsx` | partial |
| Page uniqueness | trade descriptions are a single template ("Professional {x} services in Southern California…"); 4 pages have no metadata; home has no own description | partial |
| `robots` meta | root `index, follow, max-image-preview: large` ([layout.tsx:105-115](<../../src/app/(frontend)/layout.tsx#L105>)) | built |
| `htmlLimitedBots: /.*/` keeps all metadata in `<head>` | [next.config.ts:18](../../next.config.ts#L18) | built (good for crawlers) |
| `hreflang`, `alternates.languages` | none | missing (English-only market, but LA has a large Spanish-speaking audience) |

## 3. Sitemap, robots, AI crawlers, llms.txt, IndexNow

| Item | Evidence | Status |
|---|---|---|
| `sitemap.ts`: 15 static routes + DB projects + Notion trades, `revalidate = 3600`, each loader in try/catch | [sitemap.ts:12-97](../../src/app/sitemap.ts#L12) | built |
| Sitemap lists `/portfolio`, which does not exist (live **404**; [roots.ts:17-21](../../src/shared/config/roots.ts#L17) says so; commit `fe419b322` "kill /portfolio phantoms" missed the sitemap) | [sitemap.ts:28](../../src/app/sitemap.ts#L28) | **broken** |
| `lastModified: now` on every static and trade entry, so it changes hourly and search engines learn to ignore it | [sitemap.ts:43, 81, 87](../../src/app/sitemap.ts#L43) | partial |
| Sitemap omits the funnels and coming-soon pages (fine); no image sitemap, no sitemap index | | partial |
| `robots.ts`: `*` allow `/`, disallow 9 prefixes, `sitemap` + `host` = apex | [robots.ts:5-23](../../src/app/robots.ts#L5) | built; `/tests` should be `/test`; `/office-tv` is added only on the unmerged office-tv branch (`bb7343859`) |
| AI crawler rules in code | none: no GPTBot, OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot, Bingbot or Google-Extended entries in `robots.ts` | missing in code |
| AI crawler rules on the edge (Cloudflare Managed) | blocks **GPTBot, ClaudeBot, anthropic-ai, Claude-Web, Google-Extended, CCBot, Applebot-Extended, meta-externalagent, Amazonbot, GoogleOther**; does **not** block OAI-SearchBot, ChatGPT-User, PerplexityBot, Bingbot or Googlebot. Training is blocked, search and answer bots are allowed. Applebot-Extended and Google-Extended blocks may limit Apple Intelligence and Gemini grounding | partial (deliberate or not: ask the owner) |
| Apex robots.txt has only the Cloudflare block: no `Sitemap:` line, no app disallows | `curl https://triprosremodeling.com/robots.txt` | **broken** (for any crawler that does not follow the 307) |
| `/llms.txt` | no file, no route; live request → 307 to www → 404 | missing |
| IndexNow key file or ping | none in `public/` or `src/` | missing |
| Bing Webmaster `msvalidate.01` | none | missing (or DNS-verified; not visible in code) |

## 4. Structured data (JSON-LD)

| Schema type | Status | What exists to feed it |
|---|---|---|
| LocalBusiness / HomeAndConstructionBusiness / GeneralContractor | **missing** | name, phone, email, license B #1076760 ([licenses.ts:5](../../src/shared/constants/company/licenses.ts#L5)), founded 2021, socials ([socials.ts](../../src/shared/constants/company/socials.ts)) |
| Organization, WebSite | missing | same |
| Service (per trade) | missing | Notion trades + scopes per trade page |
| FAQPage | missing | no FAQ content on any public page (the only "faq" is in meeting-flow programs) |
| BreadcrumbList | missing | a shadcn `ui/breadcrumb.tsx` exists but no public page uses it; no visual breadcrumbs |
| Review / AggregateRating | missing | Google 4.9 / 212, Yelp 4.87 / 49, BBB A+ ([reviews.ts:4-6](../../src/shared/constants/company/reviews.ts#L4)). Self-serving LocalBusiness ratings do not earn stars in Google anyway; the value is in entity clarity for AI |
| Article / BlogPosting, Person (author) | missing | no articles; team members in `team-members.ts` |
| ImageObject / CreativeWork for projects | missing | `projects` has city, zip, challenge/solution/result, homeowner quote, completedAt ([projects.ts:15-37](../../src/shared/db/schema/projects.ts#L15)): good case-study fields |

### Company data that would feed schema: problems found

| Problem | Evidence |
|---|---|
| **NAP conflict.** The site publishes "3526 E. Olympic Blvd, Los Angeles, CA 90023" in the footer and on `/contact`, while the SEO playbook locks a service-area business with a hidden Reseda address | [contact-info.ts:5](../../src/shared/constants/company/contact-info.ts#L5), [footer.tsx:96](../../src/shared/components/footer.tsx#L96), [contact-info.tsx:12](../../src/features/landing/ui/components/contact/contact-info.tsx#L12) vs playbook §2 Q9 |
| **Placeholder testimonials shown as real**: "Sarah & Michael Johnson, Custom Luxury Home, Westfield Estates", "David Chen, Commercial Office Building", with stock headshots, on the homepage and funnel review blocks. A legal risk under the FTC fake-review rule, a trust risk with validators, and they must never reach Review schema | [testimonials.ts:1-26](../../src/shared/constants/company/testimonials.ts#L1), used by [home/testimonials.tsx:104](../../src/features/landing/ui/components/home/testimonials.tsx#L104), [reviews-block.tsx:4](../../src/shared/domains/funnels/ui/blocks/reviews-block.tsx#L4), [testimonials-block.tsx:6](../../src/shared/domains/funnels/ui/blocks/testimonials-block.tsx#L6) |
| **Awards, certifications and memberships that look unverified** ("2021 Customer Choice Award", "2022 Excellence in Construction – AGC Chapter", "2023 Best Luxury Home Builder", LEED AP, NARI, USGBC) for a company founded in 2021, shown on `/about` via `credentials` | [awards.ts:2-4](../../src/shared/constants/company/awards.ts#L2), [certifications.ts](../../src/shared/constants/company/certifications.ts), [credentials.ts:25-37](../../src/shared/constants/company/credentials.ts#L25). Needs an owner check before any schema |
| `companyInfo.logo: '/logo.png'`: the file does not exist in `public/` | [company-info.ts:13](../../src/shared/constants/company/company-info.ts#L13) |
| The Google "review link" is a Google **search** URL, not the GBP place or review link (`g.page/r/…`), so there is no Place ID for `sameAs` or review asks | [reviews.ts:4](../../src/shared/constants/company/reviews.ts#L4) |
| No service-area list for `areaServed`: the 15 anchor cities exist only as a ZIP → city resolver for the funnel ([service-area-cities.ts](../../src/shared/constants/company/service-area-cities.ts)); the ZIP gate covers whole counties ([service-area.ts:4-8](../../src/shared/constants/company/service-area.ts#L4)) | |
| No opening hours, geo coordinates or price range anywhere | |

## 5. Content engine and internal linking

| Item | Evidence | Status |
|---|---|---|
| Blog / articles / MDX / Notion articles | no MDX packages, no post route, placeholder index only | missing |
| Trade pages | 26 Notion-driven pages; H1 = trade name (e.g. "Kitchen Remodel"); no city text, no FAQ, no cost ranges | partial |
| Project case studies | 44 DB pages; rich fields exist (challenge/solution/result, city, quote) but URL slugs are code names (`alchemy`, `cornice`), and 2 of the 44 slugs embed a homeowner's full name and city | partial |
| City / area pages | none; no city appears in any route, title or H1 | missing |
| **Trade → project links point to 404s**: "See full project" and the mini cards link to `/portfolio/{accessor}` instead of `/portfolio/projects/{accessor}`. Live: `/portfolio/alchemy` → 404; 3 such links per trade page × 26 pages | [portfolio-proof.tsx:99, 112](../../src/features/landing/ui/components/services/portfolio-proof.tsx#L99) (should use `ROOTS.landing.portfolioProject`) | **broken** |
| Pillar → trade links (`trade-card.tsx` uses `ROOTS.landing.servicesTrade`); project grid → project | built |
| Project → trade or city links, sibling-trade links, any `getInternalLinks` helper | missing |
| Breadcrumbs (visual + schema) | missing |
| Nav and footer link to 4 coming-soon pages (design-build, commercial, community ×2, testimonials) | [marketing.ts:16-68](../../src/shared/constants/nav-items/marketing.ts#L16) | partial (thin pages in the crawl) |
| Homepage H1 "Crafting Architectural Masterpieces That Stand the Test of Time": no service, no place. Home shows "Commercial Construction" card imagery | live HTML | partial (the public-site epic rewrites the homepage) |

## 6. Reviews and trust

| Item | Evidence | Status |
|---|---|---|
| Review standing constants (Google / Yelp / BBB) | [reviews.ts](../../src/shared/constants/company/reviews.ts); used in funnel hero trust badges and the meeting-flow Who-we-are step | partial: not on the public site pages, not live-synced |
| Real review widget or embed (Google Places API, GBP) | none | missing |
| Review-request automation (QStash / SMS / NPS routing) | no code; `grep review.?request` → nothing | missing |
| Testimonials | placeholders (see §4) | **broken** |
| Real homeowner quotes | `projects.homeowner_quote` column exists, shown inside project stories | partial |

## 7. Measurement

| Item | Evidence | Status |
|---|---|---|
| Google Search Console | `verification.google` reads `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` ([layout.tsx:48-50](<../../src/app/(frontend)/layout.tsx#L48>)); **no meta tag in the live HTML**, so the variable is unset in prod. Commit `7712c5b64` says the primary path is Cloudflare DNS | partial (likely DNS-verified; confirm in GSC) |
| Bing Webmaster | none in code | missing / unknown |
| GA4 / GTM / `@next/third-parties` | not in `package.json`, no `gtag` in live HTML | missing |
| Vercel Analytics / Speed Insights | not in `package.json`, no `/_vercel/insights` in live HTML | missing |
| Meta Pixel | funnels only, prod host only ([pixel-loader](../../src/shared/domains/funnels/lib/tracking/pixel-loader.tsx)) | built (funnels) |
| Call tracking (CallRail or other) | none | missing |
| Lead attribution | `customer_lead_attribution` has UTM columns, but `kind` ∈ {bina, generic, funnel} ([customers/schemas/index.ts:52](../../src/shared/entities/customers/schemas/index.ts#L52)); site forms ingest with lead source slug `website` and no landing page, referrer or UTM ([landing.router/index.tsx:15-28](../../src/trpc/routers/landing.router/index.tsx#L15)) | partial: organic leads are indistinguishable |
| Rankings / GSC data tables or scripts | none in `src/shared/db/schema/` or `scripts/` | missing |

## 8. Performance signals

| Item | Evidence | Status |
|---|---|---|
| `images.unoptimized: true`: every `next/image` ships the original file (e.g. 318 KB and 360 KB PNGs on the home services cards and blog) | [next.config.ts:7-9](../../next.config.ts#L7) | **broken** for public LCP |
| `OptimizedImage` (R2 variants, srcset, blur) used for project media | [optimized-image.tsx](../../src/shared/modules/media/core/components/display/optimized-image.tsx); used in portfolio hero, galleries, story | built (projects only) |
| Home hero is a CSS `background-image` of a 318 KB PNG (not discoverable, not prioritised) | [home-hero.tsx:47](../../src/features/landing/ui/components/home/home-hero.tsx#L47) | partial |
| Fonts: 5 Google families via `next/font` with `display: swap`, all loaded on every page incl. Dancing Script and Space Mono | [layout.tsx:11-40](<../../src/app/(frontend)/layout.tsx#L11>) | partial |
| JS: home loads 40 chunks, about 490 KB uncompressed; landing components are `'use client'` with motion; the PWA launch script and cover are in the root layout of public pages too | live measurement | partial (moderate) |
| `viewport maximumScale: 1, userScalable: false`: an accessibility failure that Lighthouse flags | [layout.tsx:124-125](<../../src/app/(frontend)/layout.tsx#L124>) | partial |
| Generic alt text, e.g. `alt="project 1"` | [photo-card.tsx:45](../../src/features/landing/ui/components/home/photo-card.tsx#L45) | partial |

## 9. Redirects

| Item | Evidence | Status |
|---|---|---|
| ADU trade → pillar, **307** (deliberate, to keep it indexed while paused since 2026-09-24) | [next.config.ts:106-112](../../next.config.ts#L106), [hidden-trades.ts:3](../../src/features/landing/constants/hidden-trades.ts#L3) | built |
| Apex → www **307** and http apex → https apex 308 → www 307 (Vercel domain config) | live headers | **broken** (should be one 301/308 to the canonical host) |
| Trailing slash | default (no slash); no config | built |
| Legacy URL redirects (old ghost pillars, `/portfolio`) | none; `/portfolio` → 404 | missing |
| Funnel subdomain rewrite | [middleware.ts](../../src/middleware.ts) | built |

## 10. What shipped, and when (git + GitHub)

| When | What | Ref |
|---|---|---|
| 2026-05-20 | The only SEO code commit: data-driven sitemap, 1200×630 OG image, `metadataBase`, root canonical, GSC verification prop, robots disallows | `7712c5b64` "feat(seo): foundation" |
| 2026-05-20 | The `docs/seo/` playbook, keyword map, sprint, competitor and LLM-citation docs | `ec16ec7ef`, `8c61638e2` |
| 2026-05-29 | Coming-soon hero state for unfinished pages | PR #241 (coming-soon hero state) |
| 2026-06-22 | Removed the phantom `/portfolio` route from ROOTS and robots, but not from the sitemap | `fe419b322` |
| 2026-09-24 | ADU paused on the public site (307) | `3e542847a`, PR #286 (ADU pause) |
| open | Issue #222 (SEO ROOT master tracker), the **only** `area:seo` issue; no SEO sub-issues or PRs since May | `gh issue list --label area:seo` |
| pending | `/office-tv` robots disallow on branch `feat/office-tv-mode` | `bb7343859` |

`git log -i --grep seo` returns only those three May commits plus unrelated matches ("reason", "chose").

## 11. The May 2026 sprint vs code

The sprint never started: its header still reads "Sprint start: TBD" ([30-day-sprint.md:5](../../docs/seo/30-day-sprint.md#L5)), every box is unchecked, every issue is `[TBD]`.

| Sprint deliverable | Code status | Evidence |
|---|---|---|
| Technical audit baseline (1.1) | not built | no `docs/seo/audit-baseline-*.md` |
| GA4 install (1.2) | not built | §7 |
| Bing + IndexNow (1.3) | not built | §3 |
| CallRail (1.4) | not built | §7 |
| GBP request access (1.5) | not visible in code (operator task); the review URL is still a search URL | reviews.ts:4 |
| Vercel Analytics + Speed Insights (1.6) | not built | §7 |
| Lead-source fields incl. `seo-organic` (1.7) | partial: UTM columns exist for funnel and Bina leads; no landing page, referrer, search query or `seo-organic` kind; site forms capture none | §7 |
| llms.txt (1.8) | not built | live 404 |
| Schema bundle `src/shared/components/seo/schema/` (1.9) | not built | directory does not exist |
| Citations, Cloudflare audit (1.10, 1.11) | operator tasks; Cloudflare Managed robots.txt is active, which the sprint does not mention | §3 |
| `/trades/[trade]` + `/trades/[trade]/[city]` (2.1) | not built | no `src/app/**/trades` |
| Programmatic template (2.2), cost calculator (2.3), conversion components (2.4) | not built | no `src/shared/components/seo/` |
| 301 map `/services/*/[trade]` → `/trades/*` (2.5) | not built | only the ADU 307 |
| Sitemap for tiers (2.6) | not built (the sitemap still has the May shape) | sitemap.ts |
| `getInternalLinks` (2.7) | not built | grep finds nothing |
| 5 Tier 1 trade pages (3.1-3.7) | not built | |
| 6 city hubs (4.1) | not built | |
| Reviews engine (4.2) | not built | |
| First cost-guide post (4.3) | not built | no `/blog/[slug]` |
| Outreach and KPI standup (4.4-4.7) | off-code | |

### Stale references

- ⚠️ Stale ref: `docs/seo/playbook.md:157` lists `/portfolio` as the "Portfolio index", but the code at `src/shared/config/roots.ts:17-21` says there is no `/portfolio` route, and prod returns 404. `src/app/sitemap.ts:28` still lists it.
- ⚠️ Stale ref: `docs/seo/playbook.md:164` says robots disallows `/auth-flow/*` and `/tests/*`, but `src/app/robots.ts:9-19` disallows `/auth` and `/tests`, while the real route is `/test`, which is live and indexable. `/launch` and `/dev` are disallowed but missing from the doc.
- ⚠️ Stale ref: `docs/seo/playbook.md:43,240` lock a service-area business with a **hidden** Reseda address, but `src/shared/constants/company/contact-info.ts:5` publishes 3526 E. Olympic Blvd, Los Angeles 90023 site-wide (footer, `/contact`).
- ⚠️ Stale ref: `docs/seo/30-day-sprint.md:136,198,210` and `playbook.md:267` (the GBP description) feature ADU, but `src/features/landing/constants/hidden-trades.ts:3` hides ADU from the public site (paused since 2026-09-24).
- ⚠️ Stale ref: `docs/seo/30-day-sprint.md:250` triggers the reviews engine on meeting status `project-complete`, but no such status exists in `src/shared/constants/enums/` (projects use `completed` in `pipelines.ts:63`).
- ⚠️ Stale ref: `docs/seo/30-day-sprint.md:331` says "Sitemap already gracefully handles" Notion failures. That is true ([sitemap.ts:66, 93](../../src/app/sitemap.ts#L66)), but the sprint and the LLM doc never account for Cloudflare's managed robots.txt, which already blocks GPTBot, ClaudeBot and Google-Extended at the edge.
- Note: `docs/seo/30-day-sprint.md:54` says "GSC already verified ✓". The code cannot confirm it: the meta-tag path is empty in prod, and DNS verification is plausible but invisible from here.

## Biggest gaps

The 10 most consequential, ranked by harm to Google ranking and AI citation:

1. **Every page's canonical points to the homepage** ([layout.tsx:102-104](<../../src/app/(frontend)/layout.tsx#L102>)). Google is told the 26 trade pages and 44 case studies are duplicates of `/`. This is a one-line root fix plus a per-page `alternates.canonical`, and it comes first.
2. **No single canonical host.** Code says apex, Vercel 307s apex → www, and the sitemap emits www. Pick one (www is what is served), make the redirect a 301/308, and point `metadataBase`, robots and the sitemap at it.
3. **Zero structured data.** No LocalBusiness/GeneralContractor (with license number, `areaServed`, `sameAs`), Service, FAQPage, BreadcrumbList or Article. This is the main machine-readable signal AI answer engines and the local pack lean on.
4. **No city or location pages, and no city in any title or H1.** The locked `/trades/[trade]/[city]` and `/areas/[city]` architecture was never built, though the DB already holds project city, zip and case-study fields to give each page unique evidence.
5. **NAP conflict and an unclaimed GBP identity.** A public Olympic Blvd address against the playbook's hidden-Reseda service-area decision, and no Place ID or `g.page` link. Local-pack ranking and AI entity matching both depend on one consistent NAP.
6. **Fake placeholder testimonials and unverified awards and certifications** shown as real (homepage, funnels, `/about`). An FTC and trust risk, and they block any Review or Organization schema. Replace them with real Google and Yelp reviews and verified credentials.
7. **No answer-shaped content.** The blog is a placeholder with no post route; trade pages have no FAQs, costs, permits or process detail; the H1s are generic. AI assistants cite pages that answer the question directly, and there are none.
8. **Broken internal links and thin pages in the crawl.** Trade pages link to `/portfolio/{accessor}` (404, ~78 links); the sitemap lists a 404 `/portfolio`; `/test` is indexable; 4 coming-soon pages sit in the nav and sitemap, with duplicate default titles and doubled brand titles on 31 pages.
9. **AI-crawler policy is decided by Cloudflare's defaults, not by us.** GPTBot, ClaudeBot, Google-Extended and Applebot-Extended are blocked at the edge, there is no `llms.txt`, no IndexNow and no Bing verification. Search bots (OAI-SearchBot, PerplexityBot, Bingbot) are allowed, but the owner should make this choice on purpose and put the result in `robots.ts`.
10. **No measurement.** No GA4, no Vercel Analytics or Speed Insights, no call tracking, and website-form leads carry no landing page, referrer or UTM (`kind` cannot say "organic"). The epic cannot prove SEO leads or watch Core Web Vitals, which also suffer from `images.unoptimized: true`.
