# The Amended Path SEO method, read for Tri Pros

Read-only reading of the Amended Path (AP) repo `/home/olis-solutions/olis-v3/nextjs/amended-path` and its GitHub issues (`OlisDevSpot/amended-path`), 2026-12-06. Nothing was changed or posted. AP is a virtual mental-health intensive outpatient program (IOP) in California on a brand-new domain; its whole SEO epic was shaped, stress-tested and mostly started on one day (2026-12-04).

Sources read: `docs/plans/2026-12-04-seo-epic.md` (the tracker), `2026-12-04-ai-answers-plan.md`, `2026-12-04-search-setup-plan.md`, `2026-12-04-referrals-and-reputation-epic.md`, `roadmap.md`, `docs/checklists/site.md` and `page.md`, `docs/checklists/gaps.md`, the launch tracker rows the SEO rows cite, every file in `docs/research/` named below, `src/shared/seo/crawlers.ts`, `scripts/indexnow/`, the issue bodies and their blocked-by links (GraphQL), and the tracker's git history (first version `415810a` against today).

---

## 1. The breakdown

### How the epic was born

- **The owner's brief (2026-12-04):** "creating requirement lists, specs, and breaking it down into plans and what needs to happen", with "very thorough grilling so that we can really break it down correctly and then start working on it in parallel sessions as needed."
- Research that already existed before the epic (from the competitor teardown and the business-facts plan): the keyword map (129 rows, no volumes), the location-pages study, the directories study (37 listings), the AI-citation study.
- Three rounds of questions with the owner → requirement rows in the tracker (SEO-S scope, SEO-R rules, SEO-C constraints, SEO-D decisions, SEO-W how the work runs) → seven approved plans as sub-issues → a four-reviewer stress test → three more rounds of owner answers the same afternoon → regrouped into two epics.
- The tracker holds the rows and the Log; the issue body is the contract (Done when, Out of scope, Links). Each plan is a sub-issue with a `Step | Solves | Notes` table, an explicit "Ends when", open questions, and a `Confidence: N/10` line with a one-sentence reason.

### Epic "SEO and measurement" (issue #24)

Done when (from the issue): one search per page with a brief before copy · one `www` address everywhere · Search Console and Bing Webmaster verified and every page indexed or its reason recorded · California, Los Angeles and Orange County pages live with facts no other page has · first five articles signed by a named clinician · link channels studied and scored · ChatGPT's and Bing's crawlers read every page, Bing is told on change, and "a record of who the assistants named before we opened" · the monthly routine has run once and its report reached the owner · after opening, not holding it up: visits and inquiries measured without sending health data to a vendor.

| Plan | Delivers | Blocked by | Priority | Kind | State |
|---|---|---|---|---|---|
| issue #6 (SEO foundation), under the launch epic | Site config as one source of name/phone/hours; metadata helper; sitemap from pages that exist; robots; JSON-LD (Organization + medical business, WebSite, BreadcrumbList, FAQPage, Person, Service); OG images; verification tags from env; `/llms.txt`; a build check that fails on missing title/description/canonical/sitemap entry | app scaffold | (done) | code | closed |
| issue #19 (search setup and fixes) | One `www` address (owner sets env first, then a build guard refuses any other origin in production); a 200 KB compressed-script budget per page checked in CI; a social image per page from one prerendered route | — | P1 | code, one PR | closed |
| issue #32 (AI answers) | `docs/research/ai-answers.md` (the quotable-facts rule, 20 fixed questions, baseline of who gets named, crawler check, sources to be on) + one PR for IndexNow (key file, sender, GitHub Action) | — | P1 | research to `main` + one code PR | closed |
| issue #25 (keyword targets and page briefs) | `docs/research/page-briefs.md`: one target per page, no two share one, a brief per page, a "what a new site can expect" table, 218 phrases ready for volume pulls | — (volumes were explicitly made not to hold it open) | P1 | docs only | closed |
| issue #26 (link channels study) | `docs/research/link-channels.md`: 55 channels scored, competitor referring-domain count, the link target, priced paid shortlist | — | P1 | docs only | closed |
| issue #31 (accounts) — moved to the Accounts and domain epic | Separate unpublished login mailbox; DataForSEO ($50 deposit); Bing Webmaster then Search Console (DNS record); social names reserved | — | P1 | owner's hands only (`ready-for-human`) | open |
| issue #29 (search visibility: rankings, indexing, AI mentions, monthly report and routine) | Weekly collection of Search Console + Bing + DataForSEO rankings into our own DB; monthly re-asking of the 20 AI questions; alerts only when something breaks; monthly report as a private claude.ai page; the monthly routine that opens issues. "Ends when the routine has run once" | AI answers, accounts, search setup, launch, page briefs | P2 | code (tables, scheduled job) + routine | open, `needs-info` |
| issue #11 (articles: review process, hub, first five) | Review process (Claude drafts from sources, clinician corrects and signs with licence); `/resources` hub and article template; five articles; publishes the appeals count and county list; re-review dates. "Ends when the first five and those two pages are live" | business facts, design system, page briefs | P2 | code + content | open, `needs-info` |
| issue #12 (area pages: California, LA, Orange County) | A data file per area (each fact with source and verified date); a build check refusing a page with < 3 verified local facts or too-similar wording; take-down procedure; indexed date recorded for the 90-day review. "Ends when California, LA and OC are live" | business facts, page briefs, core pages | P2 | code + content | open, `needs-info` |
| issue #9 (measurement) — moved in from the website epic | Privacy-safe analytics pick, no ad pixels, AI-referral visits counted, events as counts only, consent only if needed, call tracking from a vendor that signs an agreement | business facts, app scaffold | P2, after launch | code + vendor choice | open, `needs-info` |
| issue #10 (launch), under the website epic, carries SEO rows | Sitemap submitted to Google and Bing; check the first IndexNow run (200/202); Search Console read by hand on days 3, 14 and 30 until search visibility takes over | core pages, AI answers, search setup, phone, notices, imagery, trademark | P2 | checklist, mostly owner | open |

