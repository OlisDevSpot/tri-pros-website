# Proposal page rework Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rework the proposal page built on local main (`d2cf21d82..0fe5075d1`) in place, so it matches the approved mock and the owner's rulings: meeting-rep cards, the four-question contractor chapter, matched before/after results, the folded payment schedule, the deposit cap, and the numbered-step cockpit on an always-mounted sheet.

**Architecture:** Domain rules (deposit, cash down, schedule, send guard) move into `modules/proposals/core` with committed `node:test` tests. The server gains meeting reps on the read (the agent's phone gated in the page's router), a `proposalService.business.send` verb, and cash-down bounds in the proposal's crud hook. Shared primitives (`RevealGroup`, `useActiveSection`, `PhotoLightbox`, `ReputationMark`, `matchPortfolioProjects`, `ResponsiveSheet`, a `group` action kind) are built or moved first. Then each chapter and the cockpit are reworked on top of them.

**Tech Stack:** Next.js 15, React 19, tRPC, Drizzle/Neon, Tailwind v4 (`@container` queries), shadcn/Radix, `motion` 12.43, next-themes, `node:test` via `pnpm tsx --test`.

**Spec:** `docs/superpowers/specs/2026-10-16-proposal-page-rework-design.md`. Read it first; decision IDs (P1–P40, S1–S7, and the stress-test rulings T1–T7 in its §2.5, which win where they disagree) are cited per task. Stress-tested 2026-10-16; the lens reports are not kept, every accepted finding is folded into the task it touches. The approved mock is frozen at `.superpowers/sdd/2026-10-16-proposal-page-rework/mock/` (`proposal-studies.html`, the extracted `mock.css`, the `v2-script.js` render functions, and `shots/`). Mock token → app token: `--canvas` = `bg-background`, `--paper` = `surface`, `--card` = nested `bg-card`, `--band` = `bg-band`, `--ink` = `text-foreground`, `--ink2` = `text-muted-foreground`, `--hair` = `border-border`, `--hair2` = `border-border-strong`, `--accent` = `primary`, `--sel` = `bg-row-selected`, `--good` / `--good-bg` = `status-success-fg` / `-bg`, `--pend` / `--pend-bg` = `status-pending-fg` / `-bg`, `--info` / `--info-bg` = `status-info-fg` / `-bg`, `--navy` = `--presentation-ground`, `--cyan` = `--presentation-accent`, `--on-media(-2)` = `text-on-media(-muted)`, `--scrim` = `--scrim`, `--fd` = `font-sans` (Syne in this app), `--fb` = the body font (Nunito, the default). `@container app (min-width: N)` = `@min-[N]/proposal:`.

## Global Constraints

