# Homepage: everything below the kitchen story — Plan Tracker

> **Status**
> - Stage: written 2026-12-18, not started · issue #441, plan 2 of 2 under the Homepage redesign epic (#431)
> - Built on: nothing yet; its lane opens from the epic's branch once plan 1 has merged into it
> - Done: —
> - Next: the Open questions answered, then a priority and Oliver's word to build
> - Open: the items under Open questions
> - Blocked: plan 1 (issue #440, foundation and the kitchen story)

**Spec:** `docs/superpowers/specs/2026-12-18-homepage-redesign-design.md`: §3 rows 3 to 9 and the phone bottom bar, §4.5 to §4.7, §5, §6, §7, and the plan-2 rows of §8.

**Tracker of the epic:** `docs/plans/2026-12-18-homepage-redesign-epic.md` (the decisions, by ID).

**Mock:** `tri-pros-homepage-mock.html` in Downloads `tri-pros-homepage-patterns/` (round fifteen); sources in `~/claude-archive/2026-12-17-homepage-patterns/`. Read for look and timing; none of its code is ported.

**What ships when this plan is done:** the whole homepage of the spec on the epic's branch, the old sections deleted, ready for the epic's checkpoint into `main`.

## Tasks

- [ ] **1. The photos for these sections** (HP-D3, media list W1)
   - Picked with Oliver from the production portfolio (the contact sheets and the shortlist are in `~/claude-archive/2026-12-18-homepage-epic/`): one photo per trade tile, the life-after photo behind the reviews, one photo per recent-work card.
   - Sized with Sharp to the widths they are shown at, WebP, into `public/home/`.
- [ ] **2. Tri Pros, in numbers** (§3 row 3, PS-D34)
   - `home/numbers.tsx`: three numbers from `companyInfo` that count up with the scroll; the licence line from `licenses.ts`. Centred both ways on a phone.
- [ ] **3. What homeowners say** (§3 row 4, PS-D22)
   - `home/reviews/`: the life-after photo, the sheet that slides up over it, the score and the counts per platform from `reviews.ts`, "Read all N reviews on Google".
   - Review cards and the per-platform filter are drawn only when the trust proof plan (#432) delivers reviews read from Google. Until then the sheet shows the score and counts and no cards (HP-R2, §6).
- [ ] **4. Check us before you call us** (§3 row 5, PS-D10, PS-D28)
   - `home/proof/`: the licence, insurance and BBB cards that stick and overlap, from `licenses.ts`, `insurances.ts`, `reviews.bbb`, `stats.ts`.
   - The GoGreen card is drawn when #432 ships its constant; until then three cards.
- [ ] **5. What we build** (§3 row 6, PS-D27, PS-D23, PS-D32, HP-D6)
   - `src/features/landing/constants/home-trade-tiles.ts`; `home/trade-tiles.tsx`: Kitchens, Bathrooms, Patios, Pavers, Yards; "See all projects".
   - The hammer: a `motion/react` element that follows the pointer on fine pointers only. One test decides both the hammer and the tile's highlight: which tile is under the pointer, asked on pointer move and on every scrolled frame.
- [ ] **6. Recent work** (§3 row 7, PS-D15)
   - `src/features/landing/constants/home-recent-work.ts`: the curated list, its facts copied from each project's public page.
   - `home/recent-work.tsx`: the row that drifts and slows under the pointer, with a pause control. A card with no duration shows its city alone.
- [ ] **7. From first visit to final walkthrough** (§3 row 8)
   - `src/features/landing/constants/process-steps.ts`: the four steps, moved out of `about/process-overview.tsx`, which then reads the file.
   - `home/process/`: the pinned list and the photos that wipe in, on the scroll blocks of plan 1. Ends on the Free Consultation button.
- [ ] **8. Let's look at your home.** (§3 row 9, PS-D16)
   - `home/consultation.tsx`: the heading, the phone number, and the short form when the contact plan (#429) has built its request. Until then a Free Consultation button to `/contact` (§6).
   - `phone-action-bar.tsx`: its button scrolls to this section, and the bar hides while this section is on screen.
- [ ] **9. Reduced motion and no-script state** (§4.6, HP-D7)
   - Every section of this plan reads top to bottom with nothing pinned, and is laid out by CSS alone before any script runs.
- [ ] **10. The page, and the old sections deleted**
   - `page.tsx`: the spec's section order.
   - Deleted once nothing imports them: `home/value-proposition.tsx`, `home/services-preview.tsx`, `home/past-projects.tsx`, `home/photo-card.tsx`, `home/testimonials.tsx`, `src/features/landing/data/value-prop.ts`. `BottomCTA` leaves the homepage only.
- [ ] **11. Checks** (§7)
   - `pnpm tsc`, `pnpm lint`, `pnpm theme:check`.
   - `scripts/perf/homepage-motion-check.mjs` gains the hammer-on-scroll check; every §7 row passes on the lane's preview, the speed budget included.
   - Oliver scrolls the whole page on his iPhone and an Android.

## Task notes

—

**Not in this plan:** the reviews route and the GoGreen constant (#432); the short request's input and where it lands (#429); the true numbers and the hero's words (#427); new photography; the footer.

## Open questions

- **Which photos**: the trade tiles, the life-after photo and the recent-work projects are not picked. The portfolio has no finished pavers-only job photographed as its subject outside one project (makaia), and its finished patios are mostly one project (cartouche); several polished sets look like listing photography. Oliver picks from the contact sheets.
- **Recent work's facts**: which projects, and whether each has a true duration to show.
- **The reviews route** (PS-D7, public site tracker) is still open, so the review cards have no date.
- **The short request** waits on the contact plan (#429), which also settles the chips.

## Rulings

| # | Ruling | Owner's words | Date |
|---|---|---|---|