### Epic "Referrals and reputation" (issue #45)

Done when: priority listings live with facts identical to the site · LinkedIn and YouTube run, Instagram name held · outreach running on approved channels · a provider finds a page, a referrals address and a one-page sheet · review-ask and review-reply wording approved before any review is asked for.

| Plan | Delivers | Blocked by | Priority | Kind | State |
|---|---|---|---|---|---|
| issue #38 (outreach groundwork) | Built before launch so outreach can start the week the site opens: the appeals count (original data, counted by two independent scripts), the county help list (every county's 24-hour line, read twice), draft clinician author pages, the reporter routine + log, one podcast and one article outlet chosen | — | P1 | docs only | open (on `main`, in review) |
| issue #28 (listings and profiles) | A listing sheet built from site config and approved first; NPI record; Bing business listing only if Microsoft accepts no-office; LinkedIn, YouTube, Crunchbase, Apple brand; Psychology Today when clients can be taken; same-as links into site config (one-line code change) | email and phone, accounts, business facts | P1 | owner's hands + one small code change | open, `needs-info` |
| issue #27 (outreach and social) | Posts from articles (Claude drafts, owner publishes); target lists and drafts per approved channel; the outreach log counted in the monthly report | outreach groundwork, listings, articles, launch, link study | P1 | people's work, Claude prepares | open, `needs-info` |
| issue #51 (for providers) | Referral page, `referrals@` address, one-page PDF sheet; referral form later with the admissions forms | email and phone, site skeleton | not set | code + content | open, `needs-triage` |
| issue #37 (paid placements) | Not a plan: the evidence to gather before buying any of eight priced placements. "paid = needing more evidence before action" | — | none | deferred request | open, `needs-triage` |

### Why the split, from the Logs

- **First split (stress test):** "links and mentions was split into a study (#26) that can start now and outreach (#27) that waits for articles and launch, because an order exists only as a link between two issues." For the same reason the starting measurements moved from search visibility into the page briefs plan.
- **Accounts out of every code plan:** "accounts only the owner can open became their own plan (#31), so no code plan waits on a login."
- **The regroup into nine epics (same evening):** the owner asked for the work to be grouped into epics that cover "what a good healthy online business has to have", beyond website and SEO. The SEO epic became "SEO and measurement" (measurement moved in from the website epic). Listings, outreach and social, and outreach groundwork moved to "Referrals and reputation", because they "are also how people and referrers first meet the program, and most enrolments in a program like this come through a therapist, a psychiatrist or a hospital." **The rows on listings, links, reviews and social stay in the SEO tracker and still bind those plans** (REF tracker lists SEO-S6, S7, R5, R6, R9, R10, R13, C2, D9). Accounts went to "Accounts and domain"; mail steps to "Email and phone".
- **The site skeleton** was pulled back out: owner, "this is not part of our SEO epic (this is more part of our website design epic)".
- **Outreach groundwork** became its own P1 plan in round two: what can be prepared before launch, so outreach is not idle until the site opens.
- **A separate handoff prompt** (a "search-visibility research track" from another session) was folded in, not run on its own: its measuring work became the search visibility plan, its competitor-and-goals work a step of the page briefs plan.

---

## 2. The questions asked of the owner

AP did not keep the question lists themselves; each agreed tracker row is an answer, in the owner's words where quoted. The questions below are reconstructed from the rows, the Log's "Left for the owner" lists, and the research files' "Questions for the owner" sections. "Tri Pros" is the equivalent question for a remodeling contractor.

### Scope and audience

