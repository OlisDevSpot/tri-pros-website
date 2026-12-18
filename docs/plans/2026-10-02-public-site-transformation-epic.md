# Public site transformation — Epic Tracker

Tracker for epic #426 (ADR-0007). The issue body is the contract; this file holds what binds its plans, and what has happened.

> **Status**
> - Stage: shaping. The epic was opened on GitHub 2026-12-17 from Oliver's brief of that day; this file moved to the standard shape the same day (it was the October tracker with rulings D1–D7 and requirements R1–R18, whose old IDs are kept in each row)
> - Built on: `main` · Verified at: 2026-12-17 (the "Where the site stands" facts, read from the code)
> - Done: epic #426 opened · sliced 2026-12-17 into six plans, #427 to #432, the last five blocked by the facts plan (#427); #431 left on 2026-12-18 to become the homepage redesign epic · the media list written ([`2026-12-17-public-site-media-list.md`](2026-12-17-public-site-media-list.md)) · homepage exploration rounds 1, 2 and 2b of October (now in the homepage tracker's Log)
> - Next: Oliver gives the facts plan (#427) a priority and says build · the homepage is its own epic since 2026-12-18, the homepage redesign epic (#431), with its own tracker and Next · each `needs-info` plan is shaped before its lane
> - Open: every `open` or `proposed` row · the button's words (PS-R2), which also change two agreed rows in the SEO tracker (SEO-S5, SEO-R10) · the commercial page (PS-S4) · the reviews route (PS-D7) · the GoGreen work has no GitHub issue yet
> - Blocked: —

## Context

Tri Pros Remodeling's leads come mostly from outbound calls and ads, so the public site's first reader is the **validator**: the homeowner who checks us out between the call and the home visit.

- **The owner's brief (2026-12-17):** make the customer-facing site ("our homepage, our contact page, our portfolio page, services page, the about page"; the services pages went back to the SEO epic the same day, PS-S1) "1. more accurate 2. more enticing 3. just flowing better for the user". Apply every recommendation from "our SEO and website designer expert", and brainstorm more. "Our homepage is really missing a few key wow factors."
- **The October brief (2026-10-02):** the site reads as vibe-coded: generic luxury-builder copy, stock photos, commercial work we don't sell, one template repeated for every section, no before → after anywhere. The page must make people feel "I wish that were me" and "these guys can fix my situation".
- **Where the site stands (2026-12-17), read from the code:**
  - The homepage (`src/app/(frontend)/(site)/page.tsx`) is six sections: hero, value propositions, services, past projects, testimonials, a closing call to action.
  - The licence reads "B2, General Building & Construction" (`src/shared/constants/company/licenses.ts:3`), shown in the homepage hero (`home-hero.tsx:167`).
  - `numProjects` is 520 (`src/shared/constants/company/company-info.ts:17`), shown on the homepage, about, services and trade pages, the funnels' footer and two meeting-flow slides. The same file holds $9M of completed work, which is $7,500 a project once the count is 1,200.
  - The theme follows the visitor's device (`defaultTheme="system"`, `src/shared/components/providers/index.tsx:18`), for the whole app, not only the public site.
  - The hero button says "Schedule"; other pages say "Schedule Your Free Consultation", "Schedule a Consultation" and "Schedule Now".
  - The homepage services block says "From custom luxury homes to commercial masterpieces" (`home/services-preview.tsx:39`) and lists Commercial Construction; the nav and the footer link "Commercial Projects" (`nav-items/marketing.ts:51`, `constants/footer.ts:9`); the consultation form offers "Commercial Building".
  - "Blog" is a top-level nav item (`nav-items/marketing.ts:75`) and `/blog` is in the sitemap (`src/app/sitemap.ts:33`); the blog is a placeholder.
  - The about page's team (`src/shared/constants/company/team-members.ts`) lists six real people. Five photos are stock stand-ins named for other people (`mordi-`, `sarah-`, `maria-`, `david-`, `man-headshot.jpeg`); four of the six have no bio.
  - `/contact` holds two forms in tabs. "Schedule Consultation" has ten fields and two consent boxes (name, email, phone, project type, timeline, budget, property type, property size, location, description); "General Inquiry" has five and two consent boxes.
  - Public `(site)` pages do not apply `.theme-marketing`; only the funnels and `/test` do, though `DESIGN.md` says marketing pages are Blueprint Authority.
- **Media on hand (2026-10-02):** ten curated real project shots (`public/meeting-flow/trades/*.webp`); real originals kept locally for Altura, Olympia, Monique, Riviera, Atlas and Bliss (`public/portfolio-photos/projects/`, gitignored); two funnel before/after pairs per room; AI reels and stills under `video/`. Most `hero-before|after` pairs are not true pairs (true ones: the Altura yard, funnel kitchen pair 2). The Monique photos carry a "Concierge" watermark: rights unconfirmed. Whether prod `media_files` rows are tagged before/during/after is unchecked.
- **Live work it must not collide with:** the SEO and AI answers epic (#420) owns search facts, canonicals, area pages and guides, and writes page requirements for the pages this epic designs. Its search fixes plan (#421, task 7) already takes down the placeholder testimonials and any award or certification Oliver has not confirmed; the same plan marks the coming-soon pages `noindex` and leaves their place in the nav to this epic.
- **How to read the rows:** `agreed` rows are the owner's, in his words where quoted. `proposed` rows are Claude's default, waiting on Oliver's yes. `open` rows are questions only he can answer, each with a default. Row IDs are S, R, C, D and W with `PS-` in front; IDs are never reused.

## Requirements

### Scope

| ID | Requirement | Status | Decided |
|---|---|---|---|
| PS-S1 | **The public site, less the services pages**: homepage, about, portfolio and contact (was D5). The services and trade pages are the SEO epic's: "Because the services page is part of the SEO tracker, we should avoid it in this epic." A fact fix in the company constants still reaches them. ~~The whole public site: homepage, about, services, portfolio and contact.~~ | agreed | owner, 2026-10-02 and 2026-12-17 |
| PS-S2 | **Three aims: more accurate, more enticing, flowing better for the visitor.** | agreed | owner, 2026-12-17 |
| PS-S3 | **The validator first**, the cold prospect second (was D1). The site answers the validator's three questions: are they real, who is coming to my house, what happens after I call (was R7). | agreed | owner, 2026-10-02 |
| PS-S4 | **Commercial work leaves the homepage only**: "not something we actively do a lot of and/or advertise". Its link stays in the nav and the footer: "it's still technically something that we offer and might want to rank for in the future". Never "custom luxury homes". ~~R4: Residential only. No commercial work.~~ Its page is a coming-soon screen today (`services/commercial/page.tsx`), which the search fixes plan (#421) marks `noindex`: it cannot rank, and a visitor who clicks lands on nothing. Default: a short real page replaces the coming-soon screen (what we take on, and the one action), so the link helps. | agreed (the short real page: proposed) | owner, 2026-12-17 |
| PS-S5 | **The blog is not reachable from the site until it has articles**: "since we have no blog, I don't want it accessible from our site". The link returns when the SEO epic's first guides are live. | agreed | owner, 2026-12-17 |
| PS-S6 | **The recommendations are the owner's brief of 2026-12-17 itself**; no separate review exists ("Not sure what the experts recommendations you need are"). Every point of that brief is a row here. ~~Every recommendation from the SEO and web design review is applied; the review has not reached this tracker yet.~~ | agreed | owner, 2026-12-17 |
| PS-S7 | **The services and trade pages are not built here.** The SEO epic (#420) works them (SEO-D8, issue #4). This epic's rules still bind them where they are site-wide: the one action (PS-R2), the facts (PS-R1, PS-R3, PS-R4), dark for everyone (PS-D1). | agreed | owner, 2026-12-17 |
| PS-S8 | **Not in this epic**: search facts, canonicals, structured data, area pages and guides (#420); the Showcase funnels; the signed-in app. | proposed | — |

### Rules

| ID | Requirement | Status | Decided |
|---|---|---|---|
| PS-R1 | **Every fact comes from `src/shared/constants/company/`**; no invented testimonials, stats or prices; the Showcase discount is never quantified (was R5). | agreed | owner, 2026-10-02 |
| PS-R2 | **One action site-wide: the free consultation.** "The call-to-action button should say 'Free consultation' or something along the lines." ~~D4: Book a home visit.~~ The button is short: "'Get a free consultation' is just very long". Default from the survey of 2026-12-17 (Log): the button reads **Free Consultation**, with "In-home · no obligation" as the small line beside it where there is room. The Showcase offer is a story beat, never the action. The action is reachable from anywhere and sticky on a phone (was R8). | agreed (the wording: open) | owner, 2026-12-17 |
| PS-R3 | **The licence is Class B, General Building, never B-2**: "We are not a B2, we are a B-licensed. Make sure that we fix it everywhere." | agreed | owner, 2026-12-17 |
| PS-R4 | **The company's numbers: 31 years of combined experience, 1,300 projects, $35 million or more of completed work.** "I want the combined years to be 31 … the number of projects done should be 1,300 and the total revenue should change from 9 million to 35 million plus." ~~Projects completed reads over 1,200.~~ The code holds 45 years, 520 projects and $9M today. 98% satisfaction and 2 generations were not ruled on. | agreed | owner, 2026-12-17 |
| PS-R5 | **Only real people, in real photos.** No placeholder headshot stands in for an employee: "we just left placeholders. That should not be the case." A person with no real photo is shown without one, and the missing photo is tracked on the media list: "they should show without a photo and it should be tracked wherever media is still needed". | agreed | owner, 2026-12-17 |
| PS-R6 | **Real media leads; AI stands in only where real is missing**, and every AI file on a public page has a row on the replacement ledger (was D3, R10). | agreed | owner, 2026-10-02 |
| PS-R7 | **The media list is kept**: what to collect, what is required and what is not, in [`2026-12-17-public-site-media-list.md`](2026-12-17-public-site-media-list.md) (was R12). | agreed | owner, 2026-12-17 |
| PS-R8 | **Voice** from `docs/sales/` and `docs/marketing/showcase-offer.md`: trust, reframing, "done once, done right". SWCE as proof, never price (was R6). Never solar. | agreed | owner, 2026-10-02 |
| PS-R9 | **Proof on every public page**: "the idea is really just to have many trust indicators: reviews, five stars, affiliation, certificates, licenses, insurance, trust verifications and badges". Each one shown is real and held today, and links to its issuer's own lookup where there is one; nothing unconfirmed is shown (the SEO tracker's SEO-R4 and SEO-R11 say the same). | agreed | owner, 2026-12-17 |

### Constraints

| ID | Requirement | Status | Decided |
|---|---|---|---|
| PS-C1 | **Readable by an older visitor**: "the font is too small … give them a bigger font … imagine we have older people coming to our website." Default: on a phone, running text is at least 18px and nothing a visitor must read is under 16px. Homepage first. | agreed (the sizes: proposed) | owner, 2026-12-17 |
| PS-C2 | **Phone first**, desktop second (was R9). | agreed | owner, 2026-10-02 |
| PS-C3 | **Speed**: LCP under 2.5s on a mid-range phone on 4G; video waits behind a poster; `prefers-reduced-motion` is respected (was R15). | agreed | owner, 2026-10-02 |
| PS-C4 | **WCAG AA in both schemes**; local search for the service-area cities is kept or improved (was R16). | agreed | owner, 2026-10-02 |

### Decisions

| ID | Requirement | Status | Decided |
|---|---|---|---|
| PS-D1 | **Everything opens in dark: the public pages and the signed-in app**, and can be switched to light. "For everything it should just be dark mode." Light mode is fixed, not dropped: "there are many issues with the tokens that we use for the main website, which makes the fonts and text very unreadable". ~~Default: the dark start applies to the public pages only.~~ Whether someone who already chose light keeps it is the plan's question. | agreed | owner, 2026-12-17 |
| PS-D2 | **Identity: evolve Blueprint Authority**: keep Blueprint Blue and the fonts; allow cinematic, photo-led, editorial treatment; amend `DESIGN.md`, don't replace it (was D2, R13). Reopened 2026-10-02 pending the round 2b picks. | open | owner, 2026-10-02 |
| PS-D5 | **Project media comes from the project media library** (`media_files`, R2, before/during/after), not static stock files (was R11). | agreed | owner, 2026-10-02 |
| PS-D6 | **Reaching us is short, in two steps**: "the contact page is just way too complex … way too many forms and/or fields … way too high friction". Step one is one short form: name, phone, zip code ("we should have some zip codes"), email ("keep the email optional"), and optional notes on the project ("some optional notes about the project or what they're looking to do"). Step two is an optional pick of a visit time from our own calendar ("I do like the approach of A and B together"). The General Inquiry tab goes. No photo upload "for now". Whether the zip code is required is the plan's question (#429). | agreed | owner, 2026-12-17 |
| PS-D7 | **Real Google reviews, read from Google**: "since we have many reviews on Google, I would ideally like to somehow connect our Google Workspace, or something like that, to show real reviews". Never typed in, never invented. The route is open (#432): the Google Business Profile API, the Places API or a paid widget. | agreed (the route: open) | owner, 2026-12-17 |
| PS-D8 | **The GoGreen approval is shown on the public pages**: "showcasing that we're one of the select few contractors that work with them". The page and the section are the GoGreen tracker's (`2026-11-05-gogreen-financing-epic.md`: GG2, GG-D4, GG-D5, GG-D21); this epic places them and keeps its wording rules. | agreed | owner, 2026-12-17 |
| PS-D10 | **Trust is shown across Google, Yelp and BBB together, never Google alone, and never as a hand-made badge**: the round-one trust pill and "4.9 on Google" header read as "AI vibe coded" and "amateurish". | agreed | owner 2026-12-17, on the round-one mock |
| PS-D12 | **Every pinned or sticky section sits below the nav bar and gets the whole screen to itself.** "Our sticky nav bar takes up vertical space on desktop"; cards must not stop behind it, and a section short enough to show the next one with it is wrong: "each section should have breathing room … focus and emphasis and correct pacing". | agreed | owner 2026-12-17, on the round-two mock |
| PS-D13 | **Every new section is designed for dark and light, phone first.** "Remember you have to take into account dark and light mode as well as screen sizes. This has to be mobile-optimized and mobile-first." No light surface in dark mode, no bright colour flood. | agreed | owner 2026-12-17, on the round-two mock |
| PS-D18 | **Every mock round shows light mode beside dark**, on a phone and a laptop. | agreed | owner 2026-12-17, on the round-three mock |
| PS-D28 | **The GoGreen proof builds the program's value, not our listing**: it says what the program is and who stands behind it, and links to an official source that shows it is a real State of California program. Not "find us in the directory". The link: the State Treasurer's program page, `https://www.treasurer.ca.gov/caeatfa/gogreen/home` (the GoGreen tracker's link GG-L9). Wording stays "State of California-backed" and "run by the State Treasurer's Office": the money is utility ratepayer funds, not the State budget (GoGreen tracker, GG-F2). | agreed | owner 2026-12-17 |

The homepage's own decisions moved on 2026-12-18 to the homepage redesign epic's tracker, [`2026-12-18-homepage-redesign-epic.md`](2026-12-18-homepage-redesign-epic.md) (#431), with their IDs unchanged: PS-D3, PS-D4, PS-D9, PS-D11, PS-D14 to PS-D17, PS-D19 to PS-D27 and PS-D29 to PS-D37. A reference to one of those IDs anywhere is a reference to that file.

### How the work runs

| ID | Requirement | Status | Decided |
|---|---|---|---|
| PS-W1 | **Oliver picks every round with his eyes**: references → structure warm-up (`/ui-warmup`) → section rounds, through `/ui-exploration`; no app code for a redesigned page before its spec and plan are approved (was R17). | agreed | owner, 2026-10-02 and 2026-12-17 |
| PS-W2 | **The facts fixes ship first and alone** (#427): the licence, the numbers, the action's wording, commercial off the homepage, the blog link, the stand-in headshots. They need no design round. | agreed | owner, 2026-12-17 |

## Log

- 2026-10-02 — Oliver opened the epic and ruled D1–D7 (now the rows above). The baseline that day: six static sections, a hero reading "Crafting Architectural Masterpieces", a stat band saying "5 Years Experience" against the hero's "45+ years combined", no real project media, no before → after. The core business docs were cleaned of solar.
- 2026-12-17 — Oliver reopened the work with a new brief and asked for it as an epic on GitHub: #426. His rulings that day are the rows dated 2026-12-17: dark for everyone (PS-D1), bigger type (PS-C1), the Class B licence (PS-R3), over 1,200 projects (PS-R4), the free consultation as the one action in place of "Book a home visit" (PS-R2), commercial off the homepage (PS-S4), the blog unreachable (PS-S5), real people only (PS-R5), a short way to reach us (PS-D6), motion as the wow (PS-D4), and a media list (PS-R7). The October sub-projects E0–E5 are retired: the epic's plans are its sub-issues. The October shoot list and AI replacement ledger moved into the media list.
- 2026-12-17 — Oliver's second round: the numbers are 31 years, 1,300 projects and $35 million or more (PS-R4); dark for the signed-in app too (PS-D1); commercial leaves the homepage only, its link stays (PS-S4); a person with no real photo shows without one and the gap is tracked (PS-R5); the services pages stay with the SEO epic (PS-S1, PS-S7); the contact flow is a short form then an optional time pick, with optional notes (PS-D6); the button must be shorter (PS-R2).
- 2026-12-17 — Button wording survey, ten large remodelers' homepages read that day. Header buttons: Re-Bath "Free Consultation" · West Shore Home "Schedule Consultation" · Bath Fitter "Get a Free Quote" · Bath Planet "Get a Free Estimate" · Dreamstyle "Schedule a Free Consult" · Kitchen Magic "Set Appointment" · Block "Get Started" · Renewal by Andersen "Schedule a Consultation" · LeafFilter a phone number. Two to three words is the norm; "free" on five of nine, "consultation" on six, "quote" or "estimate" on three; none puts "no obligation" on the button. Power Home Remodeling, Pella and Case could not be read.
- 2026-12-17 — Oliver's third round: yes to the plans, opened as #427 (facts), #428 (dark, light, type), #429 (contact), #430 (about), #431 (homepage); the contact form's fields (PS-D6); no separate expert review exists (PS-S6); three reference sites (PS-D4); proof on every page, with real Google reviews and the GoGreen approval (PS-R9, PS-D7, PS-D8), opened as a sixth plan, #432.
- 2026-12-17 — Oliver on the GoGreen record: no directory link; link to proof that it is a State program and build its value (PS-D28). Both candidate pages were read that day: the State Treasurer's page is headed "Official website of the State of California" and says the program was "authorized by the California Public Utilities Commission"; gogreenfinancing.com/about-us says in plain words it is "a state-administered program" run from the State Treasurer's Office and that "funds from investor-owned utility ratepayers power our program". The mock links the first. The proof records were also made to fit short and narrow phones (checked at 360×720, 390×640, 390×780).
- 2026-12-18 — The homepage left this epic. Oliver, on the round-eleven mock: "This is going to be the homepage redesign epic and should be reflected as such on GitHub. This might require multiple plans, not just a single one, and our normal SDLC loop to ensure quality and adherence to conventions." Issue #431 became that epic and is no longer a sub-issue here; its decisions and the log of its mock rounds moved to [`2026-12-18-homepage-redesign-epic.md`](2026-12-18-homepage-redesign-epic.md), IDs unchanged. This epic's rules still bind the homepage (PS-R1 to PS-R9, PS-C1 to PS-C4, PS-D1, PS-D2, PS-D10, PS-D12, PS-D13, PS-D18, PS-D28), and its Done when now names the homepage epic.
