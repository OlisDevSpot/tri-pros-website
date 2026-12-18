# The proposal page reads better — Plan Tracker

> **Status**
> - Stage: build · issue #433, a plan under the Proposal page + Scope chapter epic (#305)
> - Built on: `feat/proposal-page` (the built page, draft PR #298) · lane `feat/433-proposal-page-reads-better`
> - Done: —
> - Next: task 1 (the two tokens)
> - Open: —
> - Blocked: the Playwright checks of task 8 need Oliver's dev server on the lane's port

**Spec:** `docs/superpowers/specs/2026-12-17-proposal-page-studies-design.md`, decisions U1–U11 and U25, §4.1–§4.4 and §4.6–§4.9, with the matching rows of §3, §6, §7 and §8. The pay card (§4.5, §5, U12–U24, U26–U30) belongs to issue #436 and is not built here.

**Mock:** `~/claude-archive/2026-12-17-proposal-page-studies/proposal-page-studies.html`, studies 1 to 5, the option the spec names in each. Read for layout and behaviour; none of its code is ported.

## Tasks

- [ ] **1. Tokens** (§4.9)
   - `src/app/(frontend)/globals.css`: the raised-card shadow in two sizes and the navy payment panel ground, each with light and dark values, mapped in `@theme inline`.
   - The panel ground gets its contrast pair in `scripts/check-theme-contrast.ts`; both are listed in `DESIGN.md`.
   - The panel token is declared here and first used by the pay card plan (#436).
- [ ] **2. Hero and the overview ticket** (U1–U3, §4.1)
   - `hero.tsx`: the headline is "{first name}, here’s our plan for your home."; the label stays in the eyebrow; the hero keeps room at its bottom for the ticket and carries no card of its own.
   - `overview-facts.tsx`: one raised card over the bottom of the hero, three columns from 700px (the first slightly wider), stacked with hairlines below. Prepared for, Your visit, Your consultant.
   - The consultant column shows a line only for data the read carries. Icon lines never wrap; the address alone may truncate.
- [ ] **3. Names, dates and figures in Nunito** (U4)
   - Every name, date and number in the chapters this plan touches is Nunito 600 with tabular numerals; Syne stays on headings.
- [ ] **4. Featured project as the Stage** (U5, §4.2)
   - `results-featured.tsx`: the photo at chapter width, the story and glass chips over a bottom veil, a three-thumb tray with equal gaps whose last thumb carries "+{n}", the photo count and "See all".
- [ ] **5. More finished projects as a carousel** (U6, §4.2)
   - `results.tsx`: the cap goes; every match after the featured one reaches the strip, split into the same-trade group and the rest.
   - `results-strip.tsx`: one sideways scroller with scroll snap, a sticky label per group with its count, a hairline between groups, equal cards (about 74% of the container on a phone, 3.25 across from 700px), arrows from 700px that move one screen. A group with no projects is not drawn.
- [ ] **6. Scope with no collapsed state** (U7–U10, §4.3)
   - `scope-phases-toggle.tsx` is deleted; `scope-phase-list.tsx` and `scope-phase-row.tsx` lose their open state and chevrons. Each phase is a labelled block: number, title, step count, every step.
   - `scope-spec-card.tsx`: no part number; the net price, the struck starting price and the discount named. Below 700px the net price is first at the left edge.
   - The Scope chapter spec's K1, K2 and K11 are edited in place on the lane branch.
- [ ] **7. Whole-project savings rows** (U11, §4.4)
   - `pricing-breakdown.tsx`: label and value share one row that never wraps; the description sits under the label, stops before the value column, and is held to two lines with "More" / "Less".
- [ ] **8. Responsive pass and checks** (§4.6–§4.8, §7)
   - `pnpm tsc`, `pnpm lint`, `pnpm theme:check`.
   - Playwright on Oliver's dev server at 390, 820 and 1280 wide, light and dark: §7 checks 1, 2 and 9 to 12.
   - Oliver's iPad check of the carousel follows.

**Not in this plan:** the pay card and its schema change (#436, #435), the contractor chapter (U25), Next steps, the cockpit, the PDF.

## Rulings

| # | Ruling | Owner's words | Date |
|---|---|---|---|
