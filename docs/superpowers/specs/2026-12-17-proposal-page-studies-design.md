# Proposal page: the December studies (overview ticket, results carousel, always-open scope, loan picker)

> Epic #305 (Proposal page + Scope chapter) · plan issue #306 (The proposal page as a story) · draft PR #298 on `feat/proposal-page`.
> Source of the decisions: the UI exploration of 2026-12-17 on the preview proposal "Oli Test" (roofing replacement, two parts). The working mocks are in `~/claude-archive/2026-12-17-proposal-page-studies/` (`proposal-page-studies.html`); they are throwaway HTML, not code to port.
> This spec changes parts of the page that are already built on `feat/proposal-page`. It does not replace the rework spec or the Scope chapter spec; where it overrides one of their rulings, §2 says which.

## 1. Goal

The homeowner opens the proposal after the visit and reads it alone, on a phone or a laptop. The owner's words for what is wrong today: the fact cards "feel flat", the main finished project "should pop", the scope should show "every line always visible so the amount of work shows", the long saving text "looks bad on the phone", and the pay section "uses way too much vertical space" and cannot show the two kinds of loan the company offers. The page must look right on a phone, an iPad and a laptop, with no state where a row wraps or a card collapses badly.

## 2. Decisions already made

Owner answers of 2026-12-17. A decision that overrides an older ruling names it.

| ID | Decision |
|---|---|
| U1 | **Hero headline drops the proposal label.** The sentence is "{first name}, here’s our plan for your home." The label stays only in the small line above it. |
| U2 | **Overview is one ticket over the hero** (study 1, option B): a single raised card overlapping the bottom of the hero photo, with three columns: Prepared for, Your visit, Your consultant. No separate fact cards. |
| U3 | **The consultant column mirrors Prepared for**: name, then one icon line each for role, phone and email. The phone never wraps and sits directly above the email. No initials badge. |
| U4 | **Names, dates and every number are in Nunito**, never Syne. Syne stays for headings. Figures are **Nunito 600** with tabular numerals (figure style 1 of the four shown). |
| U5 | **Featured project is the Stage** (study 2, option A): the photo fills the chapter width, the story sits over it, facts are glass chips, and the next photos are one grouped tray with equal gaps and the photo count. |
| U6 | **More finished projects is a real carousel** with every matched project, same trade first, then other work. Two labelled groups with a hairline between them; the group label stays in view while its cards scroll. No text-only divider slide. The heading must be true for what is shown. |
| U7 | **Scope has no collapsed state at all.** Every phase and every step is always visible. No chevrons, no collapse or expand control. Overrides the Scope chapter spec's collapse rulings (K1, K2, K11). |
| U8 | **A part has no number; only its phases are numbered.** |
| U9 | **The part header shows the price after the part's own discount** ($20,200, not $22,000), with the starting price struck and the discount named. |
| U10 | **On a phone the price you pay is first, at the left edge, and the struck starting price is to its right**, so parts with and without a discount line up down the page. Phase numbers sit top right at low opacity. |
| U11 | **Whole-project savings: label row, text beneath** (study 5, option A). The label ("Free stuff") and its value share one row that never wraps. The description sits under the label, stops before the value column, and is held to two lines with "More". |
| U12 | **How you'll pay is the tight stack**, in this order: title and "Pay all cash" → cash down → pick a term → rate → payment panel → small print. The payment figure appears once, last. |
| U13 | **Two loan types: Unsecured and Secured**, picked by a two-way switch in the "Pick a term" row (study 6, option A). The three term tiles swap to that loan's terms. Unsecured: 5, 10, 15 years. Secured: 20, 25, 30 years. |
| U14 | **A term tile shows years and its APR range only**, never a monthly amount. The selected tile lifts with a shadow and a slight rise. The longest term of the visible loan carries a "Lowest monthly" badge. |
| U15 | **Under the switch: "No prepayment penalty" with a check first, then the loan's own line** ("No collateral" / "Secured by your home · lower rates"). On a phone they are two rows, on a laptop one row in the same order. |
| U16 | **Switching loan type causes zero layout shift**, on every viewport. |
| U17 | **The payment is a monthly range** from the term's lowest and highest APR, each figure followed by "/mo". Under it: "Where you land depends on the rate you qualify for." |
| U18 | **"One rate" is optional and reversible.** A Range / One rate control; One rate opens a slider like an accordion and turns the range into a single monthly payment; Range closes it. The chosen rate shows in a tag directly under the slider handle and follows it. No slider, "Best" or "Highest" is visible in Range. |
| U19 | **APR bounds** (owner, 2026-12-17). Unsecured: 5 years 9.99% to 13.99%, 10 years 9.99% to 13.99%, 15 years 10.99% to 13.99%. Secured: 20, 25 and 30 years 6.49% to 9.49%. |
| U20 | **Small print** names what the rate depends on: credit score, debt-to-income ratio and other factors the lender reviews. Lender names are never shown. |
| U21 | **Cash down keeps its quick buttons**: one row, the percentage as a badge at the top right of each button, sideways scroll on a phone, with an edge fade that shrinks to nothing at the end of the row. The first button never touches the card edge. No dashed boxes. |
| U22 | **"Pay all cash" folds the cash down, term and rate sections away** with the same accordion motion as the rate slider, leaving the payment panel. Turning it off folds them back. (Replaces the round-4 "dim in place".) |
| U23 | **On a phone the title is one row and "Pay all cash" is its own row** with the switch at the right. Neither wraps. |
| U24 | **Numbers roll like a counter** when they change, using the NumberFlow library (owner approved the new dependency, 2026-12-17). |
| U25 | **"What you get with Tri Pros"** (the contractor chapter) is left as it is. |

