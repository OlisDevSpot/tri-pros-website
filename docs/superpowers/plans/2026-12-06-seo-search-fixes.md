# Search fixes — Plan Tracker

> **Status**
> - Stage: shaped, not started · P1, ready for its lane (Oliver, 2026-12-07)
> - Built on: `main` at `8e008573d` · Verified at: 2026-12-06 (every fault below checked against the code and production in `docs/plans/2026-12-06-seo-code-inventory-research.md`) · issue #421, a plan under the SEO and AI answers epic (#420)
> - Done: —
> - Next: Oliver sets the apex domain to redirect permanently to `www` in Vercel (task 1 waits on it); tasks 2–6 can start without it
> - Open: none of the epic's open rows bind this plan
> - Blocked: —

**Binds:** the epic tracker `docs/plans/2026-12-06-seo-epic.md`, rows SEO-D1 (one address) and SEO-W2 (this plan ships alone, straight to `main`). Read the code inventory's §0–§3 and §9 before starting; it names each fault with its file and line.

## Tasks

- [ ] **1. One address: `www.triprosremodeling.com`**
   - Oliver: in Vercel, the apex redirects to `www` permanently (308), not the 307 it uses today; the `http://` apex reaches `www` in one hop.
   - Code: `metadataBase` (`src/app/(frontend)/layout.tsx:43`), robots `host` and `sitemap` (`src/app/robots.ts:22-23`) and the sitemap (`src/app/sitemap.ts:6`) read one base URL, the one production serves. Check where `APP_HOSTS` and `ROOTS` (`src/shared/config/roots.ts`) already hold it before adding anything.
   - Done when: `curl -I` on the apex shows one permanent hop to `www`, and the live canonical, `og:url`, robots and sitemap all name `www`.
- [ ] **2. A canonical per page**
   - The root layout sets `alternates.canonical` to the homepage for every page (`layout.tsx:102-104`). Each public page names its own path instead; the dynamic routes (trades, projects) name theirs from their params. The funnels already set their own and stay as they are.
   - Pages without their own `openGraph` inherit the homepage's `og:title` and `og:url`: each page's Open Graph follows the page.
   - Done when: the live canonical on `/`, `/blog`, a trade page and a project page each names that page.
- [ ] **3. Titles and descriptions**
   - The title template already adds "| Tri Pros Remodeling" (`layout.tsx:44-47`); 5 pages and the 26 trade pages add it again. Remove the second.
   - `/portfolio/testimonials`, `/community/commitment` and `/community/join` have no metadata; the homepage has no description of its own.
   - The 26 trade pages share one templated description: each gets one written from its trade's catalog data, never invented.
- [ ] **4. Links that 404**
   - `src/features/landing/ui/components/services/portfolio-proof.tsx:99` and `:112` link to `/portfolio/<accessor>`; the route is `/portfolio/projects/<accessor>`. Use `ROOTS.landing.portfolioProject`.
   - Then crawl the sitemap's pages for any other internal link that 404s.
- [ ] **5. The sitemap**
   - Drop `/portfolio` (`sitemap.ts:28`), which 404s, and the coming-soon pages.
   - `lastModified` is `now` on every static and trade entry (`sitemap.ts:43, 81, 87`): give each a true date (a project's update time; for static and trade pages, none rather than a false one).
- [ ] **6. Pages that should not be indexed**
   - `/test` is live and indexable; robots.txt disallows `/tests`, not `/test`. Mark it `noindex`, and fix the robots entry.
   - `/intake`, `/auth/create-user` and `/dev/multi-step-flow` rely on robots.txt alone: each gets `noindex`.
   - The coming-soon pages (`/services/design-build`, `/services/commercial`, `/portfolio/testimonials`, `/community/*`) get `noindex` while they are coming soon. Whether they leave the nav is the public site epic's call.

- [ ] **7. Placeholder testimonials and unverified credentials come down** (Oliver, 2026-12-07: yes to removing "the placeholders and anything not real now")
   - `src/shared/constants/company/testimonials.ts` holds invented customers ("Sarah & Michael Johnson", "David Chen, Commercial Office Building") with stock headshots, shown on the homepage (`home/testimonials.tsx`) and the funnels (`reviews-block.tsx`, `testimonials-block.tsx`). Remove them and the sections that show them; real Google reviews replace them in a later plan, never invented ones.
   - `awards.ts` and `certifications.ts` (shown on `/about` through `credentials.ts`): remove every entry Oliver has not confirmed as real by the time this task runs; ask him for the list first.
- [ ] **8. The funnels stay out of search** (epic row SEO-D10)
   - The Showcase funnel pages (`/funnels/[trade]` and the `kitchens.`, `bathrooms.` and `complete-interior.` subdomains) get `noindex`; their own canonical and the Meta Pixel stay as they are.

**Not in this plan:** structured data, the AI-crawler policy, `llms.txt` and IndexNow (the AI answers plan); the review counts in `reviews.ts`, which need Oliver's real per-platform numbers (the company facts plan); `images.unoptimized` and other speed work.

**Verify:** `pnpm tsc` and `pnpm lint`; on the PR's preview, `curl` each page type for its canonical, title, `og:url` and robots meta; the sitemap lists only pages that return 200.

## Rulings

| # | Ruling | Owner's words | Date |
|---|---|---|---|
| 1 | P1, ships alone straight to `main`; Oliver sets the Vercel redirect himself | "Yes to all else" (round 1, Q13) | 2026-12-07 |
| 2 | Placeholder testimonials and credentials not confirmed real come down in this plan | "Yes to all else" (round 1, Q5) | 2026-12-07 |
| 3 | The funnel subdomains are marked noindex | "Yes to all else" (round 1, Q12) | 2026-12-07 |
