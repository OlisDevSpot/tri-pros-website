# Public site transformation — Epic Tracker

Tracker for epic #426 (ADR-0007). The issue body is the contract; this file holds what binds its plans, and what has happened.

> **Status**
> - Stage: shaping. The epic was opened on GitHub 2026-12-17 from Oliver's brief of that day; this file moved to the standard shape the same day (it was the October tracker with rulings D1–D7 and requirements R1–R18, whose old IDs are kept in each row)
> - Built on: `main` · Verified at: 2026-12-17 (the "Where the site stands" facts, read from the code)
> - Done: epic #426 opened · the media list written ([`2026-12-17-public-site-media-list.md`](2026-12-17-public-site-media-list.md)) · homepage exploration rounds 1, 2 and 2b of October (Log)
> - Next: Oliver sends the SEO and web design review (PS-S6) and his reference sites (PS-D4) · he answers the `open` rows · the epic is sliced into a handful of plans as sub-issues, the facts fixes first (PS-W2) · `/ui-exploration` on the homepage once the references are in
> - Open: every `open` or `proposed` row · the free consultation wording (PS-R2), which also changes two agreed rows in the SEO tracker (SEO-S5, SEO-R10) · who owns the services pages (PS-S7)
> - Blocked: —

## Context

Tri Pros Remodeling's leads come mostly from outbound calls and ads, so the public site's first reader is the **validator**: the homeowner who checks us out between the call and the home visit.

