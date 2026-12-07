# SEO epic, round 2: facts for the owner questions (2026-12-07)

Read-only. Dev DB only (every query in a `BEGIN READ ONLY` transaction). Construction catalog read live from Notion through `catalogSource` (read-only). No writes, no prod, no dev server.

**Dev DB caveats.** The newest rows are customers 2026-10-14, meetings 2026-10-22, projects 2026-09-16, proposals 2026-10-15. The oldest customer `created_at` is 2026-03-11 (the import date), so "the last 12 months" covers every row, and `created_at` is when a row was created in the app, not the date of the first contact. Cities are free text: Los Angeles neighbourhoods (Van Nuys, Sylmar, Pacoima, Northridge...) are stored as their own cities. Counts below group on `initcap(lower(trim(city)))`.

## 1. Projects by city (`projects`, `x_project_scopes` → Notion scopes → trades)

`projects.is_public` is the portfolio flag (`src/shared/db/schema/projects.ts:19`). The `trades`/`scopes` Postgres tables are empty (0 rows). Projects link to trades through `x_project_scopes.scope_id`, which holds a Notion scope id, and the scope's `tradeId` gives the trade. 118 of 121 link rows match a live Notion scope.

Totals: 66 projects, 43 public (16 of those have `completed_at`, 37 have a homeowner quote). 49 cities in all, 32 with a public project. No project has city 'Unknown'.

| City | All | Public | Trades (all projects) |
|---|---|---|---|
| Los Angeles | 4 | 3 | bathroom, exterior paint, kitchen, roof |
| Glendale | 3 | 3 | bathroom, HVAC, interior upgrades, roof, windows and doors |
| Fullerton | 3 | 3 | addition, bathroom |
| Upland | 3 | 3 | bathroom, dryscaping |
| Long Beach | 3 | 2 | bathroom, kitchen (public); also exterior paint and exterior upgrades |
| Pomona | 2 | 2 | ADU (incl. garage conversion ADU), bathroom, kitchen |
| Rancho Cucamonga | 2 | 2 | windows and doors |
| Simi Valley | 2 | 1 | addition, ADU, bathroom, kitchen |
| Cerritos | 2 | 1 | kitchen (public); also exterior paint, exterior upgrades, roof |
| Camarillo | 2 | 1 | windows and doors (public); also roof |
| Arleta | 2 | 1 | dryscaping, exterior paint, windows and doors (public); also electrical, flooring, interior |
| 1 each, public | 1 | 1 | La Mirada, Yorba Linda, Claremont, Covina, Norwalk (kitchen) · Glendora, Ontario (bathroom) · Azusa (addition, bathroom, kitchen) · Irvine (bathroom, kitchen) · Beverly Hills, Burbank (windows) · Encino (HVAC, water heating) · Fontana (dryscaping) · Inglewood (exterior upgrades) · plus Woodland Hills, Sherman Oaks, Tarzana and others |

Projects per trade (all / public): kitchen 18/16 · bathroom 17/16 · exterior paint 8/2 · dryscaping 8/5 · windows and doors 7/6 · roof 6/3 · HVAC 6/2 · exterior upgrades 5/1 · interior upgrades 5/4 · **addition 3/3** (Fullerton, Simi Valley, Azusa: room, bath and second-story additions) · electrical finish 3/1 · **ADU 2/2** (Pomona: new construction and garage conversion ADU; Simi Valley: new construction) · paint, fencing, electrical rough, flooring, attic 2/0 each · water heating 1/1.

Query: `select p.city, count(distinct p.id), count(distinct p.id) filter (where p.is_public), string_agg(distinct m.trade, ', ') from projects p left join x_project_scopes x on x.project_id=p.id left join scopemap m on m.scope_id=x.scope_id group by p.city` (where `scopemap` is a VALUES list of Notion scope id → trade slug).

## 2. Demand by city (`customers`, `meetings`, `proposals`)

