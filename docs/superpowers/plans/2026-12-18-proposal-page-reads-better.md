# The proposal page reads better — Plan Tracker

> **Status**
> - Stage: build, draft PR #438 open against `feat/proposal-page` · issue #433, a plan under the Proposal page + Scope chapter epic (#305)
> - Built on: `feat/proposal-page` (the built page, draft PR #298) · lane `feat/433-proposal-page-reads-better` at `f966a7a80` · Verified at: 2026-12-18 on the PR's Vercel preview
> - Done: tasks 1 to 8. `pnpm tsc`, `pnpm lint` and `pnpm theme:check` pass; the page checks ran with Playwright on the preview at 390, 820 and 1280, light and dark (screenshots and measurements in `~/claude-archive/2026-12-18-proposal-page-reads-better/`)
> - Next: Oliver's iPad check of the carousel and the ticket; then the review flows on the lane's board page and `/ship-lane`
> - Open: three choices the spec did not settle, listed under Task notes, wait on Oliver
> - Blocked: —

**Spec:** `docs/superpowers/specs/2026-12-17-proposal-page-studies-design.md`, decisions U1–U11 and U25, §4.1–§4.4 and §4.6–§4.9, with the matching rows of §3, §6, §7 and §8. The pay card (§4.5, §5, U12–U24, U26–U30) belongs to issue #436 and is not built here.

**Mock:** `~/claude-archive/2026-12-17-proposal-page-studies/proposal-page-studies.html`, studies 1 to 5, the option the spec names in each. Read for layout and behaviour; none of its code is ported.

## Tasks

- [x] **1. Tokens** (§4.9)
   - `src/app/(frontend)/globals.css`: the raised-card shadow in two sizes and the navy payment panel ground, each with light and dark values, mapped in `@theme inline`.
   - The panel ground gets its contrast pair in `scripts/check-theme-contrast.ts`; both are listed in `DESIGN.md`.
   - The panel token is declared here and first used by the pay card plan (#436).
- [x] **2. Hero and the overview ticket** (U1–U3, §4.1)
   - `hero.tsx`: the headline is "{first name}, here’s our plan for your home."; the label stays in the eyebrow; the hero keeps room at its bottom for the ticket and carries no card of its own.
   - `overview-facts.tsx`: one raised card over the bottom of the hero, three columns from 700px (the first slightly wider), stacked with hairlines below. Prepared for, Your visit, Your consultant.
   - The consultant column shows a line only for data the read carries. Icon lines never wrap; the address alone may truncate.
- [x] **3. Names, dates and figures in Nunito** (U4)
   - Every name, date and number in the chapters this plan touches is Nunito 600 with tabular numerals; Syne stays on headings.
- [x] **4. Featured project as the Stage** (U5, §4.2)
   - `results-featured.tsx`: the photo at chapter width, the story and glass chips over a bottom veil, a three-thumb tray with equal gaps whose last thumb carries "+{n}", the photo count and "See all".
- [x] **5. More finished projects as a carousel** (U6, §4.2)
   - `results.tsx`: the cap goes; every match after the featured one reaches the strip, split into the same-trade group and the rest.
   - `results-strip.tsx`: one sideways scroller with scroll snap, a sticky label per group with its count, a hairline between groups, equal cards (about 74% of the container on a phone, 3.25 across from 700px), arrows from 700px that move one screen. A group with no projects is not drawn.
- [x] **6. Scope with no collapsed state** (U7–U10, §4.3)
   - `scope-phases-toggle.tsx` is deleted; `scope-phase-list.tsx` and `scope-phase-row.tsx` lose their open state and chevrons. Each phase is a labelled block: number, title, step count, every step.
   - `scope-spec-card.tsx`: no part number; the net price, the struck starting price and the discount named. Below 700px the net price is first at the left edge.
   - The Scope chapter spec's K1, K2 and K11 are edited in place on the lane branch.
- [x] **7. Whole-project savings rows** (U11, §4.4)
   - `pricing-breakdown.tsx`: label and value share one row that never wraps; the description sits under the label, stops before the value column, and is held to two lines with "More" / "Less".
- [x] **8. Responsive pass and checks** (§4.6–§4.8, §7)
   - `pnpm tsc`, `pnpm lint`, `pnpm theme:check`.
   - Playwright on the PR's preview at 390, 820 and 1280 wide, light and dark: §7 checks 1, 2 and 9 to 12.
   - Oliver's iPad check of the carousel follows.

## Task notes

- **Consultant fields (task 2).** The page's read carries a rep's name, email, phone and headshot (the `MeetingRep` type; a share link gets the same four through `toShareableMeetingReps`). It carries no role, so the role line is not drawn. Phone and email are.
- **Checks ran on the preview, not a dev server (task 8).** `docs/agents/shipping.md` (Verify, step 5) names the lane's preview. Spec §7 checks 1, 2 and 9 to 12 pass at all three widths in both schemes. The contractor chapter's own chip row also scrolls sideways at 390; it is that chapter's, left as it is (U25).
- **Choices the spec did not settle, for Oliver:**
   1. The Stage shows the project's lead photo, so the before-and-after slider no longer appears in the featured project. `before-after-slider.tsx` is untouched and unused.
   2. Files left in place though nothing uses them now: `meeting-reps-card.tsx` (the hero no longer carries the reps card), `before-after-slider.tsx`, `hooks/use-element-height.ts`.
   3. Copy the mock did not cover: the Stage's third chip when only some parts match ("Same trade as {n} of your {m} parts") or the proposal has one part ("Same trade as your project"); the carousel's group label for a proposal of several trades ("The trades in your proposal") and with no same-trade project ("Work by our crews").
- **Outside the spec's file list, changed because the task needed it:** `project-overview.tsx` (the ticket's overlap), `payment-schedule-fold.tsx` (its two amounts leave Syne, U4), `scripts/check-theme-contrast.ts` and `DESIGN.md` (the tokens' guard and their listing), `types/index.ts` and `lib/group-result-matches.ts` (the carousel's groups).
- **The panel's glow is mixed from `--brand-cyan-bright`**, the hue of the presentation accent: `theme:check` cannot mix a hex colour, and `--presentation-accent` is one.

**Not in this plan:** the pay card and its schema change (#436, #435), the contractor chapter (U25), Next steps, the cockpit, the PDF.

## Rulings

| # | Ruling | Owner's words | Date |
|---|---|---|---|