| U26 | **The rate row is labelled with the loan alone**: "Unsecured" or "Secured", without the word "rate". The Range / One rate control stays. (Owner, 2026-12-18.) |
| U27 | **Loan wording approved** (owner, 2026-12-18): "No collateral", "Secured by your home · lower rates", and the small-print sentence "A secured loan uses your home as collateral." |
| U28 | **Deleting a finance option never affects a proposal.** The link from a proposal to its picked term becomes `set null`. The owner calls today's cascade "a critical bug in the architecture and the schema". (Owner, 2026-12-18.) |
| U29 | **Old proposals need no handling for terms that are no longer offered.** "We don't care if an old proposal shows rates." A proposal whose term is gone simply has no term picked. (Owner, 2026-12-18.) |
| U30 | **The schema and data change ships as a migration script in the lane**, not as hand-run steps. (Owner, 2026-12-18.) |

Not answered, built as mocked unless the owner says otherwise:

- A long address in the ticket truncates with an ellipsis on a laptop.

## 3. Content

Every string below is fixed copy unless a source is named. Company facts come only from `src/shared/constants/company/`; this spec adds none.

| Where | Copy | Source |
|---|---|---|
| Hero eyebrow | "Your proposal · {label}" | proposal label, as today |
| Hero headline | "{first name}, here’s our plan for your home." | customer first name, as today |
| Ticket: Prepared for | name; address, phone, email as icon lines | the fields `overview-facts.tsx` reads today |
| Ticket: Your visit | date; "{rep first name} visited and wrote this plan with you." | meeting date and owner rep, as today |
| Ticket: Your consultant | name; role, phone, email as icon lines | owner profile on the read (rework spec §5, R3). Confirm at plan time which of role and email the read carries; a line with no data is not rendered. |
| Carousel heading | "More finished projects" / "{trade} first, then other work by the same crews" | trade from the match |
| Carousel groups | "{trade}" and "Other work by our crews", each with its count | `match-portfolio-projects.ts` order: scope → trade → rest |
| Scope work header | "How we’ll do it" · "{n} steps in {m} phases" | counted from the parsed phases |
| Part price | price after the part's discount; struck starting price; "{discount name} −{amount}" | the per-part figures `pricing-breakdown.tsx` already derives |
| Loan types | "Unsecured" · "No collateral"; "Secured" · "Secured by your home · lower rates" | new constants in `constants/funding-copy.ts`; wording approved (U27) |
| Both loans | "No prepayment penalty" | owner, 2026-12-17 |
| Term tile | "{n} years" · "{low}–{high}%" · badge "Lowest monthly" | `finance_options` rows (§5) |
| Rate row | "{Unsecured \| Secured}" · "{low}% – {high}% APR" or "{rate}% APR" · "Range" / "One rate" · "Best {low}%" / "Highest {high}%" | derived |
| Panel label | "Your monthly payment" / "Paid in cash" | fixed |
| Panel line | Range: "Where you land depends on the rate you qualify for." One rate: "At an assumed {rate}% APR. The lender sets your real rate." Cash: "No loan and no interest." | fixed |
| Panel sum | Price − Cash down = Financed. Cash: At signing + As work is done = Total. | `useFundingChoice` values |
| Panel last line | "{loan} · {n} years · {low}–{high}%" or "… · {rate}% APR"; cash: "No loan" | derived |
| Small print | "These are estimates, not an offer of credit. Your rate is set by the lender after you apply, and it depends on your credit score, your debt-to-income ratio and other factors the lender reviews. A secured loan uses your home as collateral. Financing starts at $3,500." | the $3,500 from `FINANCING_STARTS_AT`; the rest fixed |