| Rank | Customers (772) | n | Meetings booked (297) | n | Signed proposals: city of the signed customer | n |
|---|---|---|---|---|---|---|
| 1 | Los Angeles | 81 | Lancaster | 22 | 24 signed customers in **24 different cities**, one each: | |
| 2 | Palmdale | 80 | Los Angeles | 20 | Pacoima, Whittier, Moorpark, Cerritos, Fontana, Granada Hills, | |
| 3 | Lancaster | 74 | Palmdale | 16 | Long Beach, North Hollywood, Northridge, Santa Clarita, Van Nuys, | |
| 4 | Santa Clarita | 26 | Santa Clarita | 14 | Los Angeles, Arleta, North Hills, Simi Valley, Northeast LA, | |
| 5 | **Unknown** | 22 | Pacoima | 9 | Carson, Valley Glen, Camarillo, Playa Vista, Laguna Niguel, | |
| 6 | Van Nuys | 19 | Simi Valley | 8 | Lancaster (+2 more) | |
| 7 | Simi Valley | 16 | Van Nuys | 7 | | |
| 8 | Sylmar | 16 | Whittier | 7 | | |
| 9 | Valencia | 15 | Fontana | 7 | | |
| 10 | Woodland Hills | 15 | Torrance | 6 | | |
| 11 | Northridge | 14 | Long Beach | 6 | | |
| 12 | Winnetka | 12 | Northeast Los Angeles | 6 | | |
| 13 | North Hills | 11 | Woodland Hills | 6 | | |
| 14 | Granada Hills | 11 | Northridge | 5 | | |
| 15 | Pacoima | 10 | Granada Hills | 5 | | |
| 16 | Long Beach | 10 | Mid-City | 5 | | |
| 17 | Thousand Oaks | 9 | Sylmar | 5 | | |
| 18 | Chatsworth | 9 | Thousand Oaks | 4 | | |
| 19 | Pasadena | 9 | Carson | 4 | | |
| 20 | West Hills | 8 | Pasadena | 4 | | |

- **Customers:** 152 distinct cities. Lead sources: Bina 587, Telemarketing 59, Website 37, Home Depot 30, QuoteMe 17, Branded Meta Ads 15, other 27. `select ... from customers c where c.created_at >= now()-interval '12 months' group by city`.
- **Leads:** no separate leads table (it was dropped: tracker row mk3-10 cites `0592fd6ad`). Web leads (Website or Branded Meta Ads source, or a funnel attribution row) = 52. Their top city is **Unknown (22)**, then Lancaster 3, Los Angeles 3, Anaheim 2, San Fernando 2. The rest are 1 each, and the city field holds junk ("1580 Logan St", "61603", "92618", "Sy", "La", "Santa Fe Nm").
- **Meetings:** counted by `scheduled_for` in the last 12 months, joined to the customer's city. 255 distinct customers, 0 with an Unknown city.
- **Signed:** `proposals.status='approved'`: 39 proposals (24 initial-sale, 15 additional-work) for 24 customers. City comes through `proposals.meeting_id → meetings.customer_id → customers.city` (all 39 resolve). One definition of "sale" is still open (tracker row mk3-19).
- **Unknown or null city:** customers 25 of 772 (3.2%). 22 are Website-source and 3 Bina. Meetings 0 of 297 (0%). Signed 0. **Every Website-source customer with no city is a website form lead:** 22 of the 37 Website customers (59%) have city 'Unknown'. Only 1 of the 37 has a meeting, and none has a `customer_lead_attribution` row. Branded Meta Ads: 15 customers, 15 with attribution, 4 with meetings, 0 Unknown.
- **The cause is in the code:** `src/trpc/routers/landing.router/index.tsx:151` writes `city: data.address?.city ?? 'Unknown'` and `:163` writes `locationParts[0] || 'Unknown'` (the schedule form has only a free-text Location field).

**The anchor cities against demand** (all rows; anchor list from `src/shared/constants/company/service-area-cities.ts`, whose header cites `docs/seo/playbook.md` §9.1, the May program that SEO-D11 would delete):

| City | Public projects | Customers | Meetings | Signed customers |
|---|---|---|---|---|
| Los Angeles (not an anchor) | 3 | 81 | 20 | 1 |
| Palmdale | 0 | 80 | 16 | 0 |
| Lancaster (not an anchor) | 0 | 74 | 22 | 1 |
| Santa Clarita (not an anchor) | 0 | 26 | 14 | 1 |
| Woodland Hills | 1 | 15 | 6 | 0 |
| Pasadena | 0 | 9 | 4 | 0 |
| Glendale | 3 | 8 | 2 | 0 |
| Reseda (HQ) | 0 | 7 | 1 | 0 |
| Sherman Oaks / Tarzana / Calabasas | 1 / 1 / 0 | 7 / 4 / 3 | 3 / 1 / 2 | 0 |
| Burbank / Pomona / Fullerton / Encino | 1 / 2 / 3 / 1 | 3 / 3 / 2 / 2 | 0 / 2 / 1 / 2 | 0 |
| Upland / Rancho Cucamonga / Beverly Hills / Studio City | 3 / 2 / 1 / 0 | 2 / 1 / 1 / 1 | 2 / 0 / 0 / 1 | 0 |