- **Never** run `pnpm build`. Verify with `pnpm tsc` and `pnpm lint` (run lint on touched files: `pnpm lint <paths>`).
- **Never** touch the owner's dev server or `.next`. Check `ss -ltnp | grep 3000` before any browser check; use the running server.
- **No database writes** for testing, dev included. Browser checks intercept every non-GET tRPC request (`page.route('**/api/trpc/**', r => r.request().method() !== 'GET' ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.continue())`). Auth through `/api/dev/playwright-session?secret=$DEV_LOGIN_SECRET&redirect=/`. Never print the secret or `.env.local`.
- **No `db:push`** in this plan (the spec's §5 explains why).
- **Commits name their files.** Other sessions work in this tree and commit while you do, so the index is shared. Every commit is `git commit -m "…" -- <every file of the task>`, never a bare `git commit` and never `git add -A` or a folder pathspec. Stage deletions and moves with `git rm` / `git mv` first, then list both paths after `--`. Run `git show --stat HEAD` after each commit; if it holds a file that isn't the task's, stop and report (no amend, no reset). No stash, reset, amend or checkout. Do not commit docs (spec, plan, `CONTEXT.md`, DOCS.md) unless the owner says so; Task 22 lists them for the owner. The commit blocks below show `git add` for readability; the commit itself always carries the `-- <files>` list.
- **The pre-commit hook** fires only on a command that starts with `git commit` and takes about 110 s against the 120 s tool timeout (memory `reference-claude-pre-commit-hook`): run the commit as its own command with a 600 s timeout, never chained after `git add`. If it fails on another session's work in progress, stop and report.
- After any scripted edit (sed, a codemod), check `git diff --shortstat` on the touched files: a whole-file diff means line endings changed.
- Tests: a test file imports only pure modules. If a rule lives behind `server-only` or `@/shared/db`, extract the rule into a pure helper and test that (`--import ./scripts/lib/stub-server-only.mjs` is the repo's stub when there is no other way; never let a test open a DB pool).
- Comments say why, never what. No file banners. No citations of plans, specs or tasks in code.
- One component per file; named exports; constants in `constants/`; pure functions in `lib/`; `db` only in DAL files.
- Company facts come only from `src/shared/constants/company/`.
- Copy is sentence case, plain words, curly apostrophes (’) as the codebase uses.
- Tailwind classes in their canonical form. The snippets below keep the mock's pixel values (`px-[18px]`, `bg-(--scrim)`) so they can be checked against `mock.css`. Convert each one as you write it (`px-4.5`, `bg-scrim`, `size-7.5`, `max-w-230`, `aspect-4/5`, `duration-340`); the editor's `suggestCanonicalClasses` names the form.
- Server tasks (Tasks 2–6) change the backend. They run only after the owner's go-ahead on this plan (spec §5 "behind the owner's go-ahead").
- Tests: `node:test` + `node:assert/strict`, committed beside the code as `*.test.ts`, run with `pnpm tsx --test <file>`. `package.json` is not touched.

## Review Focus

1. **A homeowner's share link must never carry internal data.** The meeting-reps pass-through adds four fields per rep. Expect exactly `name, email, phone, headshotUrl` on the token payload, and nothing about helpers, roles or ids. Task 5 pins it with a test of the pure pass-through helper. The agent's gated phone (T1) is applied in the router, never in `getFullView`, so contracts and the PDF keep the raw number.
2. **A cash down the server refuses must not loop, and can't be bypassed.** The debounced save writes the clamped, cent-rounded value. If the client's clamp and the server's bounds disagree (price rounding), every save fails. Expect both sides to use the same `isAllowedCashDown` on cent-rounded values. The server check runs in the crud `update.before` hook as well as in `setCashInDeal` (T2), because the share-link holder can write `cashInDealCents` through `crud.update`. Task 1's tests pin the cent edge, and Task 19's verify intercepts the write and checks the value against the bounds.
3. **The always-mounted sheet must not trap the page or swallow Escape for a layer above it.** With Internal Financials open above the cockpit, Escape closes only the dialog. With a menu open inside the cockpit, Escape closes only the menu. A sheet that mounts open still slides in, and a sheet above a Radix modal stays clickable. Task 11's verify checks all four.
4. **Scroll tracking under a tap.** Tapping a tab must land on its chapter with the tab marked at once, and no backtrack through the chapters in between. Task 8's verify checks it on the proposal page and on the Remodel ROI story.
5. **Reps edge cases:** no meeting, a meeting whose only owner is the system user, one rep, two reps. Expect the company card, then "Your consultant", then "Your team", and "our team" in every sentence that would name a rep. Task 15's verify drives all four with intercepted payloads; `repsPhrase` has a test.
6. **Send refusals reach the client as reasons.** `proposalService.business.send` returns a `DalReturn`, and the router unwraps it with `dalToTrpc`, so `proposal_not_sendable` and `customer_email_missing` arrive as `PRECONDITION_FAILED` with their reason, not as an internal error.

---

## Task 1: Funding rules in proposals core

Decisions P20–P23, P32 (guard), P35.

**Files:**
- Modify: `src/shared/modules/proposals/core/constants/financing.ts`
- Create: `src/shared/modules/proposals/core/constants/payment-schedule.ts`
- Create: `src/shared/modules/proposals/core/constants/proposal-refusals.ts`
- Create: `src/shared/modules/proposals/core/lib/financials/deposit.ts`, `deposit.test.ts`
- Create: `src/shared/modules/proposals/core/lib/financials/cash-down.ts`, `cash-down.test.ts`
- Create: `src/shared/modules/proposals/core/lib/financials/payment-schedule.ts`, `payment-schedule.test.ts`
- Modify: `src/shared/modules/proposals/core/lib/financials/index.ts`
- Create: `src/shared/modules/proposals/core/lib/can-send-proposal.ts`, `can-send-proposal.test.ts`
- Modify: `src/shared/modules/proposals/core/dal/server/crud.ts`, `src/shared/modules/proposals/core/dal/server/mutations.ts`, `src/shared/modules/proposals/incentives/service.ts` (use the refusal constant; `grep -rn "'proposal_frozen'" src` must then find only the constant)

**Interfaces:**
- Produces: `MIN_FINANCED_AMOUNT = 3500`, `CASH_DOWN_STEP = 200`, `DEPOSIT_CAP_AMOUNT = 1000`, `DEPOSIT_CAP_RATE = 0.1`, `CASH_DOWN_PRESET_PERCENTS = [10, 20, 30, 50]`.
- Produces: `getDepositCap(finalTcp: number): number`, `resolveDeposit(stored: number | null, finalTcp: number): number`.
- Produces: `roundToCents(value: number): number`, `getMaxFinancedCashDown(finalTcp): number`, `getCashDownStops(finalTcp, deposit): number[]`, `canFinance(finalTcp, deposit): boolean`, `isAllCash(cashInDeal, finalTcp): boolean`, `isAllowedCashDown(cashInDeal, finalTcp, deposit): boolean`, `clampFinancedCashDown(cashInDeal, finalTcp, deposit): number`, `getDefaultCashDown(finalTcp, deposit): number`, `nearestStopIndex(value, stops): number`, `getCashDownPreset(percent, finalTcp, stops): { value: number, disabled: boolean }`.
- Produces: `PaymentScheduleRow { key: string, label: string, percent: number | null, amount: number, due: 'signing' | 'stage' | 'completion' }`, `computePaymentSchedule(finalTcp, deposit): PaymentScheduleRow[]`, `STANDARD_PAYMENT_SCHEDULE`, `PAYMENT_SCHEDULE_LAW_NOTE`.
- Produces: `PROPOSAL_REFUSALS = { frozen: 'proposal_frozen', invalidCashDown: 'invalid_cash_down', depositOverCap: 'deposit_over_cap', notSendable: 'proposal_not_sendable', customerEmailMissing: 'customer_email_missing' }`.
- Produces: `canSendProposal(p: ProposalLockSignals): boolean`.

- [x] **Step 1: Write the failing tests**

`src/shared/modules/proposals/core/lib/financials/deposit.test.ts`:

```ts
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getDepositCap, resolveDeposit } from './deposit'

describe('getDepositCap', () => {
  it('is $1,000 at and above a $10,000 price', () => {
    assert.equal(getDepositCap(10_000), 1000)
    assert.equal(getDepositCap(48_200), 1000)
  })
  it('is 10% below $10,000, floored to the cent', () => {
    assert.equal(getDepositCap(7300), 730)
    assert.equal(getDepositCap(7300.55), 730.05)
  })
  it('is never negative', () => {
    assert.equal(getDepositCap(-5), 0)
  })
})

describe('resolveDeposit', () => {
  it('uses the cap when nothing is stored', () => {
    assert.equal(resolveDeposit(null, 7300), 730)
  })
  it('keeps a stored override under the cap', () => {
    assert.equal(resolveDeposit(500, 14_500), 500)
  })
  it('pulls a stored value above the cap back to the cap', () => {
    assert.equal(resolveDeposit(1000, 7300), 730)
  })
})
```

`src/shared/modules/proposals/core/lib/financials/cash-down.test.ts`:

```ts
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { canFinance, clampFinancedCashDown, getCashDownPreset, getCashDownStops, getDefaultCashDown, isAllCash, isAllowedCashDown, nearestStopIndex, roundToCents } from './cash-down'

describe('getCashDownStops', () => {
  it('starts at the deposit, then every $200 up to the financing minimum', () => {
    assert.deepEqual(getCashDownStops(5100, 510), [510, 600, 800, 1000, 1200, 1400, 1600])
  })
  it('keeps a deposit that sits on the grid once', () => {
    assert.deepEqual(getCashDownStops(4700, 400).slice(0, 3), [400, 600, 800])
  })
  it('is the deposit alone when only it fits', () => {
    assert.deepEqual(getCashDownStops(4000, 400), [400])
  })
  it('is empty when the deposit alone leaves under $3,500 financed', () => {
    assert.deepEqual(getCashDownStops(3800, 380), [])
    assert.equal(canFinance(3800, 380), false)
  })
})

describe('bounds', () => {
  it('rounds a computed price to the cent', () => {
    assert.equal(roundToCents(30_000 - 2499.99), 27_500.01)
  })
  it('treats a cash down of the whole price as all cash, in cents', () => {
    assert.equal(isAllCash(22_000, 22_000.004), true)
    assert.equal(isAllCash(21_999.99, 22_000), false)
  })
  it('accepts the whole price or a value between the deposit and the price minus $3,500', () => {
    assert.equal(isAllowedCashDown(22_000, 22_000, 1000), true)
    assert.equal(isAllowedCashDown(1000, 22_000, 1000), true)
    assert.equal(isAllowedCashDown(18_500, 22_000, 1000), true)
    assert.equal(isAllowedCashDown(18_500.01, 22_000, 1000), false)
    assert.equal(isAllowedCashDown(999.99, 22_000, 1000), false)
  })
  it('clamps a stored financed amount without snapping it', () => {
    assert.equal(clampFinancedCashDown(1234, 22_000, 1000), 1234)
    assert.equal(clampFinancedCashDown(0, 22_000, 1000), 1000)
    assert.equal(clampFinancedCashDown(30_000, 22_000, 1000), 18_500)
  })
  it('defaults to the deposit, or the whole price when nothing can be financed', () => {
    assert.equal(getDefaultCashDown(22_000, 1000), 1000)
    assert.equal(getDefaultCashDown(3800, 380), 3800)
  })
})

describe('presets', () => {
  const stops = getCashDownStops(26_600, 1000)
  it('snaps a percent of the price to the nearest stop', () => {
    assert.deepEqual(getCashDownPreset(10, 26_600, stops), { value: 2600, disabled: false })
  })
  it('is disabled past the last stop', () => {
    assert.equal(getCashDownPreset(90, 26_600, stops).disabled, true)
  })
  it('finds the nearest stop index', () => {
    assert.equal(nearestStopIndex(1099, [1000, 1200]), 0)
    assert.equal(nearestStopIndex(1101, [1000, 1200]), 1)
  })
})
```

`src/shared/modules/proposals/core/lib/financials/payment-schedule.test.ts`:

```ts
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { computePaymentSchedule } from './payment-schedule'

describe('computePaymentSchedule', () => {
  it('matches the contract example (TCP 14,500, deposit 500)', () => {
    const rows = computePaymentSchedule(14_500, 500)
    assert.deepEqual(rows.map(r => r.amount), [500, 2800, 4900, 4900, 1400])
    assert.deepEqual(rows.map(r => r.percent), [null, 20, 35, 35, 10])
    assert.deepEqual(rows.map(r => r.due), ['signing', 'stage', 'stage', 'stage', 'completion'])
  })
  it('always sums to the price, the remainder absorbing the cents', () => {
    const rows = computePaymentSchedule(10_000.01, 1000)
    const total = rows.reduce((sum, r) => sum + Math.round(r.amount * 100), 0)
    assert.equal(total, 1_000_001)
  })
})
```

`src/shared/modules/proposals/core/lib/can-send-proposal.test.ts`:

```ts
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { canSendProposal } from './can-send-proposal'

const open = { contractEnvelopeId: null, contractSentAt: null, contractSignedAt: null, contractDeclinedAt: null }

describe('canSendProposal', () => {
  it('allows draft and sent proposals with no envelope', () => {
    assert.equal(canSendProposal({ ...open, status: 'draft' }), true)
    assert.equal(canSendProposal({ ...open, status: 'sent' }), true)
  })
  it('refuses approved and declined proposals', () => {
    assert.equal(canSendProposal({ ...open, status: 'approved' }), false)
    assert.equal(canSendProposal({ ...open, status: 'declined' }), false)
  })
  it('refuses a proposal with an envelope', () => {
    assert.equal(canSendProposal({ ...open, status: 'sent', contractEnvelopeId: 'env_1' }), false)
  })
})
```

- [x] **Step 2: Run them to see them fail**

Run: `pnpm tsx --test src/shared/modules/proposals/core/lib/financials/*.test.ts src/shared/modules/proposals/core/lib/can-send-proposal.test.ts`
Expected: FAIL, modules not found.

- [x] **Step 3: Write the constants**

`src/shared/modules/proposals/core/constants/financing.ts` (whole file):

```ts
// Lenders won't originate a home-improvement loan below this amount.
export const MIN_FINANCED_AMOUNT = 3500
export const CASH_DOWN_STEP = 200
// Cal. Bus. & Prof. Code §7159.5(a)(3): the down payment may not exceed $1,000 or 10% of the contract price, whichever is less.
export const DEPOSIT_CAP_AMOUNT = 1000
export const DEPOSIT_CAP_RATE = 0.1
export const CASH_DOWN_PRESET_PERCENTS = [10, 20, 30, 50] as const
```

Run `grep -rn "CASH_DOWN_STEP" src` and confirm every reader is fine with $200 (the old slider is rewritten in Task 19; anything else is listed in the commit message).

`src/shared/modules/proposals/core/constants/payment-schedule.ts`:

```ts
// The contract's progress payments split (contract price − deposit); the last row takes the remainder.
export const STANDARD_PAYMENT_SCHEDULE = [
  { key: 'site-inspection', label: 'Measurements / Site inspection', percent: 20 },
  { key: 'material-order', label: 'Material order / Delivery', percent: 35 },
  { key: 'installation', label: 'Installation commencement', percent: 35 },
  { key: 'completion', label: 'Completion', percent: null },
] as const satisfies readonly { key: string, label: string, percent: number | null }[]

// Cal. Bus. & Prof. Code §7159 requires a schedule of progress payments in every home improvement contract.
export const PAYMENT_SCHEDULE_LAW_NOTE = 'California law requires a payment schedule in every home improvement contract, even when the project is financed. Yours is in your agreement.'
```

`src/shared/modules/proposals/core/constants/proposal-refusals.ts`:

```ts
// Reasons the proposal DAL and service give when they refuse a write; the client matches on them.
export const PROPOSAL_REFUSALS = {
  frozen: 'proposal_frozen',
  invalidCashDown: 'invalid_cash_down',
  depositOverCap: 'deposit_over_cap',
  notSendable: 'proposal_not_sendable',
  customerEmailMissing: 'customer_email_missing',
} as const
```

- [x] **Step 4: Write the rules**

`src/shared/modules/proposals/core/lib/financials/deposit.ts`:

```ts
import { DEPOSIT_CAP_AMOUNT, DEPOSIT_CAP_RATE } from '@/shared/modules/proposals/core/constants/financing'

export function getDepositCap(finalTcp: number): number {
  const cap = Math.min(DEPOSIT_CAP_AMOUNT, Math.max(0, finalTcp) * DEPOSIT_CAP_RATE)
  return Math.floor(Math.round(cap * 1000) / 10) / 100
}

/** A stored deposit is an agent override; an empty one means the cap. Neither can exceed the cap for the current price. */
export function resolveDeposit(stored: number | null, finalTcp: number): number {
  const cap = getDepositCap(finalTcp)
  return stored == null ? cap : Math.min(Math.max(0, stored), cap)
}
```

(The inner `Math.round(cap * 1000) / 10` removes float noise such as `730.0499999` before flooring to the cent.)

`src/shared/modules/proposals/core/lib/financials/cash-down.ts`:

```ts
import { CASH_DOWN_STEP, MIN_FINANCED_AMOUNT } from '@/shared/modules/proposals/core/constants/financing'

// The stored column is rounded to the cent and the computed price may not be, so every comparison is in cents.
function cents(value: number): number {
  return Math.round(value * 100)
}

// A value sent to the server is cent-rounded first: 30000 − 2499.99 is 27500.010000000002, which never equals the
// stored 27500.01, so an unrounded all-cash value would be saved again on every visit.
export function roundToCents(value: number): number {
  return cents(value) / 100
}

export function getMaxFinancedCashDown(finalTcp: number): number {
  return finalTcp - MIN_FINANCED_AMOUNT
}

/** The deposit, then every step above it that still leaves the financing minimum. Empty when the deposit alone leaves too little. */
export function getCashDownStops(finalTcp: number, deposit: number): number[] {
  const limit = cents(getMaxFinancedCashDown(finalTcp))
  if (cents(deposit) > limit) {
    return []
  }
  const stops = [deposit]
  for (let value = (Math.floor(deposit / CASH_DOWN_STEP) + 1) * CASH_DOWN_STEP; cents(value) <= limit; value += CASH_DOWN_STEP) {
    stops.push(value)
  }
  return stops
}

export function canFinance(finalTcp: number, deposit: number): boolean {
  return cents(deposit) <= cents(getMaxFinancedCashDown(finalTcp))
}

export function isAllCash(cashInDeal: number, finalTcp: number): boolean {
  return cents(cashInDeal) >= cents(finalTcp)
}

export function isAllowedCashDown(cashInDeal: number, finalTcp: number, deposit: number): boolean {
  if (cents(cashInDeal) === cents(finalTcp)) {
    return true
  }
  return cents(cashInDeal) >= cents(deposit) && cents(cashInDeal) <= cents(getMaxFinancedCashDown(finalTcp))
}

// Pulled inside the bounds, never snapped to a stop: an off-step amount the agent entered is a real choice.
export function clampFinancedCashDown(cashInDeal: number, finalTcp: number, deposit: number): number {
  return Math.min(Math.max(cashInDeal, deposit), getMaxFinancedCashDown(finalTcp))
}

export function getDefaultCashDown(finalTcp: number, deposit: number): number {
  return canFinance(finalTcp, deposit) ? deposit : finalTcp
}

export function nearestStopIndex(value: number, stops: number[]): number {
  let best = 0
  for (let i = 1; i < stops.length; i++) {
    if (Math.abs(stops[i]! - value) < Math.abs(stops[best]! - value)) {
      best = i
    }
  }
  return best
}

export function getCashDownPreset(percent: number, finalTcp: number, stops: number[]): { value: number, disabled: boolean } {
  const wanted = finalTcp * percent / 100
  const last = stops.at(-1)
  if (last === undefined) {
    return { value: finalTcp, disabled: true }
  }
  return { value: stops[nearestStopIndex(wanted, stops)]!, disabled: wanted > last + CASH_DOWN_STEP / 2 }
}
```

`src/shared/modules/proposals/core/lib/financials/payment-schedule.ts`:

```ts
import { STANDARD_PAYMENT_SCHEDULE } from '@/shared/modules/proposals/core/constants/payment-schedule'

export interface PaymentScheduleRow {
  key: string
  label: string
  /** Share of (price − deposit); null for the deposit itself. */
  percent: number | null
  amount: number
  due: 'signing' | 'stage' | 'completion'
}

export function computePaymentSchedule(finalTcp: number, deposit: number): PaymentScheduleRow[] {
  const baseCents = Math.max(0, Math.round(finalTcp * 100) - Math.round(deposit * 100))
  const fixedPercent = STANDARD_PAYMENT_SCHEDULE.reduce((sum, step) => sum + (step.percent ?? 0), 0)
  let usedCents = 0
  const progress = STANDARD_PAYMENT_SCHEDULE.map((step): PaymentScheduleRow => {
    if (step.percent === null) {
      return { key: step.key, label: step.label, percent: 100 - fixedPercent, amount: (baseCents - usedCents) / 100, due: 'completion' }
    }
    const amountCents = Math.round(baseCents * step.percent / 100)
    usedCents += amountCents
    return { key: step.key, label: step.label, percent: step.percent, amount: amountCents / 100, due: 'stage' }
  })
  return [{ key: 'deposit', label: 'Deposit', percent: null, amount: Math.round(deposit * 100) / 100, due: 'signing' }, ...progress]
}
```

Append to `src/shared/modules/proposals/core/lib/financials/index.ts`:

```ts
export * from './cash-down'
export * from './deposit'
export * from './payment-schedule'
```

`src/shared/modules/proposals/core/lib/can-send-proposal.ts`:

```ts
import type { ProposalLockSignals } from '@/shared/modules/proposals/core/lib/proposal-lock'
import { isProposalFrozen } from '@/shared/modules/proposals/core/lib/proposal-lock'

// A send stamps status 'sent', so it would reopen an approved or declined proposal; a frozen one is in its agreement.
export function canSendProposal(proposal: ProposalLockSignals): boolean {
  return (proposal.status === 'draft' || proposal.status === 'sent') && !isProposalFrozen(proposal)
}
```

In `crud.ts`, `mutations.ts` and `incentives/service.ts`, replace the literal `'proposal_frozen'` with `PROPOSAL_REFUSALS.frozen` (import from `@/shared/modules/proposals/core/constants/proposal-refusals`).

- [x] **Step 5: Run the tests to see them pass**

Run: `pnpm tsx --test src/shared/modules/proposals/core/lib/financials/*.test.ts src/shared/modules/proposals/core/lib/can-send-proposal.test.ts`
Expected: PASS, all suites.

- [x] **Step 6: Type-check and lint**

Run: `pnpm tsc` and `pnpm lint src/shared/modules/proposals/core`
Expected: no errors. (The old `get-cash-down-bounds.ts` still compiles; it reads `CASH_DOWN_STEP` and is deleted in Task 19.)

- [x] **Step 7: Commit**

```bash
git add src/shared/modules/proposals/core/constants/financing.ts src/shared/modules/proposals/core/constants/payment-schedule.ts src/shared/modules/proposals/core/constants/proposal-refusals.ts src/shared/modules/proposals/core/lib/financials/deposit.ts src/shared/modules/proposals/core/lib/financials/deposit.test.ts src/shared/modules/proposals/core/lib/financials/cash-down.ts src/shared/modules/proposals/core/lib/financials/cash-down.test.ts src/shared/modules/proposals/core/lib/financials/payment-schedule.ts src/shared/modules/proposals/core/lib/financials/payment-schedule.test.ts src/shared/modules/proposals/core/lib/financials/index.ts src/shared/modules/proposals/core/lib/can-send-proposal.ts src/shared/modules/proposals/core/lib/can-send-proposal.test.ts src/shared/modules/proposals/core/dal/server/crud.ts src/shared/modules/proposals/core/dal/server/mutations.ts src/shared/modules/proposals/incentives/service.ts
git commit -m "feat(proposals): deposit cap, cash-down stops and the payment schedule as core rules" -- <the same files>
```

---

## Task 2: The deposit through the stack, and creating stops stamping all-cash

Decisions P22, P36, P37, S6. **Server task: needs the owner's go-ahead.**

**Files:**
- Modify: `src/shared/modules/proposals/core/schemas/index.ts` (`fundingDataSchema.depositAmount`, the base default, superRefine rule 3)
- Modify: `src/shared/modules/proposals/core/lib/funding-columns.ts`
- Modify: `src/shared/modules/proposals/core/lib/financials/compute-breakdown.ts`
- Modify: `src/shared/services/providers/zoho-sign/lib/documents/registry.ts` (`depositSrc`)
- Modify: `src/shared/modules/proposals/core/dal/server/queries.ts` (`getProposalLockSignals` also selects the price rollup and the deposit)
- Modify: `src/shared/modules/proposals/core/dal/server/crud.ts` (deposit-over-cap refusal on create and update; the cash-down bound arrives in Task 3)
- Create: `src/shared/modules/proposals/core/lib/financials/funding-guards.ts`, `funding-guards.test.ts` (pure refusals the hooks and `setCashInDeal` share)
- Create: `src/shared/modules/proposals/core/lib/financials/derive-cash-down.ts`, `derive-cash-down.test.ts` (the create and edit derivations, so flows 7 and 8 have a test that can fail)
- Modify: `src/features/proposal-flow/ui/components/form/funding-fields.tsx` (deposit field)
- Modify: `src/features/proposal-flow/ui/views/create-new-proposal-view.tsx`, `src/features/proposal-flow/ui/views/edit-proposal-view.tsx`
- Modify: `src/app/api/proposals/[proposalId]/summary/route.ts`
- Test: `src/shared/modules/proposals/core/lib/funding-columns.test.ts`

**Interfaces:**
- Consumes: Task 1's `resolveDeposit`, `getDepositCap`, `getDefaultCashDown`, `isAllCash`, `canFinance`, `clampFinancedCashDown`, `computePaymentSchedule`, `PROPOSAL_REFUSALS`.
- Produces: `FundingData.depositAmount: number | null`; `FundingColumns.depositAmountCents: number | null`; `buildPricingBreakdown().deposit` is the resolved deposit; `getProposalLockSignals(id): Promise<DalReturn<ProposalLockSignals & { finalTcpCents: number | null, depositAmountCents: number | null }>>` (one select serves the frozen check and both funding guards).
- Produces: `depositRefusal(depositAmountCents: number, finalTcpCents: number | null): string | null`, `cashDownRefusal(cashInDealCents: number, row: { finalTcpCents: number | null, depositAmountCents: number | null }): string | null` (each returns a `PROPOSAL_REFUSALS` reason or `null`).
- Produces: `deriveCreateCashDown({ finalTcp, deposit, meetingDealIsCash }): number`, `deriveEditCashDown({ storedCash, storedFinalTcp, nextFinalTcp, nextDeposit }): number`.

- [x] **Step 1: Write the failing test**

`src/shared/modules/proposals/core/lib/funding-columns.test.ts`:

```ts
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildPricingBreakdown } from './financials'
import { fundingDomainToColumns, toFundingInputs } from './funding-columns'

const row = { startingTcpCents: 730_000, depositAmountCents: null, cashInDealCents: 73_000, miscPriceCents: null, incentives: [] }

describe('deposit columns', () => {
  it('reads an empty deposit as null', () => {
    assert.equal(toFundingInputs(row).depositAmount, null)
  })
  it('writes null back as null', () => {
    assert.equal(fundingDomainToColumns({ startingTcp: 7300, depositAmount: null, cashInDeal: 730 }).depositAmountCents, null)
  })
  it('resolves the deposit in the breakdown', () => {
    const breakdown = buildPricingBreakdown({ funding: toFundingInputs(row), sow: [], priceDisplayMode: 'total' })
    assert.equal(breakdown.deposit, 730)
  })
})
```

- [x] **Step 2: Run it to see it fail**

Run: `pnpm tsx --test src/shared/modules/proposals/core/lib/funding-columns.test.ts`
Expected: FAIL (`depositAmount` is `0`; the breakdown deposit is `0`).

- [x] **Step 3: Make the deposit nullable**

In `schemas/index.ts`: `depositAmount: z.number().nullable(),` in `fundingDataSchema`, and `depositAmount: null,` in `proposalFormBaseDefaultValues.funding`. Add rule 3 at the end of the `proposalFormSchema` superRefine, after the `sow.forEach`:

```ts
  // 3. A deposit override can't exceed the legal cap for this price.
  const { depositAmount } = proposal.funding
  if (depositAmount != null) {
    const cap = getDepositCap(computeFinalTcp({ funding: proposal.funding, sow: proposal.project.data.sow }))
    if (depositAmount > cap) {
      ctx.addIssue({
        code: 'custom',
        path: ['funding', 'depositAmount'],
        message: `The deposit can’t be more than ${formatAsDollars(cap)}: by law, $1,000 or 10% of the price, whichever is less.`,
      })
    }
  }
```

Import `computeFinalTcp` and `getDepositCap` from `@/shared/modules/proposals/core/lib/financials` and `formatAsDollars` from `@/shared/lib/formatters`. The financials façade imports only types from this file, so there is no runtime cycle. Confirm with `pnpm tsc`.

In `funding-columns.ts`: `depositAmountCents: number | null` in `FundingColumns`; in `toFundingInputs`, `depositAmount: row.depositAmountCents == null ? null : row.depositAmountCents / 100,`; in `fundingDomainToColumns`, `depositAmountCents: data.depositAmount == null ? null : Math.round(data.depositAmount * 100),`.

In `compute-breakdown.ts`: compute `const finalTcp = computeFinalTcp({ funding, sow })` once, then `finalTcp,` and `deposit: resolveDeposit(funding.depositAmount, finalTcp),` in the returned model (import `resolveDeposit` from `./deposit`).

In `registry.ts`:

```ts
const depositSrc: FieldSource = ctx => String(resolveDeposit(ctx.proposal.depositAmountCents == null ? null : ctx.proposal.depositAmountCents / 100, ctx.finalTcp))
```

(import `resolveDeposit` beside `computeFinalTcp`).

- [x] **Step 4: The deposit field in the edit form**

In `funding-fields.tsx`, the `funding.depositAmount` field shows the cap as its placeholder, and an empty input means "use the cap":

```tsx
            <FormField
              name="funding.depositAmount"
              control={form.control}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Deposit</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      value={field.value ?? ''}
                      inputMode="numeric"
                      placeholder={`${formatAsDollars(depositCap)} (the legal cap)`}
                      onChange={(event) => {
                        const digits = event.target.value.replace(/\D/g, '')
                        field.onChange(digits === '' ? null : Number(digits))
                      }}
                    />
                  </FormControl>
                  <FormDescription>Leave empty to use the cap: $1,000 or 10% of the price, whichever is less.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
```

with `const depositCap = getDepositCap(getProposalAggregates(form.getValues()).finalTcp)` recomputed from the watched values the component already reads (`incentives`, `sow`, `miscPrice`, plus `useWatch` on `funding.startingTcp`). Import `FormDescription` from `@/shared/components/ui/form`, `getDepositCap` from the financials façade, and `formatAsDollars`.

- [x] **Step 5: Creating a proposal writes the deposit default as the cash down**

The two derivations are pure and tested, so a wrong create or edit fails a test, not a homeowner. `derive-cash-down.ts`:

```ts
import { canFinance, clampFinancedCashDown, getDefaultCashDown, isAllCash, roundToCents } from './cash-down'

/** A meeting deal of mode `cash` stays all cash at any price; everything else starts at the deposit. */
export function deriveCreateCashDown({ finalTcp, deposit, meetingDealIsCash }: { finalTcp: number, deposit: number, meetingDealIsCash: boolean }): number {
  return roundToCents(meetingDealIsCash ? finalTcp : getDefaultCashDown(finalTcp, deposit))
}

/** The cash down is the homeowner's to choose; an edit moves it only when the new price or deposit puts it out of bounds. */
export function deriveEditCashDown({ storedCash, storedFinalTcp, nextFinalTcp, nextDeposit }: { storedCash: number, storedFinalTcp: number, nextFinalTcp: number, nextDeposit: number }): number {
  if (isAllCash(storedCash, storedFinalTcp) || !canFinance(nextFinalTcp, nextDeposit)) {
    return roundToCents(nextFinalTcp)
  }
  return roundToCents(clampFinancedCashDown(storedCash, nextFinalTcp, nextDeposit))
}
```

`derive-cash-down.test.ts` covers: a cash meeting deal whose price the agent raised stays all cash (the case a value test misses: `build-proposal-defaults.ts:40-42` seeds the cash down with the meeting's price, so `isAllCash(seed, newPrice)` is false once the form price moves); a financed create starts at the deposit; an unfinanceable create is all cash; an edit keeps an in-bounds cash down, keeps all cash all cash, and clamps an out-of-bounds one.

In `create-new-proposal-view.tsx` `buildMutationData` (the view already has the meeting it was opened from; check the variable name):

```ts
    const { finalTcp } = getProposalAggregates(data)
    const deposit = resolveDeposit(data.funding.depositAmount, finalTcp)
    const cashInDeal = deriveCreateCashDown({ finalTcp, deposit, meetingDealIsCash: meeting?.flowStateJSON?.dealStructure?.mode === 'cash' })
```

and `...fundingDomainToColumns({ ...data.funding, cashInDeal }),` (imports from the financials façade).

- [x] **Step 6: Editing a proposal no longer overwrites the homeowner's cash down**

In `edit-proposal-view.tsx`, replace `storedAllCash` and the `cashInDeal` line. Delete the `coversWholePrice` import.

```ts
  const storedFunding = toFundingInputs(proposal.data)
  const storedFinalTcp = computeFinalTcp({ funding: storedFunding, sow: proposal.data.projectJSON.data.sow })

  function buildMutationData(rawData: ProposalFormSchema) {
    const nextFinalTcp = computeFinalTcp({ funding: rawData.funding, sow: rawData.project.data.sow })
    const nextDeposit = resolveDeposit(rawData.funding.depositAmount, nextFinalTcp)
    const nextCash = deriveEditCashDown({ storedCash: storedFunding.cashInDeal, storedFinalTcp, nextFinalTcp, nextDeposit })
    const { cashInDealCents, ...columns } = fundingDomainToColumns({ ...rawData.funding, cashInDeal: nextCash })
    const cashChanged = cashInDealCents !== Math.round(storedFunding.cashInDeal * 100)

    return {
      id: proposalId,
      data: {
        label: rawData.project.data.label,
        priceDisplayMode: rawData.priceDisplayMode,
        projectJSON: rawData.project,
        ...columns,
        ...(cashChanged ? { cashInDealCents } : {}),
      },
    }
  }
```

Keep the existing comments about incentives and `envelopeDocumentIds` above `...columns`.

- [x] **Step 7: The server refuses a deposit above the cap**

`funding-guards.ts` (pure; the DAL hands it the stored row):

```ts
import { PROPOSAL_REFUSALS } from '@/shared/modules/proposals/core/constants/proposal-refusals'
import { isAllowedCashDown } from './cash-down'
import { getDepositCap, resolveDeposit } from './deposit'

export function depositRefusal(depositAmountCents: number, finalTcpCents: number | null): string | null {
  return depositAmountCents > Math.round(getDepositCap((finalTcpCents ?? 0) / 100) * 100) ? PROPOSAL_REFUSALS.depositOverCap : null
}

export function cashDownRefusal(cashInDealCents: number, row: { finalTcpCents: number | null, depositAmountCents: number | null }): string | null {
  const finalTcp = (row.finalTcpCents ?? 0) / 100
  const deposit = resolveDeposit(row.depositAmountCents == null ? null : row.depositAmountCents / 100, finalTcp)
  return isAllowedCashDown(cashInDealCents / 100, finalTcp, deposit) ? null : PROPOSAL_REFUSALS.invalidCashDown
}
```

`funding-guards.test.ts` pins both at the cent edge (a $7,300 price: deposit 73,000¢ passes, 73,001¢ refuses; cash 380,000¢ passes at $7,300 with a $730 deposit because 730,000 − 350,000 = 380,000, and 380,001¢ refuses; the whole price always passes).

In `queries.ts`, `getProposalLockSignals` also selects `finalTcpCents: proposals.finalTcpCents` and `depositAmountCents: proposals.depositAmountCents` (its return type widens to `ProposalLockSignals & { finalTcpCents: number | null, depositAmountCents: number | null }`; `grep -rn "getProposalLockSignals" src` and check every caller still compiles). One select now serves the frozen check and both guards.

In `crud.ts` `update.before`: the hook already reads the signals when a frozen-locked field is touched (the funding columns are; check `touchesFrozenLockedFields` in `proposal-lock.ts`). After the frozen check, on the same `signals`:

```ts
        // A write that also moves the price is the edit view's, which clamps against the new price; the stored rollup
        // would be stale here, and every reader clamps through the resolver anyway.
        const movesPrice = 'startingTcpCents' in input || 'projectJSON' in input
        if (input.depositAmountCents != null && !movesPrice) {
          const reason = depositRefusal(input.depositAmountCents, signals.finalTcpCents)
          if (reason) {
            throw new ThrowableDalError({ type: 'precondition-failed', reason })
          }
        }
```

In `create.before`, refuse a deposit above the cap of the price computed from the input itself (`computeFinalTcp` over the input's funding columns and `projectJSON`; incentive rows are written after the row, so this cap can only be higher than the final one, never a false refusal). The resolver clamps the rest.

(The form's rule 3 covers the edit view, and the resolver covers every reader.)

- [x] **Step 8: The summary route**

In `summary/route.ts` replace the last three `lines.push` calls:

```ts
  lines.push(`\n**Final Contract Price:** ${formatAsDollars(breakdown.finalTcp)}`)
  lines.push(isAllCash(breakdown.cashInDeal, breakdown.finalTcp)
    ? '**Payment:** All cash'
    : `**Payment:** Financed, ${formatAsDollars(breakdown.cashInDeal)} down`)
  for (const row of computePaymentSchedule(breakdown.finalTcp, breakdown.deposit)) {
    lines.push(`- ${row.label}${row.percent != null ? ` (${row.percent}%)` : ''}: ${formatAsDollars(row.amount)}`)
  }
```

- [x] **Step 9: Run the tests, type-check, lint**

Run: `pnpm tsx --test src/shared/modules/proposals/core/lib/funding-columns.test.ts src/shared/modules/proposals/core/lib/financials/*.test.ts` (this now includes `funding-guards.test.ts` and `derive-cash-down.test.ts`).
Expected: PASS.
Run: `pnpm tsc`. Fix every new error at its reader: a `depositAmount: number` read must go through `breakdown.deposit` or `resolveDeposit`, never a `?? 0`. The PDF (`proposal-doc-definition.ts`) already reads `breakdown.deposit`, and its layout does not change (P39).
Run: `pnpm lint` on the touched files.

- [x] **Step 10: Commit**

```bash
git add src/shared/modules/proposals/core/schemas/index.ts src/shared/modules/proposals/core/lib/funding-columns.ts src/shared/modules/proposals/core/lib/funding-columns.test.ts src/shared/modules/proposals/core/lib/financials/compute-breakdown.ts src/shared/modules/proposals/core/lib/financials/funding-guards.ts src/shared/modules/proposals/core/lib/financials/funding-guards.test.ts src/shared/modules/proposals/core/lib/financials/derive-cash-down.ts src/shared/modules/proposals/core/lib/financials/derive-cash-down.test.ts src/shared/modules/proposals/core/lib/financials/index.ts src/shared/services/providers/zoho-sign/lib/documents/registry.ts src/shared/modules/proposals/core/dal/server/queries.ts src/shared/modules/proposals/core/dal/server/crud.ts src/features/proposal-flow/ui/components/form/funding-fields.tsx src/features/proposal-flow/ui/views/create-new-proposal-view.tsx src/features/proposal-flow/ui/views/edit-proposal-view.tsx "src/app/api/proposals/[proposalId]/summary/route.ts"
git commit -m "feat(proposals): an empty deposit is the legal cap, read through one resolver; creating a proposal starts at the deposit" -- <the same files>
```

---

## Task 3: Cash-down bounds on the server

Decisions S5, P21, T2. **Server task: needs the owner's go-ahead.**

The bound is an evergreen rule of the proposal (T2): the share-link rules let a holder write `cashInDealCents` (`rules/bearer.ts`), and `crud.update` runs on the shareable procedure, so a check in `setCashInDeal` alone is bypassed by a hand-built `crud.update({ id, token, data: { cashInDealCents } })`.

**Files:**
- Modify: `src/shared/modules/proposals/core/dal/server/mutations.ts` (`setCashInDeal`)
- Modify: `src/shared/modules/proposals/core/dal/server/crud.ts` (`update.before`)

**Interfaces:**
- Consumes: Task 2's `cashDownRefusal` and the widened `getProposalLockSignals`; `recomputeProposalFinancials`.
- Produces: both write paths throw `precondition-failed` with reason `invalid_cash_down` outside the bounds.

- [x] **Step 1: The crud hook**

In `crud.ts` `update.before`, beside Task 2's deposit check and on the same `signals`:

```ts
        if (input.cashInDealCents != null && !movesPrice) {
          const reason = cashDownRefusal(input.cashInDealCents, await withRollup(String(meta.id), signals))
          if (reason) {
            throw new ThrowableDalError({ type: 'precondition-failed', reason })
          }
        }
```

`withRollup(id, signals)` is a small DAL helper in `mutations.ts` (exported, used by both paths): it returns `signals` when `finalTcpCents` is set, and otherwise runs `recomputeProposalFinancials(id)` once and returns its rollup (a row that predates the rollup gets one now).

- [x] **Step 2: `setCashInDeal`**

Select `finalTcpCents` and `depositAmountCents` beside the lock columns it already reads; after the frozen check:

```ts
    const reason = cashDownRefusal(Math.round(input.cashInDeal * 100), await withRollup(proposal.id, proposal))
    if (reason) {
      throw new ThrowableDalError({ type: 'precondition-failed', reason })
    }
```

- [x] **Step 3: Type-check and lint**

Run: `pnpm tsc` and `pnpm lint src/shared/modules/proposals/core/dal/server`
Expected: no errors. The rule itself is pinned by Task 2's `funding-guards.test.ts`; the DAL wiring is checked in Task 19's browser pass (writes intercepted) and by reading the diff: both paths call `cashDownRefusal`, and neither writes before it.

- [x] **Step 4: Commit**

```bash
git add src/shared/modules/proposals/core/dal/server/mutations.ts src/shared/modules/proposals/core/dal/server/crud.ts
git commit -m "feat(proposals): every cash-down write is bounded to the whole price or between the deposit and the financing minimum" -- <the same files>
```

---

## Task 4: Backfill script for app-created all-cash rows

Decisions P36, S7, T2. **The owner runs it; never run it with `--apply` yourself.**

**Files:**
- Create: `scripts/backfill-proposal-cash-down.ts`

**Interfaces:**
- Consumes: `resolveDeposit`, `getDefaultCashDown`, `isAllCash`; the scripts' env loader (see memory `feedback-scripts-load-env`).

- [x] **Step 1: Read an existing script for the env and DB pattern**

Open `scripts/normalize-customer-phones.ts`: it loads the env through `import './lib/load-env'`, picks the DB by `DRIZZLE_TARGET`, is dry-run unless `--apply`, prints its target, and exits with `process.exit`. Copy that shape exactly, including the header comment's dev/prod invocations. (`scripts/backfill-wave3-scalars.ts` is not a reference: it has no `DRIZZLE_TARGET` and writes by default behind `--dry-run`.) Prod is reached only through `DRIZZLE_TARGET=prod`, never `NODE_ENV`.

- [x] **Step 2: Write the script**

```ts
// Two fixes for rows written before the deposit cap: a stored deposit of exactly $1,000 (the old form default) is
// cleared so the row follows the legal cap, and a cash down the create form stamped all-cash gets the deposit default,
// unless the meeting's deal was cash. Dry run by default; `--apply` writes. Targets dev unless DRIZZLE_TARGET=prod.
import { and, eq, isNotNull } from 'drizzle-orm'
// …the env loader and db import copied from the reference script…
import { meetings } from '@/shared/db/schema/meetings'
import { proposals } from '@/shared/db/schema/proposals'
import { getDefaultCashDown, isAllCash, resolveDeposit } from '@/shared/modules/proposals/core/lib/financials'

// The form's default before the cap; a row that still holds it was never an agent's choice. Owner ruling 2026-10-16.
const OLD_DEFAULT_DEPOSIT_CENTS = 100_000

async function main() {
  const apply = process.argv.includes('--apply')
  const rows = await db
    .select({ id: proposals.id, finalTcpCents: proposals.finalTcpCents, cashInDealCents: proposals.cashInDealCents, depositAmountCents: proposals.depositAmountCents, status: proposals.status, envelope: proposals.contractEnvelopeId, flowState: meetings.flowStateJSON })
    .from(proposals)
    .leftJoin(meetings, eq(meetings.id, proposals.meetingId))
    .where(and(isNotNull(proposals.finalTcpCents), isNotNull(proposals.cashInDealCents)))

  const changes = rows.flatMap((row) => {
    const locked = row.envelope != null || row.status === 'approved'
    if (locked) {
      return []
    }
    const finalTcp = (row.finalTcpCents ?? 0) / 100
    const cash = (row.cashInDealCents ?? 0) / 100
    const meetingWasCash = row.flowState?.dealStructure?.mode === 'cash'
    const depositAmountCents = row.depositAmountCents === OLD_DEFAULT_DEPOSIT_CENTS ? null : row.depositAmountCents
    const deposit = resolveDeposit(depositAmountCents == null ? null : depositAmountCents / 100, finalTcp)
    const nextCash = isAllCash(cash, finalTcp) && !meetingWasCash ? getDefaultCashDown(finalTcp, deposit) : cash
    if (depositAmountCents === row.depositAmountCents && nextCash === cash) {
      return []
    }
    return [{ id: row.id, depositFrom: row.depositAmountCents, depositTo: depositAmountCents, cashFrom: cash, cashTo: nextCash }]
  })

  console.table(changes)
  console.log(`${changes.length} of ${rows.length} proposals would change.`)
  if (!apply) {
    process.exit(0)
  }
  for (const change of changes) {
    await db.update(proposals)
      .set({ depositAmountCents: change.depositTo, cashInDealCents: Math.round(change.cashTo * 100) })
      .where(eq(proposals.id, change.id))
  }
  console.log('Applied.')
  process.exit(0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
```

(Locked rows are skipped: a frozen proposal takes no content write.)

- [x] **Step 3: Type-check and lint**

Run: `pnpm tsc` and `pnpm lint scripts/backfill-proposal-cash-down.ts`
Expected: no errors. Do not run the script.

- [x] **Step 4: Commit**

```bash
git add scripts/backfill-proposal-cash-down.ts
git commit -m "chore(scripts): dry-run backfill moving old rows onto the deposit cap and off the stamped all-cash default" -- scripts/backfill-proposal-cash-down.ts
```

---

## Task 5: Meeting reps and the visit date on the proposal read; the agent's gated phone

Decisions P10, S1, S2, S3, T1, T5. **Server task: needs the owner's go-ahead.**

**Files:**
- Create: `src/shared/modules/meetings/core/types.ts` (`MeetingRep`)
- Modify: `src/shared/entities/meetings/dal/server/participants.ts` (`getOwnerCoOwnerForMeetings` selects phone and headshot; add `getMeetingReps`)
- Modify: `src/shared/modules/proposals/core/dal/server/queries.ts` (`ProposalWithCustomer`, `getFullView`)
- Create: `src/shared/modules/proposals/core/lib/can-read-full-proposal.ts` (the one share-link predicate)
- Create: `src/shared/modules/proposals/core/lib/shareable-meeting-reps.ts`, `shareable-meeting-reps.test.ts`
- Create: `src/shared/modules/proposals/core/lib/gate-customer-phone.ts`, `gate-customer-phone.test.ts`
- Modify: `src/shared/modules/proposals/core/lib/to-homeowner-proposal-view.ts`
- Modify: `src/trpc/routers/proposals.router/business.router.ts` (`getFullView` gates the phone, T1)
- Modify (docs, uncommitted): `src/shared/modules/proposals/core/DOCS.md` (`#shareable-via-token`). `CONTEXT.md` already carries Meeting reps, Agent and Closer (written at the stress test, T5).

**Interfaces:**
- Produces: `MeetingRep { name: string, email: string, phone: string | null, headshotUrl: string | null }` in the client-safe `src/shared/modules/meetings/core/types.ts` (meetings code goes to its module; the client never imports a DAL file).
- Produces: `OwnerCoOwnerRow` gains `userPhone: string | null`, `userHeadshotUrl: string | null`; `getMeetingReps(meetingId: string): Promise<MeetingRep[]>` (owner first, then co-owner; helpers and `SYSTEM_OWNER_EMAIL` excluded), derived from `getOwnerCoOwnerForMeetings` (no second join; it has no other caller today).
- Produces: `ProposalWithCustomer.meetingReps: MeetingRep[]`, `ProposalWithCustomer.meetingScheduledFor: string | null`, `ProposalWithCustomer.customer.hasSentProposal: boolean`.
- Produces: `canReadFullProposal(ability): boolean` (`ability.can('read', 'Proposal', 'projectJSON')`); `toShareableMeetingReps(reps: MeetingRep[]): MeetingRep[]`; `gateCustomerPhone<T extends { customer: { phone: string | null, hasSentProposal: boolean } | null }>(view: T, canSeeUngated: boolean): T`.

- [x] **Step 1: Write the failing tests (pure helpers only)**

`to-homeowner-proposal-view.ts` imports `server-only` and, through the permissions projection, `@/shared/db`, which opens a pool from `.env.local`; a test of it is not hermetic. The two rules worth pinning are pure, so they get their own files and the projection calls them.

`shareable-meeting-reps.test.ts`:

```ts
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { toShareableMeetingReps } from './shareable-meeting-reps'

describe('toShareableMeetingReps', () => {
  it('keeps exactly the four fields a share link may carry', () => {
    const rep = { name: 'Sean Phil', email: 'sean@example.com', phone: '8184707656', headshotUrl: null, userId: 'u1', role: 'owner' }
    assert.deepEqual(toShareableMeetingReps([rep as never]), [{ name: 'Sean Phil', email: 'sean@example.com', phone: '8184707656', headshotUrl: null }])
  })
})
```

`gate-customer-phone.test.ts`:

```ts
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { gateCustomerPhone } from './gate-customer-phone'

const view = (hasSentProposal: boolean) => ({ customer: { phone: '8184707656', hasSentProposal } })

describe('gateCustomerPhone', () => {
  it('hides the phone from an agent before any proposal is sent', () => {
    assert.equal(gateCustomerPhone(view(false), false).customer?.phone, null)
  })
  it('shows it once a proposal is sent, or to an ungated reader', () => {
    assert.equal(gateCustomerPhone(view(true), false).customer?.phone, '8184707656')
    assert.equal(gateCustomerPhone(view(false), true).customer?.phone, '8184707656')
  })
  it('leaves a view with no customer alone', () => {
    assert.deepEqual(gateCustomerPhone({ customer: null }, false), { customer: null })
  })
})
```

Run: `pnpm tsx --test src/shared/modules/proposals/core/lib/shareable-meeting-reps.test.ts src/shared/modules/proposals/core/lib/gate-customer-phone.test.ts`. Expected: FAIL, modules not found.

- [x] **Step 2: The pure helpers**

```ts
// shareable-meeting-reps.ts
import type { MeetingRep } from '@/shared/modules/meetings/core/types'

/** The homeowner met these reps; these four fields are all that leave to a share link, whatever the read carried. */
export function toShareableMeetingReps(reps: MeetingRep[]): MeetingRep[] {
  return reps.map(({ name, email, phone, headshotUrl }) => ({ name, email, phone, headshotUrl }))
}
```

```ts
// gate-customer-phone.ts
// An agent sees a customer's number once one of their proposals is sent. Applied at the page's read, never inside
// getFullView: contracts, the PDF and the send verb read getFullView with an agent's context and need the raw number.
export function gateCustomerPhone<T extends { customer: { phone: string | null, hasSentProposal: boolean } | null }>(view: T, canSeeUngated: boolean): T {
  if (!view.customer || canSeeUngated || view.customer.hasSentProposal) {
    return view
  }
  return { ...view, customer: { ...view.customer, phone: null } }
}
```

```ts
// can-read-full-proposal.ts
import type { AppAbility } from '@/shared/domains/permissions/types'

/** Staff read the raw scope of work; a share-link holder's rules don't list `projectJSON`. */
export function canReadFullProposal(ability: AppAbility): boolean {
  return ability.can('read', 'Proposal', 'projectJSON')
}
```

Run the tests again. Expected: PASS.

- [x] **Step 3: The reps read**

Create `src/shared/modules/meetings/core/types.ts`:

```ts
/** The owner and co-owner of a meeting, as a proposal shows them; these four fields are all that leave to a share link. */
export interface MeetingRep {
  name: string
  email: string
  phone: string | null
  headshotUrl: string | null
}
```

In `participants.ts`, `getOwnerCoOwnerForMeetings` adds `userPhone: user.phone` and `userHeadshotUrl: user.headshotUrl` to its select, and `OwnerCoOwnerRow` gains both. Below it:

```ts
/** The owner and co-owner of a meeting, owner first: the people a proposal belongs to. Helpers and the system user never count. */
export async function getMeetingReps(meetingId: string): Promise<MeetingRep[]> {
  const rows = await getOwnerCoOwnerForMeetings([meetingId])
  return rows
    .filter(row => row.userEmail !== SYSTEM_OWNER_EMAIL)
    .toSorted((a, b) => PARTICIPANT_ROLE_SORT_ORDER[a.role] - PARTICIPANT_ROLE_SORT_ORDER[b.role])
    .map(row => ({ name: row.userName, email: row.userEmail, phone: row.userPhone, headshotUrl: row.userHeadshotUrl }))
}
```

Imports: `SYSTEM_OWNER_EMAIL` from `@/shared/constants/system-users`, `PARTICIPANT_ROLE_SORT_ORDER` from `@/shared/entities/meetings/constants/participants`, `type MeetingRep`. If `toSorted` is unavailable in the TS lib config, use `[...rows].sort(...)`.

- [x] **Step 4: Join them into `getFullView`; select the phone unlock**

In `queries.ts`:
- `ProposalWithCustomer` gains `meetingReps: MeetingRep[]` and `meetingScheduledFor: string | null`, and its `customer` gains `hasSentProposal: boolean`.
- In the select, add `meetingScheduledFor: meetings.scheduledFor,` and, inside the customer object, `hasSentProposal: hasSentProposalSql(),` (from `@/shared/entities/customers/lib/phone-gating-sql`). Its subquery references `"customers"."id"` literally: check that `getFullView` joins `customers` unaliased, as every current consumer does.
- `customer.phone` stays the raw column (T1).
- After `media`: `const meetingReps = row.meetingId ? await getMeetingReps(row.meetingId) : []`, and return `{ ...row, customer, incentives, media, meetingReps }`.

- [x] **Step 5: The share-link pass-through and the agent's gate**

In `to-homeowner-proposal-view.ts`, use `canReadFullProposal(ability)` for the early return, destructure `meetingReps` and `meetingScheduledFor` beside `customer`, and return them explicitly:

```ts
  const { customer, incentives, media, meetingReps, meetingScheduledFor, meetingProjectId: _meetingProjectId, projectFirstContractSentAt: _contractSentAt, ...columns } = view
  return {
    ...projectToReadFields(ability, proposalServerSpec, columns, columns),
    customer,
    incentives,
    media,
    // A deliberate exception to the read rule: the homeowner met these reps.
    meetingReps: toShareableMeetingReps(meetingReps),
    meetingScheduledFor,
    projectJSON: withoutCostLines(view.projectJSON),
  } as ProposalWithCustomer
```

Update the doc comment above the function to name the reps and the visit date.

In `business.router.ts` `getFullView`:

```ts
      const view = dalToTrpc(await getFullView(ctx, input))
      if (!view) {
        return null
      }
      const ability = ctx.actor.ability
      // The holder of a share link sees their own number; a session reader sees it under the phone rule.
      return canReadFullProposal(ability)
        ? gateCustomerPhone(view, canSeeUngatedPhone(ability))
        : toHomeownerProposalView(ability, view)
```

The other `getFullView` readers (`contracts.service.ts`, `pdf.service.ts`, `delivery.router.ts`, `views/service.ts`, the pdf and summary routes) are unchanged and keep the raw number.

- [x] **Step 6: Docs (left uncommitted for the owner)**

In `src/shared/modules/proposals/core/DOCS.md` under `### shareable-via-token`, add one paragraph: the share-link read also carries the meeting reps (`name, email, phone, headshotUrl` of the owner and co-owner, never helpers or the system user) and the meeting's `scheduledFor`, passed through explicitly in `toHomeownerProposalView` (`toShareableMeetingReps`) as a deliberate exception to the read rule; and the agent's view of the customer phone is gated in the `business.getFullView` procedure, not in the DAL read.

- [x] **Step 7: Type-check, lint, commit**

Run: `pnpm tsc` and `pnpm lint` on the touched files, and the two tests.

```bash
git add src/shared/modules/meetings/core/types.ts src/shared/entities/meetings/dal/server/participants.ts src/shared/modules/proposals/core/dal/server/queries.ts src/shared/modules/proposals/core/lib/can-read-full-proposal.ts src/shared/modules/proposals/core/lib/shareable-meeting-reps.ts src/shared/modules/proposals/core/lib/shareable-meeting-reps.test.ts src/shared/modules/proposals/core/lib/gate-customer-phone.ts src/shared/modules/proposals/core/lib/gate-customer-phone.test.ts src/shared/modules/proposals/core/lib/to-homeowner-proposal-view.ts src/trpc/routers/proposals.router/business.router.ts
git commit -m "feat(proposals): the proposal read carries its meeting reps and visit date; the page gates the agent's phone" -- <the same files>
```

---

## Task 6: `proposalService.business.send`, the note as an activity, both reps in the email

Decisions P28, P32, S4, T3. **Server task: needs the owner's go-ahead.**

Verbs live on the module's `business` child: `satisfies SpecCrudHandlers` rejects a method on the root literal (TS2353; `meetings/service.ts` notes it, and its `business` getter is the precedent). Every service verb takes a `ScopedContext` (no session) and returns a `DalReturn`, which the router unwraps with `dalToTrpc`; a `ThrowableDalError` thrown outside `dalDbOperation` reaches the client as an internal error and loses its reason.

**Files:**
- Create: `src/shared/entities/activities/dal/server/mutations.ts` (`createActivity`)
- Modify: `src/trpc/routers/schedule.router/activities.router.ts` (`create` uses it)
- Create: `src/shared/modules/proposals/business/service.ts` (`proposalBusinessService.send`)
- Modify: `src/shared/modules/proposals/service.ts` (a `business` getter; the header comment's "verbs" line says verbs live on `business`)
- Modify: `src/trpc/routers/proposals.router/delivery.router.ts` (`sendProposalEmail` → one call)
- Modify: `src/shared/services/email.service.ts`, `src/shared/services/providers/resend/lib/render-emails.tsx`, `src/shared/services/providers/resend/emails/proposal-email.tsx`
- Modify: `src/shared/modules/proposals/core/hooks/use-send-proposal.ts` (input type follows; also invalidates the activities queries)

**Interfaces:**
- Consumes: `canSendProposal`, `PROPOSAL_REFUSALS`, `getFullView`, `proposalCrud`, `MeetingRep`.
- Produces: `createActivity(ctx: ScopedContext, input: InsertActivity): Promise<DalReturn<typeof activities.$inferSelect>>` (`InsertActivity` already exists in `schema/activities.ts`).
- Produces: `proposalService.business.send(ctx: ScopedContext, input: { proposalId: string, message?: string, sender: { name: string, email: string } }): Promise<DalReturn<{ proposal: Proposal }>>`.
- Produces: router input `sendProposalEmail: { proposalId: string, message?: string }` (the client no longer sends `customerName` or `email`).
- Produces: `ProposalEmail` props `reps: { name: string, phone: string | null }[]` (replacing `repName` / `repPhone`).

- [x] **Step 1: The activity insert moves into the DAL**

`src/shared/entities/activities/dal/server/mutations.ts`:

```ts
import type { DalReturn, ScopedContext } from '@/shared/dal/server/types'
import type { InsertActivity } from '@/shared/db/schema'
import { dalDbOperation } from '@/shared/dal/server/lib/helpers'
import { ThrowableDalError } from '@/shared/dal/server/types'
import { db } from '@/shared/db'
import { activities } from '@/shared/db/schema'

export async function createActivity(_ctx: ScopedContext, input: InsertActivity): Promise<DalReturn<typeof activities.$inferSelect>> {
  return dalDbOperation(async () => {
    const [created] = await db.insert(activities).values(input).returning()
    if (!created) {
      throw new ThrowableDalError({ type: 'create-failed' })
    }
    return created
  })
}
```

Check that `create-failed` takes no further fields in `src/shared/dal/server/types.ts`, and that `InsertActivity` (a zod-inferred type) is assignable to `values()`; if its JSON column type doesn't fit, take `typeof activities.$inferInsert` instead, never a new hand-written input type. Placement: there is no activities spec or crud yet, so `entities/activities/dal/server/` is its home until the activities revamp (memory `project-activities-revamp-pending`). In `activities.router.ts` `create`, replace the raw insert with `const created = dalToTrpc(await createActivity(ctx, { ...input, ownerId: ctx.session.user.id }))` and keep the gcal sync below it. The router's other raw `db` uses stay (stress-audit ledger; not this plan).

- [x] **Step 2: The email lists every meeting rep**

`proposal-email.tsx`: replace `repName?` / `repPhone?` with `reps?: { name: string, phone: string | null }[]` (default `[]`), and replace the signature block:

```tsx
            <Text style={styles.signature}>
              {reps.map(rep => (
                <Fragment key={rep.name}>
                  {rep.name}
                  {rep.phone && ` · ${formatPhone(rep.phone)}`}
                  <br />
                </Fragment>
              ))}
              {companyName}
              {reps.length === 0 && companyPhone && ` · ${formatPhone(companyPhone)}`}
            </Text>
```

The company name and phone come from `companyInfo` (`src/shared/constants/company/`; one exported `companyPhone`, see Task 15), never a literal: remove the hardcoded `repPhone = '8184707656'` and the `'Tri Pros Remodeling'` default. `formatPhone` comes from `@/shared/lib/phone`. Update `PreviewProps` to `reps: [{ name: 'Sean Phil', phone: '8184707656' }]`. `render-emails.tsx` and `email.service.ts` `sendProposalEmail` gain `reps` and forward it. `repName` stays on the email service for the sender name (`buildSenderFrom`), sourced from the sender.

- [x] **Step 3: The send verb**

`src/shared/modules/proposals/business/service.ts`:

```ts
export const proposalBusinessService = {
  /**
   * Sends the proposal to its customer and records what the rep wrote. The note is an activity on the proposal until
   * activities and customer notes become one record.
   */
  async send(ctx: ScopedContext, input: { proposalId: string, message?: string, sender: { name: string, email: string } }): Promise<DalReturn<{ proposal: Proposal }>> {
    return dalDbOperation(async () => {
      const view = dalVerifySuccess(await getFullView(ctx, { id: input.proposalId }))
      if (!view?.customer) {
        throw new ThrowableDalError({ type: 'not-found' })
      }
      if (!canSendProposal(view)) {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: PROPOSAL_REFUSALS.notSendable })
      }
      const email = view.customer.email
      if (!email) {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: PROPOSAL_REFUSALS.customerEmailMissing })
      }
      const message = input.message?.trim() || undefined
      await emailService.sendProposalEmail({
        proposalId: view.id,
        token: view.token,
        customerName: view.customer.name,
        email,
        message,
        replyTo: input.sender.email,
        repName: input.sender.name,
        reps: view.meetingReps.map(rep => ({ name: rep.name, phone: rep.phone })),
      })
      // The email is out: the stamp must land, but the note and the outcome are follow-ons. A failure there is logged
      // and never fails the send, so the rep is never invited to resend an email the homeowner already has.
      const proposal = dalVerifySuccess(await proposalCrud.update(ctx, { id: view.id, data: { status: 'sent', sentAt: new Date().toISOString() } }))
      const ownerId = ctx.actor.userId
      if (ownerId) {
        const noted = await createActivity(ctx, { type: 'note', title: 'Proposal sent', description: message ?? '', entityType: 'proposal', entityId: view.id, ownerId })
        if (!noted.success) {
          console.error('[proposals] send: the email went out but the note was not recorded', { proposalId: view.id }, noted)
        }
      }
      if (proposal.meetingId) {
        const derived = await deriveOutcomeOnProposalSent(systemContext('derived:proposal-sent'), { meetingId: proposal.meetingId })
        if (!derived.success) {
          console.error('[proposals] send: the email went out but the meeting outcome was not derived', { proposalId: view.id }, derived)
        }
      }
      return { proposal }
    })
  },
}
```

Match the `console.error` shape used in `meetings/business/service.ts`. Imports go at call time only for services (the root's rule); `emailService` is a provider-tier service with no import back into proposals, so a top-level import is fine. `ctx.actor.userId` is `null` only for the system context, which never sends.

In `proposals/service.ts`, add beside the other getters:

```ts
  get business() {
    return proposalBusinessService
  },
```

- [x] **Step 4: The router becomes one call**

```ts
const sendEmailSchema = z.object({
  proposalId: z.string().uuid(),
  message: z.string().optional(),
})

  sendProposalEmail: agentProcedure
    .input(sendEmailSchema)
    .mutation(async ({ ctx, input }) => dalToTrpc(await proposalService.business.send(ctx, {
      ...input,
      sender: { name: ctx.session.user.name, email: ctx.session.user.email },
    }))),
```

Remove the now-unused imports. A `precondition-failed` refusal maps to `PRECONDITION_FAILED` with the reason as its message (`dal-to-trpc.ts`), so the client can match `PROPOSAL_REFUSALS`. `use-send-proposal.ts` also invalidates the activities queries (the proposal's note list), beside the proposal invalidation it already does.

- [x] **Step 5: Type-check and lint**

Run: `pnpm tsc`. The only client caller is `send-composer.tsx` (rewritten in Task 21). If it fails to compile now, change its `mutate` call to `{ proposalId, message }` in this task.
Run: `pnpm lint` on the touched files.
The verb's wiring is checked with the service-wiring recipe (memory `reference-service-wiring-tests`): a scratchpad script with `emailService.sendProposalEmail` intercepted and every write intercepted, asserting the refusal reasons for a `declined` proposal and a customer with no email, and the order email → stamp → note. Nothing is sent and nothing is written.

- [x] **Step 6: Commit**

```bash
git add src/shared/entities/activities/dal/server/mutations.ts src/trpc/routers/schedule.router/activities.router.ts src/shared/modules/proposals/business/service.ts src/shared/modules/proposals/service.ts src/trpc/routers/proposals.router/delivery.router.ts src/shared/services/email.service.ts src/shared/services/providers/resend/lib/render-emails.tsx src/shared/services/providers/resend/emails/proposal-email.tsx src/shared/modules/proposals/core/hooks/use-send-proposal.ts src/features/proposal-flow/ui/components/cockpit/send-composer.tsx
git commit -m "feat(proposals): sending is a service verb that guards the status, records the note and signs with every meeting rep" -- <the same files>
```

---

## Task 7: `RevealGroup` and `RevealItem`

Decision P26; the research note `docs/plans/2026-10-16-proposal-scroll-reveal-research.md`.

**Files:**
- Create: `src/shared/components/reveal/reveal-group.tsx`
- Create: `src/shared/components/reveal/reveal-item.tsx`

**Interfaces:**
- Produces: `RevealGroup(props: HTMLMotionProps<'div'> & { root?: RefObject<Element | null>, amount?: number | 'some' | 'all', margin?: string })`, `RevealItem(props: HTMLMotionProps<'div'>)`.
- Before writing: open `src/shared/components/presentation/reveal.tsx`. If it can take a scroll root and the "visible unless armed" rule without changing how the presentation looks, extend it and place the group/item beside it instead of a second primitive in `components/reveal/`. Either way the presentation constants stay the one source.
- `RevealItem` animates `opacity`, and motion writes it inline, so no class on a `RevealItem` can change its opacity (a dimming class goes on an inner element).

- [x] **Step 1: Write the group**

```tsx
'use client'

import type { HTMLMotionProps, Variants } from 'motion/react'
import type { RefObject } from 'react'
import { motion, stagger, useInView, useIsomorphicLayoutEffect } from 'motion/react'
import { useRef, useState } from 'react'
import { REVEAL_STAGGER_S, REVEAL_TRANSITION } from '@/shared/components/presentation/motion'

type MarginValue = `${number}px` | `${number}%`

interface RevealGroupProps extends HTMLMotionProps<'div'> {
  /** The scroller the group lives in; the viewport when omitted. */
  root?: RefObject<Element | null>
  amount?: number | 'some' | 'all'
  margin?: `${MarginValue} ${MarginValue} ${MarginValue} ${MarginValue}`
}

const GROUP: Variants = { hidden: {}, visible: { transition: { delayChildren: stagger(REVEAL_STAGGER_S) } } }

// Visible unless armed: the server HTML, a failed script and reduced motion all show every item at rest. Only a group
// that starts below the fold is hidden, after mount, so nobody sees content disappear.
export function RevealGroup({ root, amount = 0.15, margin = '0px 0px -12% 0px', ...props }: RevealGroupProps) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { root, amount, margin, once: true })
  const [armed, setArmed] = useState(false)
  const checked = useRef(false)

  useIsomorphicLayoutEffect(() => {
    const el = ref.current
    if (checked.current || !el) {
      return
    }
    checked.current = true
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }
    const bottom = root?.current?.getBoundingClientRect().bottom ?? window.innerHeight
    if (el.getBoundingClientRect().top >= bottom) {
      setArmed(true)
    }
  }, [root])

  return <motion.div ref={ref} initial={false} animate={armed && !inView ? 'hidden' : 'visible'} variants={GROUP} {...props} />
}
```

`reveal-item.tsx`:

```tsx
'use client'

import type { HTMLMotionProps, Variants } from 'motion/react'
import { motion } from 'motion/react'
import { REVEAL_TRANSITION, REVEAL_VARIANTS } from '@/shared/components/presentation/motion'

// Arming is instant; only the rise into place is animated.
const ITEM: Variants = {
  hidden: { ...REVEAL_VARIANTS.hidden, transition: { duration: 0 } },
  visible: { ...REVEAL_VARIANTS.visible, transition: REVEAL_TRANSITION },
}

export function RevealItem(props: HTMLMotionProps<'div'>) {
  return <motion.div variants={ITEM} {...props} />
}
```

Drop the unused `REVEAL_TRANSITION` import from `reveal-group.tsx` if lint flags it. If `REVEAL_VARIANTS.hidden` is typed as a `Variant` that does not spread, write the values out (`{ opacity: 0, y: 16 }` / `{ opacity: 1, y: 0 }`), matching `presentation/motion.ts`.

- [x] **Step 2: Type-check and lint**

Run: `pnpm tsc` and `pnpm lint src/shared/components/reveal`
Expected: no errors. The behaviour is verified in Task 16, where the first consumer lands.

- [x] **Step 3: Commit**

```bash
git add src/shared/components/reveal/reveal-group.tsx src/shared/components/reveal/reveal-item.tsx
git commit -m "feat(reveal): a scroll-root-aware reveal group that is visible unless armed below the fold" -- <the same files>
```

(If the presentation's `reveal.tsx` was extended instead, the commit names that file and its new siblings.)

---

## Task 8: `useActiveSection` becomes a fixed-line tracker with tap lock

Decision P7.

**Files:**
- Modify: `src/shared/hooks/use-active-section.ts` (rewrite)
- Modify: `src/features/calculators/remodel-roi-calculator/ui/components/story/story-canvas.tsx` (the new return shape)

**Interfaces:**
- Produces: `useActiveSection(sectionIds: readonly string[], options: { rootEl: HTMLElement | null, offset?: number, ratio?: number }): { activeId: string, select: (id: string) => void }`. The line sits at `offset + (rootEl.clientHeight − offset) × ratio` below the root's top (defaults: `offset` 0, `ratio` 0.3).

- [x] **Step 1: Rewrite the hook**

```ts
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

interface Options {
  rootEl: HTMLElement | null
  /** Pixels at the root's top that sticky chrome covers. */
  offset?: number
  /** Where the line sits in the visible rest of the root, 0 at its top. */
  ratio?: number
}

const SCROLL_IDLE_MS = 150
const RELEASE_TIMEOUT_MS = 1000

// The section whose top has crossed a fixed line wins; the last wins at the bottom. A highest-ratio rule let a tall
// section keep winning while a short one passed under the line, which made the tabs backtrack.
export function useActiveSection(sectionIds: readonly string[], { rootEl, offset = 0, ratio = 0.3 }: Options) {
  const [activeId, setActiveId] = useState(sectionIds[0] ?? '')
  const lockRef = useRef(false)
  const measureRef = useRef<() => void>(() => {})
  const idsKey = sectionIds.join('|')

  useEffect(() => {
    if (!rootEl) {
      return
    }
    const ids = idsKey.split('|').filter(Boolean)
    let frame = 0
    const measure = () => {
      frame = 0
      if (lockRef.current) {
        return
      }
      const line = rootEl.getBoundingClientRect().top + offset + (rootEl.clientHeight - offset) * ratio
      let next = ids[0] ?? ''
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= line) {
          next = id
        }
      }
      if (rootEl.scrollTop + rootEl.clientHeight >= rootEl.scrollHeight - 2) {
        next = ids.at(-1) ?? next
      }
      setActiveId(prev => (prev === next ? prev : next))
    }
    const onScroll = () => {
      if (!frame) {
        frame = requestAnimationFrame(measure)
      }
    }
    measureRef.current = measure
    measure()
    rootEl.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      rootEl.removeEventListener('scroll', onScroll)
      if (frame) {
        cancelAnimationFrame(frame)
      }
    }
  }, [rootEl, idsKey, offset, ratio])

  // A tap marks its section at once and holds it until the scroll it starts has ended, so the sections it passes on
  // the way never flash active. A grab by the reader releases it. Any element id may be a target (a part card in a
  // chapter); only a tracked id is marked, and the release measures, so the section the target sits in wins.
  const select = useCallback((id: string) => {
    const target = document.getElementById(id)
    if (!rootEl || !target) {
      return
    }
    lockRef.current = true
    if (idsKey.split('|').includes(id)) {
      setActiveId(id)
    }
    let idle = 0
    const release = () => {
      lockRef.current = false
      measureRef.current()
      window.clearTimeout(idle)
      window.clearTimeout(timeout)
      rootEl.removeEventListener('scrollend', release)
      rootEl.removeEventListener('scroll', onIdleScroll)
      for (const type of ['pointerdown', 'wheel', 'touchstart'] as const) {
        rootEl.removeEventListener(type, release)
      }
    }
    const onIdleScroll = () => {
      window.clearTimeout(idle)
      idle = window.setTimeout(release, SCROLL_IDLE_MS)
    }
    const timeout = window.setTimeout(release, RELEASE_TIMEOUT_MS)
    if ('onscrollend' in rootEl) {
      rootEl.addEventListener('scrollend', release)
    }
    else {
      rootEl.addEventListener('scroll', onIdleScroll, { passive: true })
    }
    for (const type of ['pointerdown', 'wheel', 'touchstart'] as const) {
      rootEl.addEventListener(type, release, { passive: true })
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' })
  }, [rootEl, idsKey])

  return { activeId, select }
}
```

- [x] **Step 2: The ROI story canvas**

In `story-canvas.tsx`: `const { activeId } = useActiveSection(ids, { rootEl: scroller, offset: 56 })` (the story's top bar is 56px, matching its `scroll-pt-14`).

- [x] **Step 3: Type-check and lint**

Run: `pnpm tsc` and `pnpm lint src/shared/hooks/use-active-section.ts src/features/calculators/remodel-roi-calculator/ui/components/story/story-canvas.tsx`
Expected: no errors. The proposal's `chapter-nav.tsx` breaks here on purpose; Task 14 rewrites it. If `pnpm tsc` must pass at every commit, change its call to `const { activeId: active } = useActiveSection(ids, { rootEl })` in this task.

- [x] **Step 4: Verify the ROI story**

With the owner's dev server running, open the Remodel ROI story in a scratchpad Playwright script at 390 and 1440. Scroll through every chapter, and check that the active chapter label changes once per chapter, in order. Screenshot both.

- [x] **Step 5: Commit**

```bash
git add src/shared/hooks/use-active-section.ts src/features/calculators/remodel-roi-calculator/ui/components/story/story-canvas.tsx src/features/proposal-flow/ui/components/proposal/chapter-nav.tsx
git commit -m "refactor(hooks): active section follows a fixed line, and a tap holds its section until the scroll ends" -- <the same files>
```

---

## Task 9: Shared moves: lightbox, reputation mark, portfolio matcher, company comparison

Decisions P14–P17, D38.

**Files:**
- Move: `src/features/project-management/ui/components/photo-lightbox.tsx` → `src/shared/modules/media/core/components/display/photo-lightbox.tsx` (add a `title` prop for the dialog's label); re-point `story-gallery.tsx`, `story-timeline.tsx`
- Move: `src/features/meeting-flow/ui/components/steps/who-we-are/reputation-mark.tsx` → `src/shared/components/reputation-mark.tsx` (add `tone`); move its `ReputationMark` type from `features/meeting-flow/types` to the same file; re-point `performance-section.tsx` and `who-we-are-slides.ts`
- Move: `src/features/meeting-flow/lib/match-portfolio-projects.ts` → `src/shared/modules/projects/core/lib/match-portfolio-projects.ts`; `PortfolioMatch`, `PortfolioMatchKind` → `src/shared/modules/projects/core/types.ts`; `FALLBACK_MATCH_COUNT` → `src/shared/modules/projects/core/constants/portfolio-match.ts`; re-point every importer (`grep -rn "match-portfolio-projects\|PortfolioMatch\|FALLBACK_MATCH_COUNT" src`). At HEAD that includes `group-portfolio-matches.ts`, `use-portfolio-navigation.ts`, `use-portfolio-project-detail.ts` and the `steps/portfolio/` components `project-heading`, `project-list-card`, `project-list-row`, `project-list-sheet`, `project-list`; list each in the commit.
- Move: meeting-flow's `use-portfolio-matches.ts` and `use-portfolio-project-detail.ts` → `src/shared/modules/projects/core/hooks/`, the matches hook taking the selections as an argument (the meeting passes its trade selections, the proposal passes `sowToTradeSelections(sow)`), keeping `SHOWCASE_PROJECTS_STALE_MS`. Task 17 reads them instead of writing copies.
- Modify: `src/features/project-management/ui/components/story-before-after.tsx` (reads the shared pair resolver)
- Create: `src/shared/modules/projects/core/lib/sow-to-trade-selections.ts`, `sow-to-trade-selections.test.ts`
- Create: `src/shared/modules/projects/core/lib/resolve-before-after-pairs.ts`, `resolve-before-after-pairs.test.ts`
- Create: `src/shared/constants/company/contractor-comparison.ts`, `src/shared/constants/company/company-documents.ts`; export both from the company index
- Modify: `src/shared/constants/company/reviews.ts` (`asOf`)
- Modify: `src/features/meeting-flow/constants/who-we-are-slides.ts` (rows from the shared constant)

**Interfaces:**
- Produces: `PhotoLightbox({ photos: LightboxPhoto[], currentIndex, onClose, onNavigate, title?: string })` with `LightboxPhoto = ProjectMediaFile | { src: string, alt: string, width: number, height: number }` (settled here, because Task 16's documents row opens plain scans; render the plain ones with `next/image`). The Who We Are `document-dialog.tsx` stays as it is in this plan; its own note already points at the lightbox, and migrating it is a separate change.
- Produces: `ReputationMark({ mark: ReputationMarkData, tone?: 'presentation' | 'page' })`, `ReputationMarkData` (the moved type).
- Produces: `sowToTradeSelections(sow: SOW[]): TradeSelection[]`; `resolveBeforeAfterPairs(detail: PortfolioProjectDetail): { label: string, confidence: number, before: ProjectMediaFile, after: ProjectMediaFile }[]`, extracted from `story-before-after.tsx:39-59` (the one resolver today), sorted by `confidence`, highest first, as the story does; the story re-points to it.
- Produces: `CONTRACTOR_COMPARISON_ROWS: Record<ContractorRowId, { label: string, triPros: string, others: string }>`, `CONTRACTOR_COMPARISON_SLIDE_ROWS` (the two slide orders), `CONTRACTOR_QUESTIONS: { id: string, title: string, shortTitle: string, rowIds: ContractorRowId[] }[]`; `COMPANY_DOCUMENTS: { license, insurance }` (`{ title, subtitle, src, alt }`); `reviews.asOf: string` (ISO date).

- [x] **Step 1: Write the failing tests**

`sow-to-trade-selections.test.ts`:

```ts
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { sowToTradeSelections } from './sow-to-trade-selections'

describe('sowToTradeSelections', () => {
  it('turns each part into a selection of its trade and scopes', () => {
    const sow = [{ trade: { id: 't1', label: 'Roof & Gutters' }, scopes: [{ id: 's1', label: 'Roof replacement' }] }] as never
    assert.deepEqual(sowToTradeSelections(sow), [{ tradeId: 't1', tradeName: 'Roof & Gutters', selectedScopes: [{ id: 's1', label: 'Roof replacement' }], painPoints: [] }])
  })
  it('skips a part with no trade', () => {
    assert.deepEqual(sowToTradeSelections([{ trade: { id: '', label: '' }, scopes: [] }] as never), [])
  })
})
```

`resolve-before-after-pairs.test.ts`:

```ts
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { resolveBeforeAfterPairs } from './resolve-before-after-pairs'

const file = (id: number) => ({ id }) as never

describe('resolveBeforeAfterPairs', () => {
  it('resolves each pair against the project media', () => {
    const detail = { project: { beforeAfterPairsJSON: { pairs: [{ beforeMediaId: 1, afterMediaId: 2, label: 'Front', confidence: 0.9 }] } }, media: { all: [file(1), file(2)] } } as never
    assert.equal(resolveBeforeAfterPairs(detail).length, 1)
  })
  it('leads with the most confident pair', () => {
    const pairs = [{ beforeMediaId: 1, afterMediaId: 2, label: 'Side', confidence: 0.4 }, { beforeMediaId: 3, afterMediaId: 4, label: 'Front', confidence: 0.9 }]
    const detail = { project: { beforeAfterPairsJSON: { pairs } }, media: { all: [file(1), file(2), file(3), file(4)] } } as never
    assert.deepEqual(resolveBeforeAfterPairs(detail).map(p => p.label), ['Front', 'Side'])
  })
  it('drops a pair whose photo is gone', () => {
    const detail = { project: { beforeAfterPairsJSON: { pairs: [{ beforeMediaId: 1, afterMediaId: 9, label: 'Front', confidence: 0.9 }] } }, media: { all: [file(1)] } } as never
    assert.deepEqual(resolveBeforeAfterPairs(detail), [])
  })
  it('is empty with no pairs', () => {
    assert.deepEqual(resolveBeforeAfterPairs({ project: { beforeAfterPairsJSON: null }, media: { all: [] } } as never), [])
  })
})
```

Run: `pnpm tsx --test src/shared/modules/projects/core/lib/*.test.ts`. Expected: FAIL.

- [x] **Step 2: The two edge mappers**

```ts
// sow-to-trade-selections.ts
import type { TradeSelection } from '@/shared/entities/meetings/schemas'
import type { SOW } from '@/shared/modules/proposals/core/types'

/** A proposal's parts as the selections the portfolio matcher reads. */
export function sowToTradeSelections(sow: SOW[]): TradeSelection[] {
  return sow
    .filter(section => section.trade.id)
    .map(section => ({ tradeId: section.trade.id, tradeName: section.trade.label, selectedScopes: section.scopes, painPoints: [] }))
}
```

```ts
// resolve-before-after-pairs.ts
import type { ProjectMediaFile } from '@/shared/db/schema'
import type { PortfolioProjectDetail } from '@/shared/modules/projects/core/types'

export interface ResolvedBeforeAfterPair {
  label: string
  confidence: number
  before: ProjectMediaFile
  after: ProjectMediaFile
}

export function resolveBeforeAfterPairs(detail: PortfolioProjectDetail): ResolvedBeforeAfterPair[] {
  const byId = new Map(detail.media.all.map(file => [file.id, file]))
  return (detail.project.beforeAfterPairsJSON?.pairs ?? [])
    .flatMap((pair) => {
      const before = byId.get(pair.beforeMediaId)
      const after = byId.get(pair.afterMediaId)
      return before && after ? [{ label: pair.label, confidence: pair.confidence, before, after }] : []
    })
    .toSorted((a, b) => b.confidence - a.confidence)
}
```

`story-before-after.tsx` builds its media list from the phase buckets (`before`, `during`, `after`, `uncategorized`, `hero`); check that `media.all` holds the same files before re-pointing it, and if it doesn't, give the resolver the list the story builds.

Run the tests again. Expected: PASS.

- [x] **Step 3: The moves**

Use `git mv` for each moved file, so history follows, then fix the imports. `ReputationMark` gains a tone. `'presentation'` keeps today's classes exactly (the white-on-navy chip). `'page'` uses the mock's `.rev` card: `grid grid-cols-[36px_minmax(0,1fr)] items-center gap-x-3 gap-y-1 rounded-xl border border-border bg-card px-3.5 py-3`, a 36px white logo tile, the rating in `font-sans text-[22px] leading-none`, then stars (P14) for star marks, and the count or "Rating on BBB" line in `text-[13px] text-muted-foreground truncate`. Render the stars as a masked strip filled to `rating / 5`:

```tsx
<span aria-hidden className="relative inline-block h-[15px] w-[84px] bg-[linear-gradient(90deg,#f5a623_var(--fill),color-mix(in_oklab,var(--muted-foreground)_30%,transparent)_var(--fill))] [mask:url('/icons/star-mask.svg')_repeat-x_0_0/16.8px_15px]" style={{ '--fill': `${(mark.rating / 5) * 100}%` } as React.CSSProperties} />
```

Inline the star mask as a data URI constant in the component file instead of a new public asset (copy it from `mock.css` line 642). The `'page'` tone prints "{count} reviews on {platform}". The `'presentation'` tone keeps "{count} reviews".

- [x] **Step 4: The company constants**

`contractor-comparison.ts` holds the fourteen rows from `who-we-are-slides.ts:182-214`. Same wording, same interpolations (`license`, `liabilityCoverage`, `supervision`, `supportStaff`, `companyInfo`, `reviews`). Each row gets an id: `lic, sow, sup, com, team, proof, war, exp, ops, prog, fin, chg, pay, reb`. Export:

```ts
export const CONTRACTOR_COMPARISON_SLIDE_ROWS = {
  comparison: ['lic', 'sow', 'sup', 'com', 'team', 'proof'],
  extras: ['war', 'exp', 'ops', 'prog', 'fin', 'chg', 'pay', 'reb'],
} as const satisfies Record<string, readonly ContractorRowId[]>

export const CONTRACTOR_QUESTIONS = [
  { id: 'protected', title: 'You’re protected', shortTitle: 'Protected', rowIds: ['lic', 'war', 'chg', 'pay'] },
  { id: 'done-right', title: 'It’s done right', shortTitle: 'Done right', rowIds: ['sow', 'sup', 'prog', 'exp', 'proof'] },
  { id: 'in-the-loop', title: 'You’re kept in the loop', shortTitle: 'In the loop', rowIds: ['com', 'team', 'ops'] },
  { id: 'paying', title: 'Paying for it', shortTitle: 'Paying for it', rowIds: ['fin', 'reb'] },
] as const
```

The `supervision` value comes from the slides file's own constant. Move whatever these rows read (`license`, `liabilityCoverage`, `supervision`, `supportStaff`) into the new file, and import them back into the slides file if other slides still use them. In `who-we-are-slides.ts`, build both slides' `rows` with `CONTRACTOR_COMPARISON_SLIDE_ROWS.comparison.map(id => CONTRACTOR_COMPARISON_ROWS[id])` (and `extras`). The slides render exactly as before.

`company-documents.ts`: one constant for the license and insurance scans. Move `DOCS` from `trusted-contractor.tsx` and the slides' document entries (`who-we-are-slides.ts:78-91`, which carry `pages`, `width`, `height`; grep `tpr-coi`) into `COMPANY_DOCUMENTS`, built from `R2_PUBLIC_DOMAINS[R2_BUCKETS.companyDocs]`, keeping the slides' fields so both readers use it.

`company/` also exports one `companyPhone` (`companyInfo.contactInfo.find(i => i.accessor === 'phone')?.value`), the single home for the lookup that `features/proposal-flow/constants/company-phone.ts` and about ten inline copies make today. Re-point `company-phone.ts`'s importers here; the inline copies outside this plan's files stay for their own owners.

`reviews.ts` gains `asOf: '2026-10'` (a calendar month, updated by hand with the figures). Format it as a calendar month ("Oct 2026"), never through `formatBusinessTime`: a date-only ISO string parses as UTC midnight and reads as the previous day in Pacific time, so `'2026-10-01'` would print "Sep 2026".

- [x] **Step 5: Type-check, lint, check the presentation**

Run: `pnpm tsc` and `pnpm lint` on every touched file.
Open the meeting's Who We Are presentation (performance section and both comparison slides) at 1440 and 390 in a Playwright script, and screenshot them. They must look the same as before.
Open a project story gallery (project management) and open the lightbox. It must behave as before.

- [x] **Step 6: Commit**

```bash
git mv <each moved file>   # stages both paths of every move
git add <every new and modified file, listed one by one: the moved files' importers from the greps, story-before-after.tsx, the new lib/test/constants/hooks files, src/shared/constants/company/*.ts you touched>
git commit -m "refactor(shared): lightbox, reputation mark, portfolio matcher and the contractor comparison move to shared homes" -- <every path above, old and new>
```

(No folder pathspecs: `src/shared/modules/projects/core` and `src/shared/constants/company` hold files other work may have staged. `git show --stat HEAD` must list only this task's files.)

---

## Task 10: `ThemeToggleButton` toggles from the resolved theme

Decision P5.

**Files:**
- Modify: `src/shared/components/theme-toggle-button.tsx`

**Interfaces:**
- Produces: `ThemeToggleButton({ className?, animateIn?: boolean })` (default `true`).

- [x] **Step 1: Fix and extend**

```tsx
export function ThemeToggleButton({ className, animateIn = true }: Props) {
  const { resolvedTheme, setTheme } = useTheme()

  return (
    <MotionButton
      variant="outline"
      aria-label="Toggle dark mode"
      initial={animateIn ? { opacity: 0, y: -20 } : false}
      animate={{ opacity: 1, y: 0 }}
      className={className}
      size="icon"
      // With the theme on "system", `theme` is "system", so the toggle reads the resolved one.
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
    >
      <Sun className="dark:hidden not-dark:block" />
      <Moon className="dark:block not-dark:hidden" />
    </MotionButton>
  )
}
```

`Props` gains `animateIn?: boolean`.

- [x] **Step 2: Type-check, lint, commit**

Run: `pnpm tsc` and `pnpm lint src/shared/components/theme-toggle-button.tsx`.

```bash
git add src/shared/components/theme-toggle-button.tsx
git commit -m "fix(theme): the toggle flips the resolved theme, so the first tap works on system" -- src/shared/components/theme-toggle-button.tsx
```

---

## Task 11: `ResponsiveSheet` on the always-mounted primitive

Decisions P33, T4, D17, D21, D34; memory `reference-modal-sheet-body-writes`.

**Files:**
- Modify: `src/shared/components/dialogs/sheets/responsive-sheet.tsx` (rewrite internals; the same props plus `header`)
- Create: `src/shared/components/dialogs/sheets/constants/focusable.ts` (`FOCUSABLE_SELECTOR`; check whether `InlineSheet` or a focus helper already exports one, and reuse it if so)
- Create: `src/shared/hooks/use-idle-ready.ts` (moved out of `sidebar-mobile-sheet.tsx`, which then imports it)
- Modify: `src/shared/components/ui/sidebar-mobile-sheet.tsx` (imports the hook)

**Interfaces:**
- Consumes: `useDragToClose` (`@/shared/hooks/use-drag-to-close`), `useIsBelowLg`.
- Produces: `ResponsiveSheetProps` plus `header?: ReactNode` (T4): rendered above the scroll body, outside it, like `footer` below it; when passed, the built-in title row and close button are not rendered, and the title still labels the dialog (`aria-label={title}` on the sheet). `onOpenAutoFocus` keeps its meaning: it is called with a cancelable `Event` when the sheet opens, before focus moves in.
- Produces: `useIdleReady(): boolean`.

- [x] **Step 1: Move `useIdleReady`**

Cut `useIdleReady` from `sidebar-mobile-sheet.tsx` into `src/shared/hooks/use-idle-ready.ts` (named export, `'use client'`), keeping its Safari comment. Import it back.

- [x] **Step 2: Rewrite the sheet**

```tsx
'use client'

import type { ReactNode } from 'react'
import { XIcon } from 'lucide-react'
import { useCallback, useEffect, useId, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useDragToClose } from '@/shared/hooks/use-drag-to-close'
import { useIdleReady } from '@/shared/hooks/use-idle-ready'
import { useIsBelowLg } from '@/shared/hooks/use-is-below-lg'
import { cn } from '@/shared/lib/utils'

interface ResponsiveSheetProps { /* unchanged */ }

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])'

// A right sheet at lg and up, a bottom sheet below. It stays mounted, and opening it flips `data-state` and `inert`:
// a Radix or vaul modal writes to <body> on every open and close (pointer-events, a scroll lock), and each write
// restyles the whole document on the frame the sheet starts to move. Radix dialogs opened from inside still stack
// above it, because they portal later into <body>.
export function ResponsiveSheet({ open, onOpenChange, title, description, footer, sheetClassName, drawerClassName, bodyClassName, hideTitle, contentId, onOpenAutoFocus, children }: ResponsiveSheetProps) {
  const isBelowLg = useIsBelowLg()
  const isContentReady = useIdleReady() || open
  const sheetRef = useRef<HTMLDivElement>(null)
  const backdropRef = useRef<HTMLDivElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const titleId = useId()
  const descriptionId = useId()
  const state = open ? 'open' : 'closed'

  useLayoutEffect(() => {
    if (open) {
      const active = document.activeElement
      openerRef.current = active instanceof HTMLElement && active !== document.body ? active : null
    }
  }, [open])

  // `inert` blurs focus to <body> the moment the close commits, so focus returns before the state flips.
  const close = useCallback(() => {
    const opener = openerRef.current
    if (sheetRef.current?.contains(document.activeElement) && opener?.isConnected) {
      opener.focus()
    }
    onOpenChange(false)
  }, [onOpenChange])

  useDragToClose({ backdropRef, ignoreSelector: '[data-slot="responsive-sheet-body"]', onOpenChange: next => !next && close(), sheetRef })

  useEffect(() => {
    if (!open) {
      return
    }
    const sheet = sheetRef.current
    const event = new Event('openautofocus', { cancelable: true })
    onOpenAutoFocus?.(event)
    if (sheet && !event.defaultPrevented && document.activeElement?.matches(':focus-visible')) {
      sheet.querySelector<HTMLElement>(FOCUSABLE)?.focus()
    }
    const onKeyDown = (keyEvent: KeyboardEvent) => {
      if (!sheet) {
        return
      }
      const active = document.activeElement
      // Focus in a layer above the sheet (a dialog, a menu) belongs to that layer: Escape and Tab are its own.
      const inLayerAbove = active instanceof HTMLElement && active !== document.body && !sheet.contains(active) && active !== openerRef.current
      if (inLayerAbove) {
        return
      }
      if (keyEvent.key === 'Escape') {
        keyEvent.stopPropagation()
        close()
        return
      }
      if (keyEvent.key === 'Tab') {
        const items = [...sheet.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(el => el.offsetParent !== null)
        const first = items[0]
        const last = items.at(-1)
        if (!first || !last) {
          return
        }
        if (keyEvent.shiftKey && (active === first || !sheet.contains(active))) {
          keyEvent.preventDefault()
          last.focus()
        }
        else if (!keyEvent.shiftKey && (active === last || !sheet.contains(active))) {
          keyEvent.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [open, close, onOpenAutoFocus])

  if (typeof document === 'undefined') {
    return null
  }

  return createPortal(
    <>
      <div
        ref={backdropRef}
        aria-hidden
        data-state={state}
        onClick={close}
        className="fixed inset-0 z-50 touch-none bg-(--scrim) opacity-50 transition-opacity duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none data-[state=closed]:pointer-events-none data-[state=closed]:opacity-0 dark:opacity-60"
      />
      <div
        ref={sheetRef}
        id={contentId}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description === undefined ? undefined : descriptionId}
        data-state={state}
        data-slot="responsive-sheet"
        inert={!open}
        className={cn(
          'fixed z-50 flex flex-col bg-card text-card-foreground shadow-lg',
          // Closed, the sheet sits one travel outside and turns invisible once the slide ends; open, it turns visible at once.
          'invisible [transition:translate_500ms_cubic-bezier(0.32,0.72,0,1),visibility_0s_500ms] data-[state=open]:visible data-[state=open]:[transition:translate_500ms_cubic-bezier(0.32,0.72,0,1),visibility_0s] motion-reduce:transition-none',
          isBelowLg
            ? cn('inset-x-0 bottom-0 max-h-[85dvh] touch-none rounded-t-2xl border-t translate-y-[calc(100%+1rem)] data-[state=open]:translate-y-0', drawerClassName)
            : cn('inset-y-0 right-0 h-full w-3/4 border-l sm:max-w-sm translate-x-[calc(100%+1rem)] data-[state=open]:translate-x-0', sheetClassName),
        )}
      >
        {isBelowLg && <div aria-hidden className="mx-auto mt-2.5 mb-1 h-1.5 w-10 shrink-0 rounded-full bg-border" />}
        <div className={cn('flex flex-col gap-1.5 p-4', !isBelowLg && 'pr-12', hideTitle && 'sr-only')}>
          <h2 id={titleId} className="font-semibold text-foreground">{title}</h2>
          {description !== undefined && <p id={descriptionId} className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {!isBelowLg && (
          <button type="button" onClick={close} className="absolute top-[calc(max(1rem,env(safe-area-inset-top))_-_0.25rem)] right-3 rounded-md p-1 text-muted-foreground transition-colors outline-none hover:bg-hover hover:text-foreground pressed:bg-press focus-visible:ring-[3px] focus-visible:ring-ring/50">
            <XIcon className="size-4" />
            <span className="sr-only">Close</span>
          </button>
        )}
        <div data-slot="responsive-sheet-body" className={cn('min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain scrollbar-gutter-stable px-4', footer === undefined ? 'pb-[max(1rem,env(safe-area-inset-bottom))]' : 'pb-4', bodyClassName)}>
          {isContentReady ? children : null}
        </div>
        {footer !== undefined && <div className="mt-auto flex flex-col gap-2 border-t p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </>,
    document.body,
  )
}
```

Changes to the snippet above (stress test):
- `FOCUSABLE` comes from the new constants file, not a file-level constant in the component.
- **`header` (T4).** When `header` is passed, render it in a `shrink-0` slot between the drag handle and the body, and render neither the title row nor the lg close button; the sheet gets `aria-label={title}` instead of `aria-labelledby`. With no `header`, the current title row and close button stay, so the other users don't change.
- **Mounted already open.** A modal layer mounts its component with `isOpen: true` (`pushModalLayer`, `src/shared/lib/modal-layers.ts:26`), and the visit sheet of plan 3a (`docs/superpowers/plans/2026-10-13-visit-messages-card-and-sheet.md`) is a `ResponsiveSheet` hosted that way. A CSS transition doesn't run from the first style, so the sheet must render one closed frame first: keep a `shown` state that starts `false` and follows `open` after one `requestAnimationFrame`, and drive `data-state`/`inert` from `shown`.
- **Above a Radix modal.** A Radix modal sets `pointer-events: none` on `<body>` and traps focus inside itself. A `ResponsiveSheet` portalled after it is then unclickable and loses focus to the dialog. Give the sheet and its backdrop `pointer-events-auto` explicitly, and stop focus events in the sheet from reaching Radix's trap (Radix's focus scope listens for `focusin` on `document`, so stopping `focusin` at the sheet root keeps it out; check how `InternalFinancialsModal` and the modal-layers host stack today before choosing, and prove the choice in the verify step below). No `ResponsiveSheet` sits above a Radix modal at HEAD; plan 3a's visit sheet will, so this is verified now.

Notes for the implementer:
- The component is `'use client'`, but it renders on the server too. The `typeof document` guard returns `null` there. The sheet is closed on first paint anyway, so a hydration mismatch is impossible only if `open` starts `false`. Every consumer opens on user action. Verify with the meeting panel, which can mount open: if it hydrates open, mount the portal after the first effect with a `mounted` state from `useSyncExternalStore(subscribeNever, () => true, () => false)` (the pattern `navbar-menu.tsx` uses).
- `useDragToClose` runs only when its refs exist. On lg+ a pointer drag must not close the right sheet: pass `onOpenChange` only below lg. If the hook cannot be disabled, gate it with `ignoreSelector: isBelowLg ? … : '*'`.
- Keep the doc comment from the old file about return focus; the opener ref replaces Radix's `onCloseAutoFocus`.

- [x] **Step 3: Type-check and lint**

Run: `pnpm tsc` and `pnpm lint src/shared/components/dialogs/sheets/responsive-sheet.tsx src/shared/hooks/use-idle-ready.ts src/shared/components/ui/sidebar-mobile-sheet.tsx`.

- [x] **Step 4: Verify every user**

Playwright, light and dark:
- The proposal cockpit at 1180 (right sheet) and at 820 and 390 (bottom sheet). A `MutationObserver` on `document.body` attributes and `style`, set before the tap, records **no** mutations through open and close. Measure tap → first transform change with a rAF sampler (memory `reference-measuring-ui-jitter`); expect under 100ms on dev. Escape closes it, and focus returns to the Cockpit button.
- With the cockpit open, open View internal financials (it opens a Radix dialog through `openModal`). Escape closes only the dialog; a second Escape closes the cockpit.
- With the cockpit open, open the More menu. Escape closes only the menu.
- The meeting panel below lg, and the ROI calculator workspace's inputs sheet plus its assumptions and chapter-info sheets: each opens, scrolls its body, closes by its close control, by Escape and (below lg) by a downward drag. (The quick messages manage sheet has no caller at HEAD; check it with a scratchpad harness page only if one is cheap, otherwise note it for plan 3a.)
- Mounted open: a scratchpad harness (or `openModal` from the console on a dev page) mounts a `ResponsiveSheet` with `open` true from the start; it slides in.
- Above a Radix modal: open the customer profile (a Radix dialog), then from inside it a layer hosting a `ResponsiveSheet`; the sheet's buttons take clicks, Tab stays in the sheet, Escape closes only the sheet, and the profile is usable after it closes.
Save screenshots in the scratchpad. Tell the visit-messages plan's owner (plan 3a) what the sheet now does on mount and above Radix.

- [x] **Step 5: Commit**

```bash
git add src/shared/components/dialogs/sheets/responsive-sheet.tsx src/shared/components/dialogs/sheets/constants/focusable.ts src/shared/hooks/use-idle-ready.ts src/shared/components/ui/sidebar-mobile-sheet.tsx
git commit -m "perf(sheets): ResponsiveSheet stays mounted and slides on a translate, with no body writes on open" -- <the same files>
```

---

## Task 12: A `group` action kind, and Copy link ▾ on proposals

Decisions P34, D35.

**Files:**
- Modify: `src/shared/components/entities/entity-actions/types.ts`
- Modify: `src/shared/components/entities/entity-actions/lib/visible-actions.ts`
- Modify: `src/shared/components/entities/entity-actions/ui/entity-action-menu.tsx`
- Modify: `src/shared/components/entities/entity-actions/ui/entity-action-dropdown.tsx`
- Create: `src/shared/components/entities/entity-actions/ui/entity-action-group-item.tsx`, `src/shared/components/entities/entity-actions/ui/toolbar-split-button.tsx` (one component per file)
- Modify: `src/shared/components/entities/entity-actions/ui/dot-actions.tsx` (and every other `!isSelectAction(…) && !isCustomAction(…)` narrowing: `grep -rn "isSelectAction" src/shared/components/entities`)
- Modify: `src/shared/modules/proposals/core/constants/actions.ts`
- Modify: `src/shared/modules/proposals/core/hooks/use-proposal-action-configs.ts`
- Create: `src/shared/components/entities/entity-actions/lib/visible-actions.test.ts`

**Interfaces:**
- Produces: `EntityActionGroupConfig<TEntity> { action: EntityAction, type: 'group', items: EntityActionClickConfig<TEntity>[], isDisabled?: boolean, hidden?: (entity) => boolean }`, plus `isGroupAction(config)`. The first visible item is the split button's main action.
- Produces: `PROPOSAL_ACTIONS.copyLink` (id `copyLink`, label `Copy link`, icon `LinkIcon`, permission `['read','Proposal']`, `separatorBefore: true`). The `shareByEmail` label becomes `Copy email link`; `shareBySms` becomes `Copy text link (SMS)`; neither has `separatorBefore`.

- [x] **Step 1: The failing test**

```ts
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getVisibleActions } from './visible-actions'

const ability = { can: (action: string) => action === 'read' } as never
const item = (id: string, permission: [string, string]) => ({ action: { id, label: id, icon: () => null, permission }, onAction: () => {} })

describe('getVisibleActions with a group', () => {
  it('keeps only the items the viewer may run', () => {
    const group = { action: { id: 'g', label: 'g', icon: () => null }, type: 'group' as const, items: [item('a', ['read', 'Proposal']), item('b', ['delete', 'Proposal'])] }
    const [kept] = getVisibleActions([group as never], ability, {})
    assert.deepEqual((kept as typeof group).items.map(i => i.action.id), ['a'])
  })
  it('drops a group with no item left', () => {
    const group = { action: { id: 'g', label: 'g', icon: () => null }, type: 'group' as const, items: [item('b', ['delete', 'Proposal'])] }
    assert.deepEqual(getVisibleActions([group as never], ability, {}), [])
  })
})
```

Run: `pnpm tsx --test src/shared/components/entities/entity-actions/lib/visible-actions.test.ts`. Expected: FAIL.

- [x] **Step 2: The type and the filter**

In `types.ts`, add the config, the guard, and the union member:

```ts
/** A split action: the first item runs from the button, the chevron opens all of them. A submenu in a dropdown. */
export interface EntityActionGroupConfig<TEntity> {
  action: EntityAction
  type: 'group'
  items: EntityActionClickConfig<TEntity>[]
  isDisabled?: boolean
  /** Leaves the action out for this entity. Runs while rendering, so it reads only its argument. */
  hidden?: (entity: TEntity) => boolean
}

export function isGroupAction<TEntity>(config: EntityActionConfig<TEntity>): config is EntityActionGroupConfig<TEntity> {
  return 'type' in config && config.type === 'group'
}
```

`isClickAction` becomes `!isSelectAction(config) && !isCustomAction(config) && !isGroupAction(config)`. Every place that narrows to a click action by exclusion (`entity-action-menu.tsx:71` in bar mode picks the primary action with `!isSelect && !isCustom`; `dot-actions.tsx:23` does the same) switches to `isClickAction`, or a group would be called as if it had an `onAction`.

In `visible-actions.ts`:

```ts
export function getVisibleActions<TEntity>(configs: EntityActionConfig<TEntity>[], ability: AppAbility, entity: TEntity): EntityActionConfig<TEntity>[] {
  return configs.flatMap((config) => {
    if (!isActionPermitted(config.action, ability) || config.hidden?.(entity)) {
      return []
    }
    if (!isGroupAction(config)) {
      return [config]
    }
    const items = config.items.filter(item => isActionPermitted(item.action, ability) && !item.hidden?.(entity))
    return items.length > 0 ? [{ ...config, items }] : []
  })
}
```

Run the test. Expected: PASS.

- [x] **Step 3: Render it**

In `entity-action-dropdown.tsx`, add a branch before the click fallback:

```tsx
          if (isGroupAction(config)) {
            return (
              <EntityActionGroupItem key={config.action.id} config={config} entity={entity} />
            )
          }
```

with `EntityActionGroupItem` in its own file, `entity-action-group-item.tsx`: a `DropdownMenuSub` whose trigger shows the group's icon and label, and whose `DropdownMenuSubContent` lists `config.items` as `EntityActionClickItem`s (follow `EntityActionSelectItem`'s structure; export `EntityActionClickItem` if it is file-private).

In `entity-action-menu.tsx` toolbar mode: a group with `action.promoted` renders as a split button, `ToolbarSplitButton` in its own file `toolbar-split-button.tsx`. It reads the disabled reason the way the other toolbar buttons do (`getDisabledReason`), and every item copies inside its own click handler (no deferral: iPad Safari drops the clipboard write once the user activation is gone, the reason the first build reverted its dropdown deferral):

```tsx
function ToolbarSplitButton<TEntity>({ config, entity }: { config: EntityActionGroupConfig<TEntity>, entity: TEntity }) {
  const [main] = config.items
  if (!main) {
    return null
  }
  const Icon = config.action.icon
  return (
    <span className="inline-flex" data-toolbar-role="promoted">
      <Button type="button" variant="outline" size="sm" className="rounded-r-none" disabled={config.isDisabled || main.isLoading} onClick={() => main.onAction(entity)}>
        <Icon className="size-3.5" />
        {config.action.label}
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="outline" size="sm" className="rounded-l-none border-l-0 px-2" aria-label={`${config.action.label} options`} disabled={config.isDisabled}>
            <ChevronDownIcon className="size-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {config.items.map((item) => {
            const ItemIcon = item.action.icon
            return (
              <DropdownMenuItem key={item.action.id} disabled={item.isLoading || item.isDisabled} onClick={() => item.onAction(entity)}>
                <ItemIcon className="size-3.5" />
                {item.action.label}
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  )
}
```

The toolbar's `promoted` filter takes groups too: `promoted` is the click actions with `promoted`, and a separate `promotedGroups` is the group actions with `promoted`. Render the groups after the promoted buttons. Groups that aren't promoted fall into `overflow`. Do not change the shared toolbar row's `flex-wrap`: the cockpit passes `className="flex-nowrap"` itself (D35: one row there). The toolbar-mode callers at HEAD are `meeting-row-action-bar.tsx:21`, `meeting-trades-pane.tsx:33` and `project-row-action-bar.tsx:21` (the dashboard card uses `compact`); none of them changes.

- [x] **Step 4: Proposal actions**

In `actions.ts`, add `copyLink` before `shareByEmail` and relabel the two share actions as in Interfaces. In `use-proposal-action-configs.ts`, replace the two share configs with one group:

```ts
    {
      action: PROPOSAL_ACTIONS.copyLink,
      type: 'group',
      items: [
        { action: PROPOSAL_ACTIONS.shareByEmail, onAction: entity => copyToClipboard(buildShareableUrl(entity.id, entity.token, 'email'), 'Proposal link (email)') },
        { action: PROPOSAL_ACTIONS.shareBySms, onAction: entity => copyToClipboard(buildShareableUrl(entity.id, entity.token, 'sms'), 'Proposal link (SMS)') },
      ],
    },
```

`grep -rn "shareByEmail\|shareBySms" src` and update any surface that promoted or hid them by id (the cockpit constants are rewritten in Task 21; others must hide or promote `copyLink` instead).

- [x] **Step 5: Type-check, lint, verify**

Run: `pnpm tsc`, the test, and `pnpm lint` on the touched files.
Playwright, 1440 and 390: open a proposal's ⋯ on the proposals table and the kanban card. "Copy link" opens a submenu with the two items. Screenshot both.

- [x] **Step 6: Commit**

```bash
git add <each touched file under src/shared/components/entities/entity-actions, listed> src/shared/modules/proposals/core/constants/actions.ts src/shared/modules/proposals/core/hooks/use-proposal-action-configs.ts
git commit -m "feat(entity-actions): a grouped action kind, a split button in toolbars and a submenu in dropdowns; proposals group their links" -- <the same files>
```

---

## Task 13: Age is not secret; the envelope card loses its frame

Decisions P30, P38, D26, D37 (EnvelopeCard part).

**Files:**
- Modify: `src/shared/components/contract-status-panel/ui/envelope-card.tsx`
- Modify: `src/shared/components/contract-status-panel/ui/envelope-configuration-section.tsx`
- Modify: `src/shared/services/providers/zoho-sign/lib/documents/registry.ts` (labels)
- Delete: `src/shared/services/providers/zoho-sign/lib/documents/labels.ts`
- Modify: every other `concealAge` reader (`grep -rn "concealAge" src`)

**Interfaces:**
- Produces: `EnvelopeCard({ proposalId, contractStatus, customerName, proposalKind, className })`. It has no frame and no "Signing Envelope" header; the host supplies both.
- Produces: `EnvelopeConfigurationSection({ proposalId, token?, locked, lockReason?, layout?: 'stacked' | 'inline' })`. The age row shows a senior marker when `isSeniorByAge(age)`.

- [x] **Step 1: Remove `concealAge`**

Delete the prop, `ageRevealed`, `isAgeMasked`, `ageInputRef` and the Show button from `envelope-configuration-section.tsx`. Remove the prop from `envelope-card.tsx` and from every caller the grep finds.

- [x] **Step 2: The senior marker and tight rows**

After the age `Input` (same row: wrap the input and the marker in `flex items-center gap-2`):

```tsx
                {isSeniorByAge(parseAge(ageInput)) && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-status-pending-bg px-2 py-1 text-xs font-bold text-status-pending-fg">
                    <UserRoundCheckIcon className="size-3.5" aria-hidden />
                    Senior: senior documents
                  </span>
                )}
```

(`isSeniorByAge` from `@/shared/entities/customers/lib/customer-predicates`; pick the lucide icon closest to the mock's `senior` glyph, and check that it exists with `grep -rn "UserRoundCheckIcon" node_modules/lucide-react/dist/lucide-react.d.ts`.)

The section takes `layout?: 'stacked' | 'inline'` (default `'stacked'`, today's look for other hosts). `'inline'` is the cockpit's: the age sits as a row of the Agreement step's key-value list (label "Age" in the `dt` column, the input and marker in the `dd`), with no stacked "AGE" label and no "Documents" eyebrow, matching the mock's `.ck` agreement step and spec §4.4.

Document rows: `className="flex min-h-9 items-center justify-between gap-3 pointer-coarse:min-h-11"` and the list `divide-y divide-border rounded-md border border-border`. The required tag reads `required` (lower case, `text-xs font-bold text-muted-foreground`). The section loses its own `rounded-lg border bg-muted p-3.5` frame (`space-y-3` only), because it now sits inside the cockpit's Agreement step.

- [x] **Step 3: The envelope card loses its frame**

`envelope-card.tsx`: the root becomes `<div className={cn('space-y-4', className)}>`. The "Signing Envelope" header block goes. The status badge moves next to the actions row (`flex flex-wrap items-center gap-3`). Everything else stays: the states, the impact lines, the confirm dialogs.

- [x] **Step 4: Document labels**

In `registry.ts`: `'Main HI agreement (non-senior)'` → `'Main HI agreement'`; the senior label stays `'Main HI agreement (senior)'`. `grep -rn "documents/labels\|from './labels'" src` must find nothing, then `git rm src/shared/services/providers/zoho-sign/lib/documents/labels.ts`.

- [x] **Step 5: Type-check, lint, commit**

Run: `pnpm tsc` and `pnpm lint` on the touched files.

```bash
git rm src/shared/services/providers/zoho-sign/lib/documents/labels.ts
git add src/shared/components/contract-status-panel/ui/envelope-card.tsx src/shared/components/contract-status-panel/ui/envelope-configuration-section.tsx src/shared/services/providers/zoho-sign/lib/documents/registry.ts src/features/proposal-flow/ui/components/cockpit/cockpit-agreement-card.tsx <every other concealAge caller the grep found>
git commit -m "refactor(contracts): the age shows plainly with a senior marker; the envelope card leaves its frame to its host" -- <the same files, labels.ts included>
```

---

## Task 14: Shell, one scroller, top bar, chapter navigation, no view mode

Decisions P1–P8, D33.

**Files:**
- Modify: `src/features/proposal-flow/ui/components/proposal-flow-shell.tsx`
- Modify: `src/features/proposal-flow/contexts/proposal-document-context.tsx`
- Modify: `src/features/proposal-flow/constants/proposal-steps.ts` (accessors, no roles)
- Modify: `src/features/proposal-flow/types/index.ts` (drop `roles` from `ProposalStep`)
- Modify: `src/features/proposal-flow/ui/components/proposal/index.tsx`
- Modify: `src/features/proposal-flow/ui/components/proposal/top-bar-frame.tsx`, `top-bar.tsx`, `chapter-nav.tsx`
- Modify: `src/features/proposal-flow/ui/components/navbar/navbar-menu.tsx`
- Create: `src/features/proposal-flow/contexts/active-chapter-context.tsx`
- Create: `src/features/proposal-flow/ui/components/proposal/chapter-header.tsx`
- Delete: `hooks/use-view-mode.ts`, `hooks/use-view-mode-toggle.ts`, `ui/components/navbar/agent-view-badge.tsx`, `lib/search-params.ts`, `ui/components/proposal/pdf-fallback-card.tsx` (`scroll-to-chapter.ts` waits for Task 15: `overview-context-card.tsx` still imports it until then)
- Modify: `src/app/(frontend)/proposal-flow/proposal/[proposalId]/page.tsx` (no loader)
- Modify (docs, uncommitted): `docs/codebase-conventions/app-shell.md` (the P3 invariant)

**Interfaces:**
- Consumes: Task 8 `useActiveSection`, Task 10 `ThemeToggleButton`.
- Produces: `ProposalDocumentProvider({ proposal, token, canAct, children })`, and `useProposalDocument(): { proposal, token, canAct }`.
- Produces: `ActiveChapterProvider({ children })`, and `useActiveChapter(): { activeId: string, select: (id: string) => void }` (one tracker for the rail and the tabs).
- Produces: `ChapterHeader({ chapter: ProposalAccessor, title: string, lede?: string, tone?: 'page' | 'media' })` (eyebrow = number + short label, H2 with `id="{chapter}-title"`, lede).
- Produces: `proposalSteps` accessors `overview, contractor, results, scope, funding, next-steps`.

- [x] **Step 1: Delete view mode**

`git rm` the files above. Remove the `loadProposalSearchParams` call and import from `page.tsx`, keeping the robots metadata. In `proposal-document-context.tsx`, the value becomes `{ proposal, token, canAct }` (no `viewMode`, no `isAgent`). Update every reader (`grep -rn "isAgent\|viewMode\|useViewMode" src/features/proposal-flow`).

- [x] **Step 2: Chapters and roles**

In `proposal-steps.ts`, set the accessors as listed and remove `roles` and `generateProposalSteps`. Export `proposalChapterIds = proposalSteps.map(step => step.accessor)`. Remove `roles` from `ProposalStep` in `types/index.ts`.

- [x] **Step 3: One tracker**

`active-chapter-context.tsx`:

```tsx
'use client'

import type { ReactNode } from 'react'
import { createContext, use, useMemo } from 'react'
import { proposalChapterIds } from '@/features/proposal-flow/constants/proposal-steps'
import { useScrollRoot } from '@/features/proposal-flow/contexts/scroll-context'
import { useActiveSection } from '@/shared/hooks/use-active-section'

interface ActiveChapter {
  activeId: string
  select: (id: string) => void
}

const ActiveChapterContext = createContext<ActiveChapter | null>(null)

// One tracker per page: the rail and the tabs used to run one each and disagreed mid-scroll.
export function ActiveChapterProvider({ children }: { children: ReactNode }) {
  const { rootEl } = useScrollRoot()
  const { activeId, select } = useActiveSection(proposalChapterIds, { rootEl })
  const value = useMemo(() => ({ activeId, select }), [activeId, select])
  return <ActiveChapterContext value={value}>{children}</ActiveChapterContext>
}

export function useActiveChapter(): ActiveChapter {
  const value = use(ActiveChapterContext)
  if (!value) {
    throw new Error('useActiveChapter must be used within ActiveChapterProvider')
  }
  return value
}
```

- [x] **Step 4: Shell and page**

`proposal-flow-shell.tsx`: drop `useViewMode` and `data-view-mode`. The root class becomes `relative flex h-full flex-col overflow-hidden bg-background text-foreground` (keep `data-no-gutter-stable` and the CSS variables).

`proposal/index.tsx`. The essentials of the new body:

```tsx
export function Proposal() {
  const params = useParams() as { proposalId: string }
  const searchParams = useSearchParams()
  const proposal = useCurrentProposal()
  const { setRootEl } = useScrollRoot()
  const ability = useAbility()
  const canAct = ability.can('update', 'Proposal')
  // …recordView effect, unchanged except: `if (!token) return` (the server already skips sessions)…

  if (proposal.isLoading) { /* frame + LoadingState, unchanged */ }
  if (!proposal.data) { /* frame + ErrorState, unchanged */ }

  const urlToken = searchParams.get('token') ?? undefined
  return (
    <ProposalDocumentProvider proposal={proposal.data} token={urlToken} canAct={canAct}>
      <ActiveChapterProvider>
        <div className="@container/proposal flex h-full min-h-0 flex-col">
          <ProposalTopBar />
          <div ref={setRootEl} id="proposal-container" className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain scrollbar-gutter-stable">
            {/* The rail sits on the canvas and the chapters on the document plane, as the mock's `.doc` and `.paper`. */}
            <div className="min-h-full bg-background">
              <div className="grid @min-[1100px]/proposal:grid-cols-[220px_minmax(0,1fr)]">
                <div className="hidden @min-[1100px]/proposal:block"><ChapterNav variant="rail" /></div>
                <main className="surface min-w-0">
                  {proposalSteps.map(step => (
                    <section key={step.accessor} id={step.accessor} aria-labelledby={`${step.accessor}-title`} className="relative">
                      <step.Component />
                    </section>
                  ))}
                </main>
              </div>
            </div>
          </div>
          {canAct && <Cockpit />}
        </div>
      </ActiveChapterProvider>
    </ProposalDocumentProvider>
  )
}
```

The cockpit owns its open state (Task 21). Until then, mount the existing `Cockpit` with local state inside `ProposalTopBar`'s button handler, or keep `useState` here; Task 21 moves it. `PdfFallbackCard` goes (P25; the PDF link is in the menu and in Next steps). Check that `scrollbar-gutter-stable` is an existing utility (`grep -n "scrollbar-gutter-stable" "src/app/(frontend)/globals.css"`).

- [x] **Step 5: Top bar, tabs and rail**

`top-bar-frame.tsx` renders row 1 and, below 1100px, the tabs row, outside the scroller:

```tsx
export function ProposalTopBarFrame({ children, tabs }: { children?: ReactNode, tabs?: ReactNode }) {
  const ability = useAbility()
  const backHref = ability.can('access', 'Dashboard') ? ROOTS.dashboard.proposals.root() : '/'
  return (
    <header className="surface relative z-10 shrink-0 border-b border-border">
      <div className="flex h-14 items-center gap-2.5 pr-3 pl-1.5">
        <Link href={backHref} className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-hover" aria-label="Back">
          <ArrowLeftIcon className="size-5" />
        </Link>
        <Logo variant="icon" className="size-[30px] shrink-0" />
        {children}
      </div>
      {tabs && <div className="border-t border-border @min-[1100px]/proposal:hidden">{tabs}</div>}
    </header>
  )
}
```

(A homeowner goes back to the public site's home; `ROOTS.landing` has no root entry, so `'/'` stays.)

`top-bar.tsx`:

```tsx
export function ProposalTopBar() {
  const { proposal, canAct } = useProposalDocument()
  return (
    <ProposalTopBarFrame tabs={<ChapterNav variant="tabs" />}>
      <div className="min-w-0">
        <p className="truncate font-sans text-[15px] leading-tight font-semibold">{proposal.label}</p>
        {/* Outside the Syne line: the customer name is body type, as in the mock's `.bar1 small`. */}
        {canAct && proposal.customer?.name && <p className="truncate text-xs font-semibold text-muted-foreground">{proposal.customer.name}</p>}
      </div>
      <div className="ml-auto flex items-center gap-1.5">
        {canAct && <CockpitButton />}
        <ThemeToggleButton animateIn={false} className="relative size-[34px] pointer-coarse:size-9 pointer-coarse:after:absolute pointer-coarse:after:-inset-1 pointer-coarse:after:content-['']" />
        <ProposalNavbarMenu />
      </div>
    </ProposalTopBarFrame>
  )
}
```

`CockpitButton` arrives with Task 21. Until then, keep the existing button inline with the P4 classes: `h-[34px] gap-1.5 px-2.5 text-[13px]`, icon-only below 600px through `@max-[599px]/proposal:w-9 @max-[599px]/proposal:px-0` on the button and `@max-[599px]/proposal:hidden` on the label, plus the same coarse-pointer `::after` hit area.

`chapter-nav.tsx` reads `useActiveChapter()`. The rail (mock `.rail`): `sticky top-0 self-start py-10 pr-3 pl-6`; each button is `flex w-full items-baseline gap-3 border-l-2 border-border-strong px-3 py-2 text-left text-sm font-bold text-muted-foreground`, active `border-foreground text-foreground`, with the number in `w-4 font-sans text-xs`. The tabs (mock `.tabs`): `flex gap-0.5 overflow-x-auto px-1.5 [scrollbar-width:none]`; each tab is `min-h-11 shrink-0 border-b-2 border-transparent px-[11px] text-sm font-bold text-muted-foreground`, active `border-foreground text-foreground`. Both call `select(step.accessor)` on click and set `aria-current="true"` on the active one. Keep the strip-centring effect (it scrolls only the strip). The tab row sits in a grid, so P8 applies: the frame's tabs wrapper is a block, and the `ol` has `min-w-0`.

`navbar-menu.tsx`: remove the view toggle block and its imports. For a viewer who can't act, add "Call or text your rep" below the PDF item. It is a `PhoneAction` for `proposal.meetingReps[0]?.phone ?? companyPhone` (`companyPhone` from `@/shared/constants/company`, Task 9), rendered as a full-width ghost row with the label "Call or text {first name}" (or "Call or text {company short name}" from `companyInfo`).

- [x] **Step 6: The chapter header**

`chapter-header.tsx` (mock `.ch-head`):

```tsx
interface Props {
  chapter: ProposalAccessor
  title: string
  lede?: string
  tone?: 'page' | 'media'
}

export function ChapterHeader({ chapter, title, lede, tone = 'page' }: Props) {
  const index = proposalSteps.findIndex(step => step.accessor === chapter)
  const step = proposalSteps[index]
  return (
    <header className="grid max-w-[60ch] gap-2.5">
      <p className={cn('flex items-center gap-2.5 text-xs font-bold tracking-[0.16em] uppercase', tone === 'media' ? 'text-(--presentation-accent)' : 'text-muted-foreground')}>
        <span className={cn('font-sans tracking-[0.04em]', tone === 'media' ? 'text-on-media' : 'text-primary')}>{String(index + 1).padStart(2, '0')}</span>
        {step?.shortLabel}
      </p>
      <h2 id={`${chapter}-title`} className="font-sans text-[30px] leading-[1.15] font-medium text-balance @min-[700px]/proposal:text-4xl">{title}</h2>
      {lede && <p className={cn('max-w-[58ch]', tone === 'media' ? 'text-on-media-muted' : 'text-muted-foreground')}>{lede}</p>}
    </header>
  )
}
```

The chapters adopt it in Tasks 15–20. Until then their own headers stay.

- [x] **Step 7: The app-shell invariant (doc, uncommitted)**

In `docs/codebase-conventions/app-shell.md`, add one line under the gutter section: "A shell that sets `data-no-gutter-stable` must make the document unable to scroll (`relative h-full overflow-hidden`), and own exactly one scroller; otherwise an absolutely placed element (an `sr-only` span) escapes it and the body grows a second scrollbar."

- [x] **Step 8: Type-check, lint, verify**

Run: `pnpm tsc` and `pnpm lint src/features/proposal-flow "src/app/(frontend)/proposal-flow"`.
Playwright, at 1440, 1180, 820, 390 and 360, light and dark. Agent session, then signed out with a token link. Check:
- `document.scrollingElement.scrollHeight === innerHeight` (no second scrollbar);
- no layout shift when the ⋮ menu opens (`#proposal-container` `clientWidth` is the same before and after);
- the tabs show below 1100 and the rail at 1100+;
- a tab tap lands with the tab marked, and no other tab marks on the way (sample `aria-current` every rAF during the scroll);
- the theme toggle flips, and survives a reload;
- signed out: no Cockpit button, and the menu shows the call row.
Screenshot each.

- [x] **Step 9: Commit**

```bash
git rm <the deleted files>
git add <each modified and created file of this task, listed> "src/app/(frontend)/proposal-flow/proposal/[proposalId]/page.tsx"
git commit -m "refactor(proposal-flow): one scroller, the tabs in the top bar, one chapter tracker, and no view mode" -- <every path above>
```

(No folder pathspec: `src/features/proposal-flow` holds `form/` and `views/`, which other work touches.)

---

## Task 15: Overview: hero, meeting-reps card, facts and parts

Decisions P9–P12, T5, T6, T7.

**Files:**
- Create: `src/features/proposal-flow/ui/components/proposal/hero.tsx`
- Create: `src/features/proposal-flow/ui/components/proposal/meeting-reps-card.tsx`
- Create: `src/features/proposal-flow/ui/components/proposal/overview-facts.tsx`
- Create: `src/features/proposal-flow/ui/components/proposal/overview-parts.tsx`
- Create: `src/features/proposal-flow/lib/rep-names.ts` (+ `rep-names.test.ts`)
- Modify: `src/shared/entities/users/components/overview-card.tsx` (T7: `Avatar` sizes `xl`/`2xl` and `fallbackClassName`; `ContactActions` `compact`)
- Modify: `src/features/proposal-flow/ui/components/proposal/project-overview.tsx`
- Delete: `proposal/overview-hero.tsx`, `proposal/overview-context-card.tsx`, `lib/scroll-to-chapter.ts` (its last importer goes with `overview-context-card.tsx`)

**Interfaces:**
- Consumes: `proposal.meetingReps`, `proposal.meetingScheduledFor` (Task 5); `useConstructionCatalog`; `UserOverviewCard`; `PhoneAction`, `EmailAction`, `AddressAction`; `formatCustomerAddress`; `companyInfo`, `companyPhone`; `useActiveChapter().select`.
- Produces: `joinFirstNames(reps: { name: string }[]): string` ("Sean", "Sean and Bar"); `repsPhrase(reps: { name: string }[], fallback: string): string` (the joined first names, or the fallback, "our team", when there are none); `repsVerb(reps, singular, plural): string` ("prepares" / "prepare", "has" / "have"; plural only for two reps, since "our team" takes the singular).
- Produces: `UserOverviewCard.Avatar({ size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl', withTooltip?, className?, fallbackClassName? })`; `UserOverviewCard.ContactActions({ include?, className?, compact? })` (default `compact: true`, today's look).

- [x] **Step 1: The name helpers (test first)**

`rep-names.test.ts`:

```ts
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { joinFirstNames, repsPhrase, repsVerb } from './rep-names'

const two = [{ name: 'Sean Phil' }, { name: 'Bar Abudi' }]

describe('rep names', () => {
  it('joins first names with and', () => {
    assert.equal(joinFirstNames(two), 'Sean and Bar')
    assert.equal(joinFirstNames([{ name: 'Sean Phil' }]), 'Sean')
  })
  it('falls back to the team when there are no reps', () => {
    assert.equal(repsPhrase([], 'our team'), 'our team')
    assert.equal(repsPhrase(two, 'our team'), 'Sean and Bar')
  })
  it('agrees the verb with the reps', () => {
    assert.equal(repsVerb([{ name: 'Sean Phil' }], 'prepares', 'prepare'), 'prepares')
    assert.equal(repsVerb(two, 'prepares', 'prepare'), 'prepare')
    assert.equal(repsVerb([], 'prepares', 'prepare'), 'prepares')
  })
})
```

`rep-names.ts`:

```ts
export function joinFirstNames(reps: { name: string }[]): string {
  return reps.map(rep => rep.name.trim().split(/\s+/)[0]).filter(Boolean).join(' and ')
}

/** Copy that names the reps; with none (no meeting, or only the system user) it names the team instead. */
export function repsPhrase(reps: { name: string }[], fallback: string): string {
  return joinFirstNames(reps) || fallback
}

// "Our team" (no reps) takes the singular, like one rep.
export function repsVerb(reps: { name: string }[], singular: string, plural: string): string {
  return reps.length > 1 ? plural : singular
}
```

Initials come from the existing `getInitials` (`src/shared/entities/users/lib/get-initials.ts`) through `UserOverviewCard.Avatar`; there is no second initials helper. (If `src/shared/lib/` already has a `displayFirstName`, build `joinFirstNames` on it: `grep -rn "displayFirstName" src`.)

Run: `pnpm tsx --test src/features/proposal-flow/lib/rep-names.test.ts`. Expected: PASS after writing.

- [x] **Step 2: The reps card** (mock `.rep`, `.rep.duo`, `.face.ini`, `.badge`), composed from `UserOverviewCard` (T7)

Users are entities with an overview card, so each rep is a `UserOverviewCard`. First generalize the card where this surface needs it, in `src/shared/entities/users/components/overview-card.tsx`:
- `UserAvatarSize` gains `xl` (`size-12`, text `text-base`) and `2xl` (`size-14`, text `text-[17px]`).
- `AvatarSlot` gains `fallbackClassName?: string`. When passed, it replaces the per-user colour classes on `AvatarFallback` (`cn('font-medium', AVATAR_FALLBACK_TEXT[size], fallbackClassName ?? cn(color.bg, color.text))`); the initials still come from `getInitials`. The image stays `AvatarImage`, a plain `img`, so no `next.config` host change is needed for headshots.
- `ContactActionsSlot` gains `compact?: boolean` (default `true`, today's look), passed to `PhoneAction` / `EmailAction`.
Every existing caller keeps its look because every new prop defaults to today's behaviour.

`meeting-reps-card.tsx`:

```tsx
'use client'

import type { MeetingRep } from '@/shared/modules/meetings/core/types'
import { AwardIcon } from 'lucide-react'
import { PhoneAction } from '@/shared/components/contact-actions/ui/phone-action'
import { companyInfo, companyPhone } from '@/shared/constants/company'
import { UserOverviewCard } from '@/shared/entities/users/components/overview-card'
import { cn } from '@/shared/lib/utils'

// The mock's face: initials on the primary tint, the same on every rep, not each user's colour.
const REP_FACE_FALLBACK = 'border border-primary/20 bg-row-selected font-sans font-semibold text-primary'

export function MeetingRepsCard({ reps }: { reps: MeetingRep[] }) {
  const duo = reps.length > 1
  return (
    <div className="bg-card grid w-full gap-2 rounded-2xl px-3.5 py-3 text-foreground shadow-lg @min-[700px]/proposal:w-fit @min-[700px]/proposal:min-w-[360px] @min-[700px]/proposal:py-3.5 @min-[700px]/proposal:pr-5 @min-[700px]/proposal:pl-3.5">
      <p className="text-[13px] text-muted-foreground">{reps.length === 0 ? `Your ${companyInfo.shortName} team` : duo ? 'Your team' : 'Your consultant'}</p>
      {reps.length === 0
        ? companyPhone && <PhoneAction phone={companyPhone} className="text-sm font-bold text-muted-foreground" />
        : (
            <div className={cn('grid', duo && '@min-[700px]/proposal:grid-cols-[auto_auto]')}>
              {reps.map((rep, i) => (
                // A rep carries no id to a share link; the email is unique and already on the payload.
                <UserOverviewCard
                  key={rep.email}
                  user={{ id: rep.email, name: rep.name, image: rep.headshotUrl, email: rep.email, phone: rep.phone }}
                  className={cn('flex min-w-0 items-center gap-3.5', i > 0 && 'mt-2.5 border-t border-border pt-2.5 @min-[700px]/proposal:mt-0 @min-[700px]/proposal:ml-5 @min-[700px]/proposal:border-t-0 @min-[700px]/proposal:border-l @min-[700px]/proposal:pt-0 @min-[700px]/proposal:pl-5')}
                >
                  <UserOverviewCard.Avatar size={duo ? 'xl' : '2xl'} className={cn(duo && '@min-[700px]/proposal:size-14')} fallbackClassName={REP_FACE_FALLBACK} />
                  <div className="grid min-w-0 gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <UserOverviewCard.Name className="font-sans text-[17px] leading-tight font-semibold" />
                      <span className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-row-selected px-2 py-1 text-[11px] leading-none font-bold tracking-[0.06em] text-primary">
                        <AwardIcon className="size-3" aria-hidden />
                        Senior rep
                      </span>
                    </div>
                    <UserOverviewCard.ContactActions include={['phone']} compact={false} className="text-sm font-bold" />
                  </div>
                </UserOverviewCard>
              ))}
            </div>
          )}
    </div>
  )
}
```

Check `companyInfo`'s short-name field (`grep -n "name" src/shared/constants/company/*.ts`) and use it; never a literal "Tri Pros". Check that `PhoneAction` non-compact renders the number with its call, text and copy menu (the spec's "phone contact action"). `REP_FACE_FALLBACK` is a class string for one element of this file; if lint or review treats it as a file-level constant, move it to `src/features/proposal-flow/constants/`. The "Senior rep" badge stays static (T6).

- [x] **Step 3: The hero** (mock `.heroB`)

```tsx
'use client'

export function Hero() {
  const { proposal } = useProposalDocument()
  const catalog = useConstructionCatalog()
  const data = proposal.projectJSON.data
  const label = data.label?.trim()
  const first = proposal.customer?.name?.trim().split(/\s+/)[0]
  const plan = `here’s the plan for your ${label ? label.toLowerCase() : 'home'}.`
  const headline = first ? `${first}, ${plan}` : `${plan[0]!.toUpperCase()}${plan.slice(1)}`
  const photo = (proposal.media ?? []).find(m => m.mimeType.startsWith('image/'))
  const tradeCover = catalog.tradesById.get(data.sow[0]?.trade.id ?? '')?.coverImageUrl ?? null
  const parts = data.sow.length

  return (
    <div className="relative grid min-h-[560px] items-end text-on-media @min-[700px]/proposal:min-h-[620px] @min-[1100px]/proposal:min-h-[640px]">
      <div className="absolute inset-0">
        {photo
          ? <OptimizedImage file={photo} alt="" fill sizes="100vw" priority />
          : <Image src={tradeCover ?? FALLBACK_HERO_PHOTO} alt="" fill sizes="100vw" className="object-cover" priority />}
      </div>
      <div aria-hidden className="absolute inset-0 z-1 bg-[linear-gradient(180deg,color-mix(in_oklab,var(--scrim)_25%,transparent)_0%,color-mix(in_oklab,var(--scrim)_10%,transparent)_30%,color-mix(in_oklab,var(--scrim)_78%,transparent)_68%,color-mix(in_oklab,var(--scrim)_92%,transparent)_100%)]" />
      <div className="relative z-2 mx-auto grid w-full max-w-[920px] grid-cols-[minmax(0,1fr)] gap-4 px-[18px] pb-7 @min-[700px]/proposal:px-10 @min-[700px]/proposal:pb-10">
        <div className="grid gap-4">
          <p className="text-xs leading-snug font-bold tracking-[0.16em] text-(--presentation-accent) uppercase">{`Your proposal · ${label || 'Your home'}`}</p>
          <h1 id="overview-title" className="font-sans text-4xl leading-[1.08] font-medium tracking-[-0.01em] text-balance @min-[700px]/proposal:text-5xl @min-[1100px]/proposal:text-[56px]">{headline}</h1>
          <p className="flex flex-wrap gap-x-[18px] gap-y-1.5 text-[15px] text-on-media-muted">
            <span><b className="font-extrabold text-on-media">{parts}</b>{` ${parts === 1 ? 'part' : 'parts'}`}</span>
            {data.timeAllocated && <span><b className="font-extrabold text-on-media">{data.timeAllocated}</b>{' on site'}</span>}
          </p>
        </div>
        <MeetingRepsCard reps={proposal.meetingReps ?? []} />
      </div>
    </div>
  )
}
```

(`tradesById` is the catalog index's `ReadonlyMap<string, Trade>`.) The section's `aria-labelledby` points at `overview-title`, so the H1 carries that id. The hero sits on the photo; its ink is `text-on-media`.

- [x] **Step 4: Facts and parts** (mock `.ov`, `.facts`, `.parts`)

`overview-facts.tsx`: one `bg-card` box, `grid overflow-hidden rounded-xl border border-border @min-[700px]/proposal:grid-cols-2`, with two cells (`grid content-start gap-2 px-5 py-[18px]`, the second `border-t @min-[700px]/proposal:border-t-0 @min-[700px]/proposal:border-l`).
- Cell 1: the label "Prepared for" (`text-[11px] font-bold tracking-[0.14em] uppercase text-muted-foreground`), the name (`font-sans text-xl font-medium`), then `AddressAction` (address from `formatCustomerAddress`; check its `FormattedAddress` shape and use its one-line form), `PhoneAction` and `EmailAction`, each only when present, in `grid gap-0.5 text-[15px] text-muted-foreground`.
- Cell 2: "Your visit", the date (`formatBusinessTime(new Date(meetingScheduledFor), { month: 'short', day: 'numeric', year: 'numeric' })`, `font-sans text-lg`), then "{repsPhrase(reps, 'Our team')} visited and wrote this plan with you.", then an `EmailAction` per rep. With no date, the date line is left out. The labels "Prepared for" / "Your visit" are `p` elements, not headings (`h*` gets `font-sans`, Syne, from the base layer).

`overview-parts.tsx`: the label "What’s in this proposal", then `ol` (`grid gap-2`, two columns at 700px when there are two or more parts). Each row is a button calling `select('scope-part-{n}')`:

```tsx
<button type="button" onClick={() => select(`scope-part-${i + 1}`)} className="grid min-h-14 w-full grid-cols-[34px_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-1 rounded-lg border border-border bg-card px-3.5 py-3 text-left transition-colors hover:bg-row-hover pressed:bg-row-press">
  <span className="font-sans text-sm font-bold text-muted-foreground">{String(i + 1).padStart(2, '0')}</span>
  <span className="min-w-0">
    <b className="block font-extrabold">{section.title || 'Untitled part'}</b>
    <small className="text-[13px] text-muted-foreground">{[section.trade.label, phaseCountLabel].filter(Boolean).join(' · ')}</small>
  </span>
  <ChevronRightIcon className="size-4 text-muted-foreground" aria-hidden />
</button>
```

`phaseCountLabel` = `${n} phases`, from `parseSowSection(section.contentJSON)?.phases.length`. Leave it out when parsing fails. With no parts, the list is replaced by one line, "Scope being finalized." (spec §6). `select` takes any id: the hook's `select` scrolls to `document.getElementById(id)`, and the scope card ids stay `scope-part-{n}`.

`project-overview.tsx` renders `<Hero />` then, inside `mx-auto grid max-w-[920px] grid-cols-[minmax(0,1fr)] gap-7 px-[18px] pt-7 pb-[52px] @min-[700px]/proposal:px-10 @min-[700px]/proposal:pt-10 @min-[700px]/proposal:pb-[72px]`, `<OverviewFacts />` and `<OverviewParts />`.

- [x] **Step 5: Type-check, lint, verify**

Run: `pnpm tsc`, `pnpm lint src/features/proposal-flow`, and the rep-names test.
Playwright, at 390, 820 and 1440, light and dark. Intercept `getFullView` (GET) and rewrite `meetingReps` to 0, 1 and 2 reps, plus a payload with `meetingScheduledFor: null`. Screenshot each, and compare against `mock/shots/r5-team-*.png`. Assert no horizontal page scroll at 360.

- [x] **Step 6: Commit**

```bash
git rm src/features/proposal-flow/ui/components/proposal/overview-hero.tsx src/features/proposal-flow/ui/components/proposal/overview-context-card.tsx src/features/proposal-flow/lib/scroll-to-chapter.ts
git add src/features/proposal-flow/ui/components/proposal/hero.tsx src/features/proposal-flow/ui/components/proposal/meeting-reps-card.tsx src/features/proposal-flow/ui/components/proposal/overview-facts.tsx src/features/proposal-flow/ui/components/proposal/overview-parts.tsx src/features/proposal-flow/ui/components/proposal/project-overview.tsx src/features/proposal-flow/lib/rep-names.ts src/features/proposal-flow/lib/rep-names.test.ts src/shared/entities/users/components/overview-card.tsx
git commit -m "feat(proposal-flow): the overview opens on the homeowner's plan with the meeting reps who wrote it" -- <every path above, deletions included>
```

---

## Task 16: Contractor: review standing and the four questions

Decisions P13–P16, P26.

**Files:**
- Create: `proposal/review-standing.tsx`, `proposal/contractor-questions.tsx`, `proposal/contractor-question-chips.tsx`, `proposal/contractor-question-aside.tsx`, `proposal/contractor-question-group.tsx`, `proposal/company-documents-row.tsx`
- Modify: `proposal/trusted-contractor.tsx`
- Delete: `proposal/comparison-list.tsx`, `lib/get-comparison-rows.ts`, `constants/comparison-slides.ts`

**Interfaces:**
- Consumes: `CONTRACTOR_COMPARISON_ROWS`, `CONTRACTOR_QUESTIONS`, `COMPANY_DOCUMENTS`, `reviews`, `ReputationMark tone="page"`, `RevealGroup`/`RevealItem`, `useActiveSection`, `PhotoLightbox`, `ChapterHeader`.

- [x] **Step 1: Review standing** (mock `.reviews`, `.rev-asof`, `.creds`)

`review-standing.tsx` renders a wrapper `div` holding `ul.grid gap-2.5 @min-[560px]/proposal:grid-cols-3` of `ReputationMark tone="page"` (Google and Yelp as star marks, BBB as a grade mark; build the marks the way `who-we-are-slides.ts` builds them), then `<p className="mt-2 text-xs text-muted-foreground">Ratings as of {Mon YYYY}</p>`. Below the wrapper, the credentials line `flex flex-wrap gap-x-[18px] gap-y-1.5 text-sm text-muted-foreground`, three spans each with an icon in `text-status-success-fg`: "{companyInfo.numProjects}+ projects completed", "{liabilityCoverage} liability insurance per project", "CA license #{license.licenseNumber} · bonded" (import the same values the comparison constant uses).

- [x] **Step 2: The question groups**

`contractor-question-group.tsx` renders one `CONTRACTOR_QUESTIONS` entry. It is a `<section id="contractor-q-{id}" data-active={active}>` with `scroll-mt-[var(--chips-h,0px)] grid gap-2.5`. Inside: an `h3` ("{n}" in `font-sans text-[13px] text-primary`, then the title in `font-sans text-[22px] font-medium`, hidden at 1000px and up because the aside shows it), then a `RevealGroup root={rootRef}` with one `RevealItem` per row:

```tsx
<RevealItem key={id}>
  {/* The dim lives inside the motion node: motion writes the item's opacity inline, which would beat a class on it. */}
  <div className="grid gap-1.5 rounded-xl border border-border bg-card px-[18px] py-4 transition-opacity duration-400 @min-[1000px]/proposal:group-data-[active=false]/question:opacity-30 motion-reduce:opacity-100">
    <p className="text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">{row.label}</p>
    <p className="flex items-baseline gap-2 font-sans text-lg leading-[1.35] font-medium"><CheckIcon className="size-[18px] shrink-0 translate-y-[3px] text-status-success-fg" aria-hidden /><span>{row.triPros}</span></p>
    <p className="flex items-baseline gap-2 text-sm text-muted-foreground"><XIcon className="size-[13px] shrink-0 translate-y-px opacity-70" aria-hidden /><span>{`Typical contractor: ${row.others}`}</span></p>
  </div>
</RevealItem>
```

(The row label is a `p`, not an `h4`: headings take Syne from the base layer, and the mock sets this label in the body font. The section gets `group/question`. `rootRef` = `useMemo(() => ({ current: rootEl }), [rootEl])` from `useScrollRoot()`, per the research note.)

`contractor-questions.tsx` owns one `useActiveSection(questionIds, { rootEl, offset: chipsHeight, ratio: 0.2 })`, where `chipsHeight` is measured from the chips strip with a `ResizeObserver` and written as `--chips-h` on the wrapper. Layout: below 1000px, the chips then the groups (`grid gap-8`). At 1000px and up, `grid-cols-[300px_minmax(0,1fr)] gap-10 items-start`, the aside then the groups (`gap-10 pt-2 pb-[30%]`).

`contractor-question-chips.tsx` (mock `.cmpS-chips`, Bar variant) is `sticky top-0 z-3` with a full-bleed background matching the chapter band (`bg-background`, because Contractor sits on the canvas) and a hairline below: `-mx-[18px] px-[18px] pt-2.5 @min-[700px]/proposal:-mx-10 @min-[700px]/proposal:px-10 @min-[700px]/proposal:pt-3 @min-[1000px]/proposal:hidden`. It holds a no-wrap chip row (`flex gap-1.5 overflow-x-auto pb-2.5 [scrollbar-width:none]`; chips `min-h-10 pointer-coarse:min-h-11 rounded-full border border-border-strong bg-card px-3.5 text-sm font-bold text-muted-foreground`, active `bg-foreground text-background border-foreground`, the number in `font-sans text-xs opacity-80`), then the progress bar: a 3px `bg-border` track bleeding to the edges, with a `motion.i` `scaleX` driven by `useScroll({ container: rootRef, target: questionsRef, offset: ['start start', 'end end'] })` → `useSpring(…, { stiffness: 300, damping: 40, skipInitialAnimation: true })`. Mount it only when `rootEl` exists. Each chip calls `select(\`contractor-q-${id}\`)` and keeps the strip centred on the active chip (same effect as the tabs).

`contractor-question-aside.tsx` (mock `.cmpS-side`): `sticky top-10 grid gap-[22px]`, holding "Question {n} of 4" (`text-[13px] text-muted-foreground`), the active title (`font-sans text-[30px] leading-[1.15] font-medium`, crossfading over 180ms; under reduced motion it just swaps), and an `ol` with a left hairline, one button per question (active `border-l-primary text-foreground`). Clicking calls `select`.

- [x] **Step 3: Documents row**

`company-documents-row.tsx` (mock `.docs-link`) is a full-width button (`flex w-full items-center justify-between gap-2.5 rounded-xl border border-border bg-card px-[18px] py-3.5 text-left`) with "See our license and insurance" (bold) and "CA #{n} · {coverage} general liability per project" (muted). It opens `PhotoLightbox` with the two `COMPANY_DOCUMENTS` scans as plain `LightboxPhoto`s (the union Task 9 settled).

- [x] **Step 4: The chapter**

`trusted-contractor.tsx` becomes:

```tsx
export function TrustedContractor() {
  return (
    <div className="bg-background">
      <div className="mx-auto grid max-w-[920px] grid-cols-[minmax(0,1fr)] gap-7 px-[18px] pt-14 pb-[52px] @min-[700px]/proposal:gap-9 @min-[700px]/proposal:px-10 @min-[700px]/proposal:pt-20 @min-[700px]/proposal:pb-[72px]">
        <ChapterHeader chapter="contractor" title="What you get with Tri Pros" lede="Four questions every homeowner asks a contractor, and how we answer each one." />
        <ReviewStanding />
        <ContractorQuestions />
        <CompanyDocumentsRow />
      </div>
    </div>
  )
}
```

(`max-w-[920px]` for this chapter's inner column comes from the mock's `.ch-in`. Use the same wrapper in every chapter. If the wrapper repeats six times, extract `ChapterInner` into `chapter-inner.tsx`. Decide here and reuse it from Task 17.)

- [x] **Step 5: Type-check, lint, verify**

Run: `pnpm tsc` and `pnpm lint src/features/proposal-flow`.
Playwright, at 390, 820 and 1440, light and dark:
- reviews sit on one line each (each `.rev` height under 80px);
- the chips stick under the tabs row and track the active group as you scroll, with the bar filling;
- at 1440 the aside counts "Question n of 4" and dims the inactive groups;
- with `reducedMotion: 'reduce'` in the context, every row is visible at rest on load;
- the documents row opens the lightbox, Escape closes it, and focus returns.
Compare against `mock/shots/r4-*-rev.png`.

- [x] **Step 6: Commit**

```bash
git rm src/features/proposal-flow/ui/components/proposal/comparison-list.tsx src/features/proposal-flow/lib/get-comparison-rows.ts src/features/proposal-flow/constants/comparison-slides.ts
git add <the six created files and trusted-contractor.tsx, listed>
git commit -m "feat(proposal-flow): the contractor chapter answers four homeowner questions, with live review standing" -- <every path above>
```

---

## Task 17: Results: matched projects, before/after and the gallery

Decisions P17, Q8.

**Files:**
- Create: `proposal/results.tsx` (replaces `related-projects.tsx`), `proposal/before-after-slider.tsx`, `proposal/results-strip.tsx`, `proposal/results-featured.tsx`
- Create: `src/features/proposal-flow/contexts/portfolio-match-context.tsx` (Results and Scope share one match; it calls the shared matches hook Task 9 moved, with `sowToTradeSelections(sow)`)
- Delete: `proposal/related-projects.tsx`, `constants/past-results.ts`
- Modify: `constants/proposal-steps.ts` (`Results` component)

**Interfaces:**
- Consumes: the shared portfolio matches and project-detail hooks Task 9 moved into `src/shared/modules/projects/core/hooks/`, `sowToTradeSelections`, `resolveBeforeAfterPairs`, `PhotoLightbox`.
- Produces: `PortfolioMatchProvider` / `usePortfolioMatch(): { matches: PortfolioMatch[], isPending: boolean, isFallback: boolean, tradeLabel: string | null }` (computed once at the page root).

- [x] **Step 1: One match for the page**

`portfolio-match-context.tsx` calls the shared matches hook with `useMemo(() => sowToTradeSelections(sow), [sow])` (no copy of the meeting's hook; the shared one keeps `SHOWCASE_PROJECTS_STALE_MS`, so projects don't refetch on every mount), then derives `isFallback` (the first match's `kind` is neither `'scope'` nor `'trade'`) and `tradeLabel` (the one trade name when every part shares it, else `null`). Mount `PortfolioMatchProvider` in `proposal/index.tsx` inside the document provider, so Results and Scope read one match.

- [x] **Step 2: The slider** (mock `.ba`)

```tsx
'use client'

export function BeforeAfterSlider({ pair }: { pair: ResolvedBeforeAfterPair }) {
  const [pos, setPos] = useState(50)
  return (
    <div className="relative aspect-[4/5] max-h-[520px] w-full touch-pan-y overflow-hidden rounded-xl select-none" style={{ '--pos': `${pos}%` } as React.CSSProperties}>
      <OptimizedImage file={pair.before} alt="" fill sizes="(max-width: 900px) 100vw, 55vw" />
      <div className="absolute inset-0 [clip-path:inset(0_0_0_var(--pos))]">
        <OptimizedImage file={pair.after} alt="" fill sizes="(max-width: 900px) 100vw, 55vw" />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-(--pos) w-0.5 -translate-x-px bg-on-media shadow-[0_0_0_1px_rgb(0_0_0/0.2)]">
        <span className="absolute top-1/2 left-1/2 grid size-10 -translate-1/2 place-items-center rounded-full bg-on-media text-[#142033] shadow-[0_4px_14px_rgb(0_0_0/0.35)]"><ChevronsLeftRightIcon className="size-[22px]" /></span>
      </div>
      <span className="pointer-events-none absolute top-3 left-3 rounded bg-(--scrim)/65 px-2 py-1.5 text-[11px] leading-none font-extrabold tracking-[0.12em] text-on-media uppercase">Before</span>
      <span className="pointer-events-none absolute top-3 right-3 rounded bg-(--scrim)/65 px-2 py-1.5 text-[11px] leading-none font-extrabold tracking-[0.12em] text-on-media uppercase">After</span>
      <input type="range" min={0} max={100} value={pos} onChange={e => setPos(Number(e.target.value))} aria-label={`Before and after, ${pair.label}`} className="absolute inset-0 m-0 size-full cursor-ew-resize opacity-0" />
    </div>
  )
}
```

(If `bg-(--scrim)/65` does not compile in this Tailwind version, use `bg-[color-mix(in_oklab,var(--scrim)_65%,transparent)]`.)

- [x] **Step 3: The featured project and the strip** (mock `.featB`, `.more-h`, `.strip`, `.rcard`)

`results-featured.tsx` takes the first match and reads its detail through the shared project-detail hook (Task 9), prefetched with the same query options as soon as the match is known. While the detail loads, the featured figure shows a `Skeleton` in the slider's 4/5 box and three caption lines, so nothing jumps when it lands. The pairs come from `resolveBeforeAfterPairs(detail)`. Layout: `figure.grid gap-3.5 @min-[900px]/proposal:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] @min-[900px]/proposal:items-center @min-[900px]/proposal:gap-8`. The slider for the selected pair sits on the left (the hero photo when there are no pairs). The `figcaption` holds:
- the kicker: `text-[11px] font-bold tracking-[0.14em] uppercase text-primary`, "Closest match · {trade}" or "Recent work";
- the title, in `font-sans text-[26px] leading-[1.15] font-medium`;
- the meta "{city} · {duration}": `text-sm font-bold text-muted-foreground`, from `project.city` and `project.projectDuration` (the duration is nullable; leave it out when empty);
- the description (`text-[15px] text-muted-foreground max-w-[44ch]`);
- the actions: one pill per pair (`rounded-full border border-border-strong bg-card px-3 py-2 text-[13px] font-bold`, the selected one `aria-pressed:bg-foreground aria-pressed:text-background`; in this app `pressed:` is the `data-pressed` press feedback, not `aria-pressed`), and a ghost "All {n} photos" button that opens `PhotoLightbox` on `detail.media.all` minus videos, titled with the project name.

`results-strip.tsx`: the header "More {trade} work" (or "More of our work", in the mock's `.more-h` type), plus "Tap a project to see its photos". The strip (each card `snap-start`): `grid auto-cols-[78%] grid-flow-col gap-3 overflow-x-auto snap-x snap-mandatory scroll-px-[18px] -mx-[18px] px-[18px] pb-1 [scrollbar-width:none] @min-[700px]/proposal:mx-0 @min-[700px]/proposal:grid-flow-row @min-[700px]/proposal:grid-cols-2 @min-[700px]/proposal:px-0`. It holds matches 2 and 3, each a button card (16/10 hero photo, a photo-count chip, title, "{city} · {duration}"). A tap fetches that project's detail (`queryClient.fetchQuery`) and opens `PhotoLightbox`. While it loads, the card shows a spinner on its count chip; on failure, "Photos didn’t load" with a retry on the next tap. The photo count is `row.phaseCounts` summed (check the `MediaPhaseCounts` keys).

- [x] **Step 4: The chapter**

`results.tsx` is the same inner wrapper on `surface` (the default band). `ChapterHeader chapter="results"`: the title is "{Trade} work we’ve already finished" (or "Work we’ve already finished" when `tradeLabel` is null or the match is fallback), and the lede is "Matched to the trades in your proposal." (or "A few of our recent projects."). Then `div.grid gap-12` holding `ResultsFeatured` and `ResultsStrip`. While pending: a skeleton pair (`Skeleton` 4/5 box + three lines). With no public project at all: one line linking into the in-app portfolio route (`ROOTS.landing.portfolioProjects()` through `next/link`, no `target`).

Set `Component: Results` for `results` in `proposal-steps.ts`.

- [x] **Step 5: Type-check, lint, verify**

Run: `pnpm tsc` and `pnpm lint src/features/proposal-flow`.
Playwright, at 390 and 1440, light and dark:
- drag the slider and press ArrowRight on it (the `--pos` value moves);
- switch pairs;
- open "All photos": the lightbox swipes, Escape closes it, focus returns;
- tap a strip card;
- intercept `showroomDisplay.getAll` to return projects with no matching scopes, and check the "Recent work" caption.
Compare against `mock/shots/res-*.png` and `r3-*-lb*.png`.

- [x] **Step 6: Commit**

```bash
git rm src/features/proposal-flow/ui/components/proposal/related-projects.tsx src/features/proposal-flow/constants/past-results.ts
git add <the created files, proposal-steps.ts and proposal/index.tsx, listed>
git commit -m "feat(proposal-flow): results match the proposal's trades, lead with a before/after and open each project's photos" -- <every path above>
```

---

## Task 18: Scope: the spec card in the agreed order

Decision P18.

**Files:**
- Modify: `proposal/scope-of-work.tsx`, `proposal/scope-spec-card.tsx`
- Create: `proposal/scope-phase-list.tsx`, `proposal/scope-done-before-chip.tsx`

**Interfaces:**
- Consumes: `parseSowSection` (LAZY), `usePortfolioMatch()`, `useActiveChapter().select`, `ChapterHeader`.

- [x] **Step 1: The card**

`scope-spec-card.tsx` (mock `.spec`). It is an `article#scope-part-{n}` with `overflow-hidden rounded-xl border border-border bg-card`.
- The header: `grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3.5 gap-y-1 border-b border-border px-5 py-[18px]`, holding the number (`font-sans text-[22px] leading-none text-muted-foreground`), the title (`font-sans text-xl font-medium`) and the trade (`text-[13px] font-bold text-muted-foreground`), and the price (`font-sans text-lg`) only when `showPrice && price > 0`.
- The body: `grid gap-[22px] px-5 pt-[18px] pb-5`, in this order:
  1. the description (`text-base text-foreground max-w-[62ch]`);
  2. **Key details**: the label, then a `dl` with a top hairline, each row `grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-3 border-b border-border py-[9px] text-[15px]` (`dt` muted, `dd` bold). At 760px and up the `dl` goes two columns (`@min-[760px]/proposal:grid-cols-2 @min-[760px]/proposal:gap-x-8`);
  3. **How we’ll do it · {n} phases** (`ScopePhaseList`);
  4. **Notes**;
  5. **Not included**;
  6. add-ons stay, last, as today ("Optional add-ons");
  7. the `ScopeDoneBeforeChip`.

  The lists are `grid list-disc gap-1.5 pl-[18px] text-[15px] text-muted-foreground`.
- The label style everywhere: `text-[11px] font-bold tracking-[0.14em] uppercase text-muted-foreground`.

The HTML fallback stays when `parsed` is null.

- [x] **Step 2: Phases open and close in place**

`scope-phase-list.tsx` (mock `.phases`, `.ph-body`): one `ol` with `overflow-hidden rounded-lg border border-border`, and items divided by hairlines. Each item holds a button (`grid min-h-12 w-full grid-cols-[26px_minmax(0,1fr)_auto_18px] items-center gap-2.5 px-3.5 text-left text-[15px] font-bold hover:bg-hover`, `aria-expanded`) and a body that animates its height with the grid-rows trick:

```tsx
<div className={cn('grid transition-[grid-template-rows] duration-[340ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
  <div className="min-h-0 overflow-hidden">
    <ul className={cn('grid gap-1.5 pt-0.5 pr-4 pb-3.5 pl-[50px] text-[15px] text-muted-foreground transition-[opacity,translate] duration-300 motion-reduce:transition-none', open ? 'opacity-100' : '-translate-y-1 opacity-0')}>
      {phase.steps.map((step, j) => <li key={j}>{step}</li>)}
    </ul>
  </div>
</div>
```

Several phases may be open at once; the first starts open. The steps stay in the DOM when closed (`inert` on the closed body, so its content is not tabbable).

- [x] **Step 3: "We’ve done this before"**

`scope-done-before-chip.tsx` shows when the shared match's first project matched this part's trade (`match.kind === 'scope' || 'trade'` and `match.matchedTradeIds.includes(section.trade.id)`). It is a pill (`inline-flex items-center gap-2 justify-self-start rounded-full border border-border bg-band px-3 py-2 text-[13px] font-bold`; the hairline stays: in light mode `bg-band` is only 0.012 lighter than the card, so without it the well vanishes, spec C8) with a check in `text-status-success-fg` and "We’ve done this before: {title}, {city}". Clicking it calls `select('results')`.

- [x] **Step 4: The chapter**

`scope-of-work.tsx` sits on `bg-background` (P40), with the inner wrapper and `ChapterHeader chapter="scope" title="Exactly what we’ll do" lede="{n} part(s), written step by step before any work starts."`. The cards follow, then the homeowner `ProposalMediaGallery` as today. "Scope being finalized." stays for zero parts.

- [x] **Step 5: Type-check, lint, verify**

Run: `pnpm tsc`, `pnpm lint src/features/proposal-flow`, and the parser's existing behaviour. Add `src/features/proposal-flow/lib/parse-sow-section.test.ts` covering both description variants, no "0 steps" phase, and the HTML fallback, using fixtures copied from a real SOW: capture one `getFullView` response from the dev page with a read-only Playwright run (writes intercepted), and paste the sections' `contentJSON` into the test as literals, never a file path into a scratchpad. Run it with `pnpm tsx --test`.
Playwright, at 390 and 1440: check the order of the blocks, the phase toggle, and the chip jumping to Results. Compare against `mock/shots/r4-*-scope.png`.

- [x] **Step 6: Commit**

```bash
git add src/features/proposal-flow/ui/components/proposal/scope-of-work.tsx src/features/proposal-flow/ui/components/proposal/scope-spec-card.tsx src/features/proposal-flow/ui/components/proposal/scope-phase-list.tsx src/features/proposal-flow/ui/components/proposal/scope-done-before-chip.tsx src/features/proposal-flow/lib/parse-sow-section.test.ts
git commit -m "feat(proposal-flow): each part reads details, phases, notes, then what's not included" -- <the same files>
```

---

## Task 19: Funding: the pay card, cash down, and the folded schedule

Decisions P19–P24.

**Files:**
- Create: `src/features/proposal-flow/hooks/use-funding-choice.ts`
- Create: `proposal/pay-card.tsx`, `proposal/cash-down-control.tsx`, `proposal/pay-all-cash-switch.tsx`, `proposal/payment-schedule-fold.tsx`, `proposal/monthly-headline.tsx`
- Modify: `proposal/funding.tsx`, `proposal/finance-option-group.tsx` (mock `.term` look), `ui/components/pricing-breakdown.tsx` (total-mode parts from the breakdown)
- Modify: `src/shared/modules/proposals/core/lib/financials/compute-breakdown.ts` (`totalModeParts`)
- Delete: `proposal/cash-down-slider.tsx`, `proposal/payment-plan-group.tsx`, `constants/payment-modes.ts`, `lib/get-cash-down-bounds.ts`, `lib/get-total-mode-parts.ts`, `constants/funding-lock.ts`

**Interfaces:**
- Consumes: Task 1 rules; `useSetCashInDeal`, `useUpdateProposal`, `useGetFinanceOptions`, `useDebouncedSave`, `getLoanValues`, `isProposalFrozen`, `PROPOSAL_REFUSALS`.
- Produces: `useFundingChoice(): FundingChoice` with
  `{ finalTcp, deposit, stops, canFinance, allCash, cash, financed, setCash(value: number): void, setAllCash(on: boolean): void, options: FinanceOption[], selectedOptionId: number | null, selectOption(id: number): void, monthlyFor(option: FinanceOption): number, lowest: FinanceOption | null, locked: boolean, schedule: PaymentScheduleRow[] }`.
- Produces: `PricingBreakdownModel.totalModeParts: { key, title, incentives }[]` (empty in breakdown mode).

- [x] **Step 1: Total-mode parts move into the breakdown**

In `compute-breakdown.ts`, add `totalModeParts` to the model. In total mode it is every SOW section (`key`, `title || \`Section ${i + 1}\``, its incentives mapped as in `sections`); in breakdown mode it is `[]`. `pricing-breakdown.tsx` reads `breakdown.totalModeParts` instead of `getTotalModeParts`. Extend Task 2's `funding-columns.test.ts` with one total-mode assertion.

- [x] **Step 2: The choice hook**

```ts
'use client'

export function useFundingChoice() {
  const { proposal, token } = useProposalDocument()
  const funding = useMemo(() => toFundingInputs(proposal), [proposal])
  const breakdown = useMemo(() => buildPricingBreakdown({ funding, sow: proposal.projectJSON.data.sow, priceDisplayMode: proposal.priceDisplayMode }), [funding, proposal.projectJSON.data.sow, proposal.priceDisplayMode])
  const { finalTcp, deposit } = breakdown
  const stops = useMemo(() => getCashDownStops(finalTcp, deposit), [finalTcp, deposit])
  const financeable = canFinance(finalTcp, deposit)

  // A share-link read carries no envelope id, so for a homeowner a draft envelope shows up only as the server refusing the write.
  const [refused, setRefused] = useState(false)
  const locked = refused || isProposalFrozen(proposal)

  const storedCash = funding.cashInDeal
  const storedAllCash = !financeable || isAllCash(storedCash, finalTcp)
  const [picked, setPicked] = useState<{ cash: number, allCash: boolean } | null>(null)
  const allCash = locked ? storedAllCash : !financeable || (picked?.allCash ?? storedAllCash)
  // Clamped on render, never in an effect: a price change shows the clamped value at once, and the save below stores
  // it. Rounded to the cent, so an unchanged choice equals the stored value and opening the page writes nothing.
  const cash = roundToCents(allCash ? finalTcp : clampFinancedCashDown(locked ? storedCash : picked?.cash ?? storedCash, finalTcp, deposit))

  const [pickedOptionId, setPickedOptionId] = useState<number | null>(null)
  const selectedOptionId = locked ? proposal.financeOptionId : pickedOptionId ?? proposal.financeOptionId
  const financeOptions = useGetFinanceOptions()
  const saveCash = useSetCashInDeal()
  const updateProposal = useUpdateProposal()

  function onWriteError(error: { message: string }, fallback: string, isNewFailure: boolean) {
    if (error.message === PROPOSAL_REFUSALS.frozen) {
      setRefused(true)
      return
    }
    if (isNewFailure) {
      toast.error(fallback)
    }
  }

  useDebouncedSave(locked ? storedCash : cash, storedCash, (value, failed) => {
    saveCash.mutate({ token, id: proposal.id, cashInDeal: value }, {
      onError: error => onWriteError(error, 'Couldn’t save your cash down. Your choice is kept on this screen.', failed()),
    })
  })

  useDebouncedSave(selectedOptionId, proposal.financeOptionId, (optionId, failed) => {
    if (optionId === null) {
      return
    }
    updateProposal.mutate({ token, id: proposal.id, data: { financeOptionId: optionId } }, {
      onError: (error) => {
        const isNewFailure = failed()
        setPickedOptionId(null)
        onWriteError(error, 'Couldn’t save your loan term.', isNewFailure)
      },
    })
  })

  const financed = Math.max(0, finalTcp - cash)
  const options = financeOptions.data ?? []
  const monthlyFor = (option: FinanceOption) => getLoanValues(financed, option.interestRate, option.termInMonths).monthly
  const lowest = options.reduce<FinanceOption | null>((best, option) => (best === null || monthlyFor(option) < monthlyFor(best) ? option : best), null)

  return {
    finalTcp, deposit, stops, canFinance: financeable, allCash, cash, financed, locked,
    setCash: (value: number) => setPicked({ cash: value, allCash: false }),
    setAllCash: (on: boolean) => setPicked({ cash: on ? finalTcp : deposit, allCash: on }),
    options, selectedOptionId, selectOption: setPickedOptionId, monthlyFor, lowest,
    schedule: computePaymentSchedule(finalTcp, deposit),
  }
}
```

Check `getLoanValues`' return keys (`monthly`, `monthlyFormatted`) in `src/shared/lib/loan-calculations.ts`, and use the numeric one. The debounced cash save sends `cash`, which is always inside the bounds by construction and cent-rounded, so Review Focus 2 holds. An `invalid_cash_down` refusal means the client's price is stale (an agent changed it elsewhere): besides the toast, invalidate the proposal so the next render clamps against the server's price instead of resending the refused value.

The cockpit tiles need the stored choice without a second picker or its saves. Split the stored side out as a pure `deriveStoredFundingChoice(proposal)` in `src/features/proposal-flow/lib/derive-stored-funding-choice.ts` (finalTcp, deposit, allCash, cash, financed, the selected option id, the schedule): this hook calls it for its stored side, and Task 21's tiles call it alone. Opening the page with a stored value already inside the bounds sends nothing (`stored === value`). A stored financed value outside the bounds (an old row) is clamped, and the clamp is saved. Remove the old feature-local copy of the frozen constant.

- [x] **Step 3: The controls** (mock `.pay`, `.sw`, `.monthly`, `.allcash`, `.slider`, `.presets`, `.terms`)

`pay-all-cash-switch.tsx`: the header row `flex items-center justify-between gap-3`. "How you’ll pay" is in `font-sans text-lg font-medium`. The control is a shadcn `Switch` with a visible `Label` "Pay all cash" (`min-h-11` hit area), sized to the mock's 44×26 track (`h-6.5 w-11` with the thumb at `size-5.5`, set through its `className`/thumb class, not by editing the shared `switch.tsx`); it is disabled when `locked || !canFinance`.

`monthly-headline.tsx`: a box `grid gap-1 rounded-lg border border-primary/20 bg-row-selected p-4`. While the finance options load, the figure is a `Skeleton` line; with no options at all (spec §6), the headline is left out and the financed block shows the cash-down control and the fine print only. The label reads "Your monthly payment" (a term is picked) or "Monthly payments from". The figure is `font-sans text-[40px] leading-none tracking-[-0.02em]` with "/ mo" in `text-base font-bold text-muted-foreground`. Under it, "{n} years · {apr}% APR · {financed} financed" (or "with the {n}-year term · {financed} financed") in `text-sm text-muted-foreground`. All cash shows the `bg-band` box (with a `border border-border` hairline, spec C8) instead: "Pay all cash", the price (`font-sans text-[34px]`), and "No loan. You pay {deposit} at signing, then the rest as the work is done, on the schedule below."

`cash-down-control.tsx`: the top row has the label "Cash down" (`htmlFor` the slider) and the amount (`font-sans text-[22px]`). Then the chips: Deposit, then `CASH_DOWN_PRESET_PERCENTS` through `getCashDownPreset`, each `min-h-9 pointer-coarse:min-h-11 rounded-full border border-border-strong bg-card px-3 text-[13px] font-bold`, selected when its value equals `cash` (`aria-pressed`, styled `aria-pressed:bg-row-selected aria-pressed:text-primary aria-pressed:border-primary/45`; not `pressed:`, which is press feedback here), and disabled at `opacity-40`. With a single stop (the deposit alone), the slider is not rendered: the amount and the Deposit chip say all there is. Then the shadcn `Slider` over indices: `min={0} max={stops.length - 1} step={1} value={[nearestStopIndex(cash, stops)]}`, with `onValueChange={([i]) => setCash(stops[i ?? 0]!)}`, `className="h-11"`, and `thumbProps={{ 'aria-labelledby': labelId, 'aria-valuetext': formatAsDollars(cash) }}`. Under it, the ends: "{deposit} deposit" and "{last stop}".

`finance-option-group.tsx` keeps its RadioGroup. Its rows take the mock `.term` look (`min-h-14 grid grid-cols-[20px_minmax(0,1fr)_auto] gap-3 rounded-lg border px-3.5 py-2.5`, checked `bg-row-selected border-primary/40`), with "{n} years" bold, "{months} months · {apr}% APR" in 12px muted, and the monthly in `font-sans text-lg` with "/mo".

`pay-card.tsx` composes them in `bg-card rounded-xl border border-border` > `grid gap-4 p-[18px]`. The order is the switch row; the lock line (`flex gap-2.5 rounded-lg bg-status-info-bg px-3.5 py-3 text-sm font-bold text-status-info-fg` with a lock icon, `FUNDING_LOCKED_NOTE` text) when locked; the "Financing starts at {MIN_FINANCED_AMOUNT}, so this project is paid in cash." line when `!canFinance`; the headline; the cash-down control; the terms; and the fine print "Estimates, subject to lender approval. Financing starts at {formatAsDollars(MIN_FINANCED_AMOUNT)}." (`text-xs text-muted-foreground`). The cash-down control, the terms and the fine print show only when not all cash. Keep `FUNDING_LOCKED_NOTE` as a constant in `src/features/proposal-flow/constants/funding-copy.ts`, with the other Funding copy that repeats.

`payment-schedule-fold.tsx` (mock `.sch.fold`, inside the mock's `.box` frame) spans the full width (`col-span-full`) as a card: `overflow-hidden rounded-xl border border-border bg-card`.
- The summary row: `grid grid-cols-[20px_minmax(0,1fr)] gap-x-3 gap-y-1 px-5 py-[18px] @min-[700px]/proposal:grid-cols-[20px_minmax(0,1fr)_auto] @min-[700px]/proposal:items-center`. It holds a scale icon in `text-primary`; "Payment schedule" (`font-sans text-lg`) over `PAYMENT_SCHEDULE_LAW_NOTE` (`text-sm text-muted-foreground max-w-[62ch]`); and an outline button "See the {n} payments" / "Hide the {n} payments", whose chevron rotates, with `aria-expanded` and `aria-controls`. The button is placed `col-start-2 justify-self-start` on phones and `@min-[700px]/proposal:col-start-3 @min-[700px]/proposal:row-span-2` from 700px (`mock.css:816-817`), so it never falls into the 20px icon column.
- The body opens with the grid-rows trick over 400ms. Inside, `grid gap-3.5 border-t border-border px-5 pt-[18px] pb-5`:
  - a proportion bar: `flex h-3.5 gap-0.5 overflow-hidden rounded-full bg-border`, one `i` per row with `flex: amount`, coloured `color-mix(in oklab, var(--primary) {100 − i×15}%, var(--card))`;
  - the ledger `ol`: each row `grid grid-cols-[14px_minmax(0,1fr)_auto] items-baseline gap-3 border-b border-border py-3 text-[15px]`, with the swatch, the label plus "{percent}%" (13px bold muted) and the due line ("Due when you sign", "Due at this stage of the work", "Due when the work is complete"; 13px muted, block), and the amount in `font-sans text-lg tabular-nums`;
  - a total row with a top `border-foreground` rule.
- The `n` in the button counts every row, deposit included, as the mock does ("See the 5 payments").

- [x] **Step 4: The chapter**

`funding.tsx` stays on `surface`, with the inner wrapper. `ChapterHeader chapter="funding" title="Your investment"`; the lede is "Every part priced, every saving shown. Choose how you’d like to pay." in breakdown mode, and "Your price, with every saving shown. Choose how you’d like to pay." in total mode. Then `div.grid gap-5 @min-[1000px]/proposal:grid-cols-2 @min-[1000px]/proposal:items-start @min-[1000px]/proposal:gap-6`, holding `PricingBreakdown` (restyled to the mock `.bd-*`: the part rows' padding `px-[18px] py-3.5`, the total row's price in `font-sans text-[28px]`, the whole-project block on `color-mix(in oklab, var(--status-success-bg) 55%, var(--card))`), `PayCard` and `PaymentScheduleFold`.

- [x] **Step 5: Type-check, lint, tests, verify**

Run: `pnpm tsc`, `pnpm lint src/features/proposal-flow src/shared/modules/proposals`, and every test from Tasks 1–2.
Playwright, at 390 and 1180, light and dark, with writes intercepted and their bodies recorded:
- drag the slider across three stops: exactly one `setCashInDeal` request after 600ms, and its value is a stop;
- each % chip;
- All cash on (one request with the price) and off (one request with the deposit);
- arrow keys on the slider step one stop;
- a total-mode proposal;
- a frozen proposal (intercept `getFullView` with `contractEnvelopeId` set): the lock line shows, the controls are disabled, and no request is sent;
- a `proposal_frozen` refusal (intercept the mutation with an error body of that message) locks the card with no toast;
- the schedule opens, and its rows sum to the price.
Compare against `mock/shots/look2-lp-fund.png` (direction B), plus the r4 funding frames if present.

- [x] **Step 6: Commit**

```bash
git rm src/features/proposal-flow/ui/components/proposal/cash-down-slider.tsx src/features/proposal-flow/ui/components/proposal/payment-plan-group.tsx src/features/proposal-flow/constants/payment-modes.ts src/features/proposal-flow/lib/get-cash-down-bounds.ts src/features/proposal-flow/lib/get-total-mode-parts.ts src/features/proposal-flow/constants/funding-lock.ts
git add <the created files (hook, five components, derive-stored-funding-choice.ts, constants/funding-copy.ts), funding.tsx, finance-option-group.tsx, pricing-breakdown.tsx, listed> src/shared/modules/proposals/core/lib/financials/compute-breakdown.ts src/shared/modules/proposals/core/lib/funding-columns.test.ts
git commit -m "feat(proposal-flow): pay all cash or finance from the deposit up, with the contract's payment schedule one tap away" -- <every path above>
```

---

## Task 20: Next steps

Decision P25.

**Files:**
- Create: `proposal/next-steps-timeline.tsx`, `proposal/next-steps-action.tsx`, `src/features/proposal-flow/lib/derive-next-steps.ts` (+ `derive-next-steps.test.ts`)
- Modify: `proposal/next-steps.tsx`

**Interfaces:**
- Consumes: `useContractStatus`, `trpc.proposalsRouter.delivery.requestToMoveForward`, `useCreditCooldown`, `CustomerAgeForm`, `repsPhrase` / `repsVerb` (Task 15), `companyInfo` / `companyPhone`, `getProposalPdfUrl`.
- Produces: `deriveNextSteps(input: { requested: boolean, requestStatus: ZohoRequestStatus | null, signed: boolean }): { states: ('done' | 'current' | 'upcoming')[], action: 'request' | 'requested' | 'sign' | 'kickoff' }` (the request-status type the contract status already uses; find its name with `grep -rn "inprogress" src/shared/services/providers/zoho-sign`).
- Every sentence that names reps goes through `repsPhrase(reps, 'our team')` / `repsVerb`: step 2 ("Sean prepares your agreement.", "Sean and Bar prepare your agreement.", "Our team prepares your agreement.", capitalized at the sentence start, the verb from `repsVerb(reps, 'prepares', 'prepare')`), the request box, the "requested" line ("has" / "have"), and the footer ("Questions? Call {owner rep first name} at {phone}", or "Questions? Call {companyInfo short name} at {companyPhone}").

- [x] **Step 1: The state rule (test first)**

```ts
// derive-next-steps.test.ts
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { deriveNextSteps } from './derive-next-steps'

describe('deriveNextSteps', () => {
  it('opens on telling us you are ready', () => {
    assert.deepEqual(deriveNextSteps({ requested: false, requestStatus: null, signed: false }), { states: ['done', 'current', 'upcoming', 'upcoming'], action: 'request' })
  })
  it('marks the request done once sent', () => {
    assert.deepEqual(deriveNextSteps({ requested: true, requestStatus: null, signed: false }).action, 'requested')
  })
  it('waits on the signature once the envelope is out', () => {
    assert.deepEqual(deriveNextSteps({ requested: false, requestStatus: 'inprogress', signed: false }), { states: ['done', 'done', 'current', 'upcoming'], action: 'sign' })
  })
  it('moves to kickoff once signed', () => {
    assert.deepEqual(deriveNextSteps({ requested: false, requestStatus: 'completed', signed: true }), { states: ['done', 'done', 'done', 'current'], action: 'kickoff' })
  })
  it('goes back to telling us you are ready when the envelope is declined, recalled or expired', () => {
    for (const requestStatus of ['declined', 'recalled', 'expired'] as const) {
      assert.equal(deriveNextSteps({ requested: false, requestStatus, signed: false }).action, 'request')
    }
  })
})
```

(Use the real status values of `ZohoRequestStatus`; if any of the three is spelled differently there, follow the type.)

```ts
// derive-next-steps.ts
type StepState = 'done' | 'current' | 'upcoming'

export function deriveNextSteps({ requested, requestStatus, signed }: { requested: boolean, requestStatus: ZohoRequestStatus | null, signed: boolean }): { states: StepState[], action: 'request' | 'requested' | 'sign' | 'kickoff' } {
  if (signed) {
    return { states: ['done', 'done', 'done', 'current'], action: 'kickoff' }
  }
  if (requestStatus === 'inprogress') {
    return { states: ['done', 'done', 'current', 'upcoming'], action: 'sign' }
  }
  if (requested) {
    return { states: ['done', 'done', 'upcoming', 'upcoming'], action: 'requested' }
  }
  return { states: ['done', 'current', 'upcoming', 'upcoming'], action: 'request' }
}
```

Run the test: PASS.

- [x] **Step 2: The chapter** (mock `.nextB`, `.steps`, `.act`, `.done-msg`, `.after-links`)

`next-steps.tsx` is the `relative text-on-media` band. It holds a background photo (the second homeowner image, else the first, else the fallback hero photo) under a `bg-(--scrim)/82` layer (`z-1`), and the inner wrapper (`relative z-2`) with `ChapterHeader chapter="next-steps" tone="media" title="Here’s what happens next" lede="Four steps from this page to your start date."`. Then:
- `next-steps-timeline.tsx`: an `ol` with four steps (copy from P25; step 2 reads "{reps} prepare(s) your agreement." with the verb agreeing). Below 800px it is a vertical rail with dots (`size-[34px] rounded-full border-2 border-current`; done `bg-(--presentation-accent) text-[oklch(0.17_0.04_262)]` with a check; current `border-(--presentation-accent) text-(--presentation-accent)`; upcoming `opacity-60`). At 800px and up it is four columns with a horizontal connector, as `.steps` in `mock.css`.
- `next-steps-action.tsx` is one of:
  - **request**: the box `grid gap-3.5 rounded-xl border border-on-media/16 bg-on-media/8 p-5 @min-[700px]/proposal:grid-cols-[minmax(0,1fr)_auto] @min-[700px]/proposal:items-center`, with "Ready to move forward?" (`font-sans text-xl font-medium`), "Let {reps} know, and we’ll prepare the paperwork.", and a large button "I’m ready to move forward" (`bg-(--presentation-accent) text-[oklch(0.17_0.04_262)]`, `h-12 px-[22px] text-base`) that runs `requestToMoveForward` with the cooldown, as `HomeownerContractView` does;
  - **requested**: the message box (`flex gap-3 rounded-lg bg-(--presentation-accent)/18 p-4`) with a party icon: "Request sent. {reps} {has/have} been notified and will prepare your agreement. You’ll get an email when it’s ready to sign.";
  - **sign**: the mail icon and "Your signature is needed. Check your email for the signing link from Zoho Sign. Once signed, our team begins scheduling.";
  - **kickoff**: "Signed. We’ll call you to schedule your start date."

  `requested` comes from the mutation's `isSuccess`. With no customer age, `CustomerAgeForm` renders above the action, as today (copy its props from `homeowner-contract-view.tsx`).
- The footer `flex flex-wrap gap-x-6 gap-y-2.5 text-sm opacity-90`: "Questions? Call {owner rep first name} at {formatPhone(phone)}" (the company name and line with no reps), and "View the PDF version" (an underlined link, opening the PDF URL in a new tab, which is a deliberate exit to a file).

`ContractStatusPanel` and `HomeownerContractView` keep serving other callers. Check with `grep -rn "ContractStatusPanel\|HomeownerContractView" src`, and if this page was the only caller, delete both in Task 22.

- [x] **Step 3: Type-check, lint, verify**

Run: `pnpm tsc`, `pnpm lint src/features/proposal-flow`, and the test.
Playwright, at 390 and 1440, light and dark: the default state, and the "I’m ready" tap (intercepted, success). Intercept `getContractStatus` for `inprogress` and `completed`. Check the navy band's contrast by eye in dark mode (P40).

- [x] **Step 4: Commit**

```bash
git add src/features/proposal-flow/ui/components/proposal/next-steps.tsx src/features/proposal-flow/ui/components/proposal/next-steps-timeline.tsx src/features/proposal-flow/ui/components/proposal/next-steps-action.tsx src/features/proposal-flow/lib/derive-next-steps.ts src/features/proposal-flow/lib/derive-next-steps.test.ts
git commit -m "feat(proposal-flow): next steps walk the homeowner from this page to their start date" -- <the same files>
```

---

## Task 21: The cockpit as numbered steps

Decisions P27–P31, P33, T3, T4.

**Files:**
- Modify: `cockpit/cockpit.tsx` (owns its open state; hosts; steps)
- Create: `cockpit/cockpit-button.tsx`, `cockpit/cockpit-open-context.tsx`, `cockpit/cockpit-header.tsx`, `cockpit/cockpit-step.tsx`, `cockpit/share-step.tsx`, `cockpit/choice-step.tsx`, `cockpit/funding-choice-tiles.tsx`, `cockpit/agreement-step.tsx`, `cockpit/customer-row.tsx`, `cockpit/meeting-row.tsx`, `cockpit/create-meeting-layer.tsx`, `constants/cockpit-copy.ts`
- Modify: `cockpit/send-composer.tsx` (rewrite)
- Modify: `constants/cockpit-actions.ts`
- Modify: `src/shared/modules/proposals/core/components/overview-card.tsx` (`sentAt` field; delete `Footer`)
- Modify: `src/shared/entities/customers/components/overview-card.tsx` (delete `Notes`; drop the `fields` prop on `Insights` if no other caller)
- Delete: `cockpit/cockpit-proposal-card.tsx`, `cockpit/cockpit-agreement-card.tsx`, `cockpit/cockpit-customer-card.tsx`, `cockpit/cockpit-meeting-card.tsx`, `src/shared/modules/customers/core/constants/presentable-insight-fields.ts`

**Interfaces:**
- Consumes: `ResponsiveSheet` (Task 11); the `group` action kind (Task 12); `EnvelopeCard` and `EnvelopeConfigurationSection` (Task 13); `deriveStoredFundingChoice` (Task 19); the send router input and its refusal reasons (Task 6); `canSendProposal`, `isProposalFrozen`; `useIdleReady` (Task 11).
- Produces: `CockpitOpenProvider` / `useCockpitOpen(): { open: boolean, setOpen(open: boolean): void }`, so the button in the top bar and the sheet share state without re-rendering the document.
- Produces: `ProposalFieldConfig` gains `{ field: 'sentAt' }`.

- [x] **Step 1: Open state lives with the cockpit**

`cockpit-open-context.tsx` is a tiny context with `useState` (provider at the `Proposal` root, inside `canAct`). `CockpitButton` reads it and renders the P4 button (`PanelRightIcon`, label "Cockpit", `aria-expanded`, `aria-controls="proposal-cockpit"`). `Cockpit` reads it and passes `open`/`setOpen` to `ResponsiveSheet` with `contentId="proposal-cockpit"`, `title="Cockpit"`, `header={<CockpitHeader />}` (T4: the header and its actions stay put above the scroll body, and the sheet's own title row and close button are not rendered), `sheetClassName="sm:max-w-[440px]"`, `drawerClassName="max-h-[88dvh]"`, and `bodyClassName="scrollbar-none px-3.5 pt-3.5"`. The sheet keeps its base `bg-card` (the dialog rung, T4), so the steps' nested `bg-card` climbs a rung in both schemes; `bg-popover` is not a surface to the depth rules (`globals.css:647-665`), and steps inside it fell back to rung 1. Opening re-renders only the cockpit and the button, never the document. Prefetch the customer profile on idle with `useIdleReady()` (Task 11): once it turns true, `queryClient.prefetchQuery(trpc.customerPipelinesRouter.getCustomerProfile.queryOptions({ customerId }))`, the exact options `customer-row.tsx` and `meeting-row.tsx` read, so the prefetch and the read share one key.

- [x] **Step 2: Header** (mock `.ck-h`, `.ck-acts`)

`cockpit-header.tsx` is the sheet's `header` slot. It uses a `ProposalOverviewCard` root (with the cockpit's proposal data plus `viewCount` from `useQuery(trpc.proposalsRouter.views.getProposalViews.queryOptions({ proposalId }))`). It shows the title "Cockpit" as an `h2` (`font-sans text-lg font-medium`), a status row (`ProposalOverviewCard.Fields fields={[{ field: 'status', variant: 'badge' }, { field: 'value' }, proposal.sentAt ? { field: 'sentAt' } : { field: 'createdAt', format: 'date-only' }, { field: 'viewCount' }]}`), and its own close button (`aria-label="Close"`, calling `setOpen(false)`; the sheet returns focus to the opener). Below it is `ProposalOverviewCard.Actions mode="toolbar" roles={COCKPIT_HEADER_TOOLBAR} hide={COCKPIT_HEADER_HIDDEN} className="flex-nowrap"`, which renders Edit proposal plus More ▾ on one row (D35; the shared toolbar keeps `flex-wrap` for other hosts, Task 12).

Add the `sentAt` field to `ProposalOverviewCard` (a `SentAt` part: "Sent {date}", `formatBusinessTime` with month and day). Check the shape `getProposalViews` returns and use its count.

`constants/cockpit-actions.ts`:

```ts
// The header carries Edit and More; the share step carries the link group beside Send.
export const COCKPIT_HEADER_TOOLBAR = { promotedIds: ['edit'] } as const
export const COCKPIT_HEADER_HIDDEN = ['view', 'delete', 'copyLink'] as const
export const COCKPIT_SHARE_TOOLBAR = { promotedIds: ['copyLink'] } as const
export const COCKPIT_SHARE_ONLY = ['copyLink'] as const
export const COCKPIT_MEETING_HIDDEN = ['delete'] as const
```

(The share step shows only `copyLink`. Filter with a `show` list, or hide every other id; if `ProposalOverviewCard.Actions` lacks a `show` prop, add one beside `hide`.)

- [x] **Step 3: The step frame and the four sections** (mock `.step`, `.step-h`, `.step-b`, `.ref`)

`cockpit-step.tsx`:

```tsx
export function CockpitStep({ number, title, status, children }: { number: number, title: string, status?: ReactNode, children: ReactNode }) {
  return (
    <section className="bg-card rounded-xl border border-border" aria-labelledby={`cockpit-step-${number}`}>
      <header className="flex items-center gap-2.5 border-b border-border px-3.5 py-3">
        <span aria-hidden className="grid size-[22px] shrink-0 place-items-center rounded-full bg-foreground font-sans text-[11px] font-semibold text-background">{number}</span>
        <h3 id={`cockpit-step-${number}`} className="font-sans text-sm font-semibold">{title}</h3>
        {status && <small className="ml-auto text-xs font-bold text-muted-foreground">{status}</small>}
      </header>
      <div className="grid gap-3 px-3.5 pt-3 pb-3.5">{children}</div>
    </section>
  )
}
```

`share-step.tsx` is step 1 "Share", with the status "Not sent yet" or "Sent {date} · {n} views". The body is the `SendComposer`, unless `!canSendProposal(proposal)`, which shows one line by reason: frozen (`isProposalFrozen`) → "The proposal is in its agreement, so it can’t be sent again."; otherwise the status → "This proposal is {approved | declined}, so it can’t be sent again." Copy link stays available in both.

`send-composer.tsx` (rewrite):

```tsx
export function SendComposer() {
  const { proposal } = useProposalDocument()
  const first = proposal.customer?.name?.trim().split(/\s+/)[0] ?? 'the homeowner'
  const email = proposal.customer?.email ?? null
  const [note, setNote] = useState(() => `Thanks for having us over, ${first}. Here’s the proposal we walked through.`)
  const [confirming, setConfirming] = useState(false)
  const send = useSendProposal()
  const isResend = proposal.status === 'sent'
  const hasNote = note.trim().length > 0

  function submit() {
    send.mutate({ proposalId: proposal.id, message: note.trim() || undefined }, {
      onSuccess: () => {
        toast.success(isResend ? 'Proposal resent' : 'Proposal sent')
        setConfirming(false)
      },
      // The service's refusals arrive as reasons (Task 6), so the toast can say which.
      onError: error => toast.error(SEND_REFUSAL_COPY[error.message] ?? 'Couldn’t send the proposal'),
    })
  }

  if (confirming) {
    return (
      <div role="alert" className="grid gap-2.5 rounded-lg bg-status-pending-bg p-3 text-sm font-bold text-status-pending-fg">
        {`This emails ${email} ${hasNote ? 'with your note' : 'without a note'}.`}
        <div className="flex gap-2">
          <Button onClick={submit} disabled={send.isPending}>{isResend ? 'Resend now' : 'Send now'}</Button>
          <Button variant="ghost" onClick={() => setConfirming(false)}>Cancel</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="grid gap-2">
      <Label htmlFor="cockpit-note" className="text-[13px] font-bold text-muted-foreground">{`Note for ${first}`}</Label>
      <Textarea id="cockpit-note" value={note} onChange={e => setNote(e.target.value)} rows={3} className="min-h-[76px]" />
      <div className="flex flex-wrap items-center gap-1">
        <Button onClick={() => setConfirming(true)} disabled={!email}>
          <MailIcon className="size-4" />
          {isResend ? 'Resend' : `Send to ${first}`}
        </Button>
        <ProposalOverviewCard.Actions mode="toolbar" roles={COCKPIT_SHARE_TOOLBAR} show={COCKPIT_SHARE_ONLY} />
      </div>
      <p className="text-xs text-muted-foreground">{email ? `Sends to ${email}` : 'Add the customer’s email to send.'}</p>
    </div>
  )
}
```

`SEND_REFUSAL_COPY` lives in `src/features/proposal-flow/constants/cockpit-copy.ts`, keyed by `PROPOSAL_REFUSALS.notSendable` ("This proposal can’t be sent in its current state.") and `PROPOSAL_REFUSALS.customerEmailMissing` ("Add the customer’s email to send."). The share toolbar passes `className="flex-nowrap"`.

The note survives other cockpit actions because the cockpit stays mounted (Task 11). `ProposalOverviewCard.Actions` needs the card root, so the share step sits inside the same `ProposalOverviewCard` root as the header. Wrap the header and step 1 in one root, or wrap the whole cockpit body in it. Pick the latter: one root, data from the document. The `ActionButtonWithImpact` "notifies" line from D38 is the fine print plus the confirm step here. If the owner wants the impact chip, swap the fine print for `ActionButtonWithImpact` with `impact="notifies"`.

`choice-step.tsx` is step 2 "{First name}’s choice" with the status "Updates live". The body is `FundingChoiceTiles`: two columns of tiles (`grid grid-cols-2 gap-1.5`; each tile `grid min-w-0 gap-1 rounded-lg border border-border bg-card px-3 py-2.5`, a nested `bg-card` that climbs one more rung inside the step; the label `p` in `text-[10px] font-bold tracking-[0.12em] uppercase text-muted-foreground`; the value `font-sans text-[17px] truncate`; the first tile highlighted with `bg-row-selected border-primary/30 text-primary`), filled from `deriveStoredFundingChoice(proposal)` (Task 19) as P29 lists: the stored values, not a second picker. "Updates live" holds because the homeowner's debounced writes invalidate the proposal for their own session only; for the agent's session give this step's proposal read a `refetchInterval` of 15 s while the cockpit is open (and none while closed), so the tiles follow a homeowner choosing on their own device. (A stress-test default, not a ruling: if the owner prefers no polling, the status reads "From the last refresh" instead.)

`agreement-step.tsx` is step 3 "Agreement", with the status "Initial sale" / "Additional work" (or the envelope status badge's label once an envelope exists). The body:
- a `dl` (`grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 gap-y-1.5 text-sm`, `dt` muted, `dd` bold) with "Signers": "Tri Pros, then {customer}" or "{customer}";
- `EnvelopeConfigurationSection layout="inline"` (Task 13: the age as a row of this `dl`, with the senior marker; then the document switches);
- `EnvelopeCard` (Task 13, frameless), with the timeline (`AgreementTimeline` + `deriveTimelineState`) above it only once an envelope exists.

`customer-row.tsx` (mock `.ref`): `CustomerOverviewCard` root with `profile.customer`. It is `flex items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 py-3`, holding the name (`font-sans text-[15px] font-semibold`) and "{city} · {formatPhone(phone)}" (13px muted, truncate), then `PhoneAction compact` and an icon button for View profile (run `CustomerActionsHost`'s `view` config through `CustomerOverviewCard.Actions mode="toolbar" roles={{ promotedIds: ['view'] }} hide={['edit','delete','scheduleMeeting']}`, or the host's action directly). Check `PhoneAction`'s `compact` rendering first, and size the icon buttons 40px (44px on coarse pointers).

`meeting-row.tsx`: `MeetingOverviewCard` root with the profile's meeting. It shows "In-home visit" and `MeetingOverviewCard.Fields fields={[{ field: 'scheduledDate', format: 'date-only' }, { field: 'type' }, { field: 'outcome', variant: 'badge' }]}` on one muted line, then `MeetingOverviewCard.Actions mode="compact" hide={COCKPIT_MEETING_HIDDEN}`. With no outcome, the line says "outcome not set". If the Fields renderer can't produce that, render the text when `meetingOutcome` is null.

The customer host's `onScheduleMeeting` opens a small wrapper, `cockpit/create-meeting-layer.tsx`, through `openModal({ accessor: 'CreateMeeting', Component: CreateMeetingLayer, props: { customerId, customerName } })`. The wrapper reads `useModalLayer()` and renders `CreateMeetingModal` with `isOpen`/`onClose` from the layer. `CreateMeetingModal` itself is not changed: `customer-pipeline-view.tsx` and `omni-search-dialog.tsx` render it directly, outside any layer, where `useModalLayer()` would throw. Remove the local `scheduling` state.

`cockpit.tsx` body order: the header, step 1, step 2, step 3, the customer row, the meeting row. While the profile loads, the two rows show `Skeleton` rows (`h-16 rounded-xl`). Unreachable, one line replaces them.

- [x] **Step 4: Remove what the cockpit no longer uses**

Delete the four `cockpit-*-card.tsx` files, `ProposalOverviewCard.Footer`, `CustomerOverviewCard.Notes`, and `presentable-insight-fields.ts`. `grep -rn "Insights fields=\|fields={PRESENTABLE" src`: if nothing else passes `fields`, drop the prop from `Insights` and `CustomerProfileKeyInsights` (P31), keeping `timeInHome`/`yearBuilt` only if the profile rail shows them.

- [x] **Step 5: Type-check, lint, verify**

Run: `pnpm tsc` and `pnpm lint src/features/proposal-flow src/shared/modules/proposals/core/components src/shared/entities/customers/components`.
Playwright, at 1180, 820 and 390, light and dark, agent session, writes intercepted:
- open via the button: no body mutations;
- the steps are in order, compared against `mock/shots/r4-*-ck.png`;
- the note is prefilled; editing it and opening More keeps the text;
- Send asks for confirmation with the right line; clearing the note gives "without a note"; the intercepted `sendProposalEmail` input is `{ proposalId, message }`;
- Copy link copies; its chevron shows email and text;
- the age input shows the senior marker at 65;
- the switches are tight on desktop and 44px with `hasTouch`;
- Escape closes the cockpit, and focus returns to the Cockpit button;
- Internal Financials opens above the cockpit and closes back to it.

- [x] **Step 6: Commit**

```bash
git rm src/features/proposal-flow/ui/components/cockpit/cockpit-proposal-card.tsx src/features/proposal-flow/ui/components/cockpit/cockpit-agreement-card.tsx src/features/proposal-flow/ui/components/cockpit/cockpit-customer-card.tsx src/features/proposal-flow/ui/components/cockpit/cockpit-meeting-card.tsx src/shared/modules/customers/core/constants/presentable-insight-fields.ts
git add <the created cockpit files and constants/cockpit-copy.ts, listed> src/features/proposal-flow/ui/components/cockpit/cockpit.tsx src/features/proposal-flow/ui/components/cockpit/send-composer.tsx src/features/proposal-flow/constants/cockpit-actions.ts src/features/proposal-flow/ui/components/proposal/index.tsx src/features/proposal-flow/ui/components/proposal/top-bar.tsx src/shared/modules/proposals/core/components/overview-card.tsx src/shared/entities/customers/components/overview-card.tsx src/shared/entities/customers/components/profile/customer-profile-key-insights.tsx
git commit -m "feat(proposal-flow): the cockpit walks share, the homeowner's choice and the agreement, on an always-mounted sheet" -- <every path above>
```

---

## Task 22: Cleanup, docs and the whole-page pass

**Files:**
- Delete: whatever is now orphaned. Run `pnpm knip` if the repo has it (`grep -n knip package.json`); otherwise grep each of these for importers before deleting: `constants/company-phone.ts` (Task 9 re-pointed its importers to the company constant), `constants/proposal-hero.ts` (if the hero moved the fallback elsewhere), `proposal-view-badge.tsx`, `hooks/use-current-proposal.ts` (it stays if `index.tsx` still uses it), `ContractStatusPanel` / `HomeownerContractView` (only if this page was their only caller)
- Modify (docs, uncommitted): `src/features/proposal-flow/DOCS.md` (the stale lines the retro listed: 28-39, 55, 99; check each against the code now), `src/shared/modules/projects/core/DOCS.md:137` (the pair shape), `CONTEXT.md` (the Cockpit and Payment schedule definitions per spec §9; People terms already written), `docs/ubiquitous-language.md` (:167 View Mode is gone; :163/:166 the entity action kinds gain `group`; :263 Closer per spec T5), `.claude/agents/knowledge/convention-auditor-ledger.md` (lines 48, 65, 340 if still stale; it carries another session's uncommitted edits, so touch only those lines)
- Modify (docs, uncommitted; spec T3 and the collisions found at the stress test): `docs/plans/2026-09-20-multi-proposal-meeting-flow-epic.md` (C45 and H16: the note is an activity, not `proposals.sent_message`; C50: the send input is built by this plan; row A and Q27 point at T3), spec A `docs/superpowers/specs/2026-09-22-proposal-foundations-design.md` (A5 drops `sent_message` and the send verb), `docs/plans/2026-10-01-sales-lifecycle-rules-map.md` (slice 1 "send only from draft or sent" and I11 are delivered by `canSendProposal`), `docs/plans/2026-10-14-prod-stress-audit.md` (:86, the agent phone leak on the proposal read is closed by T1), `docs/codebase-conventions/service-architecture.md:42` (stale: meetings and customers already live under `modules/`; verbs live on the `business` child). Each of these files is shared with other sessions: edit only the named lines.

- Delete (spec C7, ruled): `docs/superpowers/specs/2026-10-01-proposal-page-design.md` and `docs/superpowers/plans/2026-10-01-proposal-page-redesign.md`. Both carry uncommitted 2026-10-15 edits (the D25–D38 amendments and the "built and superseded" banner), which every live decision in the new spec restates; `git rm -f` them only after checking `git diff` on each holds nothing newer than that, and leave the deletion uncommitted with the other docs for the owner.

- [x] **Step 1: Orphans**

For each candidate: `grep -rn "<basename without extension>" src`. Delete with `git rm` only those with no importers.

- [x] **Step 2: Docs**

Fix `src/shared/modules/projects/core/DOCS.md:137` to read: "`beforeAfterPairsJSON` is `{ pairs: { beforeMediaId: number, afterMediaId: number, label: string, confidence: number }[] }`, ids referencing `project_media_files`." Update the two `CONTEXT.md` definitions (Cockpit: "numbered steps: Share, the homeowner's choice, Agreement, then reference rows for the customer and the meeting"; Payment schedule: "the fixed standard template for now (`STANDARD_PAYMENT_SCHEDULE`); per-proposal edits arrive with contract fields"). Do not commit docs; list them for the owner in the hand-off.

- [x] **Step 3: Whole-page pass**

Run: `pnpm tsc`; `pnpm lint`; every `*.test.ts` added in this plan (list them from this plan's Files blocks and run `pnpm tsx --test <files>`; every one is pure, none needs a server condition).
Playwright: the full verification table in spec §7, at every listed viewport and scheme, writes intercepted. Measure the page height at 1440 and 390 and report it next to the old baseline (9,932px and 16,055px). Check for no horizontal scroll at 360. Collect console errors (expect none). Save screenshots under `.superpowers/sdd/2026-10-16-proposal-page-rework/shots/` and compare each chapter side by side with `mock/shots/`. Report spec C8 (ladder versus mock lightness) with a side-by-side pair in both schemes.

- [x] **Step 4: Commit the code cleanup**

```bash
git rm <the orphaned files>
git commit -m "chore(proposal-flow): remove what the rework left unused" -- <the same files>
```

- [x] **Step 5: Hand-off**

Report to the owner:
- the commits;
- the uncommitted docs (`CONTEXT.md`, both DOCS.md files, `app-shell.md`, `ubiquitous-language.md`, the auditor ledger, the epic, spec A, the lifecycle map, the stress-audit ledger, `service-architecture.md`, this plan, the spec);
- the backfill script to run (dry run first, then `--apply` on dev, prod on their call): it clears the old $1,000 deposits and un-stamps all-cash rows;
- the note for the visit-messages owner (plan 3a): what `ResponsiveSheet` now does when it mounts open and above a Radix modal;
- the C8 comparison screenshots;
- the open follow-ups (spec §11).
