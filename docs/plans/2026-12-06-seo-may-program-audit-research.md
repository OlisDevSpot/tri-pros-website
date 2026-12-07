# SEO + AI answers: audit of the May 2026 SEO program (docs, issues, PRs)

Read-only audit, 2026-12-06, `main` at `8e008573d`. Inputs: all of `docs/seo/`, issue #222 (SEO master tracker: body, comments, sub-issues), `gh issue list --label area:seo`, `gh pr list --search seo`, the business docs, the live epics, the company constants and the trade catalog. Nothing was edited or posted. Code is covered by another agent; code is cited here only where it settles a business fact.

## The short version

- **The whole program was written in one sitting (2026-05-19/20) and never started.** Issue #222 (SEO master tracker) has 0 sub-issues, 0 comments, and is the only `area:seo` issue. No "Issue: [TBD]" in `docs/seo/30-day-sprint.md` was ever filled and no box was ticked. The only SEO work that shipped is one direct commit on 2026-05-20 (`7712c5b64`, sitemap, robots, metadata, GSC verification).
- **The business moved under it.** Energy efficiency is now "the specialty… our bread and butter" (`docs/plans/2026-11-05-gogreen-financing-epic.md:23`, GG-D1). The old program bet on kitchen, bath and ADU, and explicitly excluded roofing and windows (`docs/seo/playbook.md:93`). ADU has been off the public site since 2026-09-24 (`src/features/landing/constants/hidden-trades.ts:3`).
- **The site's job changed too.** The public site now serves the *validator* (someone checking Tri Pros after a call or ad) first, with one action site-wide, "Book a home visit" (`docs/plans/2026-10-02-public-site-transformation-epic.md:12,15`). The playbook made SEO the "primary" lead channel with a "Get Free Estimate" conversion stack (`playbook.md:41-42, 299`).
- **Several "targets" are already met or obsolete.** The constants show 212 Google reviews at 4.9 (`src/shared/constants/company/reviews.ts:4`), but the playbook's month-12 goal was 80. The plan expected no Meta ads (`playbook.md:402`), and Meta ads are now an in-house epic.
- **Of the 24 decisions:** 4 still hold as principles, 10 are stale, and 10 need the owner to answer again (table in §1). Nearly all the keyword and competitor research is unverified estimate ("pre-Ahrefs gut-checks", `keyword-map.md:42,50`), and none of it covers the energy trades.
- **Recommendation for issue #222:** open a new `Epic` issue and close #222 as superseded. Reasons in §6.

---

## 1. The 24 decisions of 2026-05-19