The cities with the most demand (Palmdale, Lancaster, Santa Clarita) have no public project. The cities with the most public projects (Glendale, Fullerton, Upland) have 2 to 8 customers each.

## 3. Public site transformation epic (`docs/plans/2026-10-02-public-site-transformation-epic.md`)

- **No GitHub issue or sub-issues.** No title or body search finds one (`transformation`, `homepage`, `public-site-transformation`, `project story`). The tracker is a file only; its last commit is `36d08dc0d`.
- **Status line (`:3`):** "E1 exploration, round 2 rejected 2026-10-02; round 2b ... in progress." Round 2b (Homepage Motion Board) has been "Awaiting owner" since then (`:73`).
- **Sub-projects (`:56-63`):** the foundations (E0) "Started"; the homepage (E1) "Exploring"; the project story page (E2) "—"; booking (E3), about and team (E4) and the services/trades and portfolio index (E5) all "—". "Each sub-project gets its own spec → plan → build" (`:65`). None has a spec.
- **Nobody is building it:** open PRs are only PR #417 (trade scenes checkpoint, heating and cooling) and PR #298 (proposal page). There is no public-site worktree or branch under `.worktrees/`. Branch diffs against `(site)`/`features/landing` are incidental (form and outcome-statement tweaks on the trade-scene and proposal branches). The last public-page commit on main is `e32024078`, 2026-10-12.
- **It does not own a decision on trade page URLs:** there is no URL, slug or route ruling in D1–D7 or R1–R18. R16 only says "local SEO for the service-area cities kept or improved".
- **Related URL facts elsewhere:**
  - Today's trade URLs are `/services/luxury-renovations/[tradeSlug]` and `/services/energy-efficient-construction/[tradeSlug]`. The pillar comes from the Notion trade `Type` (`src/features/landing/lib/notion-trade-helpers.ts:15-18`), and both are in the sitemap (`src/app/sitemap.ts:80,86`). `/services/commercial` and `/services/design-build` also exist, while the epic's R4 says "Residential only. No commercial work".
  - The May program's locked Q5 (issue #222, SEO master tracker; `docs/seo/playbook.md:39`) is `/trades/[trade]/[city]` for SEO plus `/services/[positioning]` for brand. It was never built.
  - Issue #4 (Services Pages Redesign) is open, last updated 2026-12-01, and says "Routes + components built but not satisfied with results — needs redesign". ⚠️ Stale ref: issue #4 points to `docs/tasks/services-pages-redesign.md` and `docs/superpowers/specs/2026-03-18-services-pages-redesign.md`, and neither file exists.

## 4. Meta ads epic: measurement (MK3) and lead handling (MK5)

Source: the live tracker database (artifact `Mn6ymrN5VPqkdTWoTMSYt6`, collections `workstreams` and `requirements`, all rows dated 2026-11-16). `docs/plans/2026-11-16-meta-ads-in-house-epic.md` says that database holds status. Issue #3 (Meta ads in-house epic) still carries the April 2026 body ("Design Spec Written — CAPI section pending"), which is stale against the tracker.

- **Measurement and closed loop (MK3):** stage `idea`, no spec, plan or lane, phase 1 (the spend gate). Today: "Pixel + CAPI Lead (deduped) and server Schedule are live. Lead event_id not stored, no ad set or ad IDs..." Done: mk3-01, 02, 03. Partial: mk3-12 (fbclid/fbc/fbp to columns), mk3-17 (daily insights pull). Open: the other 16.
- **Lead handling (MK5):** stage `idea`, nothing specced, phase 2. Today: "Funnel leads trigger push + email to one inbox; no instant text; no first-contact timestamp ... GoHighLevel under consideration." Partial: mk5-10 and mk5-11. Open: 13 rows.
- **Website-form attribution is planned, but only as one open "should" row:** **mk3-14** "Non-funnel ad leads (website form, calls from ads) carry attribution" (evidence: "Only funnels capture UTMs"). It is framed around *ad* leads, not organic. Related rows:
  - mk3-13: the first-touch vs last-touch rule, open.
  - mk3-16: lead source per funnel and offer, open.
  - mk2-04: "Website forms store consent as data, not as a free-text customer note", open.
  - mk5-15: "Website form leads investigated (43 leads, 0 meetings in 120 days)", open, from a prod read on 2026-11-16.