| Question | AP answer | Tri Pros translation |
|---|---|---|
| Who is served at opening? (teens and adults were both researched) | "for now no teens"; adults 18+ only; teen research kept on file (SEO-S2) | Which trades are in scope for search, and which are out? (Memory notes no solar anywhere and ADU hidden on the public site since PR #286 (ADU paused) — confirm.) Homeowners only, or also landlords, HOAs, property managers? |
| What is out of this epic? | Paid advertising; Google Business Profile (no staffed office) (SEO-S9) | Paid ads (Tri Pros runs its own Meta ads epic — keep it out or in?). **GBP is the opposite case**: Tri Pros has a Reseda office, so GBP is likely the #1 asset, not out of scope |
| Which audiences get their own page vs a section? | LGBTQIA+ is "a program", its own page, under Programs, never with the conditions (SEO-S13); neurodivergent adults a section; evening groups "for sure", own page (SEO-S12) | Which customer situations deserve a page: aging-in-place/accessibility, older homes (1950s SFV ranch), energy-bill relief (HVAC + insulation + windows), insurance/fire rebuild? Page only if searched and backed by real work |
| Pages per insurer? | First "a page for each insurer in network", replaced the same day: "No need for specific insurers page"; plans named on `/insurance` (SEO-S4) | Pages per financing lender / per equipment brand (Carrier, Lennox, Milgard, Owens Corning)? Or one financing page and brand mentions on trade pages? |
| How many articles, and which first? | Five to start, then two a month; topics nearest a decision (IOP vs PHP vs therapy, how long, working while in it, cost, signs weekly therapy isn't enough) (SEO-S5) | Five cost/permit/decision guides first (e.g. kitchen remodel cost in LA, do I need a permit for X in LA County, how long a bath remodel takes, HVAC replace vs repair, what Title 24 means for my windows/insulation), then two a month? |
| Listings, in which order? | NPI record, LinkedIn, Crunchbase, Apple brand profile, then Psychology Today once clients can be taken (SEO-S6) | GBP, Bing Places, Apple Business Connect, Yelp, BBB, Houzz, Nextdoor, Angi/HomeAdvisor, manufacturer dealer locators, CSLB licence lookup — in what order, and which are paid? |
| Links: how ambitious? | "a good mix of wellness blogs, social platforms, paid/unpaid links, articles, etc. We should explore everything the internet has to offer to 100x backlinks" (SEO-S7); a number set later from the competitor count | Same ask; same answer shape: a referring-domain target set from counting local competitors, not "100x" |
| Is search measured, and what? | Indexing, rankings, what people type, whether AI assistants name us (SEO-S8) | Same; plus calls/forms from organic and GBP (Tri Pros already has an analytics epic — reuse its surfaces?) |
| Speed budget, social images, IndexNow in or out? | "Speed budget is for an SEO epic." (SEO-S10); 200 KB compressed script per page | Same question; Tri Pros pages are heavier (3D trade scenes, media) — what budget per public page? |
| ChatGPT a goal? | "we definitely want, ultimately, for traffic to come from ChatGPT", through "proper indexing in Bing and Microsoft and that should be a priority as well for the SEO epic" (SEO-S11) | Same question verbatim |

### Geography

| Question | AP answer | Tri Pros translation |
|---|---|---|
| One state page, regions, cities? | "LA and Orange counties are counties, not cities. We can start with counties and move to cities"; California page, then LA and OC, San Diego/Bay Area/Sacramento after the first two are indexed (SEO-S3). Overruled the study's state-only advice | Which cities do you actually work in and have finished jobs in (Reseda, Northridge, Encino, Tarzana, Woodland Hills, Van Nuys, Sherman Oaks, Granada Hills, Porter Ranch, Canoga Park…)? SFV hub page first, then which cities, in what order? Does it stretch to Santa Clarita, Simi/Thousand Oaks (Ventura County), Burbank/Glendale? |
| Where are clinicians based; local partners who'd be named? | Asked on the interview page; makes pages harder to copy | Where are crews/PMs based; which local suppliers, inspectors-facing facts, HOAs or past customers can be named per city? |
| Is there a staffed office? | No → no GBP, no map pin, no `LocalBusiness` schema, area pages say "where we treat" | Is the Reseda address a staffed office customers visit (storefront GBP) or a service-area business with hidden address? Which cities go in the GBP service area? |

### Page architecture and URLs

| Question | AP answer | Tri Pros translation |
|---|---|---|
| Canonical host | `www.amendedpath.com`; owner left the pick to Claude (SEO-D1) | Check the current canonical host and that sitemap/canonical/JSON-LD agree (AP found its live site disagreeing with itself) |
| Area URLs; hub or no hub; menu or footer? | `/locations/california/<area>`; `/locations` redirects to California; linked from footer, not top menu (SEO-D2) | `/service-areas/<city>`? `/locations/...`? Hub page or not? Footer or nav? Decide once, never change without redirect |
| Condition × city or service × city pages? | "Never a page for a condition or a service in a city" (SEO-R3) | **The industry norm is "kitchen remodeling Encino".** Same doorway risk. Never, or only when a city has real projects of that trade to show (earned-page rule)? |
| Where do articles live; when do they join the menu? | `/resources/<article>`; "Resources" joins the top menu once five are live (SEO-D11) | `/guides` / `/resources` / `/blog`? When in the nav? |
| Page list | "Layout follows Charlie Health and the competitor research"; the page list is `site.md` (Page inventory) | Which reference site(s) does the owner want the structure to follow? (AP named one primary reference and studied it page by page) |

### Content

| Question | AP answer | Tri Pros translation |
|---|---|---|
| Who stands behind each article? | "A clinician stands behind every article, by name"; Claude drafts from cited sources, clinician corrects and signs; review date moves only when a person reviews (SEO-R7) | Who signs: the owner as licensed contractor (CSLB licence number), a named PM, a named trade lead? Who reviews cost figures? |
| May content be semi-accurate before facts are in? | "We do want to have the site look and content look complete, even if it's semi-accurate, as long as we have an easy label..." (launch row W9); every placeholder removed before opening to search | Same question for prices, timelines, warranty terms, financing rates |
| Tense / opening date? | "Assume it is already in operation (don't specify opening date)" | n/a — Tri Pros is operating. Translate to: which claims need proof on file (years in business, jobs completed, warranty)? |
| Original data worth linking to? | Yes: the count of California appeals of denied mental-health claims, after a clinician and the owner read it; names no insurer, says we gain (SEO-D14) | Is there a public dataset Tri Pros can count (LADBS / county permit data by trade and neighbourhood, CSLB complaint data, SCE/LADWP rebate data, permit wait times)? |
| Evening groups clock times etc. | From clinicians (gaps) | Real price ranges per trade, typical durations, permit timelines — who supplies them, from which job records? |

### Links and reputation

| Question | AP answer | Tri Pros translation |
|---|---|---|
| Paid placements? | "Yes to all. The priced shortlist should be deferred for a later session to pick up (paid = needing more evidence before action)" (SEO-C2, issue #37) | Same: priced shortlist, one yes at a time, evidence first |
| Paid links? | Always `sponsored`, bought for visitors and mentions, never ranking; no link networks, guest-post packages, swaps (SEO-R5) | Same — Google policy, not healthcare |
| Pay per lead / call / booking? | Never (EKRA anti-kickback; launch row R17; SEO-R6), "reopens only if the owner decides to take it up with a lawyer" | **Healthcare-specific.** For a contractor, Angi/HomeAdvisor/Thumbtack pay-per-lead is legal and common. Question instead: which lead platforms, at what cost per lead, and do they count as listings? |
| Anything of value to referrers? | No (SEO-R13) | n/a as law; translate: referral fees to realtors/designers/past customers — allowed? disclosed? (business choice; CSLB/B&P rules on referral payments to verify) |
| May an owner's other business link? | Yes, one plain sentence on the biography page, once the referral question is settled (SEO-D13) | Do owners have other businesses/sites that can link honestly? |
| Clinician hours for reporters/articles | ~4 h/week between them from January 2027; where an outlet bars AI text, the clinician writes (SEO-C6) | Who in the company gives hours to reporter requests, podcasts, local news, and how many a week? |
| Reviews: ask, answer? | None asked, none answered until the owner approves wording (SEO-R9; originally "until counsel") — HIPAA reply fines | **Mostly healthcare-specific.** For Tri Pros: review-request flow after each job (no incentive tied to positive reviews, FTC 16 CFR 465), who replies and in what voice, which platforms first |
| Social accounts | LinkedIn and YouTube run; Instagram name claimed (SEO-D9); DMs off, comments left open: "We should not control this on such public sites" (SEO-R10) | Which platforms are run (Instagram, YouTube, Facebook, Nextdoor, TikTok for before/afters)? Who posts? |
| Newsletter list, gated downloads? | Not for now: a list of people interested in a condition is health information (SEO-R16) | **Healthcare-specific.** For Tri Pros: an email list / downloadable cost guide is fine — want one? |
| Conference? | April 2027 trade conference skipped | Home shows, NARI/NKBA events, chamber mixers — in or out? |

### AI answers

| Question | AP answer | Tri Pros translation |
|---|---|---|
| Allow AI training crawlers? (search crawlers allowed either way) | All allowed, training ones included (gap Q2; SEO-D3) | Same question |
| Record which AI bots visit? | No — needs code in front of every request (SEO-D10) | Same; Vercel firewall logs are the cheap look |
| What runs IndexNow, where state is kept, where the opening-day check goes? | "A GitHub Action"; "A file GitHub keeps"; "Yes, add both" (AI answers plan rulings) | Same three questions |

### Measurement

| Question | AP answer | Tri Pros translation |
|---|---|---|
| May measuring put anything on our pages? | No script, pixel or cookie; outside tools get only search phrases and public URLs (SEO-R1) | **Healthcare-specific.** Tri Pros already runs pixels/CAPI; question becomes: does SEO measurement reuse the existing analytics, and is GA4/Search Console linking wanted? |
| Cadence | "Collected weekly, reported monthly, alerted only when something breaks" (SEO-D6) | Same |
| Where does history live? | Our own database, search data only; ~20 fixed AI questions monthly with answers and sources saved (SEO-D7) | Same (Tri Pros has Neon and an analytics area — new tables there?) |
| What closes the epic? | What we control: pages live and indexed, listings identical, articles published, report running; rankings/AI mentions/inquiries watched, not gating (SEO-D8) | Same |
| Where is the report? | A private claude.ai page at one fixed link keeping past months, email when new and when broken; "For now" (SEO-D12) | In-app dashboard (Tri Pros has analytics surfaces) or a claude.ai page? |
| Inquiry attribution (asked later, in #9) | After launch, a vendor that signs an agreement; landing page only | Calls and forms by landing page and by GBP — call tracking number on GBP or not (NAP consistency)? |

### Budget and tools

| Question | AP answer | Tri Pros translation |
|---|---|---|
| Monthly SEO budget | $150/month to start, hosting excluded; first a $50 DataForSEO deposit, then Psychology Today ~$109/month (SEO-C1) | Monthly budget, and which paid listings (Yelp ads? Houzz Pro? Angi?) sit inside it |
| Semrush or DataForSEO? | DataForSEO: pay per request, $50 minimum vs $139/month; "the cost is that we build the report ourselves" (SEO-D4) | Same choice |
| Open to search before X? | Yes, before accreditation, once core pages are true and signed off (SEO-D5); phone + email at opening, forms after | n/a as asked; translate: ship SEO pages before the full public-site transformation epic finishes, or wait for it? |

### Accounts

| Question | AP answer | Tri Pros translation |
|---|---|---|
| Who owns every account, through which address? | The owner, via `info@` on Google Workspace (SEO-C3); later "yes" to a separate unpublished login mailbox (~$7/month) because people send health details to `info@` | Which address owns GSC, Bing WMT, GBP, Bing Places, Apple, Yelp, DataForSEO? Separate login mailbox? (privacy reason is healthcare; the account-recovery reason still holds) |
| Who reads the public mailbox, kept how long? | Two named readers with own logins; mail kept one year; "not monitored for emergencies" line (SEO-R15) | n/a — healthcare-specific |

### Rules and compliance

| Question | AP answer | Tri Pros translation |
|---|---|---|
| Licence beside every named professional? | Yes, everywhere: name as filed, licence title and number (SEO-R11) | CSLB licence number on the site, every listing, every byline (California B&P Code 7030.5 requires it in advertising — verify); individual names with licence classes (B, C-20 HVAC, C-39 roofing…) |
| Insurance/cost statements | Name source and day checked; insurer named only while contracted (SEO-R12) | Cost ranges carry "as of" dates and what they include; financing rates/terms carry lender and date (GoGreen epic) |
| Accreditation claims | Never until held; never "licensed by the Joint Commission" (SEO-R8) | Claims like "certified installer", "BBB A+", "EPA lead-safe", "Energy Star partner" only while held, linked to the issuer's lookup |
| Embeds | Linked, never embedded (SEO-R14) — privacy | Mostly healthcare-specific; for Tri Pros it is a speed question (YouTube embeds) |
| Need a lawyer first? | "Assume that we don't need lawyers for anything until we actively ask for it." (launch row W10) | Same question |

### Who does what

| Question | AP answer | Tri Pros translation |
|---|---|---|
| Who acts in public? | "People act in public, Claude prepares": Claude makes lists and drafts; owner sends, publishes, buys; clinicians lend names (SEO-C4) | Same split; who on the team sends outreach, uploads photos to GBP, answers reviews |
| Clinical reviewer named | Sheron Porat reviews health content; owner everything else | Who signs off technical/trade claims (owner? a lead per trade?) |
| How sessions run | One session per plan side by side; blocked-by links say what can start (SEO-W1) | Same; Tri Pros lanes per `docs/agents/shipping.md` |
| Priorities | P1: accounts, briefs, AI answers, search setup, link study, outreach, listings; P2: articles, area pages, search visibility (SEO-W2) | Same question, after the breakdown |

---

## 3. The research methods

| Doc | Question it answered | Method | Output shape | Size | Transfer |
|---|---|---|---|---|---|
| `keyword-map.md` | What people type, sorted by the page that should answer it | 135 seeds sent to Google autocomplete (`suggestqueries.google.com/complete/search?client=firefox&gl=us`) and Bing autocomplete (`api.bing.com/osjson.aspx`) = 270 lists; 24 result-list runs (1 DuckDuckGo HTML, 23 session web search); competitors' public sitemaps (what they chose to build). No volumes. Evidence codes per row (`G:"seed"`, `B:"seed"`, `S1..S24`, `SM:<site>`) | Per page: `ID · Term · Intent (Learn/Compare/Enquire/Pro) · Strength (High/Med/Low) · New-domain chance (Open/Contested/Closed) · How observed`; plus "pages the terms suggest the inventory lacks", "terms to leave alone, and why", "build order: ten terms first", "what the owner must answer" (14 questions) | 129 rows | **As-is method.** Strength rule: High = offered by both engines from a ≤3-word seed and ≥2 competitor pages built for it. Trap they hit: "IOP" also meant eye pressure → write terms out in full. Tri Pros has its own homonym traps (e.g. "ADU", "HVAC" fine; "windows" = Microsoft) |
| `page-briefs.md` | One target per page, and a brief a writer can start from | Built from the keyword map + clinician answers + the quotable-facts rule; ~190 autocomplete phrases and ~40 search runs (PB-1..PB-30, each listed with who came back); official pages read for local facts | Target table `Page · Address · Target search · How hard (Own name/Open/Contested/Closed) · Searches a month (Pending)`; each brief: `Searcher · Target · Close terms · Volume · Who holds it now · Questions to answer · Facts on file · Facts missing (gap codes) · Links in · Links out · Title · Description · Quotable facts · Note`; shared-facts sentence table; "what a new site can expect" by month 1/3/6/12 × difficulty; "where every keyword-map row went"; 218 phrases for one DataForSEO pull × 4 locations (US, CA, LA, OC) | ~41 briefs | **As-is.** The single most reusable artifact. Volumes deliberately "Pending" so the plan could close |
| `ai-cited-sites.md` | Which provider sites AI assistants name, and what on those pages earns it | 10 recommend-style queries to the one assistant reachable (session web search); cited pages read raw with `curl`; 10 published studies (BrightEdge, LLM Pulse, Medical Economics, arXiv 2601.17109, Conductor, Ahrefs, SE Ranking ×2, Semrush, arXiv 2311.09735) tabulated | `ID · Pattern · Site(s) · Evidence (URL) · Recommendation (Take/Adapt/Leave) · Reason · Where it lands` | 30 rows (AI-1..AI-30) | **Adapted** — the studies table transfers as-is; re-run queries on remodeling questions |
| `ai-answers.md` | The quotable-facts rule; the fixed question list; who is named today; do crawlers get in; which outside sources to be on | 20 fixed questions × Gemini (twice, signed out, automated browser) + Claude web search (once); ChatGPT/Copilot/Perplexity/Google AI marked pending with the reason (bot checks, sign-ins) — never filled from anything but the assistant; crawler check with `curl` user agents (Bingbot, OAI-SearchBot, ChatGPT-User vs browser: byte-for-byte compare); Vercel firewall settings read | Rule block (6 facts in order, 7 sentence rules, a "paste each sentence alone" test); question table `# · Question · Kind (Which program/Explain it)`; named-counts table per assistant; question-by-question table; "with sources vs without" table; most-cited pages and what they have; sources-to-be-on table `Order · Source · Questions · How to get on · Goes to` | 20 questions, 12 providers counted, 7 sources | **Adapted** — method as-is, new question list |
| `link-channels.md` | Every way to earn links, scored and priced; the competitor count; the target | **Common Crawl host-level hyperlink graph** (release `cc-main-2026-sep-oct-nov`, vertices/edges/ranks files, ~11 GB, ~30 min, $0/month): count distinct referring domains per competitor, "trusted" = referrer in top 1,000,000 by harmonic centrality; older releases for growth curves of young programs; 120 trusted referrers sampled and classed by site kind; Charlie Health press page: 84 article URLs tried, 43 opened, link type checked; prices read at source; DataForSEO Backlinks priced but not bought | Competitor table `Program · Linking sites · Trusted` (32 + median); growth table by release; channel score table `Channel · Cost · Effort · Risk · Value (1–5) · What to do (Now/When open/When clients/Owner's yes/Reject) · Who acts · First move`; each channel section with 5 named targets; priced shortlist; "where this conflicts with our rules"; link-tool price table; dead/closed list | 55 channels (E1–E10, I1–I12, O1–O20, P1–P13); 32 competitors | **As-is method**, new competitor set (local SFV/LA remodelers) and new channels (suppliers, trade associations, home shows) |
| `directories.md` | Where the business must be listed, and in what order | Listing sign-up/eligibility pages read (raw / fetched / search summary, each marked); 3 California searches to see which directories appear; NPI registry API and Wikidata API looked up for a competitor | `ID · Listing · Who and the condition · Virtual-only? · Cost · How · Shows · Evidence it matters · Verdict` in groups A–H; "facts that must be identical everywhere" table (`Fact · Needed by · On file?`); reviews rule; questions for owner (11) and counsel (9) | 37 rows | **Adapted** — whole new list (GBP, Bing Places, Apple, Yelp, BBB, Houzz, Nextdoor, Angi, Porch, manufacturer locators, CSLB); the NAP-identical table transfers as-is |
| `location-pages.md` | How the reference site does place pages, whether they work, the doorway line, a plan | Reference sitemap parsed (661 URLs classified); 68 pages sampled via `curl`; **text overlap: main content only, 5-word shingles, Jaccard per pair within a page type**, plus unique-word share; Playwright screenshots; Wayback CDX for publish dates; 57 search spot checks over 20 places; Google spam policy, helpful-content, GBP eligibility, Bing guidelines quoted; 7 other providers surveyed | Inventory by type; templates; overlap measures; "legitimate page vs doorway" test table; "what can truthfully be localised" table `Kind of content · Why a visitor needs it · Who supplies it`; state-page template (12 sections); minimum-unique-content bar; publish rules; rollout phases with exit tests; `LOC-1..LOC-20` take/adapt/leave | 20 rows + plan | **Adapted** — the shingle/Jaccard build gate and the doorway test table transfer as-is; the localisable-facts table must be rewritten for a contractor (permit jurisdiction, climate zone, utility, housing era, real local jobs) |
| `competitor-teardown.md` (+ `charlie-health*.md`, `iop-sites-virtual/multi-location/local.md`) | What the field does, and what to take | 13 sites, raw HTML via `curl`; the primary reference rendered in Playwright phone + desktop; tags/cookies at runtime; speed and accessibility | Per-site files of `ID · Pattern · Evidence · Take/Adapt/Leave · Where it lands`; cross-site "what the field does" tables; short list take/leave; fold-in proposals into `page.md`, `site.md`, inventory, tracker | 330 rows over 7 files | **Adapted** — pick 1 primary reference + local remodelers + national chains |
| `references.md` | Which sites the owner wants the site modelled on | Owner names them; each gets a study file | `Site · Role · What Oliver said · Pages he pointed at · Added` | 2 rows | **As-is** |
| `outreach-log.md` | Ready to answer reporters | Each service's terms read at source (HARO, Source of Sources, Qwoted, Connectively, SheSource), with AI-text rules and login rules quoted; outlet AI rules table; topics per clinician; daily routine; stop rule | Services table `Order · Service · Why · Cost · Whose name · Who reads · Who sends`; daily routine `When · Who · What · Time`; filter and pre-send checks; empty log `Date · Service · Request · Deadline · Person · Sent by · Status · Link · Link type · Bio as it ran · Notes` | 3 services, 8 checks | **As-is** (topics change: cost, permits, energy) |
| `appeals-count.md` (+ `.py`, `-check.mjs`) | An original data asset reporters link to | Public state CSV; Python stdlib counting script; **a second script written by a different agent from the written definitions only**, compared leaf by leaf; a third spot count; every limit printed beside each number | Tables by year/category; method table `Rule · What the script does · Why`; limits; draft public page | 693 cases headline | **Method as-is**; data source must be found (permits, CSLB, rebates) |
| `county-help.md` | A checked public resource list that colleges/libraries link to | Every county's official page saved as text; each number checked digit by digit on two official pages ("one page, read twice" otherwise); state list as cross-check only; re-check quarterly | `County · 24-hour line · Crisis team · First page · Second page · State list agrees? · Notes · Second read` | 58 counties | **Adapted** — e.g. permit office + rebate programs per SFV city / LA County jurisdiction |
| `clinician-pages.md` | Author pages that quotes can link to (16 of 28 press links to the leader went to one clinician's page) | Drafted from interview answers and briefs, gaps marked | Per person: title, H1, quotable facts, role, licence, experience, topics, bio, photo, pages reviewed, links, "for outlets" | 2 people | **As-is** (owner + leads, with CSLB numbers) |

**Research hygiene that ran through every file:** a dated "How this was done, and its limits" section; each fact marked raw / fetched / search summary; "nothing here was done" (nobody contacted, nothing bought); only search phrases and public URLs sent to outside services, never the owner's or company's name; rows that land somewhere name where (`Where it lands`); a "Not verified" section at the end.

---

## 4. AI answers (AIEO) specifics

**What AP decided**
- **Crawlers:** all AI crawlers allowed once the site opens, training ones included (gap Q2, SEO-D3). `src/shared/seo/crawlers.ts` lists each token with publisher and purpose (`search` / `training` / `userRequested`), each "read from its publisher's own documentation on 2026-12-03", unconfirmed tokens left out: OAI-SearchBot, GPTBot, ChatGPT-User, Claude-SearchBot, ClaudeBot, Claude-User, PerplexityBot, Perplexity-User, Google-Extended, Applebot-Extended, CCBot. While hidden: one `*` disallow group only ("naming any crawler here would hand it its own rules and let it past this one"). When open: each named crawler gets its own group and repeats the private paths (a named group replaces `*`).
- **Bing-first reasoning:** OpenAI says ChatGPT may send a search to Bing, and also crawls with its own OAI-SearchBot; Copilot runs on Bing. So Bing Webmaster comes *before* Search Console in the accounts plan ("Bing first: it is one of the ways into ChatGPT, and how Copilot finds us"). Issue #32 states: "Not promised: OpenAI says 'placement is not guaranteed'… Bing is one way in, not the whole answer."
- **Sources cited for it (read 2026-12-04):** OpenAI, ChatGPT search `https://help.openai.com/en/articles/9237897-chatgpt-search`; OpenAI, ChatGPT search for Enterprise and Edu `https://help.openai.com/en/articles/10093903-chatgpt-search-for-enterprise-and-edu` ("the page that names Bing"); OpenAI crawler list `https://developers.openai.com/api/docs/bots`; Microsoft, AI Performance in Bing Webmaster Tools `https://blogs.bing.com/webmaster/February-2026/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview` (covers Copilot and Bing, does not mention ChatGPT). Note the evidence for "ChatGPT uses Bing" rests on the enterprise/edu help page, not the consumer one.
- **IndexNow (built, PR #35):** GitHub Action triggered by Vercel's `vercel.deployment.promoted`, daily, and by hand; state kept as a GitHub artifact ("A file GitHub keeps"). Logic: read last accepted list (error ≠ "no copy"); send nothing unless `LAUNCHED` *and* live sitemap lacks the `noindex` header (else save an empty copy); diff live sitemap (new, re-dated, removed); verify the live key file; one request to Bing; save only after 200/202; 403/422/429/network fail → save nothing, turn red, retry next run. Compares the live site, not git history, so rollbacks are caught by the daily run. Known limit: `lastModified` is a date, so a second same-day edit is not announced. Key file in `public/`, no env vars, no visitor-path code. Google does not take IndexNow.
- **`llms.txt`:** kept, generated from the site config (`src/app/llms.txt/route.ts`), but "stop counting on it": the most-cited site has none; SE Ranking (~300k domains) and others found no effect (AI-19). No instructions to AI inside it (AI-21), no `.md` copies of pages (AI-22).
- **Structured data:** Organization + medical-business type, WebSite, BreadcrumbList, FAQPage, Person (with licence), Service per program; never `LocalBusiness`/address/geo/ratings on area pages. FAQPage kept as "cheap and correct; expect little from it" (AI-17: SE Ranking found FAQ markup and question headings slightly *negative*).
- **The quotable-facts block:** under the H1, 60–120 words, six facts in order (what it is, for whom, where, how long, cost/insurance with source+date, what it is not). Each sentence names the brand (never "we"), carries its own limits, says one thing, uses the number, makes no comparison or promise, worded identically everywhere (read from site config). Test: paste each sentence alone into an empty document. A missing fact is a bracketed placeholder while hidden and deleted at opening ("A block with four true sentences beats one with six").
- **No bot challenge in front of marketing pages** (AI-25); a Vercel firewall look for the owner: AI Bots allow, Bot Protection off, Attack Mode off.
- **Not built:** recording AI bot visits (SEO-D10).

**The fixed-question sampling**
- About 20 questions, none naming the brand, numbered and frozen; new ones get the next number, dropped ones keep theirs unused. Split "Which program" (Q1–Q11, Q19–Q20) vs "Explain it" (Q12–Q18).
- Each month: new signed-out conversation per question, exact wording, then again with "Please list your sources." Record who is named and every cited URL. At least two answers (Gemini's two answers often shared one or two names).
- Saved in AP's own DB by the search-visibility plan (SEO-D7); Bing's AI performance report adds Copilot citation counts per page and phrase. DataForSEO can read ChatGPT's real answers (~$0.001 each); its pages disagree on Gemini, none mentions Copilot.

**Baseline before launch (2026-12-04)**
- Gemini answered all 20 twice; Claude web search all 20 once; ChatGPT, Copilot, Perplexity, Google AI answers **pending** (bot check / sign-in) and explicitly not filled in.
- Findings: Charlie Health named 14/20 (Gemini) and 12/20 (Claude); "small California programs do get named, but only when the assistant shows its sources" (5 lesser-known programs in 3–6 of 21 sourced answers, 0 of 19 unsourced); the cited page is the provider's own program page with state in the title, age, hours/days as numbers; thin-answer questions identified as the openings.
- Evidence summary from the studies: "who the publisher is counts for more than how the page is built"; strongest predictor is referring domains (SE Ranking, 129k domains) and being listed on several review platforms (4.6–6.3 vs 1.8 citations); recent real updates, concrete numbers (19+ data points), named experts, fast first paint help; FAQ markup, question headings, `llms.txt` do not.

**For Tri Pros:** everything above transfers except the healthcare caution layers. Directories and review platforms matter more for a contractor (GBP, Yelp, BBB, Houzz, Angi are exactly the "listed on several review platforms" signal).

---

## 5. Rules worth carrying

| Rule | AP source | Carry to Tri Pros? |
|---|---|---|
| **One search per page, and a brief finished before its copy.** A new page joins the target table before its copy starts; if its target is taken, it is a section of that page | SEO-S1, page-briefs | Yes, as-is |
| **An area page needs ≥ 3 verified local facts the parent page lacks**; the build refuses it; each fact has source + verified date | SEO-R2, issue #12 | Yes, and easier: permit jurisdiction (LADBS vs city), climate zone, utility + rebates, housing era, HOA/fire zone, real projects with photos there |
| **Build gate on similarity:** no two area pages above 0.5 Jaccard on 5-word shingles of main content; ≥ 300 words and ≥ 40 % from the area's own data | location-pages 11.3 | Yes |
| **Never a page for a condition/service in a city** | SEO-R3 | Owner must decide; the doorway policy is the same, but the industry norm differs |
| **An area page is judged 90 days after indexing**: no impressions → improve once; still none after 90 more → merge into parent with a redirect; no new area page while one is failing | SEO-R4 | Yes |
| **A retired page: redirect or true 404, links fixed, listings checked; the surviving page says what changed** | issue #12, AI-6 | Yes |
| **Paid placements always `sponsored`, bought for visitors and mentions, never ranking**; no link networks, packages, swaps | SEO-R5 | Yes |
| **Paid placements: no standing budget, priced shortlist, one yes at a time, evidence first** | SEO-C2, issue #37 | Yes |
| **Work that never ends is not a plan.** Each plan ends at its first finished set; repeats live in the monthly routine, which opens a new issue per piece | SEO-C5 | Yes |
| **The monthly routine** (articles due, next two articles and next area opened as issues, 90-day reviews, listing check vs listing sheet, spend vs budget, facts changed → site + listings updated) | issue #29 | Yes |
| **The epic closes on what we control**; rankings and AI mentions are watched, not gating | SEO-D8 | Yes |
| **Collected weekly, reported monthly, alerted only when something breaks** | SEO-D6 | Yes |
| **Listing sheet approved before any listing; built from site config so it cannot drift; NAP identical to the character; checked monthly** | issue #28, directories | Yes — more important for a contractor (GBP/Yelp/BBB) |
| **A named person stands behind every article; review date moves only when a person reviews** | SEO-R7, AI-12 | Yes (owner / lead with CSLB number) |
| **Licence beside every name** | SEO-R11 | Yes, as CSLB licence number (verify B&P 7030.5) |
| **Cost/financing statements carry source and date; never a promise** | SEO-R12 | Yes |
| **Claims only while held** (accreditation → certifications, awards, ratings) | SEO-R8 | Yes |
| **People act in public, Claude prepares** | SEO-C4 | Yes |
| **No plan waits on a login**: accounts are their own human-only plan | Log (stress test) | Yes |
| **Order exists only as a blocked-by link between two issues**, so a study and its execution are separate plans | Log | Yes |
| **A volume/paid account never holds a docs plan open**: mark "Pending", the later plan pulls it | issues #25, #26, #32 | Yes |
| **Quotable-facts block + sentence rules** | ai-answers part 1 | Yes |
| **Placeholders labelled, on a printed list, none left at opening; never invented even as placeholder: licence, outcome number, review, phone** | launch W9 | Yes (never invent: licence, reviews, project photos, prices) |
| **Reporter stop rule:** stop after 60 days if 20 good answers produced nothing | link-channels E4 | Yes |
| **Original data counted twice by independently written scripts** | appeals-count | Yes |
| **Nothing paid per lead/call/booking/referral; nothing of value to referrers** | SEO-R6, R13 | **Healthcare-only** (EKRA/anti-kickback) |
| **Measurement puts nothing on our pages** | SEO-R1 | **Healthcare-only** (keep the "read from outside" approach as the default for SEO data) |
| **No review asked or answered until wording approved** | SEO-R9 | **Mostly healthcare-only** (HIPAA reply fines); keep "approved templates" as a light rule |
| **Videos linked, never embedded** | SEO-R14 | Healthcare-only reason (third-party script); speed reason remains |
| **Health details in mailboxes handled; no newsletter lists; DMs off** | SEO-R15, R16, R10 | Healthcare-only |
| **No GBP without a staffed office** | SEO-S9 | Inverted: Tri Pros has an office |
| **Adults only / "now enrolling" / opening date rules** | SEO-S2, R8 | Healthcare/new-business only |

---

## 6. Lessons from the Log

1. **Plans that never end block everything behind them.** The stress test found articles, area pages and listings had no end, "because outreach (#27) could never have started behind a plan that never closes." Fix: each got an "Ends when" naming its first finished set, and the routine got the repeats (SEO-C5).
2. **Logins hide inside code plans.** Accounts only the owner can open were spread across plans; they became one human-only plan so "no code plan waits on a login."
3. **A paid tool held a docs plan hostage.** Page briefs first waited for the DataForSEO account; the stress test removed the wait, volumes became "Pending", and search visibility pulls them later.
4. **Setup plans drifted into privacy and premature announcing.** Search setup "lost the pieces that would have added a visitor script or announced pages hidden from search" (IndexNow moved to AI answers and only fires once the site is open and the sitemap lacks `noindex`).
5. **Ordering cannot live in prose.** "An order exists only as a link between two issues" → the study/execution split and the move of baseline measurements into the briefs plan.
6. **Rows decided "counsel" before asking whether there would be counsel.** SEO-R6, R9, R13, D5 and R12 first said "until counsel…"; the owner then ruled "Assume that we don't need lawyers for anything until we actively ask for it" (W10), and every counsel gate became the cautious default + the owner. Ask the lawyer question in round one.
7. **Rulings got replaced the same day; the tracker kept the old text struck through.** SEO-S4 (a page per insurer → "No need for specific insurers page"), SEO-R10 (accounts watched → "We should not control this on such public sites"). Area pages then shrank to three.
8. **The owner overruled the study on geography,** with a reason the study missed ("LA and Orange counties are counties, not cities"); the doorway protection was kept by turning it into the ≥3-facts rule plus the 90-day merge rule, and "the owner's rulings override the study where they differ" is written into the area-pages issue.
9. **The epic grew past SEO and was regrouped.** Listings, outreach and social moved to their own epic when the owner asked what "a good healthy online business has to have"; the binding rows stayed in one tracker so nothing forked. Measurement moved in. The site skeleton was moved out ("this is not part of our SEO epic").
10. **A stale verdict in older research was caught:** the Charlie Health study's "leave" on place pages was written for the wrong delivery model (in-person); the location study flagged it with a ⚠️ Stale ref line and replaced it.
11. **A wrong fact from the interview corrected the tracker:** the Joint Commission application "has not started", and "co-occurring" means two or more mental-health conditions, not substance use. Facts came from the people, then the rows were rewritten.
12. **The live site disagreed with itself** (served on `www`, canonical/sitemap/`llms.txt` said bare domain): found by reading the live site, fixed with an env change first and a build guard after ("Merge only after task 1's check passes, or production stops deploying").
13. **Assistant baselines are partial and must say so.** ChatGPT/Copilot/Perplexity/Google AI could not be reached by automation; they were marked pending with the reason and never inferred. The question list is fixed so a person or DataForSEO can fill it later.
14. **"100x backlinks" became a number.** The link study converted the owner's ambition into 15/30/60 linking sites by months 3/6/12 (5/12/25 trusted), from a free competitor count, and said plainly: "From zero there is no honest multiple."
15. **Unanswered facts were routed, not guessed:** nine questions added to the clinicians' interview page (legal name, NPI, address, where based, languages, directory profiles, local partners, how each will speak for the program, accreditation stage); each brief lists "Facts missing" with gap codes.