## 4. Architecture

All work is in `src/features/proposal-flow/ui/components/proposal/` and its `lib/`, `hooks/` and `constants/` siblings. One component per file, named exports, no file-level constants in component files.

### 4.1 Overview ticket

`overview-facts.tsx` becomes one card with three columns. It overlaps the hero by a negative top margin, so `hero.tsx` reserves the space at its bottom. Columns stack with hairlines below 700px of the `proposal` container and sit three across from 700px (first column slightly wider). Icon lines never wrap; the address is the only line that may truncate.

### 4.2 Results

- `results-featured.tsx` becomes the Stage: photo at chapter width, text and glass chips over a bottom gradient, a three-thumb tray with equal gaps whose last thumb carries "+{n}", and the count with "See all".
- `results-strip.tsx` becomes the carousel. The cap in `results.tsx` (`matches.slice(1, 3)`) goes; the strip receives every match after the featured one, split into the same-trade group and the rest. A group with no projects is not rendered, and with it its hairline.
- Layout: one horizontal scroll container with scroll snap; each group is a flex item holding its label and a row of cards; the label is `position: sticky; left: 0`. Card width is a share of the container (`cqi`), about 74% on a phone and 3.25 cards across from 700px. Every card is the same size. Arrow buttons show from 700px and move one screen.

### 4.3 Scope

- Delete the collapse: `scope-phases-toggle.tsx` goes; `scope-phase-list.tsx` and `scope-phase-row.tsx` lose their open state, chevrons and the code that seeds it. Each phase is a labelled block: number, title, step count, then all its steps.
- `scope-spec-card.tsx`: the header has no part number; the price block shows the net price, the struck starting price and the discount pill. Below 700px the net price is ordered first (left) and the struck price second. The pinned header (sticky under the chapter tabs) stays as built.
- The Scope follow-ups that concern collapsing (Scope F6: "collapse-all not sticky", "open state seeded once") end with this change.

### 4.4 Whole-project savings

In `ui/components/pricing-breakdown.tsx`, a saving row is a two-column grid, `minmax(0,1fr) auto`: label and value in row one (label `white-space: nowrap`), description in column one only, clamped to two lines with a "More" / "Less" button when it is longer.

### 4.5 How you'll pay

`pay-card.tsx` keeps its job and composes these, top to bottom:

| Component | Role |
|---|---|
| `pay-all-cash-switch.tsx` (exists) | Title row and switch; its own full-width row below 700px. |
| `cash-down-control.tsx` (exists) | Rolling figure, quick buttons with percent badges, slider, end labels. Adds the edge fade. |
| `loan-term-picker.tsx` (new, replaces `finance-option-group.tsx`) | "Pick a term" row with the loan-type switch, the two-line note, and the term tiles. |
| `rate-row.tsx` (new) | Rate label and value, Range / One rate, the accordion with the slider and its tag. |
| `payment-panel.tsx` (new, replaces `monthly-headline.tsx`) | The navy panel: label, rolling range or single figure, line, sum, last line. |
| `rolling-figure.tsx` (new) | The one wrapper around NumberFlow: currency format, optional "/mo" suffix, reduced motion. |

State and derivation:

- **Loan type is not stored.** It is the type of the selected finance option. Switching the loan type selects that type's last-picked term in this session, else its longest. The save is the existing `financeOptionId` write in `useFundingChoice`, unchanged.
- **The assumed rate is screen-only.** It is local state, in half-point steps between the term's low and high, starting at the middle, clamped when the term changes. It is never saved and never printed.
- `useFundingChoice` gains `monthlyRangeFor(option)` (low and high monthly from `getLoanValues` at `aprLow` and `aprHigh`) in place of `monthlyFor`, and `lowest` compares on the low figure. A small pure function in `lib/` holds the range maths so it is unit-tested apart from the hook.
- `derive-choice-tiles.ts` (the cockpit's four tiles) shows "Monthly" as the range, "{low}–{high}".
- **Locked** (frozen proposal or refused write): everything renders as saved and is disabled; the rate control stays on Range. **Cannot finance** (below the financing minimum): the card shows the cash state with the existing "paid in cash" note and the switch disabled, as today.
- `payment-schedule-fold.tsx` stays under the card, unchanged.

Zero-shift rules (U16):

- Both loans' tile rows are rendered in one grid cell and cross-fade; the hidden one is `inert`. The same for the two loan lines. The cell's height is the taller of the two, so nothing below moves.
- "No prepayment penalty" is static, so it never swaps.
- The panel's last line never wraps: range mode omits the word "APR" there.
- The panel keeps one height across Range, One rate and cash.

Accordions (U18, U22): `grid-template-rows: 0fr → 1fr` on a wrapper with an `overflow: hidden` child, about 0.3s to 0.4s on the app's standard ease; the closed content is `inert` and `visibility: hidden` after the transition. The clip edge is the card edge (negative inline margin with matching padding) so tile shadows and the slider tag are not cut.

Cash-down edge fade (U21): a `mask-image` gradient on the button row whose left and right fade widths follow the scroll distance to each end (up to 44px), so the fade is gone at the end of the row and absent where nothing overflows. Use a CSS scroll-driven animation where supported and fall back to a scroll listener that sets two custom properties. `scroll-padding-inline` equals the card padding so scroll snap cannot pull the first button to the edge.

### 4.6 Responsive behavior

Container queries on the existing `proposal` container. The one breakpoint this spec adds behaviour at is **700px**: ticket columns, part-header order, the pay title row, tile padding, the one-row loan note, carousel card width and arrows. Check at 390, 820 and 1280 wide (§7).

### 4.7 Motion and reduced motion

- Rolling numbers: NumberFlow (`@number-flow/react`) through `rolling-figure.tsx`; the two figures of the range share a `NumberFlowGroup` so they move together. It honours reduced motion by default; confirm the prop at plan time against the installed version and React 19.
- Selected tile: `translate: 0 -2px` and the raised shadow, 0.25s.
- Cross-fades, accordions and the carousel's arrow scrolling all stop under `prefers-reduced-motion: reduce` (state changes apply at once).

### 4.8 Accessibility

- Term tiles are a radio group per loan; the loan switch and Range / One rate are button groups with `aria-pressed`; "Pay all cash" is a switch.
- Hidden swap panes and closed accordions are `inert`, so they leave the tab order.
- A rolling figure exposes its full value as text to assistive tech, not digit by digit.
- Both sliders have labels; the rate slider's value text is the rate ("9.49% APR").
- Touch targets are at least 44px.

### 4.9 Tokens

Two new named tokens in `src/app/(frontend)/globals.css`, each with light and dark values, read `docs/design-system/theme-conventions.md` first:

- **The raised-card shadow** (two sizes) used by the ticket, the receipt, the pay card, the selected tile and photo cards.
- **The navy payment panel** ground, drawn from `--brand-navy`, `--brand-navy-deep` and the presentation accent.

Everything else uses existing tokens (`--row-selected`, `--band`, the elevation ladder).

## 5. Data access

**Reads used as-is:** the proposal full view (customer, owner rep, meeting date, SOW, pricing), `getFinanceOptions`, the portfolio match in `match-portfolio-projects.ts` (it already returns every project in order; only the UI cap changes).

**Writes used as-is:** cash down (`useSetCashInDeal`) and the loan term (`useUpdateProposal` with `financeOptionId`). No new write.

**Required changes, built in the lane as one migration (U30).** This plan touches the schema (`Touches Schema: Yes`), so it takes a lane with its own Neon copy when the owner chooses one (`docs/agents/shipping.md`, Open the lane). Agents never run anything against prod; the prod step is the owner's, before merge (`shipping.md`, PR).

| # | Change | Reason |
|---|---|---|
| DA1 | `proposals.finance_option_id`: `onDelete: 'cascade'` becomes `'set null'`. | U28. Today deleting an option deletes every proposal that picked it. This is a bug on prod now, independent of this page, so it ships first as its own small lane. |
| DA2 | `finance_options`: add `loan_type`, a closed vocabulary `text('loan_type', { enum })` with `unsecured` and `secured` (the repo's rule for closed vocabularies; see the note in `customer-profiles.ts`), not null. | The page groups terms by loan type (U13). |
| DA3 | `finance_options`: replace `interest_rate` with `apr_low` and `apr_high` (`real`, fractions as today: 0.0999 is 9.99%), both not null, `apr_low <= apr_high`. First-class columns per ADR-0005: dense, typed, read on every render. | The page shows a range per term (U17). One change moves every reader (§8) and drops the old column; no shim. |
| DA4 | The six rows of U19, with `sort_order` running unsecured 5, 10, 15 then secured 20, 25, 30. A row for a term that is no longer offered is removed, which is safe only once DA1 is live (U29: its proposals then have no term picked). | The data itself. |
| DA5 | **One migration script** under `scripts/` carries DA2 to DA4's data step: idempotent, with a `--dry-run` that prints every row it would add, change or remove, targeting prod only through `DRIZZLE_TARGET=prod`. It runs on the lane's Neon copy and on dev during the build; its dry-run output goes in the PR for the owner to read before his prod run. | U30, and the standing rule that every database change, planned or done, is shown to the owner. |

Order on prod: DA1 first (its own lane), then this plan's schema step and script. Until schema changes ship as migrations on deploy (issue #311), the schema step itself is still the owner's `db:push:prod`.

**UI adaptations at the edge:** a finance option whose `loan_type` has no other terms still renders as a one-tile row; with only one loan type present in the data, the loan switch is not rendered and the note shows that loan's line.

**Standing rule this must respect:** a quoted rate comes only from the lender's current sheet with its date (GoGreen financing tracker, `docs/plans/2026-11-05-gogreen-financing-epic.md`). U19 is the owner's figure as of 2026-12-17; the rows are his to keep current. Lender names stay off the page.

## 6. Error handling and edge cases

- **Options still loading:** the tiles and the panel figures show skeletons of the final size; nothing shifts when they arrive.
- **No finance options at all:** the term and rate sections are not rendered; the card shows cash down and the cash state, as today.
- **Stored option missing from the list:** treated as nothing picked; the longest unsecured term is shown, not saved until the homeowner picks.
- **Low equals high for a term:** the panel shows one figure, the Range / One rate control and slider are not rendered for that term.
- **Save refused or failed:** unchanged from `useFundingChoice` (toast, revert the pick, lock on a frozen refusal).
- **Financed amount below the minimum after a price change:** unchanged; the cash-down clamp in the hook applies.
- **A part with no discount:** net price only, no struck price, no pill; on a phone it lines up with discounted parts (U10).
- **A saving with no description:** label row only, no "More".
- **One matched project:** featured only, no carousel. **No other-trade projects:** one group, no hairline.
- **Very long customer or rep name, email or address:** one line each, truncated, full text in `title`.
- **Scope with a single phase or a very long step:** still numbered; the step wraps.

## 7. Verification

`pnpm tsc` and `pnpm lint`, never `pnpm build`. Playwright against Oliver's dev server (only he starts it) on the dev proposal, at **390, 820 and 1280** wide, **light and dark**:

1. Screenshots of each changed section, both schemes, all three widths.
2. No horizontal overflow of the page at any width; the carousel and the cash-down row are the only sideways scrollers.
3. **Zero shift on loan switch:** the pay card's height and the top of the payment panel are identical before and after switching Unsecured ↔ Secured (measured, at all three widths).
4. Range → One rate → Range: the card grows only by the accordion; the panel's height is the same in all three states and in cash.
5. Pay all cash on and off: the three sections fold away and back; with it on, they are out of the tab order.
6. Dragging the rate slider moves the tag under the handle and changes the single payment; the range returns on "Range".
7. Cash-down row on 390: first button is inset by the card padding; the right fade is present at the start and gone at the end.
8. Phone, pay header: "How you’ll pay" and "Pay all cash" are each one line.
9. Scope: no control collapses anything; every step of every phase is in the DOM and visible; the part header has no number.
10. Part price order on 390: net price left, struck price right; a part without a discount aligns with one that has it.
11. Saving row with long text on 390: label on one line, description not under the value column.
12. Reduced motion emulated: figures change without rolling, accordions and cross-fades apply at once.
13. A locked proposal: controls disabled, saved choice shown.
14. Unit tests: the monthly-range function and `derive-choice-tiles`.

The owner's real-iPad touch check of the sliders and the carousel follows the build.

## 8. Files

Paths under `src/features/proposal-flow/` unless written in full.

**Create**
- `ui/components/proposal/loan-term-picker.tsx`
- `ui/components/proposal/rate-row.tsx`
- `ui/components/proposal/payment-panel.tsx`
- `ui/components/proposal/rolling-figure.tsx`
- `lib/monthly-range.ts` and its test

**Modify**
- `ui/components/proposal/hero.tsx`, `overview-facts.tsx`
- `ui/components/proposal/results.tsx`, `results-featured.tsx`, `results-strip.tsx`
- `ui/components/proposal/scope-spec-card.tsx`, `scope-phase-list.tsx`, `scope-phase-row.tsx` (the toggle is wired in `scope-phase-list.tsx`)
- `ui/components/pricing-breakdown.tsx`
- `ui/components/proposal/pay-card.tsx`, `cash-down-control.tsx`, `pay-all-cash-switch.tsx`
- `hooks/use-funding-choice.ts`, `lib/derive-choice-tiles.ts` and its test, `constants/funding-copy.ts`
- `src/app/(frontend)/globals.css` (the two tokens)
- `package.json` and the lockfile (`@number-flow/react`)
- On `feat/proposal-page`: the Scope chapter spec `docs/superpowers/specs/2026-10-23-proposal-scope-chapter-design.md`, rulings K1, K2 and K11 edited in place to "no collapsed state (U7, 2026-12-17)".

**Delete**
- `ui/components/proposal/scope-phases-toggle.tsx`
- `ui/components/proposal/finance-option-group.tsx`
- `ui/components/proposal/monthly-headline.tsx`

**Schema and data (§5), in the lane:** `src/shared/db/schema/finance-options.ts`, `src/shared/db/schema/proposals.ts` (DA1, in its own earlier lane), `src/shared/entities/finance-options/`, and the migration script under `scripts/`. Prod runs are the owner's.

## 9. Out of scope and follow-ups

Out of scope: the contractor chapter (U25), the Next steps chapter, the cockpit beyond its "Monthly" tile, the PDF, lender names, promotional offers, credit tiers, the before-and-after slider.

Follow-ups seen on the baseline, none fixed here:

| ID | Follow-up |
|---|---|
| F1 | "1 weeks" on a one-week project: the duration needs a singular. |
| F2 | A project title that is a customer's name ("Larry Merritt - Los Angeles") is shown to other homeowners. Portfolio data, owner's call. |
| F3 | The closest match for a home roofing job was a commercial flat roof. The matcher ranks by trade only. |
| F4 | "Zoho Sign" is named to the homeowner in Next steps. |
| F5 | The chapter rail says "Past results" and "Scope of work" while the tabs say "Results" and "Scope". |
| F6 | A payment panel for the PDF that prints a range, when the PDF pass happens (rework spec §11 F8). |

## 10. Choices worth your eye

- **The cascade fix ships first, alone (DA1).** It is a prod bug today and does not need to wait for the page.
- **The finance table changes shape (§5).** One rate per term becomes a low and a high plus a loan type, and the old column goes, through one migration script with a dry run you read before prod.
- **The assumed rate is not saved.** "One rate" is a what-if on the screen. The agreement and the cockpit only ever know the term. Say so if you want the rep to see what the homeowner tried.