- **No row anywhere** covers the landing page, the referrer or organic-search attribution for the site forms.
- **The code agrees:** `ingestWebsiteLead` (`src/trpc/routers/landing.router/index.tsx:103-142`) creates the customer with the `website` lead source and writes a customer note. It writes no `customer_lead_attribution` row, and captures no UTM, referrer or landing page. That table already has the UTM columns (`src/shared/db/schema/customer-lead-attribution.ts:16-36`, `kind` enum `bina | generic | funnel`), filled only by funnels today.

## 5. GoGreen public page (`docs/plans/2026-11-05-gogreen-financing-epic.md`)

- The section (GG-D4, `:26`) and the full page (GG-D5, `:27`) are both rulings from 2026-11-05.
- The public site phase (GG2, `:209`) is "Now, first", status `[ ]`: first the GoGreen page, then the landing-page section and the energy services page. GG0 (facts in `src/shared/constants/company/`) is "Built with GG2, not before it", also `[ ]`.
- The design work so far is the landing **section**, not the page: exploration rounds 1–9 (`:221-233`). Round 9: "Start here; owner very dissatisfied; rework later (GG-D33). Next: the content brainstorm."
- **Not built:** no file under `src/app` or `src/features` mentions GoGreen. **No GitHub issue:** title and body searches for "GoGreen" return nothing.

## 6. Trades in the catalog vs the public site

Catalog: 27 trades (`src/shared/modules/construction/core/constants/trade-slugs.ts`, generated from Notion), 122 scopes. The public site shows every trade with a Notion `Type` in its pillar, minus `hiddenTradeSlugs = ['adu']` (`src/features/landing/constants/hidden-trades.ts:3`). Every trade has a Type, so **26 of 27 are public**.

**Proposals per trade** are counted from `proposals."project_JSON"->'data'->'sow'[].trade.label`, with distinct proposals per label, created in the last 12 months (116 proposals). "Sent+" means sent, approved or declined.

| Trade (slug) | Public page | Proposals | Sent+ | Approved |
|---|---|---|---|---|
| dryscaping | energy | 32 | 25 | 7 |
| exterior-paint-stucco-and-siding | energy | 26 | 21 | 9 |
| roof-and-gutters | energy | 22 | 17 | 5 |
| exterior-upgrades-and-lot-layout | luxury | 21 | 16 | 8 |
| fencing-and-gates | luxury | 15 | 12 | 2 |
| windows-and-doors | energy | 12 | 8 | 3 |
| attic-and-basement | energy | 7 | 7 | 4 |
| hvac | energy | 6 | 6 | 4 |
| interior-upgrades-and-home-layout | luxury | 6 | 5 | 2 |
| kitchen-remodel | luxury | 5 | 4 | 2 |
| patch-and-interior-paint | luxury | 5 | 5 | 3 |
| pool-remodel | luxury | 5 | 2 | 0 |
| garage | luxury | 5 | 3 | 0 |
| engineering-plans-and-blueprints | luxury | 4 | 4 | 2 |
| flooring | luxury | 3 | 3 | 2 |
| electricals-finish / -rough (labels "Electricals" 3, "Electricals (rough)" 1) | luxury | 4 | 4 | 4 |
| bathroom-remodel (labels "Bathroom Remodel" 1, "Full bathroom remodel" 1) | luxury | 2 | 2 | 0 |
| plumbing | luxury | 1 | 0 | 0 |
| demo-and-hauling | luxury | 1 | 1 | 0 |
| addition · adu · foundation-and-crawl-space · framing (0 scopes in Notion) · hazardous-materials · tile · water-heating | luxury/energy (ADU hidden) | 0 | | |
| (no trade label: roof repairs, solar remove/reinstall, mold) | | 6 | | 1 |

- **Additions:** 0 proposals. The Notion trade `addition` has scopes Second story addition, Room addition, Home extension and Bath addition. There are 3 public **projects** with addition scopes (Fullerton, Simi Valley, Azusa).
- **Garage conversions:** 0 proposals. The 5 Garage proposals are "Replace garage door" (4) and "New garage build" (1, declined); none is approved. "Garage conversion ADU" exists only as a scope under the hidden `adu` trade, with one public project (Pomona). A regex search of SOW titles and HTML for conversion, addition, ADU, accessory dwelling or second story finds only "additional work" items and one "Demo existing garage & build new garage" (declined).
- **Kitchen and bath:** 5 kitchen and 2 bathroom proposals in the dev snapshot, while they lead the portfolio (16 and 16 public projects). Proposals are led by exterior and energy trades: dryscaping, exterior paint, roof, exterior upgrades.