Verdicts: **Holds** (keep as is or as a principle) · **Stale** (contradicted by today's business or code; replace) · **Re-confirm** (could still be right, but the ground moved; the owner answers again).

| Q | Decision (May) | Verdict | Why, with evidence |
|---|---|---|---|
| Q1 | Trade focus: kitchen + bath + ADU | **Stale** | Energy efficiency is the specialty (GoGreen epic:23, GG-D1). The company overview lists the energy trades (roofing, insulation, windows and doors, HVAC) and the general ones (bath, kitchen, flooring, paint, decking, foundation) (`docs/company/overview.md:26-42`, `PRODUCT.md:58-61`). ADU is hidden (`hidden-trades.ts:3`). A restore was approved 2026-10-30 but not done (memory; the code still hides it). The live Showcase funnels are kitchens, bathrooms and complete-interior (`src/shared/domains/funnels/constants/slugs.ts:9`). |
| Q2 | 15 anchor cities, expand later | **Re-confirm** | The principle (no thin city pages on a young domain) holds. But the real service area is 750 ZIPs: all of LA, Orange County north of Laguna, Ventura, the western San Bernardino and Riverside strips, and Rosamond (`src/shared/constants/company/service-area-zips.ts:2-4`). The 15 were picked from a 39-project snapshot (Q12) and need re-picking from real lead and sale data. |
| Q3 | Anchor: Westside, the San Fernando Valley, the San Gabriel Valley, Antelope Valley and the Inland Empire, within 35 miles of Reseda (91335) | **Stale** | The public office address is 3526 E. Olympic Blvd, Los Angeles 90023 (`contact-info.ts:5`, present since 2025-12). Yelp and BBB list the company as "Los Angeles" (`reviews.ts:5-6`). Nothing in code or docs puts the business at Reseda. |
| Q4 | Matrix: 5 trades × 15 cities = 75 cells (kitchen, bath, ADU, addition, garage conversion) | **Stale** | Follows Q1 and Q2. Whether additions and garage conversions are still sold is unknown: `addition` and `garage` exist in the catalog (`src/shared/modules/construction/core/constants/trade-slugs.ts:3,18`), but no funnel, program or recent doc mentions them. |
| Q5 | URLs `/trades/[trade]/[city]` for SEO + `/services/[positioning]` for brand | **Re-confirm** | Trade pages today live at `/services/{luxury-renovations,energy-efficient-construction}/[tradeSlug]` and have been in the sitemap since May (`src/app/sitemap.ts:72-89`), so moving them means 301s. The "services / trades index" sub-project (E5) of the public-site epic owns this page family (`public-site epic:63`). Decide once, inside E5. |
| Q6 | In-house + Claude + tools (~$700/mo) | **Re-confirm** | No tool was ever subscribed (no Ahrefs, CallRail or BrightLocal trace in issues, PRs or code). Work now runs as lanes with Claude agents (`CLAUDE.md` GitHub workflow, the AI-native SDLC epic #315). The budget is still unanswered. |
| Q7 | SEO is the primary channel: 30–60 leads/mo, $1.5–3M by month 12 | **Stale** | Lead generation is "outbound-first" (`PRODUCT.md:53`). "The website serves the in-home meeting" (`PRODUCT.md:123`). The site is validator-first (public-site epic:12). Paid effort now goes into the Meta in-house epic. The targets had no baseline and were never measured. |
| Q8 | Full conversion stack: sticky "Get Free Estimate", 4-field form, cost calculator, financing tile, booking modal | **Stale** (in part) | One CTA, "Book a home visit", sticky on phones (public-site epic:15, R8 :34). Showcase surfaces never say "get a quote" and never show pricing (`docs/marketing/showcase-offer.md:55-63`). Public sections are full-bleed "cinema", not panels of cards (memory, the same verdict as public-site epic round 2 :72). Still holds: sticky on phone, real photos, reviews, FAQ answers. |
| Q9 | Google Business Profile as a service-area business, hiding the Reseda home address | **Re-confirm** | The public NAP (name, address, phone) uses the Los Angeles 90023 office (`contact-info.ts:5`). If that is a real, staffed office, a listing that shows the address may be correct. The planned claim of the older listing through Request Access has no recorded outcome, yet 212 Google reviews are on file (`reviews.ts:4`). |
| Q10 | Reviews: 3–5/mo through a custom in-house build, with an NPS score routing who gets the Google link | **Re-confirm** | The count already exceeds the month-12 target (212 against 80, `playbook.md:273`). The design sends only scores of 9–10 to Google and ≤6 to a private form (`playbook.md:278-280`). Asking only happy customers is review gating, which Google's review policy forbids (verify the current wording). The trigger, "meeting status `project-complete`" (`playbook.md:276`), does not exist. SMS now goes through VoIP / Twilio home-visit messaging. |
| Q11 | Programmatic pages driven by the projects database, with mitigations | **Holds** (principle) | "Programmatic SEO survives only if pages have unique entities" (`playbook.md:585`) is more true after Google's 2024 scaled-content policy. The building blocks exist: projects can be shown on or hidden from the portfolio (`61386d026`), and each project has a project story (`GLOSSARY.md:113`) and media phases (`GLOSSARY.md:114`). |
| Q12 | Database density: 39 public projects; 9 of the 15 cities empty | **Stale** | A May snapshot. `companyInfo.numProjects` says 520 (`company-info.ts:17`), but the public portfolio count by city is unknown today. Re-run from dev or the projects table. Never prod without consent. |
| Q13 | Strategic hybrid ("Path C"): a city × trade page ships only with ≥1 real project | **Holds** (rule) | Keep the rule. The city list falls with Q2 and Q3. |
| Q14 | Tracking layers L1–L3 now, L4 multi-touch in months 4–6 (GA4, CallRail, lead-source fields) | **Re-confirm** | Part of it now exists in another shape. The `customer_lead_attribution` table carries UTM fields for funnels (`src/shared/db/schema/customer-lead-attribution.ts:16-25`). The Analytics page reports per lead source, and a lead is credited to its first source forever (analytics epic C2 :42). Gaps: website forms skip attribution and write `city='Unknown'` (`src/trpc/routers/landing.router/index.tsx:114,151,163`; analytics epic §4.1 :176,179). CallRail overlaps the Meta epic's lead-handling workstream (MK5, GoHighLevel calls and recordings) (`docs/plans/2026-11-16-meta-ads-in-house-epic.md:11,21`). |
| Q15 | AI/LLM investment: heavy (Q&A content, schema, Reddit/Quora, digital PR) | **Re-confirm** | The new epic is SEO + AI answers, so the priority probably goes up. The tactics need refreshing (§2) and the target queries were all ADU or kitchen in Encino/Sherman Oaks (`llm-citation-strategy.md:299-307`). |
| Q16 | Links: BrightLocal citations, HARO, partner outreach, sponsorships, PR | **Re-confirm** | Nothing started. HARO has changed hands since May (verify). Outreach needs a named human, and Q20's operator was never named. |
| Q17 | Blog: 3–4 posts/mo at 2,000–3,500 words, topic-clustered | **Re-confirm** | No posts exist. `/blog` renders nine placeholder titles (`src/features/landing/data/blog.ts:1-11`). One of them ("Last Chance: Government Rebates … End Soon") breaks both the urgency rule (GG-D23, gogreen epic:45) and Showcase's no-rebate rule. Word-count targets are dated: answer-first and real authorship matter more. Who signs is unanswered. |
| Q18 | Phasing: authority first, aggressive (trade head pages by month 2, city hubs by month 3) | **Stale** | The calendar never started. Re-phase in the new epic. |
| Q19 | KPIs: full leading and lagging stack, weekly standup, kill criteria | **Holds** (structure) | The structure is good, the canary especially (`playbook.md:549-552`). The numbers are stale: reviews 30/50/80 are already exceeded, and nothing has a baseline. Re-base from 60 days of Search Console data. |
| Q20 | One internal marketing operator at 20+ hrs/wk | **Stale** | Never designated. Issue #222's "Designate internal marketing operator" is unchecked. Execution is Claude agents plus Oliver's review. Human-only parts still need names (§5 J). |
| Q21 | 30-day sprint at the aggressive pace | **Stale** | Never started (§3). |
| Q22 | Investment: lean, ~$700/mo tools | **Re-confirm** | Unspent. The tool choice is open (§5 H). |
| Q23 | Paid: Google Local Services Ads at $1.5k/mo from month 1, Google Ads search in months 3–6, "NOT doing Meta ads" | **Stale** | Meta ads are now an in-house epic (Meta epic). No trace of Local Services Ads. Paid search belongs with the Meta / paid epic, not SEO. |
| Q24 | Email and referral engine deferred (until 20 closed deals or month 9) | **Holds** (as out of scope) | Keep it out of the SEO epic. Referral and existing-customer programs live in `docs/programs/`. |

**Post-grilling decisions**

- **Final anchor list (Santa Monica → Palmdale)** — **Stale**, falls with Q2/Q3. Trap: `src/shared/constants/company/service-area-cities.ts:9` gives `playbook.md §9.1` as the source of the funnels' ZIP→city map. Code cites a doc that this epic will supersede.
- **Claim the older Google listing through Request Access** — **Re-confirm**. No issue, comment or doc records the outcome.
- **What the playbook said not to do (§3.2, `playbook.md:93-99`)** — mostly **Stale**. Roofing and windows are now core energy trades (overview :30-33; `src/shared/modules/construction/core/constants/trade-bill-cuts.ts:5-13`). "Multi-trade generalist positioning — diluted authority" conflicts with "a general construction company, but [energy efficiency] is our specialty" (GG-D1). Still holds: no solar ever (memory; Meta epic non-goal :12; public-site R3 :25), residential only (R4 :26), no link buying or networks of fake blogs.

---

## 2. Old research worth keeping

### Keyword map (`docs/seo/keyword-map.md`)

| Keep as a starting point | Dated or unverified |
|---|---|
| Intent classes and the page each one belongs to (§1, :68-75) | **Every volume and difficulty score is an estimate.** "pre-Ahrefs gut-checks based on industry benchmarks" (:50). Ahrefs was never bought. Treat as zero data. |
| The research pipeline per page (:77-85). It is tool-agnostic and works with DataForSEO or Search Console | **No energy-efficiency keywords at all.** No HVAC, attic insulation, radiant barrier, windows, cool roof, Cool Life paint, dryscaping or GoGreen. The specialty is missing from the map. |
| The supporting-keyword pattern for city × trade pages (:254-263) | Whole sections for ADU, additions and garage conversion (§3.3-3.5, :141-174), plus ADU law posts (AB 2221, SB 9, :314-315) |
| **The branded query list (§7, :333-340)**: "tri pros remodeling reviews", "is tri pros remodeling legit". These are exactly the validator's questions and the first AI-answers targets | Seasonality (§9) cites Google Trends with no data. City volumes (:184-200) are invented to the unit. |
| Negative keywords (§8, :348-355), minus the solar mention | Solar named in the avoid lists (:108, :355). The public-site epic asks for this file to be cleaned of solar (:111). Slugs are dated "-2026". |
| Refresh schedule (§10) | "ladwp rebates" (:316) is usable only under Assistance-program wording, never on Showcase surfaces |

### Competitor analysis (`docs/seo/competitor-analysis.md`)

| Keep | Dated or unverified |
|---|---|
| The A/B/C framing: national lead brokers, regional multi-location firms, local single shops (§2) | **All named competitors are "likely… validate via Ahrefs"** (:43-50, :57-60) and were never validated. They are kitchen and ADU competitors. |
| The per-query method: top 10 + local pack + **AI Overview citations** + People Also Ask (§3.1, :70-78). That is the right capture for an AI-answers epic | Energy competitors are absent: HVAC, window and roofing shops, and other GoGreen Home contractors |
| Content-gap ideas that now fit the energy specialty: city permit timelines, **rebate and utility eligibility** (LADWP vs SCE matters for cool roofs, GoGreen Q11), honest cost breakdowns (needs the pricing ruling in §5 D1), neighborhood pages, Spanish (§5, :165-173) | Local-pack "characteristics" (:140-144) are unsourced assertions |
| The defensive monitoring list (§7) | Refresh cadence tied to Ahrefs |

### LLM citation strategy (`docs/seo/llm-citation-strategy.md`)

| Keep | Dated or unverified |
|---|---|
| Real person byline, every figure pulled from `src/shared/constants/company/` (:157, updated in September) | Market stats "1.2B queries/mo", "AI Overviews on ~40%", "22% of under-40s" (:12-14) have no source |
| Question-shaped sections with a direct first-sentence answer (§2.1). It still works for AI Overviews and answer engines | `/llms.txt` "increasingly respected" (:36, :159-200). No major answer engine has confirmed it reads the file (verify). Cheap, but not a lever. |
| Reddit/Quora rules: real identity, disclose, 80/20, no naked links (:220-226) | "Schema parsed 10x more efficiently" (:29) is unsourced. FAQPage and HowTo rich results were cut back by Google in 2023 (verify). Schema still helps machines read the page, but it is not a SERP feature for a contractor. |
| The monthly query panel across engines and its log format (§3.1, :295-317). Re-aim it at validator and energy queries | Every target query is ADU or kitchen in Encino or Sherman Oaks. "39+ public projects" claims (:93, :265) |
| Wikipedia: "Don't fake this" (§2.9) | **Bing Copilot is not covered.** Copilot, and in part ChatGPT search, answer from Bing's index, so Bing Webmaster Tools + IndexNow (sprint 1.3) matter more for AI answers than the doc assumed. Local AI answers also lean on Google Business Profile, Yelp and BBB, where Tri Pros is already strong (`reviews.ts:4-6`). |

### Insider tips (`playbook.md:572-585`)

Keep: #1 (pages with high impressions and low click-through first), #5 (request indexing), #10 (geo-grid rank tracking, if budget allows) and #12 (unique entities).

Verify or drop:
- **#2** "Offer posts rank for 7 days": unsourced.
- **#3** pre-seed Business Profile Q&A: Google has been winding down Q&A (verify).
- **#4** EXIF geotags "8–15% bonus": Google has said EXIF location is not a ranking factor. Drop it.
- **#11** Yelp "slow drip": Yelp's rules discourage asking for reviews at all.
- **#8** answer-first with a price: conflicts with the no-public-pricing rules until §5 D1 is answered.

---

## 3. What was promised vs what happened

**Records:** issue #222 has no sub-issues (`gh api …/issues/222/sub_issues` returns `[]`) and no comments. `gh issue list --label area:seo --state all` returns #222 alone. `gh pr list --search seo` returns one PR, #241 (coming-soon hero states, merged 2026-05-29). It kept six unfinished marketing pages "200-OK and SEO-indexable". Two of those pages are `/services/commercial` and `/services/design-build`, which the residential-only rule now excludes (public-site R4).

| Promised (sprint / issue #222) | What docs, issues and git show |
|---|---|
| Week 1: technical audit, GA4, Bing Webmaster Tools + IndexNow, CallRail, Vercel Analytics, lead-source fields, `llms.txt`, schema bundle, BrightLocal, Cloudflare audit | **Partly done, outside the sprint:** commit `7712c5b64` (2026-05-20, pushed directly to `main`, no PR) shipped the sitemap from data, robots, metadata, OG image and Search Console verification. Funnel UTM capture arrived in June–July as `customer_lead_attribution`, which covers funnels but not website forms. **Not found anywhere** (issues, PRs, `rg` on `src/`): GA4, Bing/IndexNow, CallRail, Vercel Analytics, `llms.txt`, JSON-LD, BrightLocal, the audit doc `docs/seo/audit-baseline-*.md`. The code audit should confirm. |
| Week 2: `/trades` + `/areas` routes, page template, cost calculator, conversion components, 301 map, sitemap, internal links | None. No `/trades` or `/areas` routes. The Remodel ROI calculator (Sept) is an internal sales tool, not this. |
| Week 3: five trade head pages | None |
| Week 4: six city hubs, reviews engine, first cost guide, HARO, partners, sponsorship, first KPI review | None. No KPI comment on issue #222. |
| Cross-cutting: Request Access on the old listing, name an operator, decide on Ahrefs, remove ghost pillars, backfill the projects database | The sitemap stopped listing the ghost pillars (`7712c5b64`). The other four have no record. |
| Month 4 canary (30K impressions/mo) and month-12 targets | No measurement was ever recorded |

**What happened elsewhere that changes the SEO ground** (none of it under issue #222):
- **Service area:** the ZIP gate grew to 750 ZIPs (June). The anchor-15 ZIPs became the funnels' ZIP→city resolver (`service-area-cities.ts:9`).
- **Analytics** by lead source, with first-source credit (Sept).
- **ADU** taken off the site with a temporary 307 redirect so the pages stay indexed (PR #286 "ADU paused", `next.config.ts:105-111`).
- **Solar** removed from the public site (`26c6a89a5`, 2026-09-26).
- **Public site transformation epic** opened 2026-10-02. Its R16 says local SEO for the service-area cities is to be "kept or improved" (:48).
- **GoGreen financing epic** (2026-11-05): a public page and a landing section are promised (GG-D4, D5). Neither is built: no route under `src/app`.
- **Meta ads in-house epic** opened 2026-11-16.

---

## 4. Where an SEO + AI-answers epic collides with live epics

| Live epic | Collision | Coordination rule to propose |
|---|---|---|
| **Public site transformation** (`docs/plans/2026-10-02-public-site-transformation-epic.md`) | It owns every public page, including E2 (the project story page), E3 (booking) and E5 (services/trades and the portfolio index) (:56-63). One CTA (D4). Cinema, not templates (R14 :44). Facts only from constants (R5). Local SEO "kept or improved" (R16). The homepage is still exploring rounds; round 2b awaited the owner (:73). | The SEO epic does **not** design pages. It writes **page requirements** (crawlable answer text in the DOM, one H1, schema, internal links, city and trade facts) that E2 and E5 adopt. Technical SEO, Business Profile, measurement and content can run on today's site first, as GoGreen did (GG-D12). |
| **Meta ads in-house** (`docs/plans/2026-11-16-meta-ads-in-house-epic.md`) | MK3, measurement and closed loop: the same attribution table. MK5, lead handling: GoHighLevel calls and recordings against the old CallRail plan. MK6, landing system v2: paid landings against organic pages. MK1, offers: Showcase vocabulary bans quote and estimate language (`showcase-offer.md:60-63`). Funnels run on subdomains with their own canonical (`ac7813ef7`). | One attribution model: organic is a lead-source kind written into the same `customer_lead_attribution` row, built inside MK3, not a second system. One phone system, MK5's choice. Funnel subdomains are noindexed or canonicalised so paid landings never compete with organic trade pages (owner call, §5 C5). |
| **Analytics** (`docs/plans/2026-09-26-analytics-epic.md`) | A lead is credited to its first source forever (C2 :42). Website forms land under one `website` source with `city='Unknown'` (:179; H3 = 39 rows). The trade dimension is deferred (X5). | Organic leads must reach the Analytics page under their own source with landing page and city. The fix is a website-intake change (the `landing.router` path) that the Analytics and Meta MK3 owners both sign off. |
| **GoGreen financing** (`docs/plans/2026-11-05-gogreen-financing-epic.md`) | GG-D5's public GoGreen page is the strongest AI-answers asset the company will have ("approved GoGreen Home contractor", GG-D10 :32). The wording rules: nothing about how we applied (GG-D9), urgency only from circumstance (GG-D23/24). | The SEO epic adds an answer layer to that page: questions such as "what is GoGreen financing", "which upgrades qualify", "LADWP vs SCE". It does not build a second page. |
| **3D trade scenes** (issue #302, the 3D trade scenes epic) | GoGreen GG-D25 wants the 3D energy model highlighted on the site ("our kingdom"). | Recordings of the scene work as video and image assets, with transcript text that crawlers can read. No SEO work inside the scene. |
| **Media display / R2 storage reform** | Image SEO (alt text, file names, sizes) runs through `OptimizedImage` and the R2 variants. | Alt text comes from the project story and phase data, never hand-typed. No changes to the media pipeline from the SEO epic. |
| **Portfolio / projects** (`61386d026`, project story terms) | City × trade proof pages need city-tagged, public, phase-tagged projects. The public-site epic noted most before/after pairs are not true pairs (:108). | Any city or trade page uses only portfolio-visible projects with a real story. The database backfill is a business task, not an SEO build. |
| **Construction catalog** (`trade-slugs.ts`, generated from Notion) | Trade display names drift: "Kitchen Renovation" in funnels vs "Kitchen Remodel" in Notion (`GLOSSARY.md:62`). ADU uses the `hiddenTradeSlugs` switch. | SEO trade URLs and names come from the catalog and respect `hiddenTradeSlugs`. No second trade list. |
| **AI-native SDLC** (epic #315) | Epic shape: an `Epic` type issue, a body under ~2,000 characters, the tracker in `docs/plans/*-epic.md` with requirements in five groups (`docs/agents/issue-tracker.md:59,70-79`). | The new epic follows it. The May "locked decisions" become requirement rows. |

---

## 5. Questions only Oliver can answer

Each row gives a recommended default, so a "go with defaults" answer is possible.

### A. Trades in scope
| # | Question | Default | Why |
|---|---|---|---|
| A1 | Which trades does the epic target first? | Energy upgrades first: HVAC, attic insulation and the radiant barrier retrofit, windows and doors, cool roof, Cool Life exterior paint, dryscaping. Then kitchen, bathroom, complete interior. | GG-D1 calls energy efficiency the specialty. The kitchen, bathroom and complete-interior funnels already exist. No competitor research exists for the energy trades, so that is the open ground. |
| A2 | ADU: restore on the site first, or keep it out of this epic? | Out until the site restore is done (`git revert 3e542847` when you say so) | No public ADU page exists to rank. Restoring is a separate one-step call. |
| A3 | Are home additions and garage conversions still sold? | Leave them out of v1 unless you say they are | No funnel, program or recent doc mentions them |
| A4 | Roofing: target "roofing" broadly, or "cool roof" only? | Cool roof, re-roofing as the occasion for it, and an honest LADWP vs SCE note | Tri Pros sells only cool roofs (`trade-bill-cuts.ts:6`). The cool-roof credit is SCE-only (GoGreen Q11). |
| A5 | Foundation, flooring, paint and decking: their own pages? | No. Mention them inside whole-home pages. | Thin evidence. Keep focus. |

### B. Geography
| # | Question | Default | Why |
|---|---|---|---|
| B1 | Which address is the business: the 3526 E. Olympic Blvd office, Reseda, or no public address? | The one on the Google Business Profile, copied exactly everywhere (site, schema, Yelp, BBB) | Inconsistent NAP undermines local rank and AI answers. The May plan and the site disagree today. |
| B2 | How are the anchor cities picked? | The 8–12 cities with the most signed projects and booked leads in the last 12 months, from the Analytics page's city view (after the website-intake "Unknown" fix) | The May list came from a 39-project snapshot |
| B3 | Is the 750-ZIP gate the outer limit for "areas served"? | Yes | It is the one canonical gate (`service-area.ts:9`) |
| B4 | Spanish pages? | Not in v1; revisit after the English baseline | No Spanish surfaces exist yet. The competitor doc flags them as year 2. |

### C. Page architecture
| # | Question | Default | Why |
|---|---|---|---|
| C1 | Keep `/services/[pillar]/[trade]` (indexed since May) or move to `/trades/[trade]`? | Decide inside public-site E5. Move only if E5 rebuilds the pages anyway, with 301s. Never move URLs twice. | Avoids churn on already-indexed URLs |
| C2 | City pages: a few city hubs, the city × trade matrix, or neither in v1? | A few city hubs, only where real projects exist. No matrix in v1. | The unique-entities rule (Q11/Q13). Google's scaled-content policy. |
| C3 | Do SEO pages follow the cinema rule and the one CTA "Book a home visit"? | Yes, with crawlable answer text and facts in the DOM under the cinema | Public-site D4/R14. AI engines read text, not motion. |
| C4 | Retire `/services/commercial` and `/services/design-build`, and rename the "luxury-renovations" pillar? | Retire commercial and design-build now. Name the pillar in E5. | R4 says residential only. Both pages are still live and indexable (PR #241). |
| C5 | Funnel subdomains: indexed, noindexed or canonicalised to the trade page? | Noindex funnels (paid traffic only) | Keeps paid landings from competing with organic pages, and keeps Showcase-only copy out of organic results |

### D. Content and who signs it
| # | Question | Default | Why |
|---|---|---|---|
| D1 | May organic pages show price **ranges** ("a typical kitchen remodel in X runs $A–$B")? | Yes on SEO cost guides only, from real signed proposals, with caveats. Never on Showcase surfaces, never the Showcase discount, no monthly payment as a headline (GG-D26). | Cost questions are the most common AI-answer prompts. The ban today belongs to the Showcase and Assistance surfaces, not the whole site. **This is your call.** |
| D2 | Who signs articles? | The Senior Partner in `team-members.ts:4`, with a real photo and LinkedIn, after their consent | Real authorship (llm-citation-strategy :157). Placeholder bylines hurt trust. |
| D3 | Cadence and length? | Two substantive pieces a month, energy first (GoGreen explainer, radiant barrier retrofit, attic insulation, cool roof by utility). Answer first. No word-count targets. | Matches the specialty. Old targets were length-driven. |
| D4 | Which completed projects may be named by city on public pages? | Only portfolio-visible ones. City-level, never a street. | Consent and privacy |
| D5 | May Claude draft content that a person edits and signs? | Yes. Nothing ships unsigned. | Google's spam policy targets unedited scaled content |
| D6 | Are the testimonials, awards and certifications in the constants real? | Nothing unverified goes into schema, `llms.txt` or AI-facing text. Replace the testimonials with real Google reviews. | `testimonials.ts:3-25` holds "Custom Luxury Home" and "Commercial Office Building" with placeholder locations. `awards.ts` lists "2023 Best Luxury Home Builder". Answer engines repeat what we publish. |

### E. Reviews and Google Business Profile
| # | Question | Default | Why |
|---|---|---|---|
| E1 | Which Business Profile holds the 212 reviews, and who owns it? Did the Request Access claim ever finish? | Company-owned (not personal), you as owner, one manager | No record exists |
| E2 | Storefront listing or service-area listing? | Follows B1 | Must match the public address |
| E3 | Ask every completed customer for a Google review, automatically, with no score gate? | Yes, through the existing Twilio home-visit messaging | Gating is a policy risk. 212 reviews show the habit works. |
| E4 | Who replies to reviews? | Claude drafts, the office approves within 48 h | Replies feed both local rank and AI summaries |
| E5 | Keep Yelp, BBB and Houzz profiles aligned? | Yes for NAP. Never solicit reviews on Yelp. | Answer engines cross-check these sources |

### F. Links and outreach budget
| # | Question | Default | Why |
|---|---|---|---|
| F1 | One-time paid citation cleanup (a BrightLocal-class service, about $300)? | Yes, after B1 is settled | Cheap, and fixes NAP consistency |
| F2 | Where do links come from? | The GoGreen contractor listing (if the program publishes one), manufacturer dealer locators, local chambers. No HARO grind and no paid PR in v1. | Real, relevant and cheap. No human owner exists for PR yet. |
| F3 | Reddit / Quora under a real identity? | Not in v1, unless a named person owns it | The May rules need a real, steady voice |

### G. AI answers priority
| # | Question | Default | Why |
|---|---|---|---|
| G1 | What to win first? | (1) Brand and validator answers ("is Tri Pros Remodeling legit", "Tri Pros reviews", "who will come to my house"). (2) Energy and GoGreen how-to answers. (3) "Best [trade] contractor in [city]". | Validator first (public-site D1). Branded answers are winnable now with 212 reviews and BBB A+. |
| G2 | Let answer-engine crawlers in (OAI-SearchBot, PerplexityBot, Bingbot), and model-training crawlers (GPTBot and similar)? | Allow both | No reason to hide public marketing pages. `robots.ts` allows all today. |
| G3 | `llms.txt`? | Yes, small, generated from the same data as the sitemap. Not counted as a lever. | Cheap. Unproven. |
| G4 | Which engines to watch, and how? | ChatGPT, Google AI Overviews / AI Mode, Perplexity, Bing Copilot, Gemini. A fixed panel of about 20 queries, logged monthly by an agent. | The May method, re-aimed |

### H. Measurement and tools budget
| # | Question | Default | Why |
|---|---|---|---|
| H1 | DataForSEO (pay per call, scriptable by agents) or a Semrush/Ahrefs subscription? | DataForSEO plus the free Search Console, Bing Webmaster Tools and Business Profile insights. No subscription until there are pages worth tracking. Confirm current pricing. | Agents can run the research. Nothing was ever measured, so start cheap. |
| H2 | Organic attribution: add landing page, referrer and an organic kind to `customer_lead_attribution` for website forms? | Yes, built inside Meta MK3 | One closed loop, not two. Website leads have no attribution today. |
| H3 | GA4? | Optional. Search Console + Bing + the app's own attribution first. GA4 only if you want web-behaviour reports, after Meta MK2 (consent). | Avoids a second analytics truth |
| H4 | Call tracking: CallRail, or wait for MK5 (GoHighLevel)? | Wait for MK5 | One phone system |
| H5 | Lead targets? | None until a 60-day Search Console baseline. Then set the targets and the canary. | The May numbers had no baseline |

### I. Accounts ownership
| # | Question | Default | Why |
|---|---|---|---|
| I1 | Who owns Search Console, Bing Webmaster Tools, Business Profile, Cloudflare DNS, Yelp, BBB and any SEO tool? | A company Google account (info@), you as owner | Vendor and staff turnover. Agents need stable access. |
| I2 | May agents get read-only API keys (Search Console API, Business Profile API, DataForSEO) in env? | Yes, read-only | Agents run the monthly reports |

### J. Who executes
| # | Question | Default | Why |
|---|---|---|---|
| J1 | Who does what? | Claude agents build and draft through lanes. You review flows and content. Named humans for photos, Business Profile posts, review replies (approval) and signing. | Q20's operator never existed |
| J2 | How much of your time per week for content review? | About 2 hours | Sets the cadence in D3 |

### K. Housekeeping
| # | Question | Default | Why |
|---|---|---|---|
| K1 | What happens to `docs/seo/`? (CLAUDE.md files it under business content.) | The new epic tracker carries the live requirements. Delete `playbook.md`, `30-day-sprint.md` and `README.md` (git keeps them). Fold what §2 keeps into one research file the tracker cites. Fix the comment in `service-area-cities.ts:9`. | Code is the source of truth. Locked docs that drifted are the problem this audit found. |
| K2 | Does the SEO epic wait for public-site E5, or start on today's site? | Start technical work, Business Profile, measurement and content now. Page architecture waits for E5. | The GoGreen precedent (GG-D12) |

---

## 6. Issue #222 (SEO master tracker): replace it, or retype it as the Epic?

**Recommendation: open a new `Epic` issue for SEO + AI answers, and close #222 as not planned, with a one-line comment linking the new epic.**

Reasons:
1. **The body cannot survive a retype.** #222 is typed `Feature Request`. Its body is about 10k characters of locked decisions, a 12-month calendar, KPIs, a tool budget and an insider-tips list. The epic contract allows a lead paragraph, "Done when" and links, about 2,000 characters (`docs/agents/issue-tracker.md:70-79`). Retyping means rewriting all of it, and the title still says "ROOT … 12-Month Master Tracker".
2. **Nothing hangs from it.** 0 sub-issues, 0 comments, no PRs. The only inbound link is `docs/seo/README.md:37`, which K1 retires anyway. Keeping the number preserves nothing.
3. **Its framing is now wrong.** The title and body treat SEO as the primary lead channel with 24 non-negotiable decisions. §1 finds 10 stale and 10 to re-ask. A new issue states the new focus (validator-first, energy specialty, AI answers) without struck-through history.
4. **Closing "not planned" is accurate.** None of it was built (§3), and the issue's edit history keeps the old plan.

The opposite case: retyping keeps one issue number for "SEO" in people's heads. It is weak here, because nobody ever worked from it.

Closing #222 and opening the epic are GitHub writes. Both wait for Oliver's word.

---

## Stale references (trust but verify)

- ⚠️ Stale ref: `docs/seo/playbook.md:35` says the trade focus is kitchen + bath + ADU. `src/features/landing/constants/hidden-trades.ts:3` hides ADU, and the GoGreen tracker GG-D1 (`docs/plans/2026-11-05-gogreen-financing-epic.md:23`) makes energy efficiency the specialty.
- ⚠️ Stale ref: `docs/seo/playbook.md:93` puts roofing and windows off-limits. `src/shared/modules/construction/core/constants/trade-bill-cuts.ts:5-8` and `docs/company/overview.md:30-33` sell them as core energy trades.
- ⚠️ Stale ref: `docs/seo/playbook.md:240` (the Business Profile hides the Reseda address). `src/shared/constants/company/contact-info.ts:5` publishes a Los Angeles 90023 office.
- ⚠️ Stale ref: `docs/seo/playbook.md:402` says "NOT doing … Meta ads". `docs/plans/2026-11-16-meta-ads-in-house-epic.md` runs Meta in-house.
- ⚠️ Stale ref: the root metadata at `src/app/(frontend)/layout.tsx:75` describes "kitchen and bathroom remodels, garage conversions, and home additions". It omits the energy specialty and names possibly-unsold trades. Handed to the code audit.
- ⚠️ Stale ref: `src/shared/constants/company/service-area-cities.ts:9` gives `docs/seo/playbook.md §9.1` as its source, a doc this audit recommends retiring.
- ⚠️ Stale ref: `docs/seo/keyword-map.md:108,355` and `playbook.md:93` still mention solar. The public-site epic asked for these to be cleaned (`docs/plans/2026-10-02-public-site-transformation-epic.md:111`).
- Memory checks: ADU paused (confirmed in code: `hidden-trades.ts:3`, `next.config.ts:105-111`). No solar (confirmed in the Meta epic :12 and the public-site epic R3). Radiant barrier as a retrofit and part of the attic system (consistent with `trade-bill-cuts.ts:9`, where it is an attic add-on). Cinema, not panels (memory, plus public-site R14). Urgency only from circumstance (GG-D23). Company data from constants (`PRODUCT.md:81-84`). All held.