- **The owner's brief (2026-12-17):** make the customer-facing site ("our homepage, our contact page, our portfolio page, services page, the about page") "1. more accurate 2. more enticing 3. just flowing better for the user". Apply every recommendation from "our SEO and website designer expert", and brainstorm more. "Our homepage is really missing a few key wow factors."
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
| PS-S1 | **The whole public site**: homepage, about, services, portfolio and contact (was D5). | agreed | owner, 2026-10-02 and 2026-12-17 |
| PS-S2 | **Three aims: more accurate, more enticing, flowing better for the visitor.** | agreed | owner, 2026-12-17 |
| PS-S3 | **The validator first**, the cold prospect second (was D1). The site answers the validator's three questions: are they real, who is coming to my house, what happens after I call (was R7). | agreed | owner, 2026-10-02 |
| PS-S4 | **Commercial work is off the homepage**: "not something we actively do a lot of and/or advertise". It may keep "a page on our website, maybe even accessed through the main nav bar". Never "custom luxury homes". ~~R4: Residential only. No commercial work.~~ Default for the nav: the commercial link leaves the nav and the footer while its page is still coming soon. | agreed (the nav default: open) | owner, 2026-12-17 |
| PS-S5 | **The blog is not reachable from the site until it has articles**: "since we have no blog, I don't want it accessible from our site". The link returns when the SEO epic's first guides are live. | agreed | owner, 2026-12-17 |
| PS-S6 | **Every recommendation from the SEO and web design review is applied**, or has its reason recorded. The review has not reached this tracker yet. | agreed (the list: open) | owner, 2026-12-17 |
| PS-S7 | **Who builds the services pages.** The owner's brief names the services page in this epic; the SEO tracker (SEO-D8) works the services pages redesign (issue #4) in the SEO epic. Default: the SEO epic keeps the trade pages' addresses and copy targets, this epic owns how every public page looks and reads, and issue #4 stays where it is. | open | — |
| PS-S8 | **Not in this epic**: search facts, canonicals, structured data, area pages and guides (#420); the Showcase funnels; the signed-in app. | proposed | — |

### Rules

| ID | Requirement | Status | Decided |
|---|---|---|---|
| PS-R1 | **Every fact comes from `src/shared/constants/company/`**; no invented testimonials, stats or prices; the Showcase discount is never quantified (was R5). | agreed | owner, 2026-10-02 |
| PS-R2 | **One action site-wide: the free consultation.** "The call-to-action button should say 'Free consultation' or something along the lines." ~~D4: Book a home visit.~~ The exact words are picked from a short list. The Showcase offer is a story beat, never the action. The action is reachable from anywhere and sticky on a phone (was R8). | agreed (the wording: open) | owner, 2026-12-17 |
| PS-R3 | **The licence is Class B, General Building, never B-2**: "We are not a B2, we are a B-licensed. Make sure that we fix it everywhere." | agreed | owner, 2026-12-17 |
| PS-R4 | **Projects completed reads over 1,200**: "that number is, in reality, much higher. It should be over 1,200." The other stats beside it ($9M completed, 98% satisfaction, 2 generations) are checked with him before they stand next to it. | agreed (the other stats: open) | owner, 2026-12-17 |
| PS-R5 | **Only real people, in real photos.** No placeholder headshot stands in for an employee: "we just left placeholders. That should not be the case." Default until the real photos are shot: a person with no real photo is shown without one, never with a stand-in. | agreed (the default: open) | owner, 2026-12-17 |
| PS-R6 | **Real media leads; AI stands in only where real is missing**, and every AI file on a public page has a row on the replacement ledger (was D3, R10). | agreed | owner, 2026-10-02 |
| PS-R7 | **The media list is kept**: what to collect, what is required and what is not, in [`2026-12-17-public-site-media-list.md`](2026-12-17-public-site-media-list.md) (was R12). | agreed | owner, 2026-12-17 |
| PS-R8 | **Voice** from `docs/sales/` and `docs/marketing/showcase-offer.md`: trust, reframing, "done once, done right". SWCE as proof, never price (was R6). Never solar. | agreed | owner, 2026-10-02 |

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
| PS-D1 | **The site opens in dark for everyone, and can be switched to light**: "the default would be dark mode for everyone". Light mode is fixed, not dropped: "there are many issues with the tokens that we use for the main website, which makes the fonts and text very unreadable". Default: the dark start applies to the public pages only; the signed-in app keeps following the device. | agreed (public pages only: open) | owner, 2026-12-17 |
| PS-D2 | **Identity: evolve Blueprint Authority**: keep Blueprint Blue and the fonts; allow cinematic, photo-led, editorial treatment; amend `DESIGN.md`, don't replace it (was D2, R13). Reopened 2026-10-02 pending the round 2b picks. | open | owner, 2026-10-02 |
| PS-D3 | **The homepage is chapters of a better life**, cut by the situation the homeowner lives with: a pain they recognise → a real before/after → the life after → the trades that did it. Not one home's story. Each chapter passes two tests: "I wish that were me" and "these guys can fix my situation". Energy efficiency has its own comfort and savings chapter (was D6, D7, R1–R3). | agreed | owner, 2026-10-02 |
| PS-D4 | **The wow is motion**: scroll-based animation on desktop, "the same thing for mobile … different sorts of transitions or animations that will really make the website pop", taken from reference sites the owner sends: "steal like an artist". No template sameness: sections don't all share a centred heading, a card grid and a fade-up (was R14). | agreed (the references: open) | owner, 2026-12-17 |
| PS-D5 | **Project media comes from the project media library** (`media_files`, R2, before/during/after), not static stock files (was R11). | agreed | owner, 2026-10-02 |
| PS-D6 | **Reaching us is short**: "the contact page is just way too complex … way too many forms and/or fields … way too high friction". "A solution similar to Calendly" is one thread. Default: one form of name and phone, then an optional step to pick a visit time from our own calendar. | agreed (the approach: open) | owner, 2026-12-17 |

### How the work runs

| ID | Requirement | Status | Decided |
|---|---|---|---|
| PS-W1 | **Oliver picks every round with his eyes**: references → structure warm-up (`/ui-warmup`) → section rounds, through `/ui-exploration`; no app code for a redesigned page before its spec and plan are approved (was R17). | agreed | owner, 2026-10-02 and 2026-12-17 |
| PS-W2 | **The facts fixes ship first and alone**: the licence, the project count, the action's wording, commercial off the homepage, the blog link. They need no design round. | proposed | — |

## Log

- 2026-10-02 — Oliver opened the epic and ruled D1–D7 (now the rows above). The baseline that day: six static sections, a hero reading "Crafting Architectural Masterpieces", a stat band saying "5 Years Experience" against the hero's "45+ years combined", no real project media, no before → after. The core business docs were cleaned of solar.
- 2026-10-02 — Round 1, what the best remodelers and storytelling sites do: the [Homepage Reference Board](https://claude.ai/artifact/4o5BBzjFdAZ9NidcJTCQey) (private), 14 ideas from 12 sites. **Kept:** a face and one plain promise (I2) · one quiet finished room, full bleed (I3) · a before/after drag slider (I7) · a savings card over the photo (I11) · the licence number in a corner and the hero's social links (A1). **Maybe:** dark, photo-led (I4). The rest undecided, not rejected.
- 2026-10-02 — Round 2, page structure: the [Homepage Warm-up](https://claude.ai/artifact/1BwAoNaWwg4mtrLLdmLuN7) (private), three structures. **All rejected** ("horrendous, not even close"): cheap and templated, no wow, no cinema. The story (situation chapters) and the photos were not the objection.
- 2026-10-02 — Round 2b, what world-class cinematic storytelling looks and moves like: the [Homepage Motion Board](https://claude.ai/artifact/LCM7TdVm3A7oWSTNVn7VU6) (private), nine scroll recordings (Loam House, Velaa, ERA, Azimute, Cover, Apple, Storey, Olson Kundig, Rivian) and a palette pick. Never answered.
- 2026-12-17 — Oliver reopened the work with a new brief and asked for it as an epic on GitHub: #426. His rulings that day are the rows dated 2026-12-17: dark for everyone (PS-D1), bigger type (PS-C1), the Class B licence (PS-R3), over 1,200 projects (PS-R4), the free consultation as the one action in place of "Book a home visit" (PS-R2), commercial off the homepage (PS-S4), the blog unreachable (PS-S5), real people only (PS-R5), a short way to reach us (PS-D6), motion as the wow (PS-D4), and a media list (PS-R7). The October sub-projects E0–E5 are retired: the epic's plans are its sub-issues. The October shoot list and AI replacement ledger moved into the media list.
