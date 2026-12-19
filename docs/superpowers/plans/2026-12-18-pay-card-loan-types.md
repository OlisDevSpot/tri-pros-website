# How you'll pay: unsecured and secured loans with a monthly range — Plan Tracker

> **Status**
> - Stage: build · issue #436, a plan under the Proposal page + Scope chapter epic (#305)
> - Built on: `feat/proposal-page` with PR #438 (the page reads better) merged · lane `feat/436-pay-card-loan-types`
> - Done: tasks 1–11 built in PR #444 (how you'll pay: loan types and a monthly range), a draft against `feat/proposal-page`, last commit `27dcdf710`
> - Next: change the lane's database (the migration script with `--apply`), then run task 12's checks again against real rows
> - Open: seven choices in Task notes wait on Oliver's eye
> - Blocked: every step that changes a database (dev included) waits on Oliver's ruling about a separate Neon copy for this lane. The preview reads the shared dev database, which has no `loan_type`, `apr_low` or `apr_high` yet, so its finance-options call errors and the card shows no terms there

**Spec:** `docs/superpowers/specs/2026-12-17-proposal-page-studies-design.md`, decisions U12–U24 and U26–U30, §4.5–§4.9, §5 (DA2–DA5), with the matching rows of §3, §6, §7 and §8. DA1 (the `set null` link) shipped in its own lane (#435).

**Mock:** `~/claude-archive/2026-12-17-proposal-page-studies/proposal-page-studies.html`, study 6, layout A (two tabs). Read for layout and behaviour; none of its code is ported.

**Rulings made after the spec, all built in PR #438 and kept here:** the frozen pay card (rework spec P24: no claim the agreement does not carry, no loan headline or term list without a stored finance option, never a cash down under the deposit); a declined proposal is read-only; one lock rule (`getProposalSettlement` in `proposal-lock.ts`) for the page and the server; money through `pickMoneyFormat` and `toCents`; rep names through `displayFirstName`.

## Tasks

- [x] **1. Range maths** (§4.5)
   - `lib/monthly-range.ts` with its test: the low and high monthly payment for a term from its lowest and highest APR, the half-point rate steps between them, and the middle step the rate slider opens on.
- [x] **2. Schema code** (DA2, DA3)
   - `src/shared/db/schema/finance-options.ts`: `loan_type` (`unsecured` | `secured`, a `text` enum, not null), `apr_low` and `apr_high` (`real`, fractions, not null, low ≤ high checked); `interest_rate` goes. Every reader moves in the same change.
- [x] **3. Migration script with a dry run** (DA4, DA5, U19, U29, U30)
   - One idempotent script under `scripts/`: the columns, the six terms of U19 in order, terms no longer offered removed. Dry run by default, printing every row it would add, change or remove; prod only through `DRIZZLE_TARGET=prod`, and only by Oliver.
   - Its dry-run output goes in the PR.
- [x] **4. Funding hook** (§4.5)
   - `use-funding-choice.ts`: `monthlyRangeFor` replaces `monthlyFor`; the loan type is the selected term's; switching loan selects that loan's last-picked term in the session, else its longest; the assumed rate is screen-only.
- [x] **5. Loan-type switch and term tiles** (U13–U16)
   - `loan-term-picker.tsx` replaces `finance-option-group.tsx`: both loans' tiles in one grid cell, cross-fading, the hidden one inert; years and APR range only; "Lowest monthly" on the longest term; the two-line note.
- [x] **6. Rate row** (U18, U26)
   - `rate-row.tsx`: the loan's name, the range or the one rate, Range / One rate, the slider in an accordion with its tag under the handle.
- [x] **7. Payment panel and rolling figures** (U12, U17, U24)
   - `payment-panel.tsx` replaces `monthly-headline.tsx`: label, range or single figure, line, sum, last line; one height in range, one rate and cash.
   - `rolling-figure.tsx`: the one wrapper around NumberFlow (`@number-flow/react`, the one new dependency).
- [x] **8. Pay all cash fold and the phone header** (U22, U23)
   - Cash down, term and rate fold away with the accordion motion and leave the tab order; below 700px the title and the switch are each one row.
- [x] **9. Cash-down row** (U21)
   - Percent badges, one sideways-scrolling row with an edge fade that follows the scroll, the first button inset by the card padding.
- [x] **10. Small print and copy** (U20, U27, §3)
   - `constants/funding-copy.ts`: loan names and lines, the panel lines, the small print. No lender name anywhere.
- [x] **11. Cockpit "Monthly" tile** (§4.5)
   - `derive-choice-tiles.ts` and its test: "Monthly" is the range.
- [ ] **12. Checks** (run with the six terms stood in; owed again against real rows) (§7 checks 3–8, 12–14)
   - `pnpm tsc`, `pnpm lint`, `pnpm theme:check`, the unit tests.
   - Playwright on the PR's preview at 390, 820 and 1280 wide, light and dark, with the zero-shift measurements taken per frame.

## Task notes

**Checks, 2026-12-18, commit `27dcdf710`.** `pnpm tsc`, `pnpm lint` and `pnpm theme:check` pass; 137 unit tests pass (`tsx --test src/features/proposal-flow/lib/*.test.ts`).

**Preview checks, same commit.** Run signed out with the share token at 390, 820 and 1280 wide, light and dark. Two things stand between these and a real run:
- The six terms were stood in inside the browser (the rows the migration's dry run plans), because the preview's database has no new columns. Every write was answered in the browser or aborted; nothing reached the server.
- The preview served a stale stylesheet on the last two pushes (the scripts carry `min-h-12.5`, `h-5.5` and the wide-card dot; the stylesheet does not). Measurements were taken with the locally compiled stylesheet injected.

What was measured, per frame:
- Loan switch and term pick: card height, panel top and panel height are one value each across about 85 frames (390: 1065 / 618 / 274 · 820: 947 / 558 / 296 · 1280: 935 / 546 / 296). Returning to a loan lands on its last-picked term.
- Range to One rate and back: the card grows by exactly the slider's 80px, the panel keeps its height, and Range returns the start values.
- Rate slider: the tag's centre equals the handle's at every stop; tag, panel line and `aria-valuetext` agree.
- Pay all cash: the panel keeps its height, the fold is inert with height 0, only the switch is tabbable, the sum fits a 390px screen.
- Loading with the terms 5 seconds late: one value per measure at 390 and 1280.
- Reduced motion: every change lands in one frame, no running animations.
- Cash-down row at 390: first button inset 21px, the fade follows the scroll; no fade at 820 and 1280.
- Touch targets at 390 and 820 are 44px or taller; no sideways page scroll; no lender name on the page.
- States: a proposal with no pick opens on the longest unsecured term; a frozen financed proposal shows its stored term with every control disabled; a frozen cash proposal shows the cash panel alone, without the loan small print; a frozen proposal with no stored term shows no terms and no panel; one loan type alone hides the loan switch; no terms leaves cash down alone; a term with one rate shows no Range / One rate switch.
- Cockpit, signed in at 1280: `Monthly $445–$522`.

**Migration dry run on dev (read-only transaction), 2026-12-18.** Three rows change in place (5, 10 and 15 years become the unsecured terms and keep the 17 proposals that picked them), three secured rows are added, none removed. The full output is in PR #444.

**Choices for Oliver's eye.**
- Monthly figures are whole dollars in the panel and the cockpit tile.
- Tile titles ("15 years") are in Syne, as the mock has them; decision U4 puts numbers in Nunito.
- The loan and rate switches are the segmented `ToggleGroup` (radio semantics), not `aria-pressed` buttons.
- The hook's `lowest` is gone; "Lowest monthly" sits on the longest term (`longestTerm`).
- The migration script does the table change itself and keeps `interest_rate` filled until it is run with `--drop-old-rate`, so old code on a shared database keeps working until the drop.
- Secured terms never take over an old row; unsecured terms take over the row of the same length.
- A frozen cash card carries no loan small print.

**Found along the way.**
- `orca.yaml` appends `PORT=` to `.env.local` without a newline first, which glued it onto the Vercel bypass secret in this lane's worktree; repaired by hand there.
- Any other lane's `pnpm db:push:dev` would offer to drop the three new columns once they are on the shared dev database.

## Rulings

| # | Ruling | Owner's words | Date |
|---|---|---|---|
