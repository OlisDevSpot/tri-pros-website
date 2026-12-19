# Proposals — Business Rules

A **Proposal** is a quoted scope-of-work delivered to a customer for review and optional e-signature. Customer (1) → Meeting (many) → Proposal (many). Approval is a precondition for Project creation (a project can't exist without a contract), but is not itself the trigger — see `#conversion-trigger`.

This directory holds: schemas (`schemas/`), types (`types.ts`), enum constants and action configs (`constants/`), computed-value helpers (`lib/`), the server spec (`server-spec.ts`), CRUD handlers + lifecycle hooks + business DAL (`dal/server/` — hooks live in the `createCrudDal` config factory at `dal/server/crud.ts`, never on the spec), action-config hooks (`hooks/`), and reusable components (`components/`). The server spec at `server-spec.ts` is consumed by `src/trpc/routers/proposals.router/`.

## Lifecycle

```
   draft  ──►  sent  ──►  approved  ──►  (project created — separate agent action)
                │
                ├── contractSentAt        (Zoho envelope out)
                ├── contractViewedAt      (Zoho webhook: viewed)
                ├── contractSignedAt      (Zoho webhook: completed → auto-approves)
                └── contractDeclinedAt    (Zoho webhook: declined — status unchanged)

   declined                (terminal and frozen, read-only for the homeowner; agent recovers manually if relevant)
```

`status` has four values: `draft | sent | approved | declined`. Contract events are separate timestamp columns (not status values) — set by Zoho Sign webhooks independent of status.

Status transitions are convention-enforced in handlers; no DB CHECK constraint guards illegal transitions. The DB enforces one critical invariant: **at most one approved `initial-sale` proposal per meeting** (unique index — see `#one-approved-initial-sale-per-meeting`).

## Rules

### kind-derived-from-meeting-project

`proposal.kind` is `'initial-sale'` if the meeting has no project at insert time, `'additional-work'` if it does. Server-derived from `meeting.projectId` — never accepted as client input.

**Why**: kind is an aggregate of project linkage; agents can't pick it independently of the meeting's project state without drift.
**Reference impl**: `lib/derive-proposal-kind.ts`, applied in `dal/server/crud.ts:hooks.create.before` (config factory)
**Enforced by**: `create.before` always overwrites `kind`, so a client-sent value never survives an insert. The insert schema carries `kind` as **optional** (not omitted) so Zod does not strip the hook's value.

### kind-frozen-after-insert

Once set at insert, `kind` is never re-derived. If the meeting later acquires a `projectId` (because an initial-sale on the same meeting was approved and minted a project), existing proposals keep their original `kind`.

**Why**: every project is anchored by the proposal that minted it (one `initial-sale`) plus N `additional-work` proposals; re-deriving would silently reclassify history.
**Reference impl**: `lib/derive-proposal-kind.ts`. The update schema is `insertProposalSchema.partial()` and does **not** exclude `kind` — no caller sends it, but nothing strips it either (field gating on the update path is owned by permissions epic #285).
**Enforced by**: convention (no update handler touches `kind`)

### share-token-generated-at-insert

Every proposal gets a unique share token at insert: `tpr-{16 random hex}`. Stored on `proposals.token`. Tokens are permanent — never rotated, never expired.

**Why**: a customer needs to view their proposal without logging in; the token IS the authorization for that read. Permanence means the URL emailed once stays valid.
**Reference impl**: `dal/server/crud.ts:hooks.create.before` (generation); `server-spec.ts` (`shareable.tokenColumn` — the one spec-level field here)
**Enforced by**: `create.before` always generates the token. The insert schema carries `token` as **optional** (not omitted), and the update schema does not exclude it (same note as `#kind-frozen-after-insert`; #285). The column has no unique constraint — uniqueness rests on the 64 random bits.

### sow-snapshot-from-meeting-on-create

When creating a proposal, if the meeting has `flowStateJSON.tradeSelections` and the input has no existing SOW, the create handler snapshots trade selections into `projectJSON.data.sow`. After creation, the SOW is independent of the meeting's trade selections.

**Why**: the agent's meeting-time scope picks should flow into the proposal as a starting point — but the proposal is the contract; once authored, it can't be retroactively re-driven by the meeting state.
**Reference impl**: `dal/server/crud.ts:hooks.create.before` (reads meeting via `meetingCrud.getById`, snapshots tradeSelections)
**Enforced by**: convention

### shareable-via-token

A proposal can be read and partly updated by an unauthenticated client via `?token=<shareToken>`. A session wins: staff who open a share link act as staff. Without a session the token must name a proposal, and the request then holds only that proposal's share-link rules (`proposalBearerRules`: the columns the page shows, and writes to the finance option, the cash in deal and its own view). A wrong token and a missing proposal both answer UNAUTHORIZED.

**Why**: customer e-signature flow + finance-option selection both require unauthenticated read/update. The share link is an actor with its own rules, so the DAL scopes it like any other actor.
**Reference impl**: `server-spec.ts:shareable`, `domains/permissions/rules/bearer.ts`, `dal/server/lib/contexts.ts:bearerContext`
**Enforced by**: `shareableMiddleware` → `bearerContext`; the compiled rules in every proposal read and write

The share-link read also carries the **meeting reps** (`name, nickname, email, phone, headshotUrl` of the meeting's owner and co-owner, never helpers or the system user) and the meeting's `scheduledFor`, passed through explicitly in `toHomeownerProposalView` (`toShareableMeetingReps`) as a deliberate exception to the read rule; the customer's internal `hasSentProposal` flag is dropped there (`toShareableCustomer`). The agent's view of the customer phone is gated in the `business.getFullView` procedure (`gateCustomerPhone`), not in the DAL read, which stays raw for contracts, the PDF and the send verb.

**Homeowner-open push ("Proposal Viewed")**: every open through the share link records a `proposal_views` row and pushes to the proposal's **meeting participants — all of them — plus the info@ system user, always**. A proposal has no owner: it is reached through its meeting, and the people responsible for it are whoever is on that meeting (`#visibility-via-meeting-participation`); `ownerId` is the author and never a recipient (2026-09-10 ruling). No meeting ⇒ the view is still recorded and info@ alone is pushed. Recipients are resolved by the dispatcher, not the notification service. The homeowner's "Request Agreement" signal (`#proposal-lock-ladder`) uses the same recipient rule.
**Reference impl**: `views/service.ts:record` → `sendViewNotificationJob` → `notification.service.ts:notifyProposalViewed`

### pdf-export-token-gated

`GET /api/proposals/[proposalId]/pdf?token=` renders the full proposal PDF on demand via `pdfService.generateProposalPdf` (pdfmake). Auth is `shareRouteContext`, the route-handler twin of the share procedure: a session wins and acts as staff; without one, the token must name a proposal and the request holds only that proposal's share-link rules (see [shareable-via-token](#shareable-via-token)). A wrong token and a missing proposal both answer one 404. A share-link request is limited per link (`SHARE_LINK_LIMITS.document`, 429). The document is ALWAYS the homeowner view: pricing respects `priceDisplayMode`, the final price is derived via `computeFinalTcp`, and the generator never reads `sow[].financials.costLines`. There is no agent variant.

**Why**: anyone with the share token can fetch it — the document must be homeowner-distributable by construction.
**Reference impl**: `src/shared/lib/pdf/proposal-doc-definition.ts` + `src/app/api/proposals/[proposalId]/pdf/route.ts`
**Enforced by**: the doc-definition never accesses `financials.costLines`; the route resolves `shareRouteContext` and reads the proposal through the compiled share-link rules before rendering

### visibility-via-meeting-participation

Non-omni agents see a proposal only if they participate in the proposal's meeting (any role). Super-admins (`manage all`) see every proposal.

**Why**: the meeting is where the customer relationship is owned; proposals inherit visibility from there. `ownerId` is the author, not the gate.
**Reference impl**: `domains/permissions/rules/agent.ts` (`$participatesViaMeeting` via `meetingId`)
**Enforced by**: `permit(ctx, 'read', proposalServerSpec)` in every proposal read

### one-approved-initial-sale-per-meeting

DB unique index `proposals_one_approved_initial_sale_per_meeting_idx` enforces: at most one row per `meetingId` where `kind = 'initial-sale' AND status = 'approved'`. Many draft/sent initial-sales coexist freely.

**Why**: by induction from `#kind-derived-from-meeting-project`, all initial-sales for a project live on the project's birthing meeting (the earliest meeting linked to it). Per-meeting uniqueness transitively enforces "at most one approved initial-sale per project" — the real business invariant.
**Reference impl**: `src/shared/db/schema/proposals.ts` (index)
**Enforced by**: Postgres (duplicate insert fails)

### conversion-trigger

**Corrected 2026-08-05 (Task E3) — verified against current code; the previous text here was stale.** `status` transitioning to `approved` does **not** by itself create a Project, and there is no `proposals.router/business.router.ts` (that file doesn't exist — proposals has no `business.router.ts`).

What the code actually does:

- **Auto-approval is real.** `contractService.applyContractEvent` (`src/shared/services/contracts.service.ts`) is invoked from the Zoho Sign webhook path. When the event is `completed` (`shouldAutoApproveOnContractEvent`, `lib/contract-events.ts`) it sets `proposal.status = 'approved'` + stamps `approvedAt` via `proposalCrud.update` — see `#completed-auto-approves`.
- **`applyContractEvent` inserts no project.** After the status write, its only other side effect is: if the proposal `kind === 'additional-work'`, it calls `deriveOutcomeOnAdditionalWorkApproved` (`src/shared/entities/meetings/dal/server/mutations.ts`), which flips the meeting's outcome to `additional_work` — **not** `converted_to_project` — and only when the current outcome is still overwritable. For `initial-sale` proposals (the kind that would actually mint a project), `applyContractEvent` does nothing further at all.
- **Project creation is a separate, agent-driven mutation**: `businessRouter.create` in `src/trpc/routers/projects.router/business.router.ts`. It requires only that the target meeting has **at least one proposal** (any status — approval is not checked in code, though in practice the agent invokes it after a contract is signed). It inserts the `projects` row, then — in the same handler, step 5 — calls `meetingCrud.update` to set `{ projectId, meetingOutcome: 'converted_to_project' }` on the meeting. This is the only place `converted_to_project` is set from a *creation* flow.
- **A second manual path exists**: `customerPipelinesRouter.assignToProject` (`src/trpc/routers/customer-pipelines.router.ts`) lets an agent link a meeting to an *already-existing* project, and sets the same `{ projectId, meetingOutcome: 'converted_to_project' }` pair.
- **The outcome is also directly selectable**, not merely "disabled but visible": `getOutcomeDisabledChecker` (`src/shared/domains/pipelines/lib/get-disabled-outcomes.ts`) only disables `converted_to_project` in the closing-step dropdown while the meeting has **no** approved proposal (`hasApprovedProposal`) — once one exists, the option is enabled, and selecting it calls the plain `useOutcomeChange` → `updateOutcome` path (`src/shared/entities/meetings/hooks/use-outcome-change.tsx`), which writes the enum directly and does **not** create a project. So the enum value and the actual project record can diverge if an agent picks it from the dropdown instead of creating/linking a project. (`additional_work` is the only meeting outcome that is genuinely "derived, never selectable" per that same checker.)

**Why**: a project still represents a signed contract in intent — approval is a precondition an agent is expected to honor before minting one — but the codebase does not enforce that as an atomic transaction. Project creation was deliberately kept as an explicit, reviewable agent action (it also extracts SOW scope IDs and needs the agent's confirmation of title/description), not an automatic webhook side effect.
**Reference impl**: `src/shared/services/contracts.service.ts:applyContractEvent` (approval, no project insert); `src/trpc/routers/projects.router/business.router.ts:businessRouter.create` (actual project creation + `converted_to_project` write); `src/trpc/routers/customer-pipelines.router.ts:assignToProject` (link-existing-project path); `src/shared/domains/pipelines/lib/get-disabled-outcomes.ts` (dropdown enablement); `src/shared/entities/meetings/hooks/use-outcome-change.tsx` (manual-select write path)
**Enforced by**: convention only — no DB trigger or transaction ties `proposals.status = 'approved'` to a `projects` insert or to `meetings.meeting_outcome`

### jsonb-merge-on-update

**Retired (Wave 1, epic #256); the mechanism itself deleted entirely (Wave 2).**
`projectJSON` is a whole-document column: every writer reconstructs and submits the full
blob, so updates REPLACE the column (plain CRUD path). It is the only one left — as of the
Wave-3 write-seam flip `formMetaJSON` and `fundingJSON` are FROZEN: nullable and omitted
from `insertProposalSchema`, so Zod strips them on every create/update. As of `a9f5539b` (W3 Task 8) **both blobs have ZERO writers** — `setCashInDeal` writes the
`cash_in_deal_cents` column; the only remaining raw writer is `scripts/backfill-wave3-scalars.ts`
(`--dry-run` only since the 2026-08-24/25 prod cutover). New rows leave both blobs NULL; both are
named `*Deprecated` and are dropped on the W4 push. The rule below
still governs `projectJSON`.
They were previously registered in `spec.update.jsonbMergeColumns`, which shallow-merged
top-level keys and silently prevented field-clearing — deregistered in Wave 1 because no
caller ever sent a partial. As of Wave 2, `spec.update.jsonbMergeColumns` no longer exists
at all (deleted along with `createCrudDal`'s merge branch and the `mergeFunnelEnrichment`
reference impl) — `update` unconditionally plain-replaces every column now, so there is
nothing to re-register into. Do not hand-write a `||` merge against these columns either:
Postgres `||` is still shallow and would resurrect deleted keys the same way the deleted
mechanism did. See `docs/codebase-conventions/jsonb-columns.md#never-shallow-merge-nested`.
Global incentives moved out of `fundingJSON` into `proposal_incentives` in Wave 2 (see
`#final-tcp-derived`); the remaining `fundingJSON`/`formMetaJSON` scalars became columns in
Wave 3 (`starting_tcp_cents`, `deposit_amount_cents`, `cash_in_deal_cents`,
`misc_price_cents`, `price_display_mode`, `envelope_document_ids`); `projectJSON`
decomposes in Wave 4
(see docs/superpowers/specs/2026-07-09-jsonb-decomposition-program-design.md §2 verdicts + §3 wave structure).

### final-tcp-derived

**Formula** (business ruling 2026-07-09, spec Addendum A — section incentives reduce the price):

    finalTcp = max(0, startingTcp − Σ global incentives where type='discount' − Σ ALL section incentives)

Canonical implementation: `computeFinalTcp({ funding, sow })` in `lib/financials/compute-price-side.ts` — it now
requires BOTH the funding data and the SOW sections. It stays the source of truth for live
form-state math (create/edit views, PDF, Zoho context, AI summary). Since Wave 3 those
consumers are fed by `toFundingInputs(row)` — the cents columns + incentive rows assembled
JIT at each call site — not by a hydrated blob.
As of decomposition Wave 2 the value is also maintained as the stored `proposals.final_tcp_cents`
rollup by `recomputeProposalFinancials`, and list filter/sort read that column directly
(see `docs/superpowers/specs/2026-07-09-jsonb-decomposition-program-design.md` Addendum A).

**Rollup, not blob.** The homeowner-facing value is re-derived at read time via `computeFinalTcp`
over `toFundingInputs(row)`; list price filter/sort read the `final_tcp_cents` rollup column.

**The three-stage lifecycle standard** (Addendum A.2 — supersedes the old blanket "never
persist derived values" rule):

| Stage | Rule | Mechanism |
|---|---|---|
| **Drafting** | Compute on read; derived values NEVER persisted as truth | `computeFinalTcp` in `lib/financials/compute-price-side.ts` — pure TS, keystroke-latency form recalc |
| **Lists/reports** | Store a derived ROLLUP as a cache, recomputed at one choke point | `proposals.final_tcp_cents` column; `recomputeProposalFinancials` runs after every financial mutation. Idempotent + self-healing — re-running always converges from rows, so verify = repair |
| **Frozen (locked)** | Snapshot = the rows themselves become immutable; append-only afterward | The proposal lock ladder (`#proposal-lock-ladder`); corrections via AWD, never in-place edits |

`recomputeProposalFinancials` is THE financial-rollup choke point — a single idempotent SQL
statement (`GREATEST(0, starting_tcp_cents − SUM over proposal_incentives − …)`). As of the
Wave-3 write-seam flip it carries **ONE documented jsonb residue**, confined to this one
statement and nowhere else: the section-incentives term read from
`projectJSON.data.sow[].financials.incentives[]`. It dies in Wave 4 when section incentives
migrate into `proposal_incentives(sow_item_id)` and the recompute becomes a pure `SUM` over
rows. The `startingTcp` base is no longer a residue — it reads the `starting_tcp_cents`
column directly (Wave 3). Global incentives already live in `proposal_incentives`
(`sow_item_id IS NULL`) as of Wave 2, and the discount subquery now carries an explicit
`AND pi.sow_item_id IS NULL` predicate: a no-op today (every row is global) that pre-lands
the Wave-4 double-count guard structurally.

**Freeze gate**: writes to the incentive rows (and all user-authored proposal content) are
gated by the proposal lock ladder — see `#proposal-lock-ladder` for the canonical rule,
tiers, and enforcement points (`precondition-failed: proposal_frozen`).

**`calc_version`** (`proposals.calc_version`, integer, default `1`) bumps whenever the formula
or rounding policy changes, so historical rows can be told apart from rows computed under a
newer rule:

| Version | Effective | Formula |
|---|---|---|
| `1` | 2026-07-09 | `max(0, startingTcp − Σ global 'discount' incentives − Σ ALL section incentives)`, integer cents (`ROUND(x * 100)`), no floats stored |

**2026-07-26 W3**: `startingTcp` source moved to the `starting_tcp_cents` column (was `fundingJSON.data.startingTcp`) — value-identical, NOT a version bump.

**Pricing-mode invariant**: in breakdown pricing mode, the form keeps `startingTcp = Σ sectionPrice + miscPrice` in sync client-side (`funding-fields.tsx`) — this is what makes the formula above pricing-mode-agnostic and lets the PDF Subtotal reconcile with the form's Contract Price. This sync is client-side only today; no server-side enforcement exists yet.

**Why**: line-item edits would silently invalidate a hand-stored TCP; the rollup is recomputed on every write. Single source of truth for the formula; the rollup column keeps server-side filter/sort fast and correct.
**Reference impl**: `lib/financials/compute-price-side.ts` (JS formula); `dal/server/queries.ts:listProposals` reads `proposals.finalTcpCents` for price filter/sort
**Enforced by**: convention — `proposals.final_tcp_cents` exists (Wave 2) but only as a rollup cache written exclusively by `recomputeProposalFinancials`; it appears in no editable schema, so it can never be hand-set (the hand-settable `finalTcp` field was removed from `fundingDataSchema` in commit `a6c431e`)

### proposal-lock-ladder

The proposal lock is a four-tier ladder, derived ONCE by `getProposalLockState` in
`lib/proposal-lock.ts` — every call site (DAL gates, tRPC locks, UI disabling and unlock
affordances) consumes that module; ad-hoc field checks are forbidden. Ratified 2026-07-18
(#264). Core invariant: **an envelope, once created, is immutable evidence of what will be
signed; to change the proposal, the envelope must be killed first.** Envelope creation is
always a manual agent decision — "Send Proposal" sends the email only and never auto-creates
a draft (the retired auto-draft stage is why the old gate misfired; see ADR-0004 amendment
2026-07-18).

| Tier | Signals | Meaning | Unlock path |
|---|---|---|---|
| `unlocked` | no envelope, non-terminal status | Freely editable — the common case | — |
| `draft-locked` | `contractEnvelopeId` set, `contractSentAt` null | Agent prepared a signing draft | Easy + inline: "Discard draft & edit" confirm in the edit view (discards the Zoho draft, 0 credits) |
| `inflight-locked` | `contractSentAt` set, not terminal | Contract out for signature | Deliberate: recall the envelope from the review page |
| `terminal-locked` | `status = 'approved'` OR `contractSignedAt` OR `status = 'declined'` OR `contractDeclinedAt` (`getProposalSettlement`) | Approved (project minted), signed, or declined, by hand or by the contract | **None.** Changes happen on a duplicated/new proposal. Declined is permanent by decision — no re-request, no thaw. For the homeowner a declined proposal is read-only: the page still opens, the cash down and the term cannot be changed, and there is no move-forward request (owner, 2026-12-18) |

The lock is **whole-proposal**, field-scoped: the `update.before` hook in `dal/server/crud.ts` (config factory)
rejects updates touching user-authored content (`frozenProposalLockedFields` — label, `projectJSON`, the
six W3 scalar columns, financeOptionId, meetingId — including the share-token path) whenever the
state isn't `unlocked` (`precondition-failed: proposal_frozen`). Lifecycle fields (status,
sentAt/approvedAt, signing ids, contract timestamps, QB refs) stay writable — webhooks,
auto-approve, and contract flows keep flowing on a locked proposal. Because content cannot
change while an envelope exists, `sendContractEnvelope` submits the draft as-is (fresh by
construction — no rebuild needed). The homeowner NEVER touches the contract lifecycle: their
"Request Agreement" (`delivery.router.ts:requestToMoveForward`) only notifies the meeting
participants plus info@ (email + push — the `#shareable-via-token` recipient rule) that the
homeowner is ready to move forward — the agent drives
the draft lifecycle manually. Known bypass until the tightening pass: `ai/client.ts` writes
`projectJSON` via raw `db.update` (ledgered escape hatch).

**Why**: a draft is cheap and agent-owned, so its lock should be cheap to undo; a sent
contract is a customer-facing commitment, so its lock demands a deliberate recall; a signed
or approved contract is a business fact, so its lock is permanent.
**Reference impl**: `lib/proposal-lock.ts` (canonical), enforced at `dal/server/crud.ts:hooks.update.before`,
`../incentives/service.ts:replace`, `contracts.router.ts:applyEnvelopeContext`,
surfaced in `features/proposal-flow/ui/views/edit-proposal-view.tsx`.
**Enforced by**: Zod-free structural predicate + DAL probe (`getProposalLockSignals`); UI is
affordance-only — the server gates are authoritative.

### cslb-start-date

Project start date must respect the California Civil Code §1689.6/§1689.7 rescission window:

- 3 business days for standard contracts; 5 for senior contracts (buyer ≥65)
- "Business day" excludes Sundays only (Saturdays count; named federal holidays are *not* currently excluded — intentional simplification; see helper docstring for the trade-off)
- Window starts the day **after** signing (signing day is Day 0)
- Earliest legal start = next calendar day after the Nth business day

**Why**: starting work before the rescission window expires creates legal liability under Cal. B&P Code §7159.
**Reference impl**: `lib/cslb-start-date.ts:cslbEarliestStartDate`
**Enforced by**: convention (helper must be called wherever start date is computed)

### contract-events-from-zoho

Zoho Sign webhooks deliver `operation_type` strings mapped to three internal events: `viewed`, `completed`, `declined`. The mapper handles Zoho's docs-vs-actual divergence (docs say `RequestCompleted`; actual payload says `RequestSigningSuccess` — both accepted). Unrecognized operations are no-oped.

**`completed` is derived, never assumed.** `RequestSigningSuccess` fires once **per signer**, not once per envelope. On a two-party envelope (Contractor + Homeowner) Zoho emits it when the contractor signs while the homeowner is still pending — so the op alone only means "a signing happened." The sync job therefore fetches the live envelope and requires **every** signer role to be `SIGNED` (`isEnvelopeFullySigned`) before stamping `contractSignedAt` / auto-approving / notifying. A non-terminal signing is a no-op: `contractSignedAt` stays null, and the read path keeps surfacing live per-signer progress until all parties sign. The envelope's own `actions` define the required set, so single-signer (Homeowner-only) envelopes complete on the first signing as expected.

> Historical note: the 2026-05-04 single-signer live test couldn't observe the per-signer behavior (one signer ⇒ `RequestSigningSuccess` and envelope-completion coincide). The premature-completion bug surfaced only on Contractor + Homeowner envelopes.

**Reference impl**: `lib/contract-events.ts:mapZohoOperationToContractEvent`, `lib/contract-events.ts:isEnvelopeFullySigned`, `services/providers/upstash/jobs/sync-zoho-sign-status.ts`
**Enforced by**: convention (contracts service routes all webhook ops through this mapper; the sync job gates `completed` on `isEnvelopeFullySigned`)

### contract-event-idempotency

Each contract event has a fixed idempotency policy:

| Event | Policy | Rationale |
|---|---|---|
| `viewed` | earliest-wins | first view is meaningful; later views are noise |
| `completed` | write-once | terminal; duplicate delivery = Zoho retry, not real second action |
| `declined` | write-once | terminal; same reasoning |

**Reference impl**: `lib/contract-events.ts:contractEventIdempotencyPolicy`
**Enforced by**: contracts service applies the policy before write

### completed-auto-approves

A `completed` contract event auto-promotes proposal status to `approved` and stamps `approvedAt` (matching the manual approval flow). `declined` does **not** flip status — agent intervention is expected.

**Why**: customer-initiated declines are rare and usually recoverable in conversation; auto-flipping creates stale "declined" rows the agent can't easily resurrect. Approval is a precondition an agent checks before minting a project (see `#conversion-trigger` — project creation itself is a separate, manual step), so auto-approve just closes the loop on signing without creating extra agent busywork.
**Reference impl**: `lib/contract-events.ts:shouldAutoApproveOnContractEvent`
**Enforced by**: contracts service consumes this flag

### price-side-vs-cost-side

Every derived proposal financial value follows one semantic model: **incentives and
discounts reduce what the customer pays (price side); they are never something we
pay (cost side).**

    PRICE SIDE (customer)                      COST SIDE (us)
    subtotal (startingTcp)                     totalJobCosts (Σ cost-line amounts)
      − Σ section incentives
      − Σ global 'discount' incentives
      = finalTcp (what the customer pays)

The concept "totalCosts = jobCosts + incentives" is dead — deleted 2026-07 with the
financials façade; do not reintroduce it.

Two intentional consequences:
- Global discounts are NOT allocated to sections, so Σ section margins ≥ total margin
  whenever global discounts exist.
- Internal financials (margin/multiplier/job costs) are agent-only, reachable via the
  Internal Financials modal button (edit form toolbar + proposal page heading). There is
  no persisted display flag — `showPricingBreakdown` was removed from `fundingJSON.meta`.

**Reference impl**: `lib/financials/index.ts` — the ONLY import surface for proposal money
math. The customer-facing breakdown is a price-side-only view-model
(`buildPricingBreakdown`) rendered by the React component, the PDF builder, and the AI
summary route — computed once, so the three can't drift.
**Enforced by**: convention + the `PricingBreakdownModel` type carrying no cost fields

### margin-multiplier-tiers

Margin and multiplier follow `#price-side-vs-cost-side`:

- Proposal level: margin = `finalTcp − totalJobCosts`; multiplier = `finalTcp ÷ totalJobCosts`.
- Section level: netPrice = `sectionPrice − Σ section incentives`; margin = `netPrice − sectionCost`; multiplier = `netPrice ÷ sectionCost`.

The multiplier drives a 4-tier color classification used across cost-related UI:

| Tier | Threshold | Meaning |
|---|---|---|
| `danger` | multiplier `< 2×` | below break-even safety margin |
| `healthy` | `2×` to `3×` | standard residential remodeling range |
| `excellent` | `≥ 3×` | strong margin |
| `unknown` | no cost data | no signal |

Cost helpers return `null` (not 0) when cost data is incomplete — distinguishes "not tracked" from "actually zero."

**Why**: the tier system is used in multiple UI surfaces; a single classification keeps colors aligned with reality.
**Reference impl**: `lib/financials/` (`getMultiplierTier` in `tiers.ts`, `computeSectionFinancials`, `computeProposalFinancials`); tier→className map in `constants/multiplier-styles.ts`
**Enforced by**: convention

### cost-data-asymmetric-incomplete

`hasMissingCostData` flags **asymmetric** incompleteness: true only when some sections have cost lines and some don't (agent started tracking but didn't finish). False when no sections have cost lines (haven't started) or all do (finished).

**Why**: prevents alert fatigue in total-mode proposals where cost lines are optional. We only nag when the data is in a partial state.
**Reference impl**: `lib/financials/compute-totals.ts` (`computeProposalFinancials`)
**Enforced by**: convention

### agreement-context-as-coherent-unit

Customer age (`customer.age` — plain column, epic #256/#259; see `../../../entities/customers/DOCS.md#three-jsonb-profiles`) and the envelope-document selection (`proposal.envelopeDocumentIds` — plain array column since Wave 3; it previously lived at `formMetaJSON.envelopeDocumentIds`, now frozen) together form *the agreement context* — the set of inputs that determine what the Zoho Sign envelope will contain. Age is the source of truth; the document registry classifies every doc as required, optional, or forbidden for a given age + proposal kind. The selection is reconciled against age automatically on every change.

- **Single procedure**: `proposalsRouter.contracts.applyEnvelopeContext({ id, token?, age?, envelopeDocumentIds? })` is the only writer for these two fields. Either input is optional; at least one must be present. Server reconciles the saved selection against the (possibly just-applied) age before persisting.
- **Tightening is now SCHEMA-level, not just conventional.** `envelopeDocumentIds` left form state entirely at the W3 form rewrite — `ProposalFormSchema` is `{ priceDisplayMode, project: projectSectionSchema, funding: fundingDataSchema }` (flat `funding`, no `meta` section; `project`'s `{data, meta}` envelope survives blob-backed until W4). There is no field in that shape for envelope documents, so `applyEnvelopeContext` isn't merely convention-designated as the sole writer — no other write path can touch the column at all, form or otherwise.
- **Reconciliation is silent**: on age change, required docs are auto-added and forbidden docs are auto-dropped from the saved selection without surfacing notifications. The reconciled result is returned to the caller so the UI can render it immediately.
- **Lock**: refuses to apply while the proposal is anywhere on the lock ladder (`isProposalFrozen` — see `#proposal-lock-ladder`, #264). The envelope was assembled from this context; to edit, discard the draft or recall the envelope.
- **Auth**: shareable procedure — agent (session) and homeowner (proposal token) drive the same writes. The customers entity does not carry its own token; the proposal's token gates writes to the customer-age field through this procedure.

**Why this lives on the proposals router and not the customers router**: the share-token belongs to the proposal. A homeowner can only authenticate against the proposal entity. Routing the customer-age write through the proposal's shareable procedure (with `customerCrud.update` doing the actual single-row write inside) keeps each entity's CRUD pure while exposing a single coherent tokenized surface for the cross-entity update. The retired `customersRouter.submitCustomerAge` violated this by manually re-implementing token validation on the customers router and growing into a cross-entity orchestrator.

**Reference impl**: `src/trpc/routers/proposals.router/contracts.router.ts:applyEnvelopeContext` + `src/shared/services/providers/zoho-sign/lib/documents/evaluate.ts:reconcileEnvelopeSelection` (pure helper).
**Enforced by**: server-side lock check + `validateEnvelopeSelection` safety net after reconciliation. ADR-0004 (with 2026-05-27 amendment) documents the rationale.

### proposal-contract-independence

The proposal lifecycle (`status`, `sentAt`, `approvedAt`) and the contract lifecycle (`contractEnvelopeId`, `contractSentAt`, `contractViewedAt`, `contractSignedAt`, `contractDeclinedAt`) are independent. They share a database row for storage convenience, not for coupling. Mutations on one set never derive state for the other.

- **Sending the proposal email** updates only proposal-side columns. It does NOT create, refresh, or touch the Zoho Sign envelope.
- **Creating / discarding / recalling an envelope** updates only contract-side columns. It does NOT change `proposal.status` or `sentAt`.
- The agent UI exposes this as two cockpit cards (Proposal, `EnvelopeCard`) with their own actions. **As of #264 (2026-07-18), "Send Proposal" sends the email ONLY** — the auto-draft-preparation stage (previously client-orchestrated via `useSendProposalWithDraft`) is retired: envelope creation is a manual decision on the envelope card, because an envelope's existence is the proposal lock signal (`#proposal-lock-ladder`) and must mean the agent chose it. The homeowner-side "Request Agreement" is a pure signal (`delivery.router.ts:requestToMoveForward`) — it notifies the meeting participants plus info@ (`#shareable-via-token` recipient rule) and never touches envelope state.
- Draft creation is **synchronous** — Zoho returns the `request_id` on the create call, so there is no async gap to bridge with QStash or a polling-based "in-flight" signal. The previous `syncContractDraftJob` was removed for this reason.

**Why**: prior implementation dispatched a QStash job from `sendProposalEmail` to auto-create a draft. The async coupling forced the UI to infer "a draft is being created" from `proposal.status === 'sent' && contractStatus == null` — a heuristic that broke immediately after any code path legitimately cleared `contractEnvelopeId` (discard, recall), leaving the UI stuck in an unrecoverable spinner state. The later client-orchestrated auto-draft had a subtler cost: it made every sent proposal carry an envelope nobody asked for, defeating the lock ladder.

**Reference impl**: `delivery.router.ts:sendProposalEmail` (proposal-only), `hooks/use-send-proposal.ts` (email-only client hook), `contracts.router.ts:createContractDraft` / `discardDraftContract` / `recallContract` (contract-only), `delivery.router.ts:requestToMoveForward` + `notification.service.ts:notifyHomeownerMoveForwardRequest` (homeowner move-forward signal), `use-contract-status.ts` (polls only for `inprogress` signing-lifecycle events).
**Enforced by**: architectural discipline — no shared service writes both column sets in one call. ADR-0004 documents the rationale.

### duplicate-resets-and-redrives

Duplicating a proposal: status resets to `draft`, ownership reassigns to the current user, token + kind are freshly server-derived via `hooks.create.before` (which fires automatically because duplicate routes through `createImpl`). `duplicateImpl` copies the whole source row minus `duplicate.exclude` + the PK, applies `duplicate.overrides`, routes the result through `createImpl` (Zod-parsed against `insertProposalSchema`), and then fires **`duplicate.after`** with the created row and the source. What survives the row copy: `projectJSON`, the Wave-3 scalars (`priceDisplayMode`, `startingTcpCents`, `depositAmountCents`, `cashInDealCents`, `miscPriceCents`, `envelopeDocumentIds`), and `financeOptionId` / `meetingId`. The frozen blobs do NOT survive — `insertProposalSchema.omit()` strips them, so duplicates are born with both NULL. `finalTcpCents` / `calcVersion` are omitted and re-derived by `create.after`.

**Global incentive rows ARE copied — by the `duplicate.after` hook, for every caller.** `proposal_incentives` (Wave 2 child table) is invisible to the row copy (`dal-conventions.md`'s "CRUD `duplicate` slot does NOT copy child rows" rule), and `create.after` recomputes `final_tcp_cents` against zero rows. The hook in `dal/server/crud.ts` clones the source's GLOBAL rows (`sow_item_id IS NULL`) onto the copy through `cloneGlobalIncentiveRows` (`../incentives/dal/server/mutations.ts`, one multi-row write) and re-runs `recomputeProposalFinancials`, merging the fresh value into the returned row. Because it is a config-factory hook, duplicate behaves identically from the proposals table (`proposals.router/crud.router.ts`, constructed over `proposalService`), the meeting flow, and any script calling `proposalCrud.duplicate` — there is no service-level override left to bypass. Sequential, un-transacted (W4 ruling R.1). W4 adds the SOW child rows' clone to this same hook.

**Why**: a duplicate is "start a new proposal from this template," not "clone." Server-derivation prevents the duplicate from inheriting stale state (wrong kind if the meeting has changed projects, an existing-but-disclosed share token, etc.); a hook instead of an override means no caller can produce a half-copy.
**Reference impl**: `dal/server/crud.ts:duplicate` (exclude + overrides + after); `dal/server/crud.ts:hooks.create.before` (kind + token derivation fires on every create, including duplicates); `../incentives/dal/server/mutations.ts:cloneGlobalIncentiveRows`; engine `src/shared/dal/server/lib/create-crud-dal.ts:duplicateImpl`
**Enforced by**: the config-factory hook (fires on every origin); `createCrudDal` offers no per-caller escape from it

### proposal-media

Proposals can carry attached files (photos, videos, PDFs) in `proposal_media_files`, owned via the reusable `mediaService`/`MediaStore` seam (see `src/shared/modules/media/DOCS.md`) with `proposalMediaStore`.

- **Two-visibility model**: `proposal_media_files.visibility ∈ { internal, homeowner }`, default `internal`. Only `homeowner`-visibility files are ever surfaced on the customer-facing proposal (the SOW gallery, via `getFullView.media`); `internal` files are agent-only and never leave the authed/token-scoped agent routes. Toggling visibility (`proposalsRouter.media.setVisibility`) never moves bytes — it flips the DB flag only.
- **Public + JIT-derived**: proposal media lives in the same **public canonical bucket** as project media, `tpr-media` (`R2_BUCKETS.media`). There is still **no `url` column** on `proposal_media_files` — every read derives the URL fresh via `deriveOriginalMediaUrl(pathKey, bucket)` (`src/shared/modules/media/core/lib/get-optimized-urls.ts`), called from `toProposalMediaView`, which is a plain synchronous mapping (no IO, no presigning). `pathKey`/`bucket`/`optimizationVariants` are carried on the view too, so the client derives responsive `src`/`srcSet` itself via `get-optimized-urls` (same helper project media uses) instead of consuming a single server-picked URL. Returns `''` for a Stream-provider row (Plan 1b; no R2 object) or a row with no `pathKey`.
- **Lock-exempt**: proposal media is managed independently of the proposal lock ladder (`#proposal-lock-ladder`) — `visibility` and `pathKey`/`bucket` etc. are not in `frozenProposalLockedFields`, and `proposals.router/media.router.ts`'s mutations don't run through the `update.before` lock gate at all (it's a separate router). The Files tab stays fully editable (upload/rename/reorder/delete/visibility) on a locked (sent/signed/approved) proposal.
- **`getFullView` enrichment**: `getFullView` (`dal/server/queries.ts`) attaches homeowner-visible media to the proposal read as `media: ProposalMediaView[]`, fetched via `listHomeownerProposalMedia` and derived per-row (sync) via `toProposalMediaView` at this one choke point — consumers (the homeowner gallery, the PDF export) never resolve URLs themselves.
- **Copy-to-project (manual, agent-driven)**: `projectsRouter.media.importFromProposal` lets an agent import a proposal's **image** files into a linked project's public gallery. The picker (`listImportableProposalMedia`) groups importable files by source proposal with a `Select all` affordance — the agent explicitly chooses which files, not homeowner-visibility-filtered or auto-selected. On import, each file is R2-copied within the same public bucket (`r2Client.copyObject`, `tpr-media` → `tpr-media`; source key `proposals/{proposalId}/{fileId}{ext}` → a fresh dest key `projects/{projectId}/uncategorized/{newId}{ext}`) and inserted as a project media row (`phase: 'uncategorized'`, agent re-organizes later) via `projectMediaCrud.create` (`modules/projects/media/service.ts#importFromProposal`), whose own `create.after` hook dispatches the normal image-optimization job — the same row-lifecycle-as-hook rule as everywhere else in the media module (`docs/codebase-conventions/service-architecture.md#row-lifecycle-vs-orchestration`). The server enforces **image-only** (`mimeType LIKE 'image/%'`) and that the source proposal belongs to a meeting linked to **this** project (`meetings.projectId = input.projectId`) — arbitrary proposal media can't be imported by id. The source proposal's files are left unchanged (copy, not move).

**Why**: the two-visibility split lets agents attach working photos (measurements, site conditions) without exposing them to the homeowner, while still supporting a homeowner-facing gallery from the same table. Public + JIT-derived (Sub-plan 2) trades the presigned-URL posture for the same unguessable-capability-URL rationale as the proposal share token itself (`#pdf-export-token-gated`): a proposal's URLs are only reachable by someone who already has the (unguessable) token/id, so a permanent public object URL adds no meaningful exposure over a time-boxed one — and it removes the operational cost of presign-on-every-read (extra IO, expiry-driven cache-busting) for content that was never actually secret-grade. Lock-exemption exists because media isn't user-authored *contract* content (unlike `formMetaJSON`/`projectJSON`/`fundingJSON`) — attaching a photo after a contract is out for signature doesn't change what's being signed.
**Reference impl**: schema `src/shared/db/schema/proposal-media-files.ts`; router `src/trpc/routers/proposals.router/media.router.ts`; DAL + view projection `src/shared/modules/proposals/media/dal/server/queries.ts` (`toProposalMediaView`); URL derivation `src/shared/modules/media/core/lib/get-optimized-urls.ts` (`deriveOriginalMediaUrl`, shared with project media); `getFullView` enrichment `dal/server/queries.ts`; copy-to-project `src/trpc/routers/projects.router/media.router.ts` (`listImportableProposalMedia`, `importFromProposal`)
**Enforced by**: DB default (`visibility` default `internal`); no `url` column on the table (structurally forces JIT derivation, never a stored/stale URL); router separation (no lock-gate wiring on `media.router.ts`); `importFromProposal`'s join-based scope check

## Anti-patterns

- **Inferring contract state from proposal-lifecycle signals.** `proposal.status === 'sent'` says nothing about envelope state. If your code reads like `if (isSent && !contractStatus) → assume sync in flight`, stop — that's exactly the bug ADR-0004 retires. Treat proposal and contract lifecycles as independent (`#proposal-contract-independence`).
- **Re-introducing server-side side-effects on `sendProposalEmail` that touch envelope state.** The QStash auto-dispatch was deleted for cause. Any future "auto-prepare envelope" feature must be client-orchestrated or a separate explicit mutation.
- **Branching envelope content on a single dimension (age alone).** The retired `buildSigningRequest` picked tpr-HI base/senior purely from `customer.customerAge >= 65`, which silently shipped tpr-HI envelopes for additional-work proposals (which should ship AWD). All envelope-content decisions must flow through the registry's `applicableKinds` + `perKindRules` (multi-dimensional: kind × age × isLongSow). See ADR-0004 amendment 2026-05-28.
- **Storing `finalTcp`.** Always derive via `computeFinalTcp` — see `#final-tcp-derived`.
- **Setting `kind` from client input.** Server-derived; `create.before` overwrites whatever arrives. (The schemas carry it as optional — they do not omit it.)
- **Hand-writing a `||` merge against `formMetaJSON` / `projectJSON` / `fundingJSON`.** The `jsonbMergeColumns` mechanism these were once registered in (Retired Wave 1) was deleted entirely in Wave 2 — every writer sends the whole document; a `||` merge would resurrect deliberately-cleared fields the same way the old mechanism did. See `#jsonb-merge-on-update`.
- **Adding a CASL check on the share-token path.** Token IS authorization: the request acts as the share-link holder (bare `read` + `update` on the proposal, no user id), and the CRUD router checks that ability like any other.
- **Assuming proposal approval creates a project or sets `converted_to_project`.** It does neither — see `#conversion-trigger`. Project creation (`projects.router/business.router.ts` `create`) or `customerPipelinesRouter.assignToProject` are the only writers of that outcome.
- **Computing project start date by adding 3 calendar days to signing.** Use `cslbEarliestStartDate(signingDate, isSenior)` — Sundays don't count.
- **Re-deriving `kind` when `meeting.projectId` changes.** Frozen at insert.
- **Trusting `proposal.token` as a secret.** It's a URL-safe ID, not a password — anyone with the URL has access. Don't append authority beyond proposal read/update.
- **Adding cost lines, margin data, or an "agent mode" to the proposal PDF** — anyone with the share token can fetch it.
- **Adding a stored `url` column to `proposal_media_files`, or a presigned read path.** The public URL is JIT-derived on every read via `deriveOriginalMediaUrl` in `toProposalMediaView` — see `#proposal-media`.
- **Gating `proposal.router/media.router.ts` mutations on the proposal lock ladder.** Media is intentionally lock-exempt — see `#proposal-media`.

## See also

- ADR-0002 — Entity Server System (server spec, scope/shareable middleware)
- ADR-0004 — Proposal/Contract Independence + Synchronous Draft Creation
- [`../../../../trpc/DOCS.md`](../../../../trpc/DOCS.md) — tRPC procedures, `shareableMiddleware`, `createCrudRouter`
- [`../../../entities/customers/DOCS.md`](../../../entities/customers/DOCS.md) — phone-visibility threshold gates on the `sent`-or-later proposal lifecycle
- [`../../../entities/meetings/DOCS.md`](../../../entities/meetings/DOCS.md) — meeting outcome `converted_to_project` is set by project creation/linking, not proposal approval (see `#conversion-trigger`)
- [`../../projects/core/DOCS.md`](../../projects/core/DOCS.md) — project creation is a separate agent action gated by (not automated from) approval; one project per birthing meeting
- `docs/proposal/creation-guide.md` — sales-side proposal authoring playbook
- `docs/proposal/scope-presentation.md` — SOW UX
- `docs/proposal/financing-presentation.md` — financing UX
- `docs/codebase-conventions/dal-conventions.md` — `DalReturn<T>` + `ScopedContext` pattern used in this entity's DAL
- `docs/codebase-conventions/jsonb-columns.md#never-shallow-merge-nested` — JSONB merge-safety mechanics (mechanism deleted Wave 2); `projectJSON` is a whole-document writer (the frozen funding/formMeta blobs were, historically), always plain-replaced (see `#jsonb-merge-on-update`)
- ADR-0005 — JSONB vs column vs child table (the storage-shape decision behind `#final-tcp-derived`)
- [`../../media/DOCS.md`](../../media/DOCS.md) — the `mediaService`/`MediaStore` seam `#proposal-media` builds on
- `src/shared/lib/file-optimization/DOCS.md` — the pure optimizer core dispatched by media creation

**Last updated**: 2026-08-06 (Sub-plan 2 — `#proposal-media` cut over to the public `tpr-media` bucket, JIT-derived URLs, presigner retired)
