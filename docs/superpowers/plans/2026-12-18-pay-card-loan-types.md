# How you'll pay: unsecured and secured loans with a monthly range — Plan Tracker

> **Status**
> - Stage: build · issue #436, a plan under the Proposal page + Scope chapter epic (#305)
> - Built on: `feat/proposal-page` with PR #438 (the page reads better) merged · lane `feat/436-pay-card-loan-types`
> - Done: —
> - Next: task 1
> - Open: —
> - Blocked: every step that changes a database (dev included) waits on Oliver's ruling about a separate Neon copy for this lane

**Spec:** `docs/superpowers/specs/2026-12-17-proposal-page-studies-design.md`, decisions U12–U24 and U26–U30, §4.5–§4.9, §5 (DA2–DA5), with the matching rows of §3, §6, §7 and §8. DA1 (the `set null` link) shipped in its own lane (#435).

**Mock:** `~/claude-archive/2026-12-17-proposal-page-studies/proposal-page-studies.html`, study 6, layout A (two tabs). Read for layout and behaviour; none of its code is ported.

**Rulings made after the spec, all built in PR #438 and kept here:** the frozen pay card (rework spec P24: no claim the agreement does not carry, no loan headline or term list without a stored finance option, never a cash down under the deposit); a declined proposal is read-only; one lock rule (`getProposalSettlement` in `proposal-lock.ts`) for the page and the server; money through `pickMoneyFormat` and `toCents`; rep names through `displayFirstName`.

## Tasks

- [ ] **1. Range maths** (§4.5)
   - `lib/monthly-range.ts` with its test: the low and high monthly payment for a term from its lowest and highest APR, the half-point rate steps between them, and the middle step the rate slider opens on.
- [ ] **2. Schema code** (DA2, DA3)
   - `src/shared/db/schema/finance-options.ts`: `loan_type` (`unsecured` | `secured`, a `text` enum, not null), `apr_low` and `apr_high` (`real`, fractions, not null, low ≤ high checked); `interest_rate` goes. Every reader moves in the same change.
- [ ] **3. Migration script with a dry run** (DA4, DA5, U19, U29, U30)
   - One idempotent script under `scripts/`: the columns, the six terms of U19 in order, terms no longer offered removed. Dry run by default, printing every row it would add, change or remove; prod only through `DRIZZLE_TARGET=prod`, and only by Oliver.
   - Its dry-run output goes in the PR.
- [ ] **4. Funding hook** (§4.5)
   - `use-funding-choice.ts`: `monthlyRangeFor` replaces `monthlyFor`; the loan type is the selected term's; switching loan selects that loan's last-picked term in the session, else its longest; the assumed rate is screen-only.
- [ ] **5. Loan-type switch and term tiles** (U13–U16)
   - `loan-term-picker.tsx` replaces `finance-option-group.tsx`: both loans' tiles in one grid cell, cross-fading, the hidden one inert; years and APR range only; "Lowest monthly" on the longest term; the two-line note.
- [ ] **6. Rate row** (U18, U26)
   - `rate-row.tsx`: the loan's name, the range or the one rate, Range / One rate, the slider in an accordion with its tag under the handle.
- [ ] **7. Payment panel and rolling figures** (U12, U17, U24)
   - `payment-panel.tsx` replaces `monthly-headline.tsx`: label, range or single figure, line, sum, last line; one height in range, one rate and cash.
   - `rolling-figure.tsx`: the one wrapper around NumberFlow (`@number-flow/react`, the one new dependency).
- [ ] **8. Pay all cash fold and the phone header** (U22, U23)
   - Cash down, term and rate fold away with the accordion motion and leave the tab order; below 700px the title and the switch are each one row.
- [ ] **9. Cash-down row** (U21)
   - Percent badges, one sideways-scrolling row with an edge fade that follows the scroll, the first button inset by the card padding.
- [ ] **10. Small print and copy** (U20, U27, §3)
   - `constants/funding-copy.ts`: loan names and lines, the panel lines, the small print. No lender name anywhere.
- [ ] **11. Cockpit "Monthly" tile** (§4.5)
   - `derive-choice-tiles.ts` and its test: "Monthly" is the range.
- [ ] **12. Checks** (§7 checks 3–8, 12–14)
   - `pnpm tsc`, `pnpm lint`, `pnpm theme:check`, the unit tests.
   - Playwright on the PR's preview at 390, 820 and 1280 wide, light and dark, with the zero-shift measurements taken per frame.

## Task notes

## Rulings

| # | Ruling | Owner's words | Date |
|---|---|---|---|
