# Visit messages backend gate (HV6) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the data access the visit sheet, the card meter and the conversation tab read and write (spec §5), on the patterns the codebase already has: CASL rules compiled by the DAL, entity CRUD with hooks, `app_settings` for team config, and columns before tables.

**Architecture:**
- **Permissions.** The VoIP family joins the CASL compiler. A line (`VoipDid`) is reached by rules on its own columns: `isMainLine` for dispatchers, `assignedUserId` for an agent. Conversations (a sub-entity of the line) and texts (a child of the conversation) are reached through their line. No hand-written visibility.
- **Schema.** HV6's own columns are `meetings.homeownerInviteRefusedAt` and `meetings.visitMessageOverridesJSON` (Task 2). Conversations, meeting conversations and the slimmed visit messages come from the foundation plan. Quick messages are an `app_settings` row. Who sent a text is `voip_messages.agentUserId`. Tasks 4–10 add no schema.
- **Services.**
  - `meetingService.conversations` (verbs only, owner R3) gains per-visit wording, the visit sheet read, skip and undo, and the labels for texts the visit messages sent.
  - A new `voipConversationService` reads one conversation and lists a customer's conversations. It is VoIP-only: it never imports the meetings module. A staff reply is `voipMessageService.sendToConversation`, unchanged.
  - A new `quickMessageService` reads and saves the team's list through the app-settings CRUD.
- **Routers:** `meetingsRouter.conversations` (the foundation plan creates it with `sendSummary`), and a new `voipRouter` with `conversations` and `quickMessages`.
- **Verification:**
  - `scripts/verify-visit-gate.ts` covers the meetings-side shapers and the recipient rule;
  - `scripts/verify-voip-conversations.ts` covers the VoIP rules, the conversation shapers and the quick-message schema;
  - `scripts/smoke-visit-flow.ts` gains checks against the dev database, with Twilio and Google faked and every row it creates deleted.

**Tech Stack:** Drizzle (Neon Postgres), tRPC, CASL 6.8 compiled to SQL (`permit`), Zod 4, `node:assert` verify scripts.

**Spec:** `docs/superpowers/specs/2026-10-13-visit-messages-control-and-conversations-design.md` §5 (and §6 edge cases), as changed by `docs/superpowers/specs/2026-10-14-voip-conversations-and-visit-links-design.md` (approved 2026-10-14). Where they differ, the 2026-10-14 spec wins; where this plan differs from either, the owner rulings below win.
**Foundation plan:** `docs/superpowers/plans/2026-10-14-voip-conversations-and-visit-links.md`. Tasks 4–10 build on its names: `meetingConversationService`, `listMeetingConversations`, `MeetingConversationWithLine`, `resolveVisitRecipients`, `listChainMessages`, `ChainVisitMessage`, `voipMessageService.sendToConversation`, `voipConversationCrud`.
**Contracts:** plan 3a (`docs/superpowers/plans/2026-10-13-visit-messages-card-and-sheet.md`) Tasks 4–6, **as amended 2026-10-14** (the HV5 session owns that file). The section "Contract this plan returns" at the end lists the shapes this plan builds against.
**Tracker:** `docs/plans/2026-10-13-home-visit-messages-epic.md` (this is HV6).

**Status (2026-10-14):**
- **Built:** Tasks 1, 2, 2b and 3 are on `main` (`84adb9f0b`, `2df6db876`, `b6feb0262`, `4d36ce358`, `1ecc0d07a`). They stay below as the record; the foundation plan supersedes parts of Tasks 2 and 3 going forward (a conversation owns its texts; the backfill script is replaced by its migration).
- **Amended:** Tasks 4–10 were re-planned on 2026-10-14 to the foundation plan's model: meeting conversations, visit messages per meeting conversation, replies as texts, and `sendToConversation`.

**Prerequisite and order** (the one run order, in the tracker):
1. Plan 3a Tasks 1–3.
2. The foundation plan Tasks 1–5, with the owner's `db:push:dev` after its Task 2.
3. Plan 3a Tasks 4–12.
4. The foundation plan Tasks 6–7, with the owner's two `--apply` runs on dev and the destructive `db:push:dev`.
5. **This plan's Tasks 4–10**, then the owner gate below.
6. Plan 3a's USER GATE, then its Tasks 13–17 (HV7).

So Tasks 4–10 run against the final schema: texts have only `conversation_id`, and visit messages have only `meeting_conversation_id`. Before Task 4, compare plan 3a's files with the section "Contract this plan returns": the types `VisitMeter`, `VisitMeterDetail`, `VisitMeterFacts`, `VisitSheetStep`, `VisitSheetConversation`, `VisitSheetData`, `ComingUpItem`, `VisitReplyMatch` (3a Task 6), `ConversationData`, `ConversationInput`, `ConversationMessageItem`, `ConversationSource`, `ConversationListRow`, `QuickMessage`, `QuickMessageSaveItem`, `TextingBlockedReason` (3a Task 5), and the helpers `deriveVisitMeter`, `sampleVisitMessageVars`, `VISIT_MESSAGE_LABELS` (3a Task 6), `QUICK_MESSAGE_DEFAULTS`, `QUICK_MESSAGE_COMMAND_PATTERN`, `CONVERSATION_SYSTEM_LABEL_AUTOMATIC` (3a Task 5). If they differ, STOP and report; do not adapt either side silently.

## Owner rulings (2026-10-14)

1. **"No ad-hoc thin APIs."** Every write goes through an entity's CRUD (with hooks for the rules every row obeys) or through an existing service. A new function exists only for what CRUD cannot express: a multi-table read, an `ON CONFLICT` upsert, an orchestration.
2. **Line visibility uses the CASL system.** It is not a hand-written DAL rule.
3. **Quick messages are VoIP** and live under `voipRouter`. They are a table only if nothing existing fits. Here, an `app_settings` row fits: the owner chose `app_settings` for admin config on 2026-09-26.
4. **"Conversation", not "thread"**, in tables, types, routes and copy.
5. **No thin tables** where a column, an enum or a code default would do.
6. **Built on `main`.** The VoIP family converts to the compiler here, and #285 merges `main` in.
7. **Quick messages:** last save wins, with a stale-save check that asks the editor to reload.
8. **Placement (Q20 (a′), Q21, Q22, relayed by HV5):**
   - **VoIP module.** New VoIP code lives in `src/shared/modules/voip/`:
     - `messages/`: the texts, moved from `entities/voip-messages` with their service (Task 2b);
     - `conversations/`: the conversation unit, its service, its shapers, and 3a's types and constants;
     - `quick-messages/`: shared with 3a, which owns `types.ts` and `constants/defaults.ts`.
   - `entities/voip-dids`, the other `entities/voip-*` folders and the rest of `services/voip` stay put in this plan (see Follow-ups).
   - **Visit side.** Visit code lives in `src/shared/modules/meetings/conversations` (Q21; the foundation plan's Task 1 renames the unit). The meter and the visit sheet are that unit's primitives (Q22).
   - **VoIP never imports `src/shared/modules/meetings`.** The visit side may import VoIP, and a router may join the two.
9. **From HV6's stress test (R1–R3, relayed by HV5):**
   - R1: there is no "visit link" concept ("visit link" is the home-visit URL). A meeting using a conversation is a **meeting conversation**.
   - R2: when the main line moves, visits whose conversations are on the old line stop texting. The summary refuses with "This visit has no main-line conversation.", the runs log it, the sheet's texting state reads `no_main_line`, and a person relinks by hand. Nothing relinks automatically.
   - R3: `meetingService.conversations` exposes verbs only, with no CRUD spread. Callers use `meetingMessageCrud` directly.
10. **The visit sheet and the meter are dispatcher and super-admin only** (Q36). There is one conversation read for every surface (Q35), and whoever can read a conversation can reply (no `canReply`). The profile's tab lists a customer's conversations the viewer's lines reach (Q31, Q37).

## Plan rulings

1. **A conversation is a line and a number,** not a customer. The same customer on the main line and on an agent's line is two conversations. Its customer link (`voip_conversations.customer_id`) is set when the row is created, only if exactly one customer owns the number; otherwise it is null.
2. **Nothing else derivable is stored on `voip_conversations`.** The last text, its time and the count come from `voip_messages`.
   - Archived: `archivedAt` is set and no homeowner text came after it.
   - Unread: a homeowner text is newer than `lastReadAt`.
   - `conversationFlags` (Task 8) is the one place this rule lives.
3. **HV6 creates no conversation and no meeting conversation.** Conversations come from the foundation plan's `upsertConversation`: inbound texts, the meeting-conversation hooks, and its one-time migration for older texts. Meeting conversations come only from the CRUD hooks (booking, a phone change) and the reschedule hand-off. HV6 only reads them.
4. **`voip_messages.agentUserId` means "who sent it"** (the staff member, or null for an automatic text). Lines, not this column, decide who sees a text. A visit message's `actorUserId` is only who skipped it.
5. **Twilio's answer to a send is recorded under `systemContext('derived:sms-send-result')`.** Dispatchers and agents create texts but hold no `update VoipMessage`, and the patch is the server's own write.
6. **Per-visit wording is keyed by template key** (Q19: `day_before_reminder_unconfirmed`, not `day_before_reminder`), so an edit never goes out under the other variant.
   - If the homeowner confirms after a dispatcher edited the "reply YES" reminder, the confirmed reminder (the team's wording) goes out instead, and the sheet's step carries `staleOverrideFor` so the row can say so.
   - The validator checks each entry against exactly the template it replaces.
7. **`visit_page_opens` waits for HV9.** Nothing writes it before the home visit page exists, and `VISIT_PAGE_LIVE` is `false`. The meter's `opened` is `false` and no page-open events are produced.
8. **The run, the list meter and the visit sheet plan a visit the same way:** for its first current recipient's main-line conversation (`pickRecipientConversations`), from that conversation's visit messages plus manual skips from any of the visit's conversations (`recipientVisitMessages`). The list meter reads each meeting's own visit messages, and the sheet reads the reschedule chain (on a list the chain only changes a "time changed" reason). The list meter is a fixed number of batched queries per list, never one per card.
9. **A visit sheet opened on an ineligible meeting** returns `precondition-failed` with `VISIT_MESSAGES_INELIGIBLE_REASON`, the wording `sendSummary` already uses.
10. **HV6 ships the first slice of the conversation list; HV8 (plan 3b, the Conversations page) owns the rest.**
    - HV6: `voipRouter.conversations.list({ customerId })` for the profile's tab, the conversation CRUD update (archive, read) and `conversationFlags`.
    - HV8: the list's filters (tabs, archived, line; `customerId` optional), the Upcoming visits tab (which starts from eligible upcoming meetings, not from the newest conversations), linking an unknown number to a customer, and relinking a visit after the main line moves (R2).
11. **Every text has a conversation and every conversation a line** (NOT NULL since the foundation plan's Task 7, which also deleted the texts that had no line). A user's read reaches a text only through `permit(ctx, 'read', voipMessageServerSpec).sql`, which walks text → conversation → line. Unscoped reads by id exist only where the caller has already checked a meeting or a conversation, and each says so in its doc comment.

## Global Constraints

- **Tooling:** pnpm only. NEVER `pnpm build`. Verification is:
  - `pnpm tsc` and `pnpm lint`;
  - `scripts/verify-visit-gate.ts`, `scripts/verify-voip-conversations.ts`, `scripts/verify-visit-messages.ts` and `scripts/verify-visit-meter.ts`, each run with `pnpm tsx --import ./scripts/lib/stub-server-only.mjs <script>`;
  - the smoke test, run the same way: `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/smoke-visit-flow.ts`.
- **Git, the shared tree:** work on local `main`, a dirty workbench other sessions also use.
  - Never `git stash`, `git checkout -- .`, `git restore`, `git reset`, `git add -A`, `git add .` or `git add -u`.
  - Commit only by explicit path, in one Bash call (timeout ≥ 400000): `git add <paths> && git commit -m "<msg>" -- <paths>`.
  - For deleted files, use `git rm <path>` in the same call.
  - End each message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - One commit per task.
- **Database:**
  - Tasks 4–10 change no schema and run no data step. The dev gates before them are the foundation plan's. Prod waits for launch (HV10), in the foundation plan's release order.
  - Scripts reach prod only through `DRIZZLE_TARGET=prod`, never `NODE_ENV`.
  - NEVER `truncate … cascade`.
  - No DB writes for testing other than the smoke test, which creates throwaway rows and deletes them. Its quick-message check restores the row it touched.
- **Scripts** import `./lib/load-env` first, inside the `/* eslint-disable perfectionist/sort-imports */` block.
- **Layers:**
  - Services orchestrate and DAL implements.
  - A service is one object literal that spreads its entity CRUD, with verbs on the literal. Two named exceptions: `meetingService.conversations` exposes verbs only (owner R3), and `voipMessageService` is the factory `createVoipMessageService()`.
  - Errors are `ThrowableDalError` inside `dalDbOperation`, mapped by `dalToTrpc`. There is no `conflict` variant.
  - Code inside `src/shared/modules/` may import any module's `dal/server`, except that VoIP never imports `src/shared/modules/meetings`.
- **Vocabulary** (`CONTEXT.md`, amended 2026-10-14): a **conversation** is a line talking to one number; a **meeting conversation** is a meeting using a conversation (never "visit link", which is the home-visit URL); a **visit message** is a `meeting_messages` row. A **step** is a sequence step (summary → reminder → rep confirmation) and nothing else, so stored rows are "visit messages", never "steps".
- **CASL:**
  - Rules are written with `defineRules`' typed `can`/`cannot`.
  - A field list on a sub-entity names the field and its children: `['conversations', 'conversations.*']`, as the customer `profile` rules do.
  - A `can` must not follow a `cannot` for the same action and subject. `assertRules` throws at load.
- **CRLF:** some files are CRLF. Edit with the Edit tool, then check `git diff --shortstat` shows only the lines you meant.
- **Comments say why, never what.** No banners, no citing plans or specs in code.
- **Off limits:**
  - `CONTEXT.md`, `docs/ubiquitous-language.md` and `docs/plans/2026-10-01-sales-lifecycle-rules-map.md`;
  - every file plan 3a owns, including:
    - `docs/superpowers/plans/2026-10-13-visit-messages-card-and-sheet.md`;
    - `src/shared/modules/voip/conversations/types.ts` and `src/shared/modules/voip/conversations/{components,hooks,constants}/`;
    - `src/shared/modules/voip/quick-messages/types.ts`, `constants/defaults.ts`, `components/` and `lib/`;
    - `src/shared/modules/meetings/conversations/types.ts` (3a's contract types), `components/`, `hooks/`, and the `constants/` and `lib/` files 3a Task 6 creates (`visit-step-copy.ts`, `visit-meter.ts`, `visit-steps.ts`, `derive-visit-meter.ts`, `sample-visit-message-vars.ts` and the rest of its list).

## Review Focus

- **Line reach.** A dispatcher never reads or writes a conversation or text on an agent's line, and an agent never reads the main line. Pinned by `verify-voip-conversations.ts` (rules and compiled SQL), smoke D2 and D3 (foundation plan), and G10 (Task 8: an agent's profile list never shows the main-line conversation). A reviewer greps the diff for any query on `voip_messages` or `voip_conversations` that takes a user context without `permit(...)`.
- **The run, the meter and the sheet agree on a step.** All three plan through `pickRecipientConversations` and `recipientVisitMessages` (Task 6), so a manual skip recorded before a phone change still holds everywhere. Pinned by the unit checks in Task 6, smoke G5, and the foundation plan's S1 and C1–C3 still passing after the run switches to the shared rule.
- **A dispatcher's reply must finish as `sent`, not `forbidden`.** The Twilio patch runs under the system context. Pinned by smoke D1 and G7 (Task 8).
- **Per-visit wording must reach the text that goes out**, from the summary, the scheduled run and the confirmation reply. All go through `deliverVisitText`, which resolves it in one place. Pinned by the `visitTextTemplate` unit checks (Task 4) and smoke G4.
- **The `visitMeter` field must be null for anyone without `read VisitMessages`**, so a list never leaks the homeowner's replies to an agent. Pinned by the ability guard in Task 6, which the reviewer checks.
- **A stale quick-message save must be refused without writing.** Pinned by smoke G8 (Task 9).

---

### Task 1: The VoIP family on the CASL compiler

**Files:**
- Modify:
  - `src/shared/entities/voip-dids/lib/server-spec.ts`
  - `src/shared/entities/voip-messages/lib/server-spec.ts`
  - `src/shared/dal/server/lib/scope.ts`
  - `src/shared/domains/permissions/rules/dispatcher.ts`
  - `src/shared/domains/permissions/rules/agent.ts`
  - `src/shared/domains/permissions/rules/system.ts`
  - `src/shared/entities/voip-messages/dal/server/queries.ts` (`fetchThread`)
  - `src/shared/services/voip/voip-messages.service.ts`
  - `src/shared/db/schema/voip-messages.ts` (comment only; no DDL)
  - `scripts/smoke-visit-flow.ts`
- Delete:
  - `src/shared/entities/voip-dids/lib/visibility.ts`
  - `src/shared/entities/voip-messages/lib/visibility.ts`
- Test: `scripts/verify-voip-conversations.ts` (created here)

**Interfaces:**
- Produces:
  - `VoipDid` and `VoipMessage` in `COMPILED_SUBJECTS`;
  - `voipMessageServerSpec.parent` → `voipDidServerSpec`;
  - `SendFromMainLineInput.agentUserId?: string | null`;
  - `SystemReason` `'derived:sms-send-result'`.

- [ ] **Step 1: Write the failing test**

`scripts/verify-voip-conversations.ts`:

```ts
/* eslint-disable no-console */
import assert from 'node:assert/strict'

import { subject } from '@casl/ability'
import { PgDialect } from 'drizzle-orm/pg-core'

import { filterFor } from '@/shared/dal/server/lib/permissions/core'
import { defineAbilitiesFor } from '@/shared/domains/permissions/abilities'
import { voipMessageServerSpec } from '@/shared/entities/voip-messages/lib/server-spec'

const dispatcher = defineAbilitiesFor({ id: 'user-dispatcher', role: 'dispatcher' })
const agent = defineAbilitiesFor({ id: 'user-agent', role: 'agent' })
const superAdmin = defineAbilitiesFor({ id: 'user-admin', role: 'super-admin' })

const mainLine = { id: 'did-main', isMainLine: true, assignedUserId: null }
const agentLine = { id: 'did-agent', isMainLine: false, assignedUserId: 'user-agent' }
const otherLine = { id: 'did-other', isMainLine: false, assignedUserId: 'user-someone-else' }
const line = (row: { id: string, isMainLine: boolean, assignedUserId: string | null }) => subject('VoipDid', { ...row })

// Lines: the main line for dispatchers, an agent's own line for that agent, every line for a super-admin.
assert.equal(dispatcher.can('read', line(mainLine)), true)
assert.equal(dispatcher.can('read', line(agentLine)), false)
assert.equal(agent.can('read', line(agentLine)), true)
assert.equal(agent.can('read', line(otherLine)), false)
assert.equal(agent.can('read', line(mainLine)), false)
assert.equal(superAdmin.can('read', line(otherLine)), true)

// Texts follow their line: the compiled read walks to voip_dids.
const dialect = new PgDialect()
const dispatcherTexts = dialect.sqlToQuery(filterFor(dispatcher, 'read', voipMessageServerSpec, undefined))
assert.ok(dispatcherTexts.sql.includes('"is_main_line"'), dispatcherTexts.sql)
const agentTexts = dialect.sqlToQuery(filterFor(agent, 'read', voipMessageServerSpec, undefined))
assert.ok(agentTexts.sql.includes('"assigned_user_id"'), agentTexts.sql)
assert.ok(agentTexts.params.includes('user-agent'), JSON.stringify(agentTexts.params))

console.log('✅ voip rules verified')
```

- [ ] **Step 2: Run it to see it fail**

Run: `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-voip-conversations.ts`
Expected: FAIL on `dispatcher.can('read', line(agentLine))` (the dispatcher rule is bare today).

- [ ] **Step 3: Specs without legacy visibility**

`src/shared/entities/voip-dids/lib/server-spec.ts` becomes:

```ts
import { defineEntitySpec } from '@/shared/dal/server/lib/define-spec'
import { insertVoipDidSchema, selectVoipDidSchema, voipDids } from '@/shared/db/schema'
import { VOIP_DID } from './constants'

const updateVoipDidSchema = insertVoipDidSchema.partial()

export const voipDidSchemas = {
  insert: insertVoipDidSchema,
  update: updateVoipDidSchema,
}

// A line is reached by rules on its own columns; its texts and conversations are reached through it.
export const voipDidServerSpec = defineEntitySpec({
  entityName: VOIP_DID,
  subject: VOIP_DID,
  conditionColumns: ['assignedUserId', 'isMainLine'],
  table: voipDids,
  schemas: {
    insert: insertVoipDidSchema,
    update: updateVoipDidSchema,
    select: selectVoipDidSchema,
  },
})
```

`src/shared/entities/voip-messages/lib/server-spec.ts` becomes:

```ts
import { defineEntitySpec } from '@/shared/dal/server/lib/define-spec'
import { insertVoipMessageSchema, selectVoipMessageSchema, voipMessages } from '@/shared/db/schema'
import { voipDidServerSpec } from '@/shared/entities/voip-dids/lib/server-spec'
import { VOIP_MESSAGE } from './constants'

const updateVoipMessageSchema = insertVoipMessageSchema.partial()

export const voipMessageSchemas = {
  insert: insertVoipMessageSchema,
  update: updateVoipMessageSchema,
}

// Whoever may read a line reads its texts; the sender column decides nothing about who sees them.
export const voipMessageServerSpec = defineEntitySpec({
  entityName: VOIP_MESSAGE,
  subject: VOIP_MESSAGE,
  conditionColumns: [],
  parent: { spec: voipDidServerSpec, fk: voipMessages.voipDidId },
  table: voipMessages,
  schemas: {
    insert: insertVoipMessageSchema,
    update: updateVoipMessageSchema,
    select: selectVoipMessageSchema,
  },
})
```

Delete both `visibility.ts` files:

```bash
git rm src/shared/entities/voip-dids/lib/visibility.ts src/shared/entities/voip-messages/lib/visibility.ts
```

`grep -rn "voipDidVisibility\|voipMessageVisibility" src` must return nothing.

In `src/shared/dal/server/lib/scope.ts`:

```ts
export const COMPILED_SUBJECTS: ReadonlySet<EntitySubject> = new Set<EntitySubject>(['Customer', 'CustomerNote', 'Meeting', 'Proposal', 'VoipDid', 'VoipMessage'])
```

- [ ] **Step 4: The rules**

In `dispatcher.ts`, replace `can('read', 'VoipDid')` with:

```ts
    // The main line is the dispatch line. Texts are reached through their line, so this rule also decides which texts a dispatcher reads and sends.
    can('read', 'VoipDid', { isMainLine: true })
```

In `agent.ts`, replace `can('read', 'VoipDid') // resolve own sticky DID` with:

```ts
    // An agent's own line, and through it that line's texts.
    can('read', 'VoipDid', { assignedUserId: userId })
```

Rewrite the comment above the agent's `VoipCall` rules from "Row scoping (own rows only) is enforced by entity visibility predicates until these families convert." to: "Calls are still scoped by the legacy visibility predicate (own rows only); texts are reached through the agent's line."

In `system.ts`, add `| 'derived:sms-send-result'` to `SystemReason`, after `'derived:envelope-documents'`.

- [ ] **Step 5: The thread read uses the compiled filter**

In `src/shared/entities/voip-messages/dal/server/queries.ts`:
- add `import { permit } from '@/shared/dal/server/lib/permissions/permit'` and `import { voipMessageServerSpec } from '@/shared/entities/voip-messages/lib/server-spec'`;
- in `fetchThread`, replace `ctx.scope ?? undefined,` with `permit(ctx, 'read', voipMessageServerSpec).sql,`;
- replace the doc's last sentence "Visibility scope is applied via `ctx.scope`." with "The caller's read rules decide which lines' texts come back."

- [ ] **Step 6: The sender, and Twilio's answer under the system context**

In `src/shared/services/voip/voip-messages.service.ts`:

(a) Add `import { systemContext } from '@/shared/dal/server/lib/contexts'`.

(b) In `SendOutboundInput`, replace the `agentUserId` comment with `/** Who sent it: the staff member, or null for an automatic text. */`.

(c) In `SendFromMainLineInput`, add:

```ts
  /** The staff member who typed it; absent for an automatic text. */
  agentUserId?: string | null
```

In `sendFromMainLine`, pass `agentUserId: input.agentUserId ?? null` instead of `agentUserId: null`. Change its doc to `/** Every main-line text leaves here. A staff reply names its sender; an automatic text has none. */`.

(d) In `sendOutbound`, both `voipMessageCrud.update(ctx, …)` calls become `voipMessageCrud.update(SEND_RESULT_CONTEXT, …)`, with this constant above `sendOutbound`:

```ts
// Twilio's answer is the server's to record: a sender may create texts without being allowed to edit them.
const SEND_RESULT_CONTEXT = systemContext('derived:sms-send-result')
```

In `src/shared/db/schema/voip-messages.ts`, directly above `agentUserId`, add:

```ts
  // Who sent an outbound text: the staff member, or null for an automatic one. Lines, not this column, decide who sees a text.
```

- [ ] **Step 7: Run the test**

Run: `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-voip-conversations.ts`
Expected: `✅ voip rules verified`.

- [ ] **Step 8: Smoke checks D1 and D2 (dispatcher on the main line only)**

In `scripts/smoke-visit-flow.ts`:

(a) Add to the imports inside the eslint-disable block:

```ts
import type { ScopedContext } from '@/shared/dal/server/types'
import { permit } from '@/shared/dal/server/lib/permissions/permit'
import { voipDids } from '@/shared/db/schema/voip-dids'
import { defineAbilitiesFor } from '@/shared/domains/permissions/abilities'
import { voipDidServerSpec } from '@/shared/entities/voip-dids/lib/server-spec'
import { voipMessagesService } from '@/shared/services/voip/voip-messages.service'
```

(b) Below `const meetingIds: string[] = []`, add:

```ts
// A dispatcher acting through the real rules; the office account stands in as the person.
let dispatcherCtx: ScopedContext
let agentCtx: ScopedContext
```

(c) In `run()`, directly after the `taken` guard (before `customerName = …`), add:

```ts
  const officeUserId = await getSystemOwnerId()
  dispatcherCtx = { actor: { ability: defineAbilitiesFor({ id: officeUserId, role: 'dispatcher' }), userId: officeUserId }, scope: null }
  agentCtx = { actor: { ability: defineAbilitiesFor({ id: officeUserId, role: 'agent' }), userId: officeUserId }, scope: null }
```

(d) Directly above the `// 9. STOP: do-not-contact.` comment, add:

```ts
  // D. The line rules against the real database.
  at = mark()
  const lineSend = await voipMessagesService.sendFromMainLine(dispatcherCtx, { customerId, remoteE164: e164(SMOKE_PHONE), body: 'Smoke: dispatcher on the main line', agentUserId: dispatcherCtx.actor.userId })
  const [lineRow] = lineSend.success ? await db.select().from(voipMessages).where(eq(voipMessages.id, lineSend.data.messageId)) : []
  check('D1 a dispatcher texts from the main line and Twilio\'s answer is recorded', lineSend.success && lineSend.data.status === 'sent' && lineRow?.status === 'sent' && lineRow.agentUserId === dispatcherCtx.actor.userId && since(texts, at.texts).length === 1,
    lineSend.success ? `row ${lineRow?.status}, sender ${lineRow?.agentUserId ?? 'none'}` : JSON.stringify(lineSend.error))
  const [otherLine] = await db.select({ id: voipDids.id }).from(voipDids).where(eq(voipDids.isMainLine, false)).limit(1)
  if (otherLine) {
    check('D2 a dispatcher cannot reach another line', !(await permit(dispatcherCtx, 'read', voipDidServerSpec).probe(otherLine.id)) && await permit(dispatcherCtx, 'read', voipDidServerSpec).probe(mainLine.data.id), `other line ${otherLine.id}`)
  }
  else {
    gap('D2 a dispatcher cannot reach another line', 'the dev database has no line besides the main line; the rule is covered by verify-voip-conversations.ts')
  }
```

`customerId` and `mainLine` are the names `run()` already uses. If `customerId` is typed `string | null` there, pass `customerId!`.

- [ ] **Step 9: Static checks and every verify script**

Run:
```bash
pnpm eslint --fix <files> && pnpm tsc && pnpm lint
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-voip-conversations.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-messages.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/smoke-visit-flow.ts
```

Expected:
- all pass;
- `pnpm tsc` also proves `src/shared/domains/permissions/type-checks/must-not-compile.ts` still holds;
- the smoke run keeps every earlier PASS and adds D1 (and D2, or its GAP).

- [ ] **Step 10: Commit** every file in **Files** (with `git rm` for the two deleted files): `refactor(permissions): the VoIP lines and texts on the CASL compiler; a text is reached through its line`.

---

### Task 2: Schema

**Files:**
- Create:
  - `src/shared/db/schema/voip-conversations.ts`
  - `src/shared/modules/meetings/messages/schemas/visit-message-overrides.ts`
- Modify:
  - `src/shared/db/schema/meetings.ts`
  - `src/shared/db/schema/app-settings.ts`
  - `src/shared/db/schema/index.ts`
  - `src/shared/entities/meetings/lib/server-spec.ts`
  - `src/shared/entities/meetings/dal/server/crud.ts` (the `duplicate` omit list)

**Interfaces:**
- Produces:
  - table `voipConversations`, type `VoipConversation`, `insertVoipConversationSchema`;
  - columns `meetings.homeownerInviteRefusedAt` and `meetings.visitMessageOverridesJSON`;
  - `visitMessageOverridesSchema` and `VisitMessageOverrides`.

- [ ] **Step 1: `voip-conversations.ts`**

```ts
import type z from 'zod'
import { pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { createInsertSchema, createSelectSchema } from 'drizzle-zod'
import { createdAt, id, updatedAt } from '../lib/schema-helpers'
import { voipDids } from './voip-dids'

// What the team decided about one conversation: a line and a number. Everything about its texts is read from voip_messages.
export const voipConversations = pgTable('voip_conversations', {
  id,
  voipDidId: uuid('voip_did_id').notNull().references(() => voipDids.id, { onDelete: 'cascade' }),
  remoteE164: text('remote_e164').notNull(),
  // A homeowner text after this time brings the conversation back; our own texts do not.
  archivedAt: timestamp('archived_at', { mode: 'string', withTimezone: true }),
  // Shared by the team: one person reading a conversation reads it for everyone.
  lastReadAt: timestamp('last_read_at', { mode: 'string', withTimezone: true }),
  createdAt,
  updatedAt,
}, table => ({
  uniqLineRemote: uniqueIndex('voip_conversations_line_remote_uniq').on(table.voipDidId, table.remoteE164),
}))

export const selectVoipConversationSchema = createSelectSchema(voipConversations)
export type VoipConversation = z.infer<typeof selectVoipConversationSchema>

export const insertVoipConversationSchema = createInsertSchema(voipConversations).pick({ voipDidId: true, remoteE164: true })
```

- [ ] **Step 2: The per-visit wording schema**

`src/shared/modules/meetings/messages/schemas/visit-message-overrides.ts`:

```ts
import z from 'zod'

import { visitMessageTemplateKeys } from '@/shared/modules/meetings/messages/constants/kinds'

/** Wording changed for one visit, keyed like the team templates. A key that is absent uses the team's wording. */
export const visitMessageOverridesSchema = z.partialRecord(z.enum(visitMessageTemplateKeys), z.string().trim().min(1).max(1600))
export type VisitMessageOverrides = z.infer<typeof visitMessageOverridesSchema>
```

- [ ] **Step 3: The meeting columns**

In `src/shared/db/schema/meetings.ts`:
- add `import type { VisitMessageOverrides } from '@/shared/modules/meetings/messages/schemas/visit-message-overrides'` with the file's other type imports;
- directly after the `homeownerInvitedAt` line, add:

```ts
  // Google refused the email on file as a guest; the event exists without the homeowner until a sync adds them.
  homeownerInviteRefusedAt: timestamp('homeowner_invite_refused_at', { mode: 'string', withTimezone: true }),
```
- directly after the `flowStateJSON` line, add:

```ts
  // Sits over the team's templates for this visit only; it moves to a reschedule's replacement with the invite.
  visitMessageOverridesJSON: jsonb('visit_message_overrides_json').$type<VisitMessageOverrides>(),
```

In `src/shared/entities/meetings/lib/server-spec.ts`:
- add `homeownerInviteRefusedAt: true,` to `SERVER_OWNED_COLUMNS`;
- add `import { visitMessageOverridesSchema } from '@/shared/modules/meetings/messages/schemas/visit-message-overrides'`;
- replace the one `updateMeetingSchema` line with:

```ts
// The jsonb column infers as any JSON; the shape is checked here and the wording by the crud update hook.
const updateMeetingSchema = insertMeetingSchema.partial().extend({ visitMessageOverridesJSON: visitMessageOverridesSchema.nullable().optional() })
```

In `src/shared/entities/meetings/dal/server/crud.ts`, add `'homeownerInviteRefusedAt',` and `'visitMessageOverridesJSON',` to the `duplicate` omit list next to `'homeownerInvitedAt'`. A copy is a new visit, with no invite history and the team's wording.

- [ ] **Step 4: `app_settings.updated_at` on the shared helper**

In `src/shared/db/schema/app-settings.ts`:
- replace the `updatedAt: timestamp('updated_at', …).defaultNow().notNull(),` line with `updatedAt,`;
- add `import { updatedAt } from '../lib/schema-helpers'`;
- drop `timestamp` from the `drizzle-orm/pg-core` import if nothing else uses it.

The column definition is identical, so no DDL. The helper's `$onUpdate` moves `updatedAt` on every save, which Task 9's stale-save check reads.

- [ ] **Step 5: Exports**

In `src/shared/db/schema/index.ts`, next to the other voip exports:

```ts
export * from './voip-conversations'
```

- [ ] **Step 6: Static checks**

Run: `pnpm tsc && pnpm lint`
Expected: pass.

- [ ] **Step 7: OWNER GATE: push to dev**

Stop and ask the owner to run `pnpm db:push:dev`, showing the statements to expect:
- `CREATE TABLE "voip_conversations"` with `voip_conversations_line_remote_uniq` and the `voip_did_id` foreign key (cascade);
- `ALTER TABLE "meetings" ADD COLUMN "homeowner_invite_refused_at" timestamp with time zone`;
- `ALTER TABLE "meetings" ADD COLUMN "visit_message_overrides_json" jsonb`;
- nothing for `app_settings`.

Anything that drops or truncates is a stop: the owner aborts. Index churn that recreates an identical index is safe. Do not continue until the owner confirms the push.

- [ ] **Step 8: Commit** every file in **Files**: `feat(visit-messages): voip conversations, per-visit wording and the refused invite in the schema`.

---

### Task 2b: Texts move into the VoIP module (a pure move)

Owner ruling Q20 (a′), 2026-10-14: the conversation unit lives in `src/shared/modules/voip/conversations/`, and `entities/voip-messages` moves to `src/shared/modules/voip/messages/` with it, as the conversation's coupled child. Consumers move in the same commit and the old folder is deleted. The text service moves too, because `voip_messages` rows are its subject. Leaving it in `services/voip` would make `services/voip` and `modules/voip` import each other. Behavior does not change.

**Files:**
- Move with `git mv`:

  | From | To |
  |---|---|
  | `src/shared/entities/voip-messages/lib/server-spec.ts` | `src/shared/modules/voip/messages/server-spec.ts` |
  | `src/shared/entities/voip-messages/lib/constants.ts` | `src/shared/modules/voip/messages/lib/constants.ts` |
  | `src/shared/entities/voip-messages/dal/server/crud.ts` | `src/shared/modules/voip/messages/dal/server/crud.ts` |
  | `src/shared/entities/voip-messages/dal/server/queries.ts` | `src/shared/modules/voip/messages/dal/server/queries.ts` |
  | `src/shared/entities/voip-messages/dal/server/mutations.ts` | `src/shared/modules/voip/messages/dal/server/mutations.ts` |
  | `src/shared/entities/voip-messages/schemas/index.ts` | `src/shared/modules/voip/messages/schemas/index.ts` |
  | `src/shared/entities/voip-messages/types.ts` | `src/shared/modules/voip/messages/types.ts` |
  | `src/shared/services/voip/voip-messages.service.ts` | `src/shared/modules/voip/messages/service.ts` |

- Modify (imports only, plus the service rename):
  - `src/shared/dal/server/specs.ts`
  - `src/shared/domains/permissions/specs.ts`
  - `src/shared/domains/permissions/abilities.ts`
  - `src/shared/modules/meetings/messages/lib/deliver-visit-text.ts`
  - `src/shared/modules/meetings/business/service.ts`
  - `src/app/api/webhooks/twilio/route.ts`
  - `src/shared/services/providers/twilio/client.ts` (comment)
  - `src/shared/services/providers/twilio/constants/index.ts` (comment)
  - `scripts/verify-voip-conversations.ts`
  - `scripts/smoke-visit-flow.ts`

**Interfaces:**
- Produces:
  - `voipMessageServerSpec` at `@/shared/modules/voip/messages/server-spec`;
  - `voipMessageCrud`, the queries and the mutations at `@/shared/modules/voip/messages/dal/server/*`;
  - `VOIP_MESSAGE` at `@/shared/modules/voip/messages/lib/constants`;
  - `voipMessageService`, renamed from `voipMessagesService` to the modules' singular naming, at `@/shared/modules/voip/messages/service`.

- [ ] **Step 1: Move the files**

```bash
mkdir -p src/shared/modules/voip/messages/lib src/shared/modules/voip/messages/dal/server src/shared/modules/voip/messages/schemas
git mv src/shared/entities/voip-messages/lib/server-spec.ts src/shared/modules/voip/messages/server-spec.ts
git mv src/shared/entities/voip-messages/lib/constants.ts src/shared/modules/voip/messages/lib/constants.ts
git mv src/shared/entities/voip-messages/dal/server/crud.ts src/shared/modules/voip/messages/dal/server/crud.ts
git mv src/shared/entities/voip-messages/dal/server/queries.ts src/shared/modules/voip/messages/dal/server/queries.ts
git mv src/shared/entities/voip-messages/dal/server/mutations.ts src/shared/modules/voip/messages/dal/server/mutations.ts
git mv src/shared/entities/voip-messages/schemas/index.ts src/shared/modules/voip/messages/schemas/index.ts
git mv src/shared/entities/voip-messages/types.ts src/shared/modules/voip/messages/types.ts
git mv src/shared/services/voip/voip-messages.service.ts src/shared/modules/voip/messages/service.ts
```

`src/shared/entities/voip-messages` must now be empty. Remove the empty directory.

- [ ] **Step 2: Point every import at the new homes**

The import replacements:

| Old | New |
|---|---|
| `@/shared/entities/voip-messages/lib/server-spec` | `@/shared/modules/voip/messages/server-spec` |
| `@/shared/entities/voip-messages/lib/constants` | `@/shared/modules/voip/messages/lib/constants` |
| `@/shared/entities/voip-messages/dal/server/` | `@/shared/modules/voip/messages/dal/server/` |
| `@/shared/entities/voip-messages/schemas` | `@/shared/modules/voip/messages/schemas` |
| `@/shared/entities/voip-messages/types` | `@/shared/modules/voip/messages/types` |
| `@/shared/services/voip/voip-messages.service` | `@/shared/modules/voip/messages/service` |

In `server-spec.ts`, replace `import { VOIP_MESSAGE } from './constants'` with `import { VOIP_MESSAGE } from '@/shared/modules/voip/messages/lib/constants'`, as `proposals/media/server-spec.ts` does.

In `service.ts`:
- rename `createVoipMessagesService` to `createVoipMessageService`;
- rename the export `voipMessagesService` to `voipMessageService`;
- rename every caller to match (`route.ts`, `meetings/business/service.ts`, `deliver-visit-text.ts`, `smoke-visit-flow.ts`).

In the two Twilio provider comments, replace "voip-messages.service" / "The voip-messages service" with "the voip message service" (`modules/voip/messages/service.ts`). Change nothing else in those comments.

Edit with the Edit tool or `sed -i` (some files are CRLF), then check `git diff --shortstat` per file.

- [ ] **Step 3: Nothing points at the old homes**

Run:

```bash
grep -rn "entities/voip-messages\|services/voip/voip-messages\|voipMessagesService\|createVoipMessagesService" src scripts
```

Expected: no output.

- [ ] **Step 4: Static checks, verify scripts and smoke**

Run:

```bash
pnpm tsc && pnpm lint
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-voip-conversations.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-messages.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/smoke-visit-flow.ts
```

Expected: everything passes as it did after Task 1, with the same PASS/GAP lines (D1 and D2 included).

- [ ] **Step 5: Commit** the moves and every modified file in one call. List both the old and the new paths after `--` so the renames commit as renames: `refactor(voip): texts and their service move into the voip module; no behavior change`.

---

### Task 3: The conversation unit

**Files:**
- Create:
  - `src/shared/modules/voip/conversations/lib/constants.ts`
  - `src/shared/modules/voip/conversations/server-spec.ts`
  - `src/shared/modules/voip/conversations/dal/server/crud.ts`
  - `src/shared/modules/voip/conversations/dal/server/mutations.ts`
  - `src/shared/modules/voip/conversations/dal/server/queries.ts`
  - `scripts/backfill-voip-conversations.ts`
- Modify:
  - `src/shared/domains/permissions/abilities.ts` (`ENTITY_NAMES`)
  - `src/shared/domains/permissions/specs.ts` and `src/shared/dal/server/specs.ts` (register the spec)
  - `src/shared/domains/permissions/rules/dispatcher.ts` and `agent.ts`
  - `src/shared/modules/voip/messages/dal/server/crud.ts` (`create.after`)
  - `src/shared/modules/voip/messages/dal/server/mutations.ts` (`upsertInboundMessage`)
  - `scripts/verify-voip-conversations.ts`
  - `scripts/smoke-visit-flow.ts`

**Interfaces:**
- Produces:
  - `voipConversationServerSpec` (sub-entity of `VoipDid`, field `conversations`), `voipConversationSchemas`;
  - `voipConversationCrud`;
  - `upsertConversation({ voipDidId, remoteE164 }): Promise<void>`;
  - `getConversationByLine(ctx, { voipDidId, remoteE164 }): Promise<VoipConversation | null>`.

- [ ] **Step 1: Extend the failing test**

Append to `scripts/verify-voip-conversations.ts`, above the final `console.log`:

```ts
// Conversations: a field of their line. Dispatchers write the main line's; agents reach none in this build.
assert.equal(dispatcher.can('update', line(mainLine), 'conversations.archivedAt'), true)
assert.equal(dispatcher.can('update', line(agentLine), 'conversations.archivedAt'), false)
assert.equal(dispatcher.can('update', line(mainLine), 'label'), false)
assert.equal(agent.can('read', line(agentLine), 'conversations'), false)
assert.equal(agent.can('read', line(agentLine)), true)
const dispatcherWrites = dialect.sqlToQuery(filterFor(dispatcher, 'update', voipConversationServerSpec, ['archivedAt']))
assert.ok(dispatcherWrites.sql.includes('"is_main_line"'), dispatcherWrites.sql)
assert.equal(dialect.sqlToQuery(filterFor(agent, 'read', voipConversationServerSpec, undefined)).sql.includes('false'), true)
```

and to its imports:

```ts
import { voipConversationServerSpec } from '@/shared/modules/voip/conversations/server-spec'
```

Run: `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-voip-conversations.ts`
Expected: FAIL ("Cannot find module").

- [ ] **Step 2: The spec**

`src/shared/modules/voip/conversations/lib/constants.ts`:

```ts
// A child of VoipDid: it is the field `conversations` of the line's subject, and no grant is defined against this name.
export const VOIP_CONVERSATION = 'VoipConversation' as const
```

Add `VOIP_CONVERSATION` to `ENTITY_NAMES` in `src/shared/domains/permissions/abilities.ts` (import it like `MEETING_MESSAGE`; keep the list's order).

`src/shared/modules/voip/conversations/server-spec.ts`:

```ts
import z from 'zod'

import { defineSubEntitySpec } from '@/shared/dal/server/lib/define-spec'
import { insertVoipConversationSchema, selectVoipConversationSchema, voipConversations } from '@/shared/db/schema/voip-conversations'
import { voipDidServerSpec } from '@/shared/entities/voip-dids/lib/server-spec'
import { VOIP_CONVERSATION } from '@/shared/modules/voip/conversations/lib/constants'

// The line and the number are fixed by the first text; archive and read are the only things anyone changes.
const updateVoipConversationSchema = z.object({
  archivedAt: z.iso.datetime({ offset: true }).nullable().optional(),
  lastReadAt: z.iso.datetime({ offset: true }).nullable().optional(),
})

export const voipConversationSchemas = {
  insert: insertVoipConversationSchema,
  update: updateVoipConversationSchema,
}

export const voipConversationServerSpec = defineSubEntitySpec({
  entityName: VOIP_CONVERSATION,
  table: voipConversations,
  schemas: {
    insert: insertVoipConversationSchema,
    update: updateVoipConversationSchema,
    select: selectVoipConversationSchema,
  },
  parent: { spec: voipDidServerSpec, fk: voipConversations.voipDidId, field: 'conversations' },
})
```

Register it:
- in `src/shared/domains/permissions/specs.ts`, add `import type { voipConversationServerSpec } from '@/shared/modules/voip/conversations/server-spec'` and `| typeof voipConversationServerSpec` (alphabetical: before `voipDidServerSpec`);
- in `src/shared/dal/server/specs.ts`, add the import and `voipConversationServerSpec,` in the same place.

- [ ] **Step 3: CRUD, the upsert and the scoped read**

`src/shared/modules/voip/conversations/dal/server/crud.ts`:

```ts
import { createCrudDal } from '@/shared/dal/server/lib/create-crud-dal'
import { voipConversationServerSpec } from '@/shared/modules/voip/conversations/server-spec'

export const voipConversationCrud = createCrudDal(voipConversationServerSpec, () => ({
  hooks: {
    update: {
      // The server's clock stamps both: archived and unread are decided against texts it timestamped.
      async before(data) {
        const now = new Date().toISOString()
        return {
          ...data,
          ...(data.archivedAt ? { archivedAt: now } : {}),
          ...(data.lastReadAt ? { lastReadAt: now } : {}),
        }
      },
    },
  },
}))
```

`src/shared/modules/voip/conversations/dal/server/mutations.ts`:

```ts
import { db } from '@/shared/db'
import { voipConversations } from '@/shared/db/schema/voip-conversations'

/** The conversation a text belongs to; its first text creates it. */
export async function upsertConversation(input: { voipDidId: string, remoteE164: string }): Promise<void> {
  await db
    .insert(voipConversations)
    .values(input)
    .onConflictDoNothing({ target: [voipConversations.voipDidId, voipConversations.remoteE164] })
}
```

`src/shared/modules/voip/conversations/dal/server/queries.ts`:

```ts
import type { ScopedContext } from '@/shared/dal/server/types'
import type { VoipConversation } from '@/shared/db/schema/voip-conversations'

import { and, eq } from 'drizzle-orm'

import { permit } from '@/shared/dal/server/lib/permissions/permit'
import { db } from '@/shared/db'
import { voipConversations } from '@/shared/db/schema/voip-conversations'
import { voipConversationServerSpec } from '@/shared/modules/voip/conversations/server-spec'

export async function getConversationByLine(ctx: ScopedContext, input: { voipDidId: string, remoteE164: string }): Promise<VoipConversation | null> {
  const [row] = await db
    .select()
    .from(voipConversations)
    .where(and(
      eq(voipConversations.voipDidId, input.voipDidId),
      eq(voipConversations.remoteE164, input.remoteE164),
      permit(ctx, 'read', voipConversationServerSpec).sql,
    ))
    .limit(1)
  return row ?? null
}
```

- [ ] **Step 4: Every text joins its conversation**

`src/shared/modules/voip/messages/dal/server/crud.ts` becomes:

```ts
import { createCrudDal } from '@/shared/dal/server/lib/create-crud-dal'
import { upsertConversation } from '@/shared/modules/voip/conversations/dal/server/mutations'
import { voipMessageServerSpec } from '@/shared/modules/voip/messages/server-spec'

/** Stable CRUD handlers for the voip-messages entity. Single instance, fully typed. */
export const voipMessageCrud = createCrudDal(voipMessageServerSpec, () => ({
  hooks: {
    create: {
      // Every text on a line belongs to that line's conversation with the number.
      async after(row) {
        if (row.voipDidId) {
          await upsertConversation({ voipDidId: row.voipDidId, remoteE164: row.remoteE164 })
        }
      },
    },
  },
}))
```

In `upsertInboundMessage` (`voip/messages/dal/server/mutations.ts`), at the top of the function body (inside its `dalDbOperation`, before the message insert), add:

```ts
    // Before the insert, and on every delivery: a failure here must leave no text behind, or Twilio's retry reads as a duplicate and the reply's work is lost.
    if (input.voipDidId) {
      await upsertConversation({ voipDidId: input.voipDidId, remoteE164: input.remoteE164 })
    }
```

with `import { upsertConversation } from '@/shared/modules/voip/conversations/dal/server/mutations'`. The upsert does nothing when the row exists, so a repeated delivery costs one no-op statement.

Sent texts keep the `create.after` hook. A failed upsert there stops `sendOutbound` before Twilio is called, so no duplicate goes out. Running it in `create.before` would write ahead of the permission check.

- [ ] **Step 5: The rules**

In `dispatcher.ts`, directly after the `can('read', 'VoipDid', { isMainLine: true })` line:

```ts
    // Archive and read on the main line's conversations: a conversation's writes are its line's update of that field.
    can('update', 'VoipDid', ['conversations', 'conversations.*'], { isMainLine: true })
```

In `agent.ts`, directly after the `can('read', 'VoipDid', { assignedUserId: userId })` line:

```ts
    // An agent's own-line conversations arrive with the post-meeting build; until then an agent reaches none.
    cannot('read', 'VoipDid', ['conversations', 'conversations.*'])
```

`agentRules` must take the second `cannot` parameter: change `defineRules((can) => {` to `defineRules((can, cannot) => {`.

- [ ] **Step 6: Run the test**

Run: `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-voip-conversations.ts`
Expected: `✅ voip rules verified`.

If `agent.can('read', line(agentLine))` fails, CASL is applying the field `cannot` to the whole subject. Report it; do not widen the rule.

- [ ] **Step 7: The backfill**

`scripts/backfill-voip-conversations.ts`:

```ts
/**
 * One conversation row for every line and number that already has texts, so conversations from before the table existed open.
 * Idempotent.
 *
 *   DRIZZLE_TARGET=dev pnpm tsx scripts/backfill-voip-conversations.ts [--apply]
 */
/* eslint-disable perfectionist/sort-imports -- load-env must run before any module that reads process.env */
import './lib/load-env'
import process from 'node:process'
import { count, isNotNull } from 'drizzle-orm'
import { db } from '@/shared/db'
import { voipConversations } from '@/shared/db/schema/voip-conversations'
import { voipMessages } from '@/shared/db/schema/voip-messages'
/* eslint-enable perfectionist/sort-imports */

async function main() {
  const apply = process.argv.includes('--apply')
  const pairs = await db
    .selectDistinct({ voipDidId: voipMessages.voipDidId, remoteE164: voipMessages.remoteE164 })
    .from(voipMessages)
    .where(isNotNull(voipMessages.voipDidId))
  const [existing] = await db.select({ rows: count() }).from(voipConversations)
  console.log(`conversations with texts: ${pairs.length}; rows already: ${existing?.rows ?? 0}`)
  if (!apply) {
    console.log('dry run; pass --apply to write')
    return
  }
  if (pairs.length > 0) {
    await db
      .insert(voipConversations)
      .values(pairs.map(pair => ({ voipDidId: pair.voipDidId!, remoteE164: pair.remoteE164 })))
      .onConflictDoNothing({ target: [voipConversations.voipDidId, voipConversations.remoteE164] })
  }
  console.log('done')
}

main().then(() => process.exit(0)).catch((error) => {
  console.error(error)
  process.exit(1)
})
```

- [ ] **Step 8: Smoke check G1, and cleanup**

In `scripts/smoke-visit-flow.ts`:

(a) Add to the imports: `import { voipConversations } from '@/shared/db/schema/voip-conversations'`.

(b) Above `async function run()`, add:

```ts
// ── Gate (HV6): what the visit sheet and the conversation tab read and write ─

async function smokeConversation() {
  const mainLine = await voipDidsService.getMainLineDid()
  const [row] = mainLine.success && mainLine.data
    ? await db.select().from(voipConversations).where(and(eq(voipConversations.voipDidId, mainLine.data.id), eq(voipConversations.remoteE164, e164(SMOKE_PHONE))))
    : []
  return row
}

async function gateChecks(_visitId: string, _smokeCustomerId: string) {
  const conversation = await smokeConversation()
  check('G1 the first text made the conversation row', conversation != null && conversation.archivedAt == null, JSON.stringify(conversation ?? null))
}
```

Later tasks drop the underscore from a parameter when their checks first use it.

(c) In `run()`, directly after the step 4 `check('4 free text …', …)` line, add `await gateChecks(visit.id, customerId!)`.

(d) In `cleanup()`, before `await db.delete(customerNotes)…`, add:

```ts
  await db.delete(voipConversations).where(inArray(voipConversations.remoteE164, [e164(SMOKE_PHONE), e164(STRANGER_PHONE)]))
```

- [ ] **Step 9: Static checks and the smoke test**

Run:
```bash
pnpm eslint --fix <files> && pnpm tsc && pnpm lint
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-voip-conversations.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/smoke-visit-flow.ts
```
Expected: pass; G1 PASS.

- [ ] **Step 10: OWNER STEP: backfill dev**

Ask the owner to run `DRIZZLE_TARGET=dev pnpm tsx scripts/backfill-voip-conversations.ts`, read the counts, then run it again with `--apply`.

- [ ] **Step 11: Commit** every file in **Files**: `feat(voip): a conversation per line and number, made by its first text, reached through its line`.

---

### Task 4: Per-visit wording

**Files:**
- Create:
  - `src/shared/modules/meetings/conversations/lib/template-key-for.ts`
  - `src/shared/modules/meetings/conversations/lib/visit-text-template.ts`
  - `src/shared/modules/meetings/conversations/constants/eligibility.ts`
  - `scripts/verify-visit-gate.ts`
- Modify:
  - `src/shared/modules/meetings/conversations/lib/run-automatic-kind.ts` (shared `templateKeyFor`)
  - `src/shared/modules/meetings/conversations/lib/deliver-visit-text.ts` (`visitTextTemplate`)
  - `src/shared/modules/meetings/conversations/dal/server/queries.ts` (the context carries the overrides)
  - `src/shared/entities/meetings/dal/server/crud.ts` (update hook checks the wording)
  - `src/shared/entities/meetings/dal/server/mutations.ts` (`handOffVisit`)
  - `src/shared/domains/permissions/rules/agent.ts`
  - `src/shared/modules/meetings/conversations/service.ts` (`setOverride`, `clearOverride`, and the shared ineligible reason in `sendSummary`)
  - `src/trpc/routers/meetings.router/conversations.router.ts` (the foundation plan's Task 1 created it with `sendSummary`)
  - `scripts/smoke-visit-flow.ts`

**Interfaces:**
- Consumes (foundation plan): `meetingConversationService` and `meetingService.conversations` (Task 1, verbs only); `conversationsRouter` with `sendSummary` (Task 1); `deliverVisitText(ctx, { context, conversationId, templateKey, bodies, … })` (Task 5); `handOffVisit` with `copyMeetingConversations` (Task 4).
- Produces:
  - `templateKeyFor(kind: VisitMessageSequenceKind, variant: 'confirmed' | 'unconfirmed' | null): VisitMessageTemplateKey`;
  - `visitTextTemplate({ templateKey, bodies, overrides }): string`;
  - `VISIT_MESSAGES_INELIGIBLE_REASON`;
  - `meetingsRouter.conversations.setOverride({ meetingId, templateKey, body }) → null`;
  - `meetingsRouter.conversations.clearOverride({ meetingId, templateKey }) → null`;
  - `VisitMessageContext['meeting']` includes `visitMessageOverridesJSON`.

- [x] **Step 1: Write the failing test**

`scripts/verify-visit-gate.ts`:

```ts
/* eslint-disable no-console */
import assert from 'node:assert/strict'

import { VISIT_MESSAGE_TEMPLATE_DEFAULTS } from '@/shared/modules/meetings/conversations/constants/templates'
import { templateKeyFor } from '@/shared/modules/meetings/conversations/lib/template-key-for'
import { visitTextTemplate } from '@/shared/modules/meetings/conversations/lib/visit-text-template'
import { visitMessageOverridesSchema } from '@/shared/modules/meetings/conversations/schemas/visit-message-overrides'

const bodies = VISIT_MESSAGE_TEMPLATE_DEFAULTS

// templateKeyFor
assert.equal(templateKeyFor('visit_summary', null), 'visit_summary')
assert.equal(templateKeyFor('rep_confirmation', null), 'rep_confirmation')
assert.equal(templateKeyFor('day_before_reminder', 'confirmed'), 'day_before_reminder_confirmed')
assert.equal(templateKeyFor('day_before_reminder', null), 'day_before_reminder_unconfirmed')

// visitTextTemplate: the visit's own wording for exactly that template, else the team's
assert.equal(visitTextTemplate({ templateKey: 'rep_confirmation', bodies, overrides: null }), bodies.rep_confirmation)
assert.equal(visitTextTemplate({ templateKey: 'rep_confirmation', bodies, overrides: { rep_confirmation: 'Ours' } }), 'Ours')
assert.equal(visitTextTemplate({ templateKey: 'day_before_reminder_confirmed', bodies, overrides: { day_before_reminder_unconfirmed: 'Reply YES' } }), bodies.day_before_reminder_confirmed)

// The column's shape
assert.equal(visitMessageOverridesSchema.safeParse({ rep_confirmation: 'Hi' }).success, true)
assert.equal(visitMessageOverridesSchema.safeParse({ day_before_reminder: 'Hi' }).success, false)
assert.equal(visitMessageOverridesSchema.safeParse({ rep_confirmation: '   ' }).success, false)

console.log('✅ visit gate shapers verified')
```

Run: `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-gate.ts`
Expected: FAIL ("Cannot find module").

- [x] **Step 2: The two helpers, and the run uses the shared key**

`template-key-for.ts`:

```ts
import type { VisitMessageSequenceKind, VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'

/** The wording a step sends. The day-before reminder has two, by whether the homeowner already confirmed. */
export function templateKeyFor(kind: VisitMessageSequenceKind, variant: 'confirmed' | 'unconfirmed' | null): VisitMessageTemplateKey {
  if (kind !== 'day_before_reminder') {
    return kind
  }
  return variant === 'confirmed' ? 'day_before_reminder_confirmed' : 'day_before_reminder_unconfirmed'
}
```

`visit-text-template.ts`:

```ts
import type { VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitMessageOverrides } from '@/shared/modules/meetings/conversations/schemas/visit-message-overrides'

/** The words a visit text is rendered from: the visit's own edit of that exact template, else the team's current wording. */
export function visitTextTemplate(input: { templateKey: VisitMessageTemplateKey, bodies: Record<VisitMessageTemplateKey, string>, overrides: VisitMessageOverrides | null }): string {
  return input.overrides?.[input.templateKey] ?? input.bodies[input.templateKey]
}
```

In `run-automatic-kind.ts`:
- delete the local `function templateKeyFor(…) { … }`;
- import the shared one;
- drop `VisitMessageTemplateKey` from the type import if nothing else uses it.

`templateKeyFor(kind, step.variant)` still type-checks: `PausableVisitMessageKind` is a subset of `VisitMessageSequenceKind`.

- [x] **Step 3: The context carries the overrides, and delivery resolves them in one place**

In `conversations/dal/server/queries.ts`:
- add `'visitMessageOverridesJSON'` to the `VisitMessageContext['meeting']` `Pick<…>` list;
- add `visitMessageOverridesJSON: meetings.visitMessageOverridesJSON,` to the `meeting: { … }` select in `listContexts`.

In `deliver-visit-text.ts`:
- add `import { visitTextTemplate } from '@/shared/modules/meetings/conversations/lib/visit-text-template'`;
- replace `input.bodies[input.templateKey],` (the first argument of `renderVisitMessage`) with:

```ts
    visitTextTemplate({ templateKey: input.templateKey, bodies: input.bodies, overrides: meeting.visitMessageOverridesJSON }),
```

`sendSummary`, `runAutomaticKind` and the confirmation reply all reach this line, so all three send the visit's wording, with no change at any call site. `meeting` is the function's own `const { meeting, … } = input.context`.

- [x] **Step 4: Every stored wording is checked like a template**

In `src/shared/entities/meetings/dal/server/crud.ts`:
- add the imports:

```ts
import type { VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitMessageOverrides } from '@/shared/modules/meetings/conversations/schemas/visit-message-overrides'
import { validateVisitMessageTemplate } from '@/shared/modules/meetings/conversations/lib/validate-visit-message-template'
```
- below `assertSetterIsInternal`, add:

```ts
// A visit's own wording must be sendable by the same rules as the team's templates.
function assertSendableWording(overrides: VisitMessageOverrides): void {
  for (const [key, body] of Object.entries(overrides) as [VisitMessageTemplateKey, string][]) {
    const { errors } = validateVisitMessageTemplate(key, body)
    if (errors.length > 0) {
      throw new ThrowableDalError({ type: 'precondition-failed', reason: errors.map(error => error.message).join(' ') })
    }
  }
}
```
- in `update.before`, directly before `let next = data`, add:

```ts
        if (data.visitMessageOverridesJSON) {
          assertSendableWording(data.visitMessageOverridesJSON)
        }
```

In `agent.ts`, directly after `can('update', 'Meeting')`:

```ts
    // A visit's wording belongs to whoever runs the visit messages.
    cannot('update', 'Meeting', ['visitMessageOverridesJSON'])
```

- [x] **Step 5: The wording follows the visit to its new time**

In `handOffVisit` (`entities/meetings/dal/server/mutations.ts`):
- add `visitMessageOverridesJSON: meetings.visitMessageOverridesJSON,` to the `select({ … })`;
- add `visitMessageOverridesJSON: null` to the first `tx.update(meetings).set({ … })` (the original's reset).

The second update already copies everything selected onto the replacement. The `copyMeetingConversations(…, tx)` call the foundation plan added in the same transaction is untouched.

- [x] **Step 6: The ineligible reason in one place, and the service verbs**

`src/shared/modules/meetings/conversations/constants/eligibility.ts`:

```ts
export const VISIT_MESSAGES_INELIGIBLE_REASON = 'Visit messages go to upcoming, undecided, non-project meetings only.'
```

In `conversations/service.ts`, `sendSummary`'s `reason: 'Visit messages go to upcoming, undecided, non-project meetings only.'` becomes `reason: VISIT_MESSAGES_INELIGIBLE_REASON`, with its import. (`sendSummary` moved here from `business/service.ts` in the foundation plan's Task 1.)

In `src/shared/modules/meetings/conversations/service.ts`:
- add the imports:

```ts
import type { VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'

import { dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { ThrowableDalError } from '@/shared/dal/server/types'
import { meetingCrud } from '@/shared/entities/meetings/dal/server/crud'
import { VISIT_MESSAGES_INELIGIBLE_REASON } from '@/shared/modules/meetings/conversations/constants/eligibility'
import { isVisitMessageEligible } from '@/shared/modules/meetings/conversations/lib/is-visit-message-eligible'
```
  (merge any import the file already has, such as `dalVerifySuccess` and `ThrowableDalError`);
- above `export const meetingConversationService`, add:

```ts
// The scoped read is the visibility check; eligibility is the visit messages' own.
async function eligibleMeeting(ctx: ScopedContext, meetingId: string) {
  const meeting = dalVerifySuccess(await meetingCrud.getById(ctx, { id: meetingId }))
  if (!meeting) {
    throw new ThrowableDalError({ type: 'not-found' })
  }
  if (!isVisitMessageEligible(meeting, new Date())) {
    throw new ThrowableDalError({ type: 'precondition-failed', reason: VISIT_MESSAGES_INELIGIBLE_REASON })
  }
  return meeting
}
```
- add to the literal:

```ts
  /** One template's wording for this visit; its other edits stay. The meeting update's hook checks the words. */
  async setOverride(ctx: ScopedContext, input: { meetingId: string, templateKey: VisitMessageTemplateKey, body: string }): Promise<DalReturn<null>> {
    return dalDbOperation(async () => {
      const meeting = await eligibleMeeting(ctx, input.meetingId)
      const overrides = { ...meeting.visitMessageOverridesJSON, [input.templateKey]: input.body }
      dalVerifySuccess(await meetingCrud.update(ctx, { id: meeting.id, data: { visitMessageOverridesJSON: overrides } }))
      return null
    })
  },

  async clearOverride(ctx: ScopedContext, input: { meetingId: string, templateKey: VisitMessageTemplateKey }): Promise<DalReturn<null>> {
    return dalDbOperation(async () => {
      const meeting = await eligibleMeeting(ctx, input.meetingId)
      const { [input.templateKey]: _cleared, ...rest } = meeting.visitMessageOverridesJSON ?? {}
      const remaining = Object.keys(rest).length > 0 ? rest : null
      dalVerifySuccess(await meetingCrud.update(ctx, { id: meeting.id, data: { visitMessageOverridesJSON: remaining } }))
      return null
    })
  },
```

Two people editing different templates of one visit at the same instant can lose one edit (read, merge, write). That is accepted.

- [x] **Step 7: The router**

In `src/trpc/routers/meetings.router/conversations.router.ts` (it holds `sendSummary` today):
- add `import { visitMessageTemplateKeys } from '@/shared/modules/meetings/conversations/constants/kinds'` and, below the imports:

```ts
const templateInput = z.object({ meetingId: z.string().uuid(), templateKey: z.enum(visitMessageTemplateKeys) })
```
- add to `createTRPCRouter({ … })`, after `sendSummary`:

```ts
  setOverride: visitMessagesWriteProcedure
    .input(templateInput.extend({ body: z.string().trim().min(1).max(1600) }))
    .mutation(async ({ ctx, input }) => dalToTrpc(await meetingService.conversations.setOverride(ctx, input))),
  clearOverride: visitMessagesWriteProcedure
    .input(templateInput)
    .mutation(async ({ ctx, input }) => dalToTrpc(await meetingService.conversations.clearOverride(ctx, input))),
```

The router is already registered in `meetings.router/index.ts` as `conversations`. Merge `z`, `dalToTrpc` and `visitMessagesWriteProcedure` with the imports the file already has.

- [x] **Step 8: Smoke checks G4 and G9**

In `scripts/smoke-visit-flow.ts`:

(a) Add to the imports: `import { VISIT_MESSAGE_TEMPLATE_DEFAULTS } from '@/shared/modules/meetings/conversations/constants/templates'`.

(b) Rename `gateChecks`' first parameter `_visitId` to `visitId`, and append to its body:

```ts
  const bad = await meetingService.conversations.setOverride(dispatcherCtx, { meetingId: visitId, templateKey: 'day_before_reminder_unconfirmed', body: 'Hi {{first_name}}, see you soon.' })
  const good = await meetingService.conversations.setOverride(dispatcherCtx, { meetingId: visitId, templateKey: 'rep_confirmation', body: `${VISIT_MESSAGE_TEMPLATE_DEFAULTS.rep_confirmation} (smoke)` })
  const stored = (await readMeeting(visitId)).visitMessageOverridesJSON
  check('G4 per-visit wording is checked like a template and stored by template', !bad.success && bad.error.type === 'precondition-failed' && good.success && stored?.rep_confirmation?.endsWith('(smoke)') === true && stored.day_before_reminder_unconfirmed === undefined,
    `bad ${bad.success ? 'accepted' : bad.error.type}, good ${good.success ? 'stored' : JSON.stringify(good.error)}`)
```

(c) After step 7's `check('7b …', …)` line, add:

```ts
  check('G9 the visit\'s wording moves to its new time', replacement.visitMessageOverridesJSON?.rep_confirmation?.endsWith('(smoke)') === true && original.visitMessageOverridesJSON == null,
    `replacement ${JSON.stringify(replacement.visitMessageOverridesJSON)}, original ${JSON.stringify(original.visitMessageOverridesJSON)}`)
```

`readMeeting` returns the full row, so the new column is on it.

- [x] **Step 9: Run the tests**

Run:
```bash
pnpm eslint --fix <files> && pnpm tsc && pnpm lint
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-gate.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-messages.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-voip-conversations.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/smoke-visit-flow.ts
```
Expected: all pass; G4 and G9 PASS.

- [x] **Step 10: Commit** every file in **Files**: `feat(visit-messages): wording edited for one visit, checked like a template, sent by both senders and moved with a reschedule`.

---

### Task 5: The refused invite is recorded

**Files:**
- Modify:
  - `src/shared/entities/meetings/dal/server/mutations.ts` (two writes; `handOffVisit` moves the refusal)
  - `src/shared/services/scheduling.service.ts` (the 400 handling, around L294–309)

**Interfaces:**
- Produces: `recordHomeownerInviteRefusal(meetingId)` and `clearHomeownerInviteRefusal(meetingId)`.

- [x] **Step 1: The two writes**

In `entities/meetings/dal/server/mutations.ts`:

```ts
/** Plain writes, not crud updates: the calendar sync calls these, and a crud update would dispatch another sync. */
export async function recordHomeownerInviteRefusal(meetingId: string): Promise<void> {
  await db.update(meetings).set({ homeownerInviteRefusedAt: new Date().toISOString() }).where(eq(meetings.id, meetingId))
}

export async function clearHomeownerInviteRefusal(meetingId: string): Promise<void> {
  await db.update(meetings).set({ homeownerInviteRefusedAt: null }).where(and(eq(meetings.id, meetingId), isNotNull(meetings.homeownerInviteRefusedAt)))
}
```

Add any missing `and` / `isNotNull` imports.

In `handOffVisit`:
- add `homeownerInviteRefusedAt: meetings.homeownerInviteRefusedAt,` to the select;
- add `homeownerInviteRefusedAt: null` to the original's reset.

The refusal belongs to the invite, which moves. Task 4 added `visitMessageOverridesJSON` to the same select and reset; the foundation plan's `copyMeetingConversations(…, tx)` call stays as it is.

- [x] **Step 2: Written by the sync**

In `scheduling.service.ts`, in the block that catches Google's 400 on the homeowner guest:
- after the retry `await write({ … })`, add:

```ts
    await recordHomeownerInviteRefusal(meetingId)
```
- in the success path of the same `try`, directly after `await write(payload)`, add:

```ts
    // The next sync that adds the homeowner (a corrected email triggers one) clears an earlier refusal.
    if (homeownerEmail) {
      await clearHomeownerInviteRefusal(meetingId)
    }
```

Use the function's own variable for the meeting id. If it is named differently, use that name; do not rename it.

- [x] **Step 3: Static checks and the smoke test**

Run: `pnpm tsc && pnpm lint && pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/smoke-visit-flow.ts`
Expected: pass. The calendar checks 1d, 6, 7b and R1–R3 prove the sync still writes as before.

- [x] **Step 4: Commit** both files: `feat(calendar): a refused homeowner guest is recorded on the meeting and cleared by the sync that adds them`.

---

### Task 6: The list meter, one recipient rule, and the dispatcher grant

The run, the list meter and the visit sheet must agree on every step. The foundation plan's run picks each recipient's main-line conversation and plans from that conversation's visit messages plus manual skips. This task names those two rules once, makes the run use them, and builds the meter on them.

**Files:**
- Create:
  - `src/shared/modules/meetings/conversations/constants/visit-page.ts`
  - `src/shared/modules/meetings/conversations/lib/pick-recipient-conversations.ts`
  - `src/shared/modules/meetings/conversations/lib/recipient-visit-messages.ts`
  - `src/shared/modules/meetings/conversations/dal/server/visit-meters.ts`
- Modify:
  - `src/shared/modules/meetings/conversations/dal/server/queries.ts` (`listVisitMessageContextsByIds`)
  - `src/shared/modules/meetings/conversations/dal/server/meeting-conversations.ts` (`listRecipientConversations` uses the pick)
  - `src/shared/modules/meetings/conversations/lib/run-automatic-kind.ts` (the run uses `recipientVisitMessages`)
  - `src/shared/modules/voip/messages/dal/server/queries.ts` (`listLastTexts`, `listTextsByIds`)
  - `src/shared/entities/meetings/dal/server/queries.ts` (`MeetingListRow.visitMeter`)
  - `src/shared/entities/customers/types/pipeline-item.ts` (`meetingVisitMeter`)
  - `src/shared/entities/customers/dal/server/pipeline-items.ts`
  - `src/shared/domains/permissions/rules/dispatcher.ts` (grant)
  - `src/trpc/routers/meetings.router/procedures.ts` (comment)
  - `scripts/verify-visit-gate.ts`
  - `scripts/smoke-visit-flow.ts`

**Interfaces:**
- Consumes:
  - plan 3a Task 6: `deriveVisitMeter`, `VisitMeter`, `VisitMeterDetail`, `VisitMeterFacts`;
  - foundation plan Task 4: `listMeetingConversations`, `MeetingConversationWithLine`, `resolveVisitRecipients`;
  - foundation plan Task 5: `listChainMessages`, `ChainVisitMessage`.
- Produces:
  - `pickRecipientConversations(context, used, mainLineId): MeetingConversationWithLine[]`;
  - `recipientVisitMessages(messages: ChainVisitMessage[], conversationId: string | null): ChainVisitMessage[]`. The run, the meter and the sheet all plan from it;
  - `listLastTexts(conversationIds): Promise<Map<string, LastTexts>>`, where `LastTexts = { lastInbound: { body, at } | null, lastOutbound: { at, status, failureReason } | null }`;
  - `listTextsByIds(ids): Promise<Array<Pick<VoipMessage, 'id' | 'conversationId' | 'body' | 'status' | 'deliveredAt' | 'agentUserId'>>>`;
  - `listVisitMeters(meetingIds: string[], now: Date): Promise<Map<string, VisitMeterDetail>>`;
  - `MeetingListRow.visitMeter: VisitMeter | null`;
  - `CustomerPipelineItem.meetingVisitMeter: VisitMeter | null`;
  - `VISIT_PAGE_LIVE`.

- [x] **Step 1: Extend the failing test**

Append to `scripts/verify-visit-gate.ts`, above the final `console.log`:

```ts
// pickRecipientConversations: each current recipient's main-line conversation; an old number's and another line's stay as history
const used = (patch: Partial<MeetingConversationWithLine>): MeetingConversationWithLine => ({ meetingConversationId: 'mc1', meetingId: 'm1', conversationId: 'c1', voipDidId: 'main', remoteE164: '+15555550100', ...patch })
const usedRows = [used({}), used({ meetingConversationId: 'mc2', conversationId: 'c2', remoteE164: '+15555550199' }), used({ meetingConversationId: 'mc3', conversationId: 'c3', voipDidId: 'agent-line' })]
assert.deepEqual(pickRecipientConversations({ customer: { phone: '+15555550100' } }, usedRows, 'main').map(row => row.conversationId), ['c1'])
assert.deepEqual(pickRecipientConversations({ customer: { phone: null } }, usedRows, 'main'), [])

// recipientVisitMessages: the recipient's own visit messages, plus manual skips from any of the visit's conversations
const visitMessage = (id: string, patch: Partial<ChainVisitMessage>) => ({ id, meetingId: 'm1', conversationId: 'c1', kind: 'day_before_reminder', status: 'sent', reason: null, ...patch }) as ChainVisitMessage
const recorded = [
  visitMessage('own', {}),
  visitMessage('old-number-sent', { conversationId: 'c2' }),
  visitMessage('old-number-manual-skip', { conversationId: 'c2', status: 'skipped', reason: 'manual' }),
  visitMessage('old-number-paused', { conversationId: 'c2', status: 'skipped', reason: 'paused' }),
]
assert.deepEqual(recipientVisitMessages(recorded, 'c1').map(message => message.id), ['own', 'old-number-manual-skip'])
assert.deepEqual(recipientVisitMessages(recorded, null), [])
```

with these imports added:

```ts
import type { ChainVisitMessage } from '@/shared/modules/meetings/conversations/dal/server/queries'
import type { MeetingConversationWithLine } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'

import { pickRecipientConversations } from '@/shared/modules/meetings/conversations/lib/pick-recipient-conversations'
import { recipientVisitMessages } from '@/shared/modules/meetings/conversations/lib/recipient-visit-messages'
```

Run: `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-gate.ts`
Expected: FAIL ("Cannot find module").

- [x] **Step 2: The two rules, named once, and the run uses them**

`src/shared/modules/meetings/conversations/lib/pick-recipient-conversations.ts`:

```ts
import type { MeetingConversationWithLine } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'

import { resolveVisitRecipients } from '@/shared/modules/meetings/conversations/lib/resolve-visit-recipients'

/** The conversations a visit texts now, from the ones it uses: each current recipient's main-line conversation. A moved number's stays as history. */
export function pickRecipientConversations(
  context: Parameters<typeof resolveVisitRecipients>[0],
  used: MeetingConversationWithLine[],
  mainLineId: string,
): MeetingConversationWithLine[] {
  const recipients = new Set(resolveVisitRecipients(context).map(recipient => recipient.remoteE164))
  return used.filter(row => row.voipDidId === mainLineId && recipients.has(row.remoteE164))
}
```

`src/shared/modules/meetings/conversations/lib/recipient-visit-messages.ts`:

```ts
import type { ChainVisitMessage } from '@/shared/modules/meetings/conversations/dal/server/queries'

/**
 * The visit messages that decide one recipient's steps: those recorded on its conversation, plus manual skips from any
 * of the visit's conversations, since a skip covers every recipient. No recipient has none.
 */
export function recipientVisitMessages(messages: ChainVisitMessage[], conversationId: string | null): ChainVisitMessage[] {
  if (conversationId === null) {
    return []
  }
  return messages.filter(message => message.conversationId === conversationId || (message.status === 'skipped' && message.reason === 'manual'))
}
```

In `dal/server/meeting-conversations.ts`, `listRecipientConversations` becomes:

```ts
/** The ones a visit texts now, read for one visit. */
export async function listRecipientConversations(context: VisitMessageContext, mainLineId: string): Promise<MeetingConversationWithLine[]> {
  return pickRecipientConversations(context, await listMeetingConversations([context.meeting.id]), mainLineId)
}
```

Import `pickRecipientConversations`. Keep the `resolveVisitRecipients` import only if `addRecipientConversations` still uses it.

In `lib/run-automatic-kind.ts`, in the `planVisitMessages({ … })` call inside the per-target loop, replace the comment line and the `messages: target ? chainMessages.filter(…) : [],` line with:

```ts
          messages: recipientVisitMessages(chainMessages, target?.conversationId ?? null),
```

and import `recipientVisitMessages`.

Run the test. Expected: `✅ visit gate shapers verified`. Then `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-messages.ts`, which still passes: the run behaves as before.

- [x] **Step 3: Two batched text reads on the VoIP side**

Append to `src/shared/modules/voip/messages/dal/server/queries.ts` (add `inArray` to its drizzle import, and the `VoipMessage` type import if the file lacks it):

```ts
export interface LastTexts {
  lastInbound: { body: string, at: string } | null
  lastOutbound: { at: string, status: VoipMessage['status'], failureReason: string | null } | null
}

/**
 * Each conversation's latest homeowner text and latest outbound text, in two reads. The outbound text's failure says
 * whether the number can take texts now. Unscoped: callers have checked the meetings or the conversation.
 */
export async function listLastTexts(conversationIds: string[]): Promise<Map<string, LastTexts>> {
  const lastTexts = new Map<string, LastTexts>(conversationIds.map(id => [id, { lastInbound: null, lastOutbound: null }]))
  if (conversationIds.length === 0) {
    return lastTexts
  }
  const latest = (direction: 'inbound' | 'outbound') => db
    .selectDistinctOn([voipMessages.conversationId], {
      conversationId: voipMessages.conversationId,
      body: voipMessages.body,
      at: voipMessages.createdAt,
      status: voipMessages.status,
      failureReason: voipMessages.failureReason,
    })
    .from(voipMessages)
    .where(and(inArray(voipMessages.conversationId, conversationIds), eq(voipMessages.direction, direction)))
    .orderBy(voipMessages.conversationId, desc(voipMessages.createdAt))
  const [inbound, outbound] = await Promise.all([latest('inbound'), latest('outbound')])
  for (const text of inbound) {
    lastTexts.get(text.conversationId)!.lastInbound = { body: text.body, at: text.at }
  }
  for (const text of outbound) {
    lastTexts.get(text.conversationId)!.lastOutbound = { at: text.at, status: text.status, failureReason: text.failureReason }
  }
  return lastTexts
}

/** The texts behind visit messages, by id. Unscoped: the caller has checked the meeting. */
export async function listTextsByIds(ids: string[]): Promise<Array<Pick<VoipMessage, 'id' | 'conversationId' | 'body' | 'status' | 'deliveredAt' | 'agentUserId'>>> {
  if (ids.length === 0) {
    return []
  }
  return db
    .select({
      id: voipMessages.id,
      conversationId: voipMessages.conversationId,
      body: voipMessages.body,
      status: voipMessages.status,
      deliveredAt: voipMessages.deliveredAt,
      agentUserId: voipMessages.agentUserId,
    })
    .from(voipMessages)
    .where(inArray(voipMessages.id, ids))
}
```

`conversationId` is NOT NULL since the foundation plan's Task 7, so the map keys are strings.

- [x] **Step 4: The page flag and the contexts-by-ids read**

`constants/visit-page.ts`:

```ts
/** False until the home visit page ships, so the Opened strip never waits on a page nobody can open. */
export const VISIT_PAGE_LIVE = false
```

In `conversations/dal/server/queries.ts`, below `getVisitMessageContext`:

```ts
export async function listVisitMessageContextsByIds(meetingIds: string[]): Promise<VisitMessageContext[]> {
  if (meetingIds.length === 0) {
    return []
  }
  return listContexts(inArray(meetings.id, meetingIds))
}
```

- [x] **Step 5: `visit-meters.ts`**

```ts
import type { VisitMeterDetail } from '@/shared/modules/meetings/conversations/types'

import { dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { getMainLineDid } from '@/shared/entities/voip-dids/dal/server/queries'
import { VISIT_PAGE_LIVE } from '@/shared/modules/meetings/conversations/constants/visit-page'
import { listMeetingConversations } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'
import { listChainMessages, listVisitMessageContextsByIds } from '@/shared/modules/meetings/conversations/dal/server/queries'
import { listPausedKinds } from '@/shared/modules/meetings/conversations/dal/server/settings'
import { deriveVisitMeter } from '@/shared/modules/meetings/conversations/lib/derive-visit-meter'
import { isVisitMessageEligible } from '@/shared/modules/meetings/conversations/lib/is-visit-message-eligible'
import { pickRecipientConversations } from '@/shared/modules/meetings/conversations/lib/pick-recipient-conversations'
import { planVisitMessages } from '@/shared/modules/meetings/conversations/lib/plan-visit-messages'
import { recipientVisitMessages } from '@/shared/modules/meetings/conversations/lib/recipient-visit-messages'
import { listLastTexts, listTextsByIds } from '@/shared/modules/voip/messages/dal/server/queries'

/**
 * The meter for each eligible meeting in a list, in a fixed number of batched reads. Ineligible meetings are absent.
 * Each meeting's own visit messages decide its strips, planned for its recipient's main-line conversation as the run
 * plans them; a reschedule chain would only change a "time changed" reason. Replies are read unscoped: callers gate on
 * `read VisitMessages`, which only roles that read the main line hold.
 */
export async function listVisitMeters(meetingIds: string[], now: Date): Promise<Map<string, VisitMeterDetail>> {
  const meters = new Map<string, VisitMeterDetail>()
  const contexts = (await listVisitMessageContextsByIds(meetingIds)).filter(context => isVisitMessageEligible(context.meeting, now))
  if (contexts.length === 0) {
    return meters
  }
  const ids = contexts.map(context => context.meeting.id)
  const [messages, pausedKinds, used, mainLine] = await Promise.all([
    listChainMessages(ids),
    listPausedKinds(),
    listMeetingConversations(ids),
    getMainLineDid(),
  ])
  const mainLineId = dalVerifySuccess(mainLine)?.id ?? null

  const plans = new Map(contexts.map((context) => {
    // One recipient today, so the meter follows the first, as the sheet's steps do.
    const recipient = mainLineId
      ? pickRecipientConversations(context, used.filter(row => row.meetingId === context.meeting.id), mainLineId)[0] ?? null
      : null
    const own = recipientVisitMessages(messages.filter(message => message.meetingId === context.meeting.id), recipient?.conversationId ?? null)
    const steps = planVisitMessages({
      meeting: { ...context.meeting, hasRep: context.rep != null },
      messages: own,
      contact: { hasPhone: recipient != null, doNotContact: context.customer?.doNotContact ?? false },
      pausedKinds,
      now,
    })
    return [context.meeting.id, { recipient, own, steps }] as const
  }))

  const plansList = [...plans.values()]
  const [lastTexts, summaryTexts] = await Promise.all([
    listLastTexts([...new Set(plansList.flatMap(plan => plan.recipient ? [plan.recipient.conversationId] : []))]),
    listTextsByIds(plansList.flatMap(plan => plan.own.flatMap(message => message.kind === 'visit_summary' && message.voipMessageId ? [message.voipMessageId] : []))),
  ])
  const textById = new Map(summaryTexts.map(text => [text.id, text]))

  for (const context of contexts) {
    const { recipient, own, steps } = plans.get(context.meeting.id)!
    const summary = steps.find(step => step.kind === 'visit_summary')
    const summaryRow = summary?.row
      ? own.find(message => message.kind === 'visit_summary' && message.createdAt === summary.row!.createdAt)
      : undefined
    const text = summaryRow?.voipMessageId ? textById.get(summaryRow.voipMessageId) : undefined
    const last = recipient ? lastTexts.get(recipient.conversationId) : undefined

    meters.set(context.meeting.id, deriveVisitMeter({
      summary: summaryRow && summary && (summary.state === 'sent' || summary.state === 'failed' || summary.state === 'sending')
        ? { status: summary.state === 'sending' ? 'pending' : summary.state, voipStatus: text?.status ?? null, at: text?.deliveredAt ?? summaryRow.createdAt }
        : null,
      firstPageOpenAt: null,
      visitPageLive: VISIT_PAGE_LIVE,
      homeownerConfirmedAt: context.meeting.homeownerConfirmedAt,
      homeownerConfirmedVia: context.meeting.homeownerConfirmedVia,
      confirmedAt: context.meeting.confirmedAt,
      lastInbound: last?.lastInbound ?? null,
      lastOutboundAt: last?.lastOutbound?.at ?? null,
      reminder: steps.find(step => step.kind === 'day_before_reminder') ?? null,
    }))
  }
  return meters
}
```

If the planner's `meeting` parameter rejects the spread (extra fields), pick the fields explicitly, as `run-automatic-kind.ts` does.

- [x] **Step 6: The meetings list**

In `src/shared/entities/meetings/dal/server/queries.ts`:
- add `import type { VisitMeter } from '@/shared/modules/meetings/conversations/types'` and `import { listVisitMeters } from '@/shared/modules/meetings/conversations/dal/server/visit-meters'`;
- in `MeetingListRow` add:

```ts
  /** Null for meetings no visit texts apply to, and for anyone without the visit-messages read. */
  visitMeter: VisitMeter | null
```
- in `listMeetings`, after the participants batch (`participantRows` and its Map), add:

```ts
    // The meter shows homeowner replies, so only someone who may read visit messages gets it.
    const meters = ctx.actor.ability.can('read', 'VisitMessages') ? await listVisitMeters(meetingIds, new Date()) : new Map()
```
- in the row object passed to `projectToReadFields`, add `visitMeter: meters.get(row.id) ?? null,`.

- [x] **Step 7: The pipeline items**

In `src/shared/entities/customers/types/pipeline-item.ts`, after `meetingConfirmedAt: string | null`:

```ts
  /** The meter for `nextMeetingId`'s visit; null when none applies or the viewer may not read visit messages. */
  meetingVisitMeter: VisitMeter | null
```

with `import type { VisitMeter } from '@/shared/modules/meetings/conversations/types'`.

In `pipeline-items.ts`:
- add `import { listVisitMeters } from '@/shared/modules/meetings/conversations/dal/server/visit-meters'`;
- add `canReadVisitMessages: boolean` to `PipelineBranchArgs`, and set it where the args are built: `canReadVisitMessages: ctx.actor.ability.can('read', 'VisitMessages'),`;
- add `meetingVisitMeter: null,` next to each `meetingConfirmedAt: null,` literal;
- in `getFreshPipelineItems`, after `repMap` is built:

```ts
  const meters = args.canReadVisitMessages
    ? await listVisitMeters([...repMap.values()].map(entry => entry.meetingId), new Date())
    : new Map()
```
- where the item sets `meetingConfirmedAt: repMap.get(row.customerId)?.meetingConfirmedAt ?? null,`, add:

```ts
      meetingVisitMeter: meters.get(repMap.get(row.customerId)?.meetingId ?? '') ?? null,
```

`pnpm tsc` lists any literal still missing the field.

- [x] **Step 8: Dispatchers on visit messages**

In `dispatcher.ts`, after `can('create', 'VoipMessage')`:

```ts
    // The pre-meeting conversations run on the main line, which every dispatcher works.
    can(['read', 'update'], 'VisitMessages')
```

In `meetings.router/procedures.ts`, replace the `visitMessagesProcedure` comment with `/** The visit-message surfaces: super-admins and dispatchers. */`.

- [x] **Step 9: Smoke check G2**

In `scripts/smoke-visit-flow.ts`:
- add the import `import { listVisitMeters } from '@/shared/modules/meetings/conversations/dal/server/visit-meters'`;
- append to `gateChecks`:

```ts
  const meter = (await listVisitMeters([visitId], new Date())).get(visitId)
  check('G2 the list meter shows the text, the confirmation and the reply waiting', meter != null && meter.texted !== 'not_sent' && meter.texted !== 'failed'
    && meter.confirmed?.via === 'sms_reply' && meter.waitingReply?.text === 'Can we make it 3pm instead?', JSON.stringify(meter ?? null))
```

The fake Twilio never sends a delivery callback, so `texted` reads `sending` or `delivered`, depending on the fake. Either passes.

- [x] **Step 10: Run the checks**

Run:
```bash
pnpm eslint --fix <files> && pnpm tsc && pnpm lint
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-gate.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-meter.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-messages.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/smoke-visit-flow.ts
```
Expected: pass; G2 PASS, and the foundation plan's S1 and C1–C3 still PASS (the run now plans through `recipientVisitMessages`).

- [x] **Step 11: Browser check (read-only)**

As a super-admin on `/dashboard/meetings`, confirm in the network tab that the `meetingsRouter.reads.list` rows carry `visitMeter`: an object for upcoming Fresh meetings, `null` for the rest. Use `/api/dev/playwright-session` if driving it with Playwright.

- [x] **Step 12: Commit** every file in **Files**: `feat(visit-messages): the visit meter on meeting and pipeline rows, one recipient rule shared with the run, and dispatchers on visit messages`.

---

### Task 7: The visit sheet read, skip and undo

**Files:**
- Create:
  - `src/shared/modules/meetings/conversations/lib/to-visit-sheet-step.ts`
  - `src/shared/modules/meetings/conversations/lib/coming-up-from.ts`
  - `src/shared/modules/meetings/conversations/lib/reply-matches-from.ts`
  - `src/shared/modules/meetings/conversations/dal/server/visit-plan.ts`
  - `src/shared/modules/voip/conversations/lib/texting-status.ts`
  - `src/shared/modules/voip/conversations/lib/line-label.ts`
- Modify:
  - `src/shared/modules/meetings/conversations/service.ts` (`forMeeting`, `skip`, `unskip`)
  - `src/shared/entities/users/dal/server/queries.ts` (`listUserNames`)
  - `src/shared/modules/voip/messages/dal/server/queries.ts` (`listConversationTexts`)
  - `src/shared/modules/voip/messages/lib/constants.ts` (`CONVERSATION_TEXT_LIMIT`)
  - `src/shared/modules/voip/conversations/dal/server/queries.ts` (`listConversationRows`)
  - `src/trpc/routers/meetings.router/conversations.router.ts`
  - `scripts/verify-visit-gate.ts`
  - `scripts/verify-voip-conversations.ts`
  - `scripts/smoke-visit-flow.ts`

**Interfaces:**
- Consumes:
  - plan 3a Task 6: `VisitSheetData`, `VisitSheetStep` (with `staleOverrideFor`), `VisitSheetConversation`, `ComingUpItem`, `VisitReplyMatch`, `sampleVisitMessageVars`;
  - plan 3a Task 5: `TextingBlockedReason`, `TEXTING_LANDLINE_REASONS` and `TEXTING_OPTED_OUT_REASONS` (in `src/shared/modules/voip/conversations/constants/texting.ts`), and `ConversationListRow` (in `src/shared/modules/voip/conversations/types.ts`);
  - Task 6: `pickRecipientConversations`, `recipientVisitMessages`, `listLastTexts`, `listTextsByIds`, `listVisitMeters`;
  - foundation plan: `listMeetingConversations`, `MeetingConversationWithLine`, `resolveVisitRecipients` (Task 4); `listChainMessages`, `ChainVisitMessage`, `meetingMessageCrud` with `meetingConversationId` (Task 5).
- Produces:
  - `meetingsRouter.conversations.forMeeting({ meetingId }) → VisitSheetData`;
  - `.skip` and `.unskip({ meetingId, kind: PausableVisitMessageKind }) → null`;
  - `loadVisitPlan(context, now): Promise<VisitPlan>`;
  - `listUserNames(ids): Promise<DalReturn<Map<string, { name: string, nickname: string | null }>>>`;
  - `textingStatus(input): { ok: true } | { ok: false, reason: TextingBlockedReason }` (Task 8 reuses it);
  - `lineLabel(line: { label: string | null, e164: string }): string` (Task 8 reuses it);
  - `listConversationTexts(ctx, { conversationId, limit }): Promise<VoipMessage[]>`, newest first, scoped by the line rules (Task 8's conversation read reuses it, so the sheet's reply matches cover exactly the texts the conversation shows);
  - `listConversationRows(ctx, { conversationIds } | { customerId }): Promise<ConversationListRow[]>`, scoped by the line rules, main line first, then the newest last text (Task 8's profile list reuses it);
  - `CONVERSATION_TEXT_LIMIT` (200) in `modules/voip/messages/lib/constants.ts`;
  - `VisitSheetData.replyMatches: Record<string, VisitReplyMatch>`, keyed by `voip_messages.id`.

- [x] **Step 1: Extend the failing tests**

Append to `scripts/verify-visit-gate.ts`, above the final `console.log`:

```ts
// toVisitSheetStep
const AT = '2026-10-09T16:00:00.000Z'
const LATER = '2026-10-09T17:00:00.000Z'
const step = (patch: Partial<VisitMessageStep>): VisitMessageStep => ({
  kind: 'day_before_reminder', plannedFor: '2026-10-12T01:00:00.000Z', state: 'scheduled', reason: null, skipReason: null, late: false, variant: 'unconfirmed', row: null, ...patch,
})
const plain = toVisitSheetStep({ step: step({}), bodies, overrides: null, voip: null, actorFirstName: null })
assert.equal(plain.templateKey, 'day_before_reminder_unconfirmed')
assert.equal(plain.body, bodies.day_before_reminder_unconfirmed)
assert.deepEqual([plain.overridden, plain.staleOverrideFor], [false, null])
const edited = toVisitSheetStep({ step: step({}), bodies, overrides: { day_before_reminder_unconfirmed: 'Custom' }, voip: null, actorFirstName: null })
assert.deepEqual([edited.body, edited.overridden, edited.staleOverrideFor], ['Custom', true, null])
// The homeowner confirmed after the edit: the confirmed wording goes out, and the row says the edit will not.
const flipped = toVisitSheetStep({ step: step({ variant: 'confirmed' }), bodies, overrides: { day_before_reminder_unconfirmed: 'Custom' }, voip: null, actorFirstName: null })
assert.deepEqual([flipped.body, flipped.overridden, flipped.staleOverrideFor], [bodies.day_before_reminder_confirmed, false, 'day_before_reminder_unconfirmed'])
assert.equal(toVisitSheetStep({ step: step({}), bodies, overrides: { day_before_reminder_confirmed: 'Thanks' }, voip: null, actorFirstName: null }).staleOverrideFor, 'day_before_reminder_confirmed')
const sentRow = { kind: 'visit_summary' as const, status: 'sent' as const, reason: null, forScheduledFor: LATER, createdAt: AT }
const sent = toVisitSheetStep({ step: step({ kind: 'visit_summary', state: 'sent', row: sentRow, variant: null, plannedFor: null }), bodies, overrides: null, voip: { body: 'Hi Maria', deliveredAt: LATER }, actorFirstName: 'Dana' })
assert.deepEqual([sent.sentBody, sent.deliveredAt, sent.sentByFirstName, sent.skippedBy, sent.staleOverrideFor], ['Hi Maria', LATER, 'Dana', null, null])
const skipped = toVisitSheetStep({ step: step({ state: 'skipped', row: { ...sentRow, kind: 'day_before_reminder', status: 'skipped', reason: 'manual' } }), bodies, overrides: null, voip: null, actorFirstName: 'Dana' })
assert.deepEqual(skipped.skippedBy, { firstName: 'Dana', at: AT })
assert.equal(skipped.sentByFirstName, null)

// comingUpFrom: scheduled automatic steps that will send, rendered for the visit
const vars = sampleVisitMessageVars()
const coming = comingUpFrom({ meetingId: 'm1', steps: [step({ kind: 'visit_summary', state: 'sent', variant: null }), step({}), step({ kind: 'rep_confirmation', variant: null, skipReason: 'paused' })], bodies, overrides: null, vars })
assert.equal(coming.length, 1)
assert.equal(coming[0]!.kind, 'day_before_reminder')
assert.ok(coming[0]!.body.includes(vars.firstName))
assert.ok(!coming[0]!.body.includes('{{'))
assert.equal(comingUpFrom({ meetingId: 'm1', steps: [step({})], bodies, overrides: { day_before_reminder_unconfirmed: 'Hey {{first_name}}' }, vars })[0]!.body, `Hey ${vars.firstName}`)

// replyMatchesFrom: the YES that confirmed this visit is its conversation's last YES before the visit's confirmation reply
const T = (minute: number) => `2026-10-09T16:${String(minute).padStart(2, '0')}:00.000Z`
const inbound = [
  { id: 'v-early-yes', conversationId: 'c1', body: 'yes', createdAt: T(1) },
  { id: 'v-question', conversationId: 'c1', body: 'What time again?', createdAt: T(2) },
  { id: 'v-confirming-yes', conversationId: 'c1', body: 'Yes!', createdAt: T(3) },
  { id: 'v-late-yes', conversationId: 'c1', body: 'YES', createdAt: T(5) },
  { id: 'v-other-conversation-yes', conversationId: 'c2', body: 'yes', createdAt: T(2) },
]
const confirmationReply = (conversationId: string, minute: number, meetingId = 'm1') => ({ meetingId, conversationId, kind: 'confirmation_reply' as const, createdAt: T(minute) })
assert.deepEqual(replyMatchesFrom({ meetingId: 'm1', inbound, rows: [confirmationReply('c1', 4)] }), {
  'v-early-yes': 'unmatched',
  'v-confirming-yes': 'matched',
  'v-late-yes': 'unmatched',
  'v-other-conversation-yes': 'unmatched',
})
assert.equal(replyMatchesFrom({ meetingId: 'm1', inbound, rows: [] })['v-confirming-yes'], 'unmatched')
assert.equal(replyMatchesFrom({ meetingId: 'm2', inbound, rows: [confirmationReply('c1', 4)] })['v-confirming-yes'], 'unmatched')
assert.deepEqual(replyMatchesFrom({ meetingId: 'm1', inbound: [], rows: [confirmationReply('c1', 4)] }), {})
```

with these imports added:

```ts
import type { VisitMessageStep } from '@/shared/modules/meetings/conversations/types'

import { comingUpFrom } from '@/shared/modules/meetings/conversations/lib/coming-up-from'
import { replyMatchesFrom } from '@/shared/modules/meetings/conversations/lib/reply-matches-from'
import { sampleVisitMessageVars } from '@/shared/modules/meetings/conversations/lib/sample-visit-message-vars'
import { toVisitSheetStep } from '@/shared/modules/meetings/conversations/lib/to-visit-sheet-step'
```

Append to `scripts/verify-voip-conversations.ts`, above the final `console.log`:

```ts
// Texting state: no phone first, then no conversation to send into, then the last outbound text's failure
const ok = { hasPhone: true, hasConversation: true, doNotContact: false, lastOutboundFailure: null }
assert.deepEqual(textingStatus(ok), { ok: true })
assert.deepEqual(textingStatus({ ...ok, hasPhone: false, hasConversation: false }), { ok: false, reason: 'no_phone' })
assert.deepEqual(textingStatus({ ...ok, hasConversation: false }), { ok: false, reason: 'no_main_line' })
assert.deepEqual(textingStatus({ ...ok, doNotContact: true }), { ok: false, reason: 'opted_out' })
assert.deepEqual(textingStatus({ ...ok, lastOutboundFailure: 'twilio:21610' }), { ok: false, reason: 'opted_out' })
assert.deepEqual(textingStatus({ ...ok, lastOutboundFailure: 'twilio:30006' }), { ok: false, reason: 'landline' })
assert.deepEqual(textingStatus({ ...ok, lastOutboundFailure: 'twilio:30003' }), { ok: true })

// A line is named by its label, else its number
assert.equal(lineLabel({ label: 'Main office', e164: '+15555550100' }), 'Main office')
assert.equal(lineLabel({ label: null, e164: '+15555550100' }), formatPhone('+15555550100'))
assert.equal(lineLabel({ label: '  ', e164: '+15555550100' }), formatPhone('+15555550100'))
```

with `import { formatPhone } from '@/shared/lib/phone'`, `import { lineLabel } from '@/shared/modules/voip/conversations/lib/line-label'` and `import { textingStatus } from '@/shared/modules/voip/conversations/lib/texting-status'`.

Run both scripts. Expected: both FAIL ("Cannot find module").

- [x] **Step 2: The shapers, the texting state and the line name**

`TextingBlockedReason`, `TEXTING_LANDLINE_REASONS` and `TEXTING_OPTED_OUT_REASONS` come from plan 3a Task 5's `src/shared/modules/voip/conversations/constants/texting.ts`. Read them from there; do not add them here.

`src/shared/modules/voip/conversations/lib/texting-status.ts`:

```ts
import type { TextingBlockedReason } from '@/shared/modules/voip/conversations/constants/texting'

import { TEXTING_LANDLINE_REASONS, TEXTING_OPTED_OUT_REASONS } from '@/shared/modules/voip/conversations/constants/texting'

/**
 * Whether a text can reach this number now. `hasConversation` is false when a visit's number has no main-line
 * conversation to send into (no main line, or it moved after booking). The last outbound text's failure counts only
 * while it is the last one.
 */
export function textingStatus(input: { hasPhone: boolean, hasConversation: boolean, doNotContact: boolean, lastOutboundFailure: string | null }): { ok: true } | { ok: false, reason: TextingBlockedReason } {
  if (!input.hasPhone) {
    return { ok: false, reason: 'no_phone' }
  }
  if (!input.hasConversation) {
    return { ok: false, reason: 'no_main_line' }
  }
  if (input.doNotContact || (input.lastOutboundFailure && TEXTING_OPTED_OUT_REASONS.includes(input.lastOutboundFailure))) {
    return { ok: false, reason: 'opted_out' }
  }
  if (input.lastOutboundFailure && TEXTING_LANDLINE_REASONS.includes(input.lastOutboundFailure)) {
    return { ok: false, reason: 'landline' }
  }
  return { ok: true }
}
```

`src/shared/modules/voip/conversations/lib/line-label.ts`:

```ts
import { formatPhone } from '@/shared/lib/phone'

/** What a line is called in a conversation's header and the line switcher: its label, else its number. */
export function lineLabel(line: { label: string | null, e164: string }): string {
  return line.label?.trim() || formatPhone(line.e164)
}
```

`to-visit-sheet-step.ts`:

```ts
import type { VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitMessageOverrides } from '@/shared/modules/meetings/conversations/schemas/visit-message-overrides'
import type { VisitMessageStep, VisitSheetStep } from '@/shared/modules/meetings/conversations/types'

import { templateKeyFor } from '@/shared/modules/meetings/conversations/lib/template-key-for'
import { visitTextTemplate } from '@/shared/modules/meetings/conversations/lib/visit-text-template'

/** A planned step with its wording and who did what. `voip` and the actor belong to the step's recorded visit message. */
export function toVisitSheetStep(input: {
  step: VisitMessageStep
  bodies: Record<VisitMessageTemplateKey, string>
  overrides: VisitMessageOverrides | null
  voip: { body: string, deliveredAt: string | null } | null
  actorFirstName: string | null
}): VisitSheetStep {
  const templateKey = templateKeyFor(input.step.kind, input.step.variant)
  // Only the day-before reminder has two wordings; an edit saved for the one not in use will not go out.
  const otherKey = input.step.kind === 'day_before_reminder'
    ? templateKeyFor('day_before_reminder', input.step.variant === 'confirmed' ? 'unconfirmed' : 'confirmed')
    : null
  const row = input.step.row
  const sent = row?.status === 'sent'
  return {
    ...input.step,
    templateKey,
    body: visitTextTemplate({ templateKey, bodies: input.bodies, overrides: input.overrides }),
    overridden: input.overrides?.[templateKey] !== undefined,
    staleOverrideFor: otherKey && input.overrides?.[otherKey] !== undefined ? otherKey : null,
    sentBody: sent ? input.voip?.body ?? null : null,
    deliveredAt: sent ? input.voip?.deliveredAt ?? null : null,
    sentByFirstName: sent ? input.actorFirstName : null,
    skippedBy: row?.status === 'skipped' && row.reason === 'manual' ? { firstName: input.actorFirstName, at: row.createdAt } : null,
  }
}
```

`coming-up-from.ts`:

```ts
import type { VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitMessageOverrides } from '@/shared/modules/meetings/conversations/schemas/visit-message-overrides'
import type { ComingUpItem, VisitMessageStep, VisitMessageVars } from '@/shared/modules/meetings/conversations/types'

import { pausableVisitMessageKinds } from '@/shared/modules/meetings/conversations/constants/kinds'
import { renderVisitMessage } from '@/shared/modules/meetings/conversations/lib/render-visit-message'
import { templateKeyFor } from '@/shared/modules/meetings/conversations/lib/template-key-for'
import { visitTextTemplate } from '@/shared/modules/meetings/conversations/lib/visit-text-template'

/** The visit's automatic texts that will still go out, as the homeowner would get them now. */
export function comingUpFrom(input: {
  meetingId: string
  steps: VisitMessageStep[]
  bodies: Record<VisitMessageTemplateKey, string>
  overrides: VisitMessageOverrides | null
  vars: VisitMessageVars
}): ComingUpItem[] {
  return input.steps.flatMap((step) => {
    const kind = pausableVisitMessageKinds.find(candidate => candidate === step.kind)
    if (!kind || step.state !== 'scheduled' || step.skipReason || !step.plannedFor) {
      return []
    }
    const body = visitTextTemplate({ templateKey: templateKeyFor(kind, step.variant), bodies: input.bodies, overrides: input.overrides })
    return [{ kind, meetingId: input.meetingId, plannedFor: step.plannedFor, body: renderVisitMessage(body, input.vars, { stopLine: false }) }]
  })
}
```

`reply-matches-from.ts`:

```ts
import type { VisitReplyMatch } from '@/shared/modules/meetings/conversations/constants/visit-steps'
import type { ChainVisitMessage } from '@/shared/modules/meetings/conversations/dal/server/queries'

import { matchReplyKeyword } from '@/shared/modules/meetings/conversations/lib/match-reply-keyword'

/**
 * Which YES texts confirmed this visit; every other YES confirmed nothing here. The reply handler stores the YES,
 * confirms, then records the automatic reply as this visit's `confirmation_reply` visit message on the same
 * conversation, so the confirming YES is that conversation's last YES before that visit message. Both rows take the
 * database's clock; `homeownerConfirmedAt` takes the app server's, so it is not compared.
 */
export function replyMatchesFrom(input: {
  meetingId: string
  inbound: Array<{ id: string, conversationId: string, body: string, createdAt: string }>
  rows: Array<Pick<ChainVisitMessage, 'meetingId' | 'conversationId' | 'kind' | 'createdAt'>>
}): Record<string, VisitReplyMatch> {
  const yes = input.inbound.filter(text => matchReplyKeyword(text.body) === 'confirm')
  const matched = new Set<string>()
  for (const row of input.rows) {
    if (row.meetingId !== input.meetingId || row.kind !== 'confirmation_reply') {
      continue
    }
    const confirming = yes
      .filter(text => text.conversationId === row.conversationId && Date.parse(text.createdAt) <= Date.parse(row.createdAt))
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
      .at(-1)
    if (confirming) {
      matched.add(confirming.id)
    }
  }
  return Object.fromEntries(yes.map(text => [text.id, matched.has(text.id) ? 'matched' : 'unmatched'] as const))
}
```

A YES that confirmed an earlier time of a rescheduled visit is `unmatched` on the new time's sheet: its `confirmation_reply` belongs to the old meeting, not this one.

In `src/shared/modules/voip/messages/lib/constants.ts`, add:

```ts
/** The newest texts a conversation shows, and the window the visit sheet matches replies in. */
export const CONVERSATION_TEXT_LIMIT = 200
```

Run both scripts. Expected: `✅ visit gate shapers verified` and `✅ voip rules verified`.

- [x] **Step 3: The reads the sheet composes**

Append to `src/shared/entities/users/dal/server/queries.ts` (add `inArray` to its drizzle import):

```ts
/** Names for the people a sheet or conversation mentions, in one read. */
export async function listUserNames(ids: string[]): Promise<DalReturn<Map<string, { name: string, nickname: string | null }>>> {
  return dalDbOperation(async () => {
    const unique = [...new Set(ids)]
    if (unique.length === 0) {
      return new Map()
    }
    const rows = await db.select({ id: user.id, name: user.name, nickname: user.nickname }).from(user).where(inArray(user.id, unique))
    return new Map(rows.map(row => [row.id, { name: row.name, nickname: row.nickname }]))
  })
}
```

Match the file's existing imports for `db`, `user` and `dalDbOperation`.

Append to `src/shared/modules/voip/messages/dal/server/queries.ts`. The foundation plan deleted `fetchThread`, so add whatever imports the file now lacks: `ScopedContext`, `permit` and `voipMessageServerSpec`.

```ts
/** A conversation's newest texts, newest first. The caller's read rules decide whether its line's texts come back. */
export async function listConversationTexts(ctx: ScopedContext, input: { conversationId: string, limit: number }): Promise<VoipMessage[]> {
  return db
    .select()
    .from(voipMessages)
    .where(and(eq(voipMessages.conversationId, input.conversationId), permit(ctx, 'read', voipMessageServerSpec).sql))
    .orderBy(desc(voipMessages.createdAt))
    .limit(input.limit)
}
```

Append to `src/shared/modules/voip/conversations/dal/server/queries.ts` (add `count`, `desc`, `inArray`, `max` and `sql` to its drizzle import, plus the imports below):

```ts
import type { ConversationListRow } from '@/shared/modules/voip/conversations/types'

import { voipDids } from '@/shared/db/schema/voip-dids'
import { voipMessages } from '@/shared/db/schema/voip-messages'
import { lineLabel } from '@/shared/modules/voip/conversations/lib/line-label'

/**
 * Conversations with their line and counts, as far as the caller's line rules reach: by id (a visit's conversations)
 * or by customer link (the profile's tab). Main line first, then the newest last text.
 */
export async function listConversationRows(ctx: ScopedContext, input: { conversationIds: string[] } | { customerId: string }): Promise<ConversationListRow[]> {
  if ('conversationIds' in input && input.conversationIds.length === 0) {
    return []
  }
  const lastMessageAt = max(voipMessages.createdAt)
  const rows = await db
    .select({
      conversationId: voipConversations.id,
      lineId: voipDids.id,
      label: voipDids.label,
      e164: voipDids.e164,
      isMainLine: voipDids.isMainLine,
      messageCount: count(voipMessages.id),
      lastMessageAt,
    })
    .from(voipConversations)
    .innerJoin(voipDids, eq(voipDids.id, voipConversations.voipDidId))
    .leftJoin(voipMessages, eq(voipMessages.conversationId, voipConversations.id))
    .where(and(
      'customerId' in input ? eq(voipConversations.customerId, input.customerId) : inArray(voipConversations.id, input.conversationIds),
      permit(ctx, 'read', voipConversationServerSpec).sql,
    ))
    .groupBy(voipConversations.id, voipDids.id)
    .orderBy(desc(voipDids.isMainLine), sql`${lastMessageAt} desc nulls last`)
  return rows.map(row => ({
    conversationId: row.conversationId,
    line: { id: row.lineId, label: lineLabel(row) },
    isMainLine: row.isMainLine,
    messageCount: row.messageCount,
    lastMessageAt: row.lastMessageAt,
  }))
}
```

`src/shared/modules/meetings/conversations/dal/server/visit-plan.ts`:

```ts
import type { VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { MeetingConversationWithLine } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'
import type { ChainVisitMessage, VisitMessageContext } from '@/shared/modules/meetings/conversations/dal/server/queries'
import type { VisitMessageOverrides } from '@/shared/modules/meetings/conversations/schemas/visit-message-overrides'
import type { VisitMessageStep, VisitMessageVars } from '@/shared/modules/meetings/conversations/types'

import { dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { SYSTEM_CONTEXT } from '@/shared/dal/server/types'
import { getRescheduleChain } from '@/shared/entities/meetings/dal/server/queries'
import { getMainLineDid } from '@/shared/entities/voip-dids/dal/server/queries'
import { listMeetingConversations } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'
import { listChainMessages } from '@/shared/modules/meetings/conversations/dal/server/queries'
import { getTemplateBodies, listPausedKinds } from '@/shared/modules/meetings/conversations/dal/server/settings'
import { visitLinkFor } from '@/shared/modules/meetings/conversations/lib/deliver-visit-text'
import { displayFirstName } from '@/shared/modules/meetings/conversations/lib/display-first-name'
import { pickRecipientConversations } from '@/shared/modules/meetings/conversations/lib/pick-recipient-conversations'
import { planVisitMessages } from '@/shared/modules/meetings/conversations/lib/plan-visit-messages'
import { recipientVisitMessages } from '@/shared/modules/meetings/conversations/lib/recipient-visit-messages'
import { buildVisitMessageVars } from '@/shared/modules/meetings/conversations/lib/render-visit-message'

export interface VisitPlan {
  steps: VisitMessageStep[]
  /** Every visit message across the reschedule chain, each with its visit and conversation. */
  messages: ChainVisitMessage[]
  /** Every conversation this visit uses, with its line and number. */
  conversations: MeetingConversationWithLine[]
  /** Each current recipient's main-line conversation. The steps are planned for the first; a skip is recorded on each. */
  recipients: MeetingConversationWithLine[]
  bodies: Record<VisitMessageTemplateKey, string>
  overrides: VisitMessageOverrides | null
  vars: VisitMessageVars
}

/** Everything the sheet shows about one visit's texts, across its reschedule chain. The caller has already checked the meeting. */
export async function loadVisitPlan(context: VisitMessageContext, now: Date): Promise<VisitPlan> {
  const chain = await getRescheduleChain(SYSTEM_CONTEXT, { meetingId: context.meeting.id })
  const [messages, pausedKinds, bodies, conversations, mainLine] = await Promise.all([
    listChainMessages(chain.success ? chain.data : [context.meeting.id]),
    listPausedKinds(),
    getTemplateBodies(),
    listMeetingConversations([context.meeting.id]),
    getMainLineDid(),
  ])
  const mainLineId = dalVerifySuccess(mainLine)?.id ?? null
  const recipients = mainLineId ? pickRecipientConversations(context, conversations, mainLineId) : []
  const steps = planVisitMessages({
    meeting: { ...context.meeting, hasRep: context.rep != null },
    messages: recipientVisitMessages(messages, recipients[0]?.conversationId ?? null),
    contact: { hasPhone: recipients.length > 0, doNotContact: context.customer?.doNotContact ?? false },
    pausedKinds,
    now,
  })
  const vars = buildVisitMessageVars({
    customerName: context.customer?.name ?? null,
    specialistName: displayFirstName(context.rep),
    coordinatorName: displayFirstName(context.coordinator),
    scheduledFor: context.meeting.scheduledFor,
    visitLink: visitLinkFor(context.meeting),
    visitNote: context.meeting.visitNote,
  })
  return { steps, messages, conversations, recipients, bodies, overrides: context.meeting.visitMessageOverridesJSON, vars }
}
```

The planner input matches the run's: the same `recipientVisitMessages`, and `hasPhone` true only when there is a conversation to send into.

- [x] **Step 4: The service verbs**

In `src/shared/modules/meetings/conversations/service.ts`, add the imports (merge any the file already has):

```ts
import type { PausableVisitMessageKind } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitMessageStep, VisitSheetData } from '@/shared/modules/meetings/conversations/types'

import { isUniqueViolation } from '@/shared/db/lib/pg-errors'
import { listUserNames } from '@/shared/entities/users/dal/server/queries'
import { loadVisitPlan } from '@/shared/modules/meetings/conversations/dal/server/visit-plan'
import { listVisitMeters } from '@/shared/modules/meetings/conversations/dal/server/visit-meters'
import { comingUpFrom } from '@/shared/modules/meetings/conversations/lib/coming-up-from'
import { displayFirstName } from '@/shared/modules/meetings/conversations/lib/display-first-name'
import { replyMatchesFrom } from '@/shared/modules/meetings/conversations/lib/reply-matches-from'
import { resolveVisitRecipients } from '@/shared/modules/meetings/conversations/lib/resolve-visit-recipients'
import { toVisitSheetStep } from '@/shared/modules/meetings/conversations/lib/to-visit-sheet-step'
import { listConversationRows } from '@/shared/modules/voip/conversations/dal/server/queries'
import { textingStatus } from '@/shared/modules/voip/conversations/lib/texting-status'
import { listConversationTexts, listLastTexts, listTextsByIds } from '@/shared/modules/voip/messages/dal/server/queries'
import { CONVERSATION_TEXT_LIMIT } from '@/shared/modules/voip/messages/lib/constants'
```

Below `eligibleMeeting` (Task 4), add:

```ts
async function visitFor(ctx: ScopedContext, meetingId: string) {
  const meeting = await eligibleMeeting(ctx, meetingId)
  const context = await getVisitMessageContext(meeting.id)
  if (!context) {
    throw new ThrowableDalError({ type: 'not-found' })
  }
  return { meeting, context, plan: await loadVisitPlan(context, new Date()) }
}

async function automaticStep(ctx: ScopedContext, input: { meetingId: string, kind: PausableVisitMessageKind }) {
  const visit = await visitFor(ctx, input.meetingId)
  const step = visit.plan.steps.find(candidate => candidate.kind === input.kind)
  if (!step) {
    throw new ThrowableDalError({ type: 'not-found' })
  }
  return { ...visit, step }
}
```

Add to the literal:

```ts
  /** Everything the visit sheet shows. The meeting read is the permission check; conversations come back only as far as the viewer's lines reach. */
  async forMeeting(ctx: ScopedContext, input: { meetingId: string }): Promise<DalReturn<VisitSheetData>> {
    return dalDbOperation(async () => {
      const [{ meeting, context, plan }, meters] = await Promise.all([
        visitFor(ctx, input.meetingId),
        listVisitMeters([input.meetingId], new Date()),
      ])
      const meter = meters.get(meeting.id)
      if (!meter) {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: VISIT_MESSAGES_INELIGIBLE_REASON })
      }
      const recipient = plan.recipients[0] ?? null
      const rowFor = (step: VisitMessageStep) => step.row ? plan.messages.find(message => message.kind === step.kind && message.createdAt === step.row!.createdAt) : undefined
      const rows = plan.steps.map(rowFor)

      const [texts, conversations, lastTexts] = await Promise.all([
        listTextsByIds(rows.flatMap(row => row?.voipMessageId ? [row.voipMessageId] : [])),
        listConversationRows(ctx, { conversationIds: plan.conversations.map(row => row.conversationId) }),
        listLastTexts(recipient ? [recipient.conversationId] : []),
      ])
      const textById = new Map(texts.map(text => [text.id, text]))
      // A sent step's sender is on its text; a skip's is on the visit message.
      const actorIds = rows.map(row => row?.status === 'sent'
        ? (row.voipMessageId ? textById.get(row.voipMessageId)?.agentUserId ?? null : null)
        : row?.actorUserId ?? null)
      const [names, conversationTexts] = await Promise.all([
        listUserNames(actorIds.flatMap(id => id ? [id] : [])),
        Promise.all(conversations.map(row => listConversationTexts(ctx, { conversationId: row.conversationId, limit: CONVERSATION_TEXT_LIMIT }))),
      ])
      const nameById = dalVerifySuccess(names)

      const steps = plan.steps.map((step, index) => {
        const row = rows[index]
        const text = row?.voipMessageId ? textById.get(row.voipMessageId) : undefined
        const actorId = actorIds[index]
        return toVisitSheetStep({
          step,
          bodies: plan.bodies,
          overrides: plan.overrides,
          voip: text ? { body: text.body, deliveredAt: text.deliveredAt } : null,
          actorFirstName: actorId ? displayFirstName(nameById.get(actorId) ?? null) : null,
        })
      })

      const summaryIndex = plan.steps.findIndex(step => step.kind === 'visit_summary')
      const failedSummary = plan.steps[summaryIndex]?.state === 'failed' ? rows[summaryIndex] : undefined
      const lastOutbound = recipient ? lastTexts.get(recipient.conversationId)?.lastOutbound ?? null : null

      return {
        meetingId: meeting.id,
        customerId: meeting.customerId,
        customerName: context.customer?.name ?? null,
        scheduledFor: meeting.scheduledFor,
        meter,
        steps,
        comingUp: comingUpFrom({ meetingId: meeting.id, steps: plan.steps, bodies: plan.bodies, overrides: plan.overrides, vars: plan.vars }),
        invite: { invitedAt: meeting.homeownerInvitedAt, refusedAt: meeting.homeownerInviteRefusedAt },
        vars: plan.vars,
        // A different number is a different conversation, so a failure recorded on another conversation means the phone changed.
        phoneChangedSinceFailure: failedSummary === undefined || failedSummary.conversationId !== recipient?.conversationId,
        texting: textingStatus({
          hasPhone: resolveVisitRecipients(context).length > 0,
          hasConversation: recipient != null,
          doNotContact: context.customer?.doNotContact ?? false,
          lastOutboundFailure: lastOutbound && (lastOutbound.status === 'failed' || lastOutbound.status === 'undelivered') ? lastOutbound.failureReason : null,
        }),
        conversations: conversations.map(({ lastMessageAt: _lastMessageAt, ...row }) => row),
        replyMatches: replyMatchesFrom({
          meetingId: meeting.id,
          inbound: conversationTexts.flat().flatMap(text => text.direction === 'inbound' ? [{ id: text.id, conversationId: text.conversationId, body: text.body, createdAt: text.createdAt }] : []),
          rows: plan.messages,
        }),
      }
    })
  },

  /** A skip made by hand for the meeting's current time, on every current recipient's conversation. The unique index means the run already recorded the step. */
  async skip(ctx: ScopedContext, input: { meetingId: string, kind: PausableVisitMessageKind }): Promise<DalReturn<null>> {
    return dalDbOperation(async () => {
      const { meeting, context, plan, step } = await automaticStep(ctx, input)
      if (step.state !== 'scheduled' && step.state !== 'due') {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: 'This text is no longer waiting to go out.' })
      }
      // The planner can show a scheduled step it will skip on its own (no phone), so the visit must have somewhere to record the skip.
      if (plan.recipients.length === 0) {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: resolveVisitRecipients(context).length === 0 ? 'This homeowner has no phone number to text.' : 'This visit has no main-line conversation.' })
      }
      for (const recipient of plan.recipients) {
        const created = await meetingMessageCrud.create(ctx, {
          meetingConversationId: recipient.meetingConversationId,
          kind: input.kind,
          forScheduledFor: meeting.scheduledFor,
          status: 'skipped',
          reason: 'manual',
          actorUserId: ctx.actor.userId,
        })
        if (!created.success && created.error.type === 'db-error' && isUniqueViolation(created.error.cause)) {
          throw new ThrowableDalError({ type: 'precondition-failed', reason: 'This text was already sent or skipped for this time.' })
        }
        dalVerifySuccess(created)
      }
      return null
    })
  },

  async unskip(ctx: ScopedContext, input: { meetingId: string, kind: PausableVisitMessageKind }): Promise<DalReturn<null>> {
    return dalDbOperation(async () => {
      const { meeting, plan, step } = await automaticStep(ctx, input)
      // A manual skip covers every recipient, so every one recorded for this time goes, whichever conversation holds it.
      const skips = plan.messages.filter(message => message.meetingId === meeting.id && message.kind === input.kind
        && message.forScheduledFor === meeting.scheduledFor && message.status === 'skipped' && message.reason === 'manual')
      if (step.state !== 'skipped' || skips.length === 0 || !step.plannedFor || Date.now() >= Date.parse(step.plannedFor)) {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: 'Only a skip made by hand can be undone, and only before the text is due.' })
      }
      for (const skip of skips) {
        dalVerifySuccess(await meetingMessageCrud.delete(ctx, { id: skip.id }))
      }
      return null
    })
  },
```

The skip and undo go through the visit-message CRUD, so its parent check (`update` on the meeting, through the meeting conversation) applies. Dispatchers and super-admins hold it. With one recipient there is one row. If contacts bring several, a skip that fails on the second recipient leaves the first recorded; the error says so, and a retry finishes it.

- [x] **Step 5: The router**

In `meetings.router/conversations.router.ts`:
- add `pausableVisitMessageKinds` to the kinds import and `visitMessagesProcedure` to the procedures import;
- add to `createTRPCRouter({ … })`:

```ts
  forMeeting: visitMessagesProcedure
    .input(z.object({ meetingId: z.string().uuid() }))
    .query(async ({ ctx, input }) => dalToTrpc(await meetingService.conversations.forMeeting(ctx, input))),
  skip: visitMessagesWriteProcedure
    .input(z.object({ meetingId: z.string().uuid(), kind: z.enum(pausableVisitMessageKinds) }))
    .mutation(async ({ ctx, input }) => dalToTrpc(await meetingService.conversations.skip(ctx, input))),
  unskip: visitMessagesWriteProcedure
    .input(z.object({ meetingId: z.string().uuid(), kind: z.enum(pausableVisitMessageKinds) }))
    .mutation(async ({ ctx, input }) => dalToTrpc(await meetingService.conversations.unskip(ctx, input))),
```

- [x] **Step 6: Smoke checks G3 and G5**

Append to `gateChecks` in `scripts/smoke-visit-flow.ts`:

```ts
  const sheet = await meetingService.conversations.forMeeting(dispatcherCtx, { meetingId: visitId })
  const summary = sheet.success ? sheet.data.steps.find(step => step.kind === 'visit_summary') : undefined
  const rep = sheet.success ? sheet.data.steps.find(step => step.kind === 'rep_confirmation') : undefined
  check('G3 the sheet reads the sequence, the wording, the meter, the conversation and the YES that confirmed it', sheet.success && sheet.data.steps.length === 3 && summary?.state === 'sent' && (summary.sentBody ?? '').length > 0
    && rep?.overridden === true && sheet.data.conversations[0]?.isMainLine === true && sheet.data.conversations[0].messageCount > 0
    && sheet.data.meter.waitingReply?.text === 'Can we make it 3pm instead?' && Object.values(sheet.data.replyMatches).filter(match => match === 'matched').length === 1,
  sheet.success ? JSON.stringify({ summary: summary?.state, repEdited: rep?.overridden, conversations: sheet.data.conversations, waiting: sheet.data.meter.waitingReply, matches: sheet.data.replyMatches }) : JSON.stringify(sheet.error))

  const skipped = await meetingService.conversations.skip(dispatcherCtx, { meetingId: visitId, kind: 'day_before_reminder' })
  const afterSkip = await meetingService.conversations.forMeeting(dispatcherCtx, { meetingId: visitId })
  const undone = await meetingService.conversations.unskip(dispatcherCtx, { meetingId: visitId, kind: 'day_before_reminder' })
  const afterUndo = await meetingService.conversations.forMeeting(dispatcherCtx, { meetingId: visitId })
  const reminderState = (data: typeof afterSkip) => data.success ? data.data.steps.find(step => step.kind === 'day_before_reminder')?.state : 'error'
  check('G5 a dispatcher skips the reminder, then undoes it', skipped.success && undone.success && reminderState(afterSkip) === 'skipped' && reminderState(afterUndo) === 'scheduled',
    `${reminderState(afterSkip)} → ${reminderState(afterUndo)}`)
```

Exactly one YES is `matched`: step 2's. Step 3's YES is stored on the same conversation (the dev override files a reply from the override phone under the number this line texted last), after the visit was already confirmed, so it reads `unmatched`.

- [x] **Step 7: Run the checks**

Run:
```bash
pnpm eslint --fix <files> && pnpm tsc && pnpm lint
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-gate.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-voip-conversations.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-messages.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/smoke-visit-flow.ts
```
Expected: pass; G3 and G5 PASS.

- [x] **Step 8: Commit** every file in **Files**: `feat(visit-messages): the visit sheet read across the visit's conversations, and skip and undo through the visit-message crud`.

---

### Task 8: The conversation read, the profile list, the labels, and the voip router

**Files:**
- Create:
  - `src/shared/modules/voip/conversations/lib/build-conversation-items.ts`
  - `src/shared/modules/voip/conversations/lib/conversation-flags.ts`
  - `src/shared/modules/voip/conversations/service.ts`
  - `src/trpc/routers/voip.router/index.ts`
  - `src/trpc/routers/voip.router/conversations.router.ts`
- Modify:
  - `src/shared/modules/meetings/conversations/dal/server/queries.ts` (`listVisitMessageKindsByText`)
  - `src/shared/modules/meetings/conversations/service.ts` (`labelsForTexts`)
  - `src/trpc/routers/app.ts`
  - `scripts/verify-voip-conversations.ts`
  - `scripts/smoke-visit-flow.ts`

**Interfaces:**
- Consumes:
  - plan 3a Task 5: `ConversationData`, `ConversationInput`, `ConversationMessageItem`, `ConversationSource`, `ConversationListRow` (`src/shared/modules/voip/conversations/types.ts`) and `CONVERSATION_SYSTEM_LABEL_AUTOMATIC` (`src/shared/modules/voip/conversations/constants/conversation-copy.ts`);
  - plan 3a Task 6: `VISIT_MESSAGE_LABELS` (`src/shared/modules/meetings/conversations/constants/visit-step-copy.ts`);
  - Task 7: `textingStatus`, `lineLabel`, `listConversationTexts`, `listConversationRows`, `listUserNames`, `CONVERSATION_TEXT_LIMIT`; Task 6: `listLastTexts`;
  - foundation plan Task 3: `voipConversationCrud`, `voipMessageService.sendToConversation(ctx, { conversationId, body, agentUserId })`, `voipDidsService.getDidByIdSystem`.
- Produces:
  - `buildConversationItems({ messages, systemLabels }): ConversationMessageItem[]`;
  - `conversationFlags(input): { archived: boolean, unread: boolean }` (HV8's list uses it);
  - `SystemLabelsFor`, the type of the labels the router hands the conversation read;
  - `voipConversationService.{ get, list }`, plus the CRUD spread (`update`);
  - `meetingConversationService.labelsForTexts(ctx, { textIds }) → DalReturn<Map<string, string>>`;
  - `voipRouter.conversations.{ get, list, send, update }`.

**`src/shared/modules/voip` imports nothing from `src/shared/modules/meetings`.** The router, which sits outside the modules, joins the conversation read to the meetings module's labels. A reviewer greps `src/shared/modules/voip` for `modules/meetings`.

Nothing here adds a thin wrapper. The reply is `voipMessageService.sendToConversation` itself, called from the router: that verb already checks that the sender reaches the conversation (foundation plan Task 3).

- [x] **Step 1: Extend the failing test**

Append to `scripts/verify-voip-conversations.ts`, above the final `console.log`:

```ts
// Archived and unread: decided against the homeowner's last text
const T0 = '2026-10-09T16:00:00.000Z'
const T1 = '2026-10-09T17:00:00.000Z'
assert.deepEqual(conversationFlags({ archivedAt: T1, lastReadAt: T1, lastInboundAt: T0 }), { archived: true, unread: false })
assert.deepEqual(conversationFlags({ archivedAt: T0, lastReadAt: T0, lastInboundAt: T1 }), { archived: false, unread: true })
assert.deepEqual(conversationFlags({ archivedAt: null, lastReadAt: null, lastInboundAt: null }), { archived: false, unread: false })

// Conversation items: who each text came from. Labels for texts nobody typed come from the caller.
const items = buildConversationItems({
  messages: [
    { id: 'a', direction: 'outbound', status: 'delivered', body: 'Thanks for confirming', createdAt: T0, failureReason: null, sentByFirstName: null },
    { id: 'b', direction: 'inbound', status: 'received', body: 'Yes!', createdAt: T1, failureReason: null, sentByFirstName: null },
    { id: 'c', direction: 'outbound', status: 'sent', body: 'Typed', createdAt: T1, failureReason: null, sentByFirstName: 'Dana' },
    { id: 'd', direction: 'outbound', status: 'sent', body: 'Thanks', createdAt: T1, failureReason: null, sentByFirstName: null },
  ],
  systemLabels: new Map([['a', 'Automatic reply']]),
})
assert.deepEqual(items.map(item => item.id), ['a', 'b', 'c', 'd'])
assert.deepEqual(items.map(item => item.source), [
  { type: 'system', label: 'Automatic reply' },
  { type: 'homeowner' },
  { type: 'staff', firstName: 'Dana' },
  { type: 'system', label: CONVERSATION_SYSTEM_LABEL_AUTOMATIC },
])
```

with the imports:

```ts
import { CONVERSATION_SYSTEM_LABEL_AUTOMATIC } from '@/shared/modules/voip/conversations/constants/conversation-copy'
import { buildConversationItems } from '@/shared/modules/voip/conversations/lib/build-conversation-items'
import { conversationFlags } from '@/shared/modules/voip/conversations/lib/conversation-flags'
```

Run it. Expected: FAIL ("Cannot find module").

- [x] **Step 2: The pure pieces**

`src/shared/modules/voip/conversations/lib/conversation-flags.ts`:

```ts
/** Archived holds until the homeowner texts again; unread is a homeowner text newer than the team's last read. */
export function conversationFlags(input: { archivedAt: string | null, lastReadAt: string | null, lastInboundAt: string | null }): { archived: boolean, unread: boolean } {
  const inbound = input.lastInboundAt ? Date.parse(input.lastInboundAt) : null
  return {
    archived: input.archivedAt != null && (inbound === null || inbound <= Date.parse(input.archivedAt)),
    unread: inbound !== null && (input.lastReadAt == null || inbound > Date.parse(input.lastReadAt)),
  }
}
```

`src/shared/modules/voip/conversations/lib/build-conversation-items.ts`:

```ts
import type { VoipMessage } from '@/shared/db/schema/voip-messages'
import type { ConversationMessageItem, ConversationSource } from '@/shared/modules/voip/conversations/types'

import { CONVERSATION_SYSTEM_LABEL_AUTOMATIC } from '@/shared/modules/voip/conversations/constants/conversation-copy'

export interface ConversationTextRow {
  id: string
  direction: 'inbound' | 'outbound'
  status: VoipMessage['status']
  body: string
  createdAt: string
  failureReason: string | null
  sentByFirstName: string | null
}

function sourceOf(text: ConversationTextRow, systemLabel: string | undefined): ConversationSource {
  if (text.direction === 'inbound') {
    return { type: 'homeowner' }
  }
  if (text.sentByFirstName) {
    return { type: 'staff', firstName: text.sentByFirstName }
  }
  return { type: 'system', label: systemLabel ?? CONVERSATION_SYSTEM_LABEL_AUTOMATIC }
}

/**
 * A conversation's texts, oldest first; texts with the same instant keep the database's order. `systemLabels` names
 * the texts no person typed, by text id. The caller supplies it, so VoIP never knows what sent them.
 */
export function buildConversationItems(input: { messages: ConversationTextRow[], systemLabels: ReadonlyMap<string, string> }): ConversationMessageItem[] {
  return input.messages
    .map(text => ({
      id: text.id,
      direction: text.direction,
      source: sourceOf(text, input.systemLabels.get(text.id)),
      body: text.body,
      status: text.status,
      at: text.createdAt,
      failureReason: text.failureReason,
    }))
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
}
```

Run the test. Expected: `✅ voip rules verified`.

- [x] **Step 3: The labels, on the meetings side**

Append to `src/shared/modules/meetings/conversations/dal/server/queries.ts` (add `inArray` to its drizzle import if missing):

```ts
/** The kind of visit message behind each text that has one. Unscoped: the caller passes ids it read through the line rules. */
export async function listVisitMessageKindsByText(textIds: string[]): Promise<Map<string, MeetingMessage['kind']>> {
  if (textIds.length === 0) {
    return new Map()
  }
  const rows = await db
    .select({ voipMessageId: meetingMessages.voipMessageId, kind: meetingMessages.kind })
    .from(meetingMessages)
    .where(inArray(meetingMessages.voipMessageId, textIds))
  return new Map(rows.flatMap(row => row.voipMessageId ? [[row.voipMessageId, row.kind] as const] : []))
}
```

In `src/shared/modules/meetings/conversations/service.ts`, import `listVisitMessageKindsByText` and `VISIT_MESSAGE_LABELS` (from `@/shared/modules/meetings/conversations/constants/visit-step-copy`), and add to the literal:

```ts
  /** What each text no person typed was, for a conversation's headers. VoIP gets these through the router; it never imports this module. */
  async labelsForTexts(_ctx: ScopedContext, input: { textIds: string[] }): Promise<DalReturn<Map<string, string>>> {
    return dalDbOperation(async () => {
      const kinds = await listVisitMessageKindsByText(input.textIds)
      return new Map([...kinds].map(([textId, kind]) => [textId, VISIT_MESSAGE_LABELS[kind]]))
    })
  },
```

`VISIT_MESSAGE_LABELS` is `Record<MeetingMessageKind, string>` over the four kinds the foundation plan left, so `pnpm tsc` fails if a kind has no label.

- [x] **Step 4: The service**

`src/shared/modules/voip/conversations/service.ts`:

```ts
import type { DalReturn, ScopedContext } from '@/shared/dal/server/types'
import type { VoipMessage } from '@/shared/db/schema/voip-messages'
import type { ConversationData, ConversationInput, ConversationListRow } from '@/shared/modules/voip/conversations/types'

import { dalDbOperation, dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { ThrowableDalError } from '@/shared/dal/server/types'
import { customerCrud } from '@/shared/entities/customers/dal/server/crud'
import { listUserNames } from '@/shared/entities/users/dal/server/queries'
import { voipConversationCrud } from '@/shared/modules/voip/conversations/dal/server/crud'
import { listConversationRows } from '@/shared/modules/voip/conversations/dal/server/queries'
import { buildConversationItems } from '@/shared/modules/voip/conversations/lib/build-conversation-items'
import { lineLabel } from '@/shared/modules/voip/conversations/lib/line-label'
import { textingStatus } from '@/shared/modules/voip/conversations/lib/texting-status'
import { listConversationTexts, listLastTexts } from '@/shared/modules/voip/messages/dal/server/queries'
import { CONVERSATION_TEXT_LIMIT } from '@/shared/modules/voip/messages/lib/constants'
import { voipDidsService } from '@/shared/services/voip/voip-dids.service'

/** Labels for the texts no person typed, by text id, from whoever knows what sent them. */
export type SystemLabelsFor = (textIds: string[]) => Promise<DalReturn<ReadonlyMap<string, string>>>

function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] || name
}

function isUndelivered(status: VoipMessage['status']): boolean {
  return status === 'failed' || status === 'undelivered'
}

export const voipConversationService = {
  ...voipConversationCrud,

  /** One conversation, oldest text first. The scoped read of the conversation is the permission check. */
  async get(ctx: ScopedContext, input: ConversationInput, systemLabelsFor: SystemLabelsFor): Promise<DalReturn<ConversationData>> {
    return dalDbOperation(async () => {
      const conversation = dalVerifySuccess(await voipConversationCrud.getById(ctx, { id: input.conversationId }))
      if (!conversation) {
        throw new ThrowableDalError({ type: 'not-found' })
      }
      // The scoped read above already proved the line is in reach; this read only fetches its label and number.
      const line = dalVerifySuccess(await voipDidsService.getDidByIdSystem(conversation.voipDidId))!
      const texts = (await listConversationTexts(ctx, { conversationId: conversation.id, limit: CONVERSATION_TEXT_LIMIT })).reverse()
      const [customer, labels, names, lastTexts] = await Promise.all([
        conversation.customerId ? customerCrud.getById(ctx, { id: conversation.customerId }) : Promise.resolve(null),
        systemLabelsFor(texts.flatMap(text => text.direction === 'outbound' && !text.agentUserId ? [text.id] : [])),
        listUserNames(texts.flatMap(text => text.agentUserId ? [text.agentUserId] : [])),
        listLastTexts([conversation.id]),
      ])
      const customerRow = customer ? dalVerifySuccess(customer) ?? null : null
      const nameById = dalVerifySuccess(names)
      const lastOutbound = lastTexts.get(conversation.id)?.lastOutbound ?? null

      return {
        conversationId: conversation.id,
        line: { id: line.id, label: lineLabel(line) },
        customer: customerRow ? { id: customerRow.id, firstName: firstNameOf(customerRow.name) } : null,
        items: buildConversationItems({
          messages: texts.map((text) => {
            const sender = text.agentUserId ? nameById.get(text.agentUserId) : undefined
            return {
              id: text.id,
              direction: text.direction,
              status: text.status,
              body: text.body,
              createdAt: text.createdAt,
              failureReason: text.failureReason,
              sentByFirstName: sender ? firstNameOf(sender.nickname ?? sender.name) || null : null,
            }
          }),
          systemLabels: dalVerifySuccess(labels),
        }),
        // A conversation always has its number and its line, so only an opt-out or the last text's failure blocks a reply.
        texting: textingStatus({
          hasPhone: true,
          hasConversation: true,
          doNotContact: customerRow?.dncOptedOutAt != null,
          lastOutboundFailure: lastOutbound && isUndelivered(lastOutbound.status) ? lastOutbound.failureReason : null,
        }),
      }
    })
  },

  /** A customer's conversations, as far as the caller's lines reach: main line first, then the newest last text. */
  async list(ctx: ScopedContext, input: { customerId: string }): Promise<DalReturn<ConversationListRow[]>> {
    return dalDbOperation(async () => listConversationRows(ctx, input))
  },
} as const

export type VoipConversationService = typeof voipConversationService
```

Notes:
- `customerCrud.getById` returns the projected row. If a dispatcher's or an agent's projection withholds `name` or `dncOptedOutAt`, report it; do not read the table raw.
- `displayFirstName` is the meetings module's; VoIP keeps its own `firstNameOf`.

- [x] **Step 5: The router**

`src/trpc/routers/voip.router/conversations.router.ts`:

```ts
import z from 'zod'

import { meetingService } from '@/shared/modules/meetings/service'
import { voipConversationSchemas } from '@/shared/modules/voip/conversations/server-spec'
import { voipConversationService } from '@/shared/modules/voip/conversations/service'
import { voipMessageService } from '@/shared/modules/voip/messages/service'
import { dalToTrpc } from '@/trpc/lib/dal-to-trpc'

import { agentProcedure, createTRPCRouter } from '../../init'

// No permission code here: every read and write is scoped by the line rules in the DAL. VoIP knows nothing about
// visits, so the conversation read takes the meetings module's labels for the texts it sent.
export const conversationsRouter = createTRPCRouter({
  get: agentProcedure
    .input(z.object({ conversationId: z.string().uuid() }))
    .query(async ({ ctx, input }) => dalToTrpc(await voipConversationService.get(ctx, input, textIds => meetingService.conversations.labelsForTexts(ctx, { textIds })))),
  list: agentProcedure
    .input(z.object({ customerId: z.string().uuid() }))
    .query(async ({ ctx, input }) => dalToTrpc(await voipConversationService.list(ctx, input))),
  send: agentProcedure
    .input(z.object({ conversationId: z.string().uuid(), body: z.string().trim().min(1).max(1600) }))
    .mutation(async ({ ctx, input }) => dalToTrpc(await voipMessageService.sendToConversation(ctx, { ...input, agentUserId: ctx.actor.userId }))),
  update: agentProcedure
    .input(z.object({ id: z.string().uuid(), data: voipConversationSchemas.update }))
    .mutation(async ({ ctx, input }) => dalToTrpc(await voipConversationService.update(ctx, input))),
})
```

`voipConversationSchemas.update` accepts only `archivedAt` and `lastReadAt`; the customer link is not editable here (linking a number is HV8's).

`src/trpc/routers/voip.router/index.ts`:

```ts
import { createTRPCRouter } from '../../init'
import { conversationsRouter } from './conversations.router'

export const voipRouter = createTRPCRouter({
  conversations: conversationsRouter,
})
```

In `src/trpc/routers/app.ts`, import `voipRouter` from `./voip.router` and add `voipRouter,` in the file's alphabetical order. The file is CRLF: edit with the Edit tool and check `git diff --shortstat`.

- [x] **Step 6: Smoke checks G6, G7 and G10**

Append to `gateChecks` in `scripts/smoke-visit-flow.ts`, with the imports `import { voipConversationService } from '@/shared/modules/voip/conversations/service'` and `import { VISIT_MESSAGE_LABELS } from '@/shared/modules/meetings/conversations/constants/visit-step-copy'` (`listMeetingConversations`, `voipMessageService` and `agentCtx` are already in the script from the foundation plan):

```ts
  const [visitConversation] = await listMeetingConversations([visitId])
  const systemLabelsFor = (textIds: string[]) => meetingService.conversations.labelsForTexts(dispatcherCtx, { textIds })
  const read = await voipConversationService.get(dispatcherCtx, { conversationId: visitConversation!.conversationId }, systemLabelsFor)
  check('G6 the conversation names its line, its customer and what each text was', read.success
    && read.data.line.id === visitConversation!.voipDidId && read.data.customer?.id === smokeCustomerId
    && read.data.items.some(item => item.source.type === 'system' && item.source.label === VISIT_MESSAGE_LABELS.confirmation_reply)
    && read.data.items.some(item => item.body === 'Can we make it 3pm instead?' && item.source.type === 'homeowner'),
  read.success ? `${read.data.items.length} texts on ${read.data.line.label}, customer ${read.data.customer?.id ?? 'none'}` : JSON.stringify(read.error))

  const at = mark()
  const replied = await voipMessageService.sendToConversation(dispatcherCtx, { conversationId: visitConversation!.conversationId, body: 'Smoke: staff reply', agentUserId: dispatcherCtx.actor.userId })
  const afterReply = (await listVisitMeters([visitId], new Date())).get(visitId)
  const readAgain = await voipConversationService.get(dispatcherCtx, { conversationId: visitConversation!.conversationId }, systemLabelsFor)
  check('G7 a staff reply goes out, names its sender and answers the waiting reply', replied.success && replied.data.status === 'sent' && since(texts, at.texts).length === 1 && afterReply?.waitingReply === null
    && readAgain.success && readAgain.data.items.some(item => item.body === 'Smoke: staff reply' && item.source.type === 'staff'),
  replied.success ? `status ${replied.data.status}` : JSON.stringify(replied.error))

  const listed = await voipConversationService.list(dispatcherCtx, { customerId: smokeCustomerId })
  const agentListed = await voipConversationService.list(agentCtx, { customerId: smokeCustomerId })
  check('G10 the profile list puts the main-line conversation first for a dispatcher, and never shows it to an agent', listed.success
    && listed.data[0]?.conversationId === visitConversation!.conversationId && listed.data[0].isMainLine && listed.data[0].messageCount > 0
    && agentListed.success && !agentListed.data.some(row => row.isMainLine),
  JSON.stringify({ dispatcher: listed.success ? listed.data : listed.error, agent: agentListed.success ? agentListed.data : agentListed.error }))
```

Rename `gateChecks`' second parameter `_smokeCustomerId` to `smokeCustomerId`. `at` here is local to `gateChecks`; `run()`'s own `at` is untouched. The confirmation reply from step 2 is the automatic text G6 finds labelled; the summary carries its sender's name, so it reads as a staff text.

- [x] **Step 7: Run the checks**

Run:
```bash
pnpm eslint --fix <files> && pnpm tsc && pnpm lint
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-voip-conversations.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/smoke-visit-flow.ts
grep -rn "modules/meetings" src/shared/modules/voip
```
Expected: pass; G6, G7 and G10 PASS; the grep prints nothing.

- [x] **Step 8: Commit** every file in **Files**: `feat(voip): read and list conversations scoped by the line rules, reply through the text service, under a new voip router that joins the visit labels`.

---

### Task 9: Quick messages on `app_settings`

**Files:**
- Create:
  - `src/shared/entities/app-settings/dal/server/crud.ts`
  - `src/shared/entities/app-settings/lib/config-schemas.ts`
  - `src/shared/modules/voip/quick-messages/constants/feature.ts`
  - `src/shared/modules/voip/quick-messages/schemas/quick-messages-config.ts`
  - `src/shared/modules/voip/quick-messages/service.ts`
  - `src/trpc/routers/voip.router/quick-messages.router.ts`
- Modify:
  - `src/shared/entities/app-settings/lib/server-spec.ts`
  - `src/shared/dal/server/lib/scope.ts`
  - `src/shared/domains/permissions/rules/dispatcher.ts`
  - `src/trpc/routers/voip.router/index.ts`
  - `scripts/verify-voip-conversations.ts`
  - `scripts/smoke-visit-flow.ts`
- Delete: `src/shared/entities/app-settings/lib/visibility.ts`

**Interfaces:**
- Consumes: `QuickMessage`, `QuickMessageSaveItem`, `QUICK_MESSAGE_DEFAULTS`, `QUICK_MESSAGE_COMMAND_PATTERN` (plan 3a Task 5: `src/shared/modules/voip/quick-messages/types.ts` and `constants/defaults.ts`); `findSectionErrors` (already in `src/shared/services/voip/lib/sms-merge-template.ts:46`; 3a Task 4 edits that file).
- Produces:
  - `appSettingCrud`, with each feature's config checked by the schema registered for it;
  - `quickMessageService.{ list, save, reset }`;
  - `voipRouter.quickMessages.{ list, save, reset }`;
  - `QuickMessageList = { messages: QuickMessage[], updatedAt: string | null }`.

- [x] **Step 1: Extend the failing test**

Append to `scripts/verify-voip-conversations.ts`, above the final `console.log`:

```ts
// Quick messages: the team's list is one app setting a dispatcher may write, and nothing else in app settings
assert.equal(dispatcher.can('update', subject('AppSetting', { feature: VOIP_QUICK_MESSAGES_FEATURE })), true)
assert.equal(dispatcher.can('update', subject('AppSetting', { feature: 'voip-in-house' })), false)
assert.equal(agent.can('read', subject('AppSetting', { feature: VOIP_QUICK_MESSAGES_FEATURE })), false)

const entry = (patch: Partial<{ id: string, command: string, name: string, groupName: string, body: string }>) => ({ id: 'q1', command: 'confirm', name: 'Confirm', groupName: 'Confirm', body: 'See you {{visit_time}}', ...patch })
assert.equal(quickMessagesConfigSchema.safeParse({ messages: [entry({})] }).success, true)
const dupe = quickMessagesConfigSchema.safeParse({ messages: [entry({}), entry({ id: 'q2', name: 'Again' })] })
assert.equal(dupe.success, false)
assert.ok(!dupe.success && dupe.error.issues[0]!.message === 'That command is taken by Confirm.')
assert.equal(quickMessagesConfigSchema.safeParse({ messages: [entry({ command: 'Bad Command' })] }).success, false)
assert.equal(quickMessagesConfigSchema.safeParse({ messages: [entry({ body: '   ' })] }).success, false)
assert.equal(quickMessagesConfigSchema.safeParse({ messages: QUICK_MESSAGE_DEFAULTS.map(draft => ({ ...draft, id: `default-${draft.command}` })) }).success, true)
```

with the imports:

```ts
import { QUICK_MESSAGE_DEFAULTS } from '@/shared/modules/voip/quick-messages/constants/defaults'
import { VOIP_QUICK_MESSAGES_FEATURE } from '@/shared/modules/voip/quick-messages/constants/feature'
import { quickMessagesConfigSchema } from '@/shared/modules/voip/quick-messages/schemas/quick-messages-config'
```

Run it. Expected: FAIL ("Cannot find module").

- [x] **Step 2: The feature key and the config schema**

`src/shared/modules/voip/quick-messages/constants/feature.ts`:

```ts
/** The app-settings row holding the team's quick messages. No row means the defaults in code. */
export const VOIP_QUICK_MESSAGES_FEATURE = 'voip-quick-messages'
```

`src/shared/modules/voip/quick-messages/schemas/quick-messages-config.ts`:

```ts
import z from 'zod'

import { QUICK_MESSAGE_COMMAND_PATTERN } from '@/shared/modules/voip/quick-messages/constants/defaults'
import { findSectionErrors } from '@/shared/services/voip/lib/sms-merge-template'

const storedQuickMessageSchema = z.object({
  id: z.string().min(1).max(64),
  command: z.string().regex(QUICK_MESSAGE_COMMAND_PATTERN, 'Use 2 to 20 lowercase letters, numbers or dashes.'),
  name: z.string().trim().min(1, 'Give it a name.').max(60),
  groupName: z.string().trim().min(1, 'Pick a group.').max(40),
  body: z.string().trim().min(1, 'The text is empty.').max(1600).superRefine((body, ctx) => {
    const errors = findSectionErrors(body)
    if (errors.length > 0) {
      ctx.addIssue({ code: 'custom', message: errors.join(' ') })
    }
  }),
})

/** The whole list, in order. Saving checks it here, whichever editor sent it. */
export const quickMessagesConfigSchema = z.object({
  messages: z.array(storedQuickMessageSchema).max(50).superRefine((messages, ctx) => {
    const seen = new Map<string, string>()
    for (const message of messages) {
      const taken = seen.get(message.command)
      if (taken) {
        ctx.addIssue({ code: 'custom', message: `That command is taken by ${taken}.` })
        return
      }
      seen.set(message.command, message.name)
    }
  }),
})
export type QuickMessagesConfig = z.infer<typeof quickMessagesConfigSchema>
```

- [x] **Step 3: App settings on the compiler, with per-feature checks**

`src/shared/entities/app-settings/lib/server-spec.ts`:
- drop the `visibility` line and its import;
- `conditionColumns: []` becomes `conditionColumns: ['feature']`;
- above `export const appSettingServerSpec`, add `// Reached by rules on the feature key: each feature's editors get that row and no other.`

Delete `src/shared/entities/app-settings/lib/visibility.ts`.

In `scope.ts`, add `'AppSetting'` to `COMPILED_SUBJECTS`.

`src/shared/entities/app-settings/lib/config-schemas.ts`:

```ts
import type z from 'zod'

import { VOIP_QUICK_MESSAGES_FEATURE } from '@/shared/modules/voip/quick-messages/constants/feature'
import { quickMessagesConfigSchema } from '@/shared/modules/voip/quick-messages/schemas/quick-messages-config'

/** The schema each feature's `configJson` must satisfy. A feature with no entry cannot be written. */
export const APP_SETTING_CONFIG_SCHEMAS: Readonly<Record<string, z.ZodType>> = {
  [VOIP_QUICK_MESSAGES_FEATURE]: quickMessagesConfigSchema,
}
```

`src/shared/entities/app-settings/dal/server/crud.ts`:

```ts
import { createCrudDal } from '@/shared/dal/server/lib/create-crud-dal'
import { ThrowableDalError } from '@/shared/dal/server/types'
import { APP_SETTING_CONFIG_SCHEMAS } from '@/shared/entities/app-settings/lib/config-schemas'
import { appSettingServerSpec } from '@/shared/entities/app-settings/lib/server-spec'

// Every row's config passes its feature's schema, whoever writes it.
function checkedConfig(feature: string, configJson: unknown): unknown {
  const schema = APP_SETTING_CONFIG_SCHEMAS[feature]
  if (!schema) {
    throw new ThrowableDalError({ type: 'precondition-failed', reason: `No settings are defined for ${feature}.` })
  }
  const parsed = schema.safeParse(configJson)
  if (!parsed.success) {
    throw new ThrowableDalError({ type: 'precondition-failed', reason: parsed.error.issues[0]?.message ?? 'These settings are not valid.' })
  }
  return parsed.data
}

export const appSettingCrud = createCrudDal(appSettingServerSpec, () => ({
  hooks: {
    create: {
      async before(data) {
        return { ...data, configJson: checkedConfig(data.feature, data.configJson) }
      },
    },
    update: {
      async before(data, _ctx, { id }) {
        return data.configJson === undefined ? data : { ...data, configJson: checkedConfig(String(id), data.configJson) }
      },
    },
  },
}))
```

The legacy `voip-in-house` and `voip-campaigns` rows have no schema here. Nothing in the code writes them today, and `checkedConfig` refuses a write until each feature registers its schema, which is the schema comment's own rule.

In `dispatcher.ts`, after the `VisitMessages` grant:

```ts
    // The team's quick messages; no other app setting.
    can(['read', 'create', 'update', 'delete'], 'AppSetting', { feature: VOIP_QUICK_MESSAGES_FEATURE })
```

with `import { VOIP_QUICK_MESSAGES_FEATURE } from '@/shared/modules/voip/quick-messages/constants/feature'`.

- [x] **Step 4: Run the test**

Run: `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-voip-conversations.ts`
Expected: `✅ voip rules verified`.

- [x] **Step 5: The service**

`src/shared/modules/voip/quick-messages/service.ts`:

```ts
import type { DalReturn, ScopedContext } from '@/shared/dal/server/types'
import type { QuickMessagesConfig } from '@/shared/modules/voip/quick-messages/schemas/quick-messages-config'
import type { QuickMessage, QuickMessageSaveItem } from '@/shared/modules/voip/quick-messages/types'

import { randomUUID } from 'node:crypto'

import { dalDbOperation, dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { ThrowableDalError } from '@/shared/dal/server/types'
import { appSettingCrud } from '@/shared/entities/app-settings/dal/server/crud'
import { QUICK_MESSAGE_DEFAULTS } from '@/shared/modules/voip/quick-messages/constants/defaults'
import { VOIP_QUICK_MESSAGES_FEATURE } from '@/shared/modules/voip/quick-messages/constants/feature'
import { quickMessagesConfigSchema } from '@/shared/modules/voip/quick-messages/schemas/quick-messages-config'

export interface QuickMessageList {
  messages: QuickMessage[]
  /** The version the editor saw; null while the team still uses the defaults. */
  updatedAt: string | null
}

const STALE_SAVE = 'Someone else changed the quick messages. Reload to see their version, then make your change again.'

// Stable ids, so an editor keeps its place in a list that has never been saved.
function defaultMessages(): QuickMessagesConfig['messages'] {
  return QUICK_MESSAGE_DEFAULTS.map(draft => ({ ...draft, id: `default-${draft.command}` }))
}

export const quickMessageService = {
  async list(ctx: ScopedContext): Promise<DalReturn<QuickMessageList>> {
    return dalDbOperation(async () => {
      const row = dalVerifySuccess(await appSettingCrud.getById(ctx, { id: VOIP_QUICK_MESSAGES_FEATURE }))
      const messages = row ? quickMessagesConfigSchema.parse(row.configJson).messages : defaultMessages()
      return { messages: messages.map((message, index) => ({ ...message, sortOrder: index })), updatedAt: row?.updatedAt ?? null }
    })
  },

  /** The whole list, in its new order. Refused when the list changed since the editor read it: the last save wins only over what it saw. */
  async save(ctx: ScopedContext, input: { messages: QuickMessageSaveItem[], baseUpdatedAt: string | null }): Promise<DalReturn<null>> {
    return dalDbOperation(async () => {
      const row = dalVerifySuccess(await appSettingCrud.getById(ctx, { id: VOIP_QUICK_MESSAGES_FEATURE }))
      if ((row?.updatedAt ?? null) !== input.baseUpdatedAt) {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: STALE_SAVE })
      }
      const configJson = { messages: input.messages.map(message => ({ id: message.id ?? randomUUID(), command: message.command, name: message.name, groupName: message.groupName, body: message.body })) }
      dalVerifySuccess(row
        ? await appSettingCrud.update(ctx, { id: VOIP_QUICK_MESSAGES_FEATURE, data: { configJson, updatedByUserId: ctx.actor.userId } })
        : await appSettingCrud.create(ctx, { feature: VOIP_QUICK_MESSAGES_FEATURE, configJson, updatedByUserId: ctx.actor.userId }))
      return null
    })
  },

  /** Back to the defaults in code: the row goes. */
  async reset(ctx: ScopedContext): Promise<DalReturn<null>> {
    return dalDbOperation(async () => {
      if (dalVerifySuccess(await appSettingCrud.getById(ctx, { id: VOIP_QUICK_MESSAGES_FEATURE }))) {
        dalVerifySuccess(await appSettingCrud.delete(ctx, { id: VOIP_QUICK_MESSAGES_FEATURE }))
      }
      return null
    })
  },
} as const
```

- [x] **Step 6: The router**

`src/trpc/routers/voip.router/quick-messages.router.ts`:

```ts
import z from 'zod'

import { quickMessageService } from '@/shared/modules/voip/quick-messages/service'
import { dalToTrpc } from '@/trpc/lib/dal-to-trpc'

import { agentProcedure, createTRPCRouter } from '../../init'

const draft = z.object({
  id: z.string().min(1).max(64).optional(),
  command: z.string().trim().min(1).max(21),
  name: z.string().trim().min(1).max(60),
  groupName: z.string().trim().min(1).max(40),
  body: z.string().trim().min(1).max(1600),
})

// The app-settings rules decide who reads and saves; the config schema decides what a save may hold.
export const quickMessagesRouter = createTRPCRouter({
  list: agentProcedure.query(async ({ ctx }) => dalToTrpc(await quickMessageService.list(ctx))),
  save: agentProcedure
    .input(z.object({ messages: z.array(draft).max(50), baseUpdatedAt: z.string().nullable() }))
    .mutation(async ({ ctx, input }) => dalToTrpc(await quickMessageService.save(ctx, input))),
  reset: agentProcedure.mutation(async ({ ctx }) => dalToTrpc(await quickMessageService.reset(ctx))),
})
```

In `voip.router/index.ts`, add `quickMessages: quickMessagesRouter,` with its import.

- [x] **Step 7: Smoke check G8 (refuses stale and duplicate saves; a good save is undone)**

Append to `gateChecks`, with `import { quickMessageService } from '@/shared/modules/voip/quick-messages/service'`:

```ts
  const before = await quickMessageService.list(dispatcherCtx)
  if (!before.success) {
    check('G8 quick messages', false, JSON.stringify(before.error))
  }
  else {
    const drafts = before.data.messages.map(({ sortOrder: _order, ...message }) => message)
    const stale = await quickMessageService.save(dispatcherCtx, { messages: drafts, baseUpdatedAt: '2000-01-01T00:00:00.000Z' })
    const dupe = await quickMessageService.save(dispatcherCtx, { messages: [...drafts, { ...drafts[0]!, id: undefined, name: 'Smoke copy' }], baseUpdatedAt: before.data.updatedAt })
    const good = await quickMessageService.save(dispatcherCtx, { messages: [...drafts, { command: 'smoke-q', name: 'Smoke', groupName: 'Smoke', body: 'Hi {{first_name}}' }], baseUpdatedAt: before.data.updatedAt })
    const afterGood = await quickMessageService.list(dispatcherCtx)
    // Put the team's list back exactly as it was.
    const restored = before.data.updatedAt === null
      ? await quickMessageService.reset(dispatcherCtx)
      : await quickMessageService.save(dispatcherCtx, { messages: drafts, baseUpdatedAt: afterGood.success ? afterGood.data.updatedAt : null })
    check('G8 quick messages: a stale or duplicate save is refused, a good one lands', !stale.success && stale.error.type === 'precondition-failed'
      && !dupe.success && dupe.error.type === 'precondition-failed' && dupe.error.reason.startsWith('That command is taken by')
      && good.success && afterGood.success && afterGood.data.messages.some(message => message.command === 'smoke-q') && restored.success,
    JSON.stringify({ stale: stale.success || stale.error, dupe: dupe.success || dupe.error, good: good.success || good.error, restored: restored.success }))
  }
```

`drafts[0]` exists: the defaults are non-empty. If the dev row was emptied by hand, the check fails on `dupe`; say so in the report rather than seeding.

- [x] **Step 8: Run the checks**

Run:
```bash
pnpm eslint --fix <files> && pnpm tsc && pnpm lint
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-voip-conversations.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/smoke-visit-flow.ts
```
Expected: pass; G8 PASS.

- [x] **Step 9: Commit** every file in **Files** (with `git rm` for `visibility.ts`): `feat(voip): the team's quick messages as an app setting, checked on save, refused when stale, under the voip router`.

---

### Task 10: Final checks, and the tracker

**Files:**
- Modify: `docs/plans/2026-10-13-home-visit-messages-epic.md` (HV6, HV7, HV8 rows; open owner items)

- [x] **Step 1: Every check**

Run:
```bash
pnpm tsc && pnpm lint
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-gate.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-voip-conversations.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-messages.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-meter.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/smoke-visit-flow.ts
grep -rn "modules/meetings" src/shared/modules/voip
grep -rn "Visibility\b" src/shared/entities/voip-dids src/shared/modules/voip src/shared/entities/app-settings
```

Expected:
- every script passes;
- the smoke test shows this plan's G1–G10 PASS, and the foundation plan's U1, U1b, D1–D4 (D2 or its GAP), C1–C3, 2b and S1 PASS. It then prints `cleanup: smoke customer, meetings, notes and messages deleted` and exits 0;
- both greps print nothing.

- [x] **Step 2: The tracker**

In `docs/plans/2026-10-13-home-visit-messages-epic.md`:
- HV6 status: `[x] built on local main` with the commit range of Tasks 4–10 (Tasks 1–3 are already listed);
- HV7: `⏸ owner gate`. Plan 3a's USER GATE comes next, then its Tasks 13–17;
- HV8's step text gains: "HV6 ships the conversation unit, `voipRouter.conversations.{get, list({ customerId }), send, update}` and `conversationFlags`. HV8 adds the list's filters (tabs, archived, line; `customerId` optional), the Upcoming visits tab from eligible meetings, linking an unknown number, and relinking a visit by hand after the main line moves.";
- §3 open owner items:
  - remove "Review the HV6 plan…" and "Ping to run HV6";
  - remove any item that names `scripts/backfill-voip-conversations.ts` (the foundation plan deleted it);
  - check that the "Release order (prod)" note under HV6, added by the foundation plan's Task 7, is still there. HV6 adds no step to it.

- [x] **Step 3: Commit** the tracker: `docs(visit-messages): HV6 built; HV8 owns the conversation list's filters and relinking`.

---

## Follow-ups (out of scope here)

- **The rest of VoIP moves into `modules/voip`.** The owner said on 2026-10-14 that `entities/` is not a home for module-specific entities. The remaining `entities/voip-*` folders (`voip-dids`, calls and campaigns) and the rest of `services/voip` must migrate to the modules system. This plan and the foundation plan move only the texts, the conversations and their services.
- **A modules boundary lint rule.** The owner's rule (2026-09-29) is that code outside `modules/` reaches a module through its service and never through its `dal/server`. It is not in `eslint.config.js` yet. Until it is, `services/voip`, the routers and the scripts import module DAL files directly where they did before.
- **Relinking a visit after the main line moves** (owner R2). A visit whose conversations are on the old line stops texting: the summary refuses, the runs log `no_main_line_conversation`, and the sheet's texting state reads `no_main_line`. A person relinks it by hand; the tool for that is HV8's.

## Owner gate after this plan (before plan 3a's USER GATE)

HV6's Tasks 4–10 add no schema and no data step. The dev gates come before Task 4, in the foundation plan: the additive push (its Task 2), two `--apply` runs of the migration (its Task 6) and the destructive push (its Task 7).

1. The smoke test passes (Task 10).
2. Prod follows the foundation plan's release order (its Task 7, Step 7), at launch (HV10), only when the owner says. HV6 adds nothing to it.

**Deploy order is a hard rule** (from the foundation plan): no deploy that carries `4d36ce358` (Task 3 of this plan) or anything after it may reach prod before that order's step 1. A hotfix cut from `main` counts; cut one from `origin/main` with `pnpm hotfix`.

## Contract this plan returns (for plan 3a's rewrite)

As approved in spec `docs/superpowers/specs/2026-10-14-voip-conversations-and-visit-links-design.md` (2026-10-14), with owner rulings Q19–Q37 and R1–R3. The HV5 session owns these type files (plan 3a Tasks 5 and 6); this plan builds against them as listed. Where 3a's files differ, the executor stops (see Prerequisite).

**Visit side** (`src/shared/modules/meetings/conversations/types.ts`, written by 3a):
- `VisitSheetData` as in 3a, plus:
  - `comingUp: ComingUpItem[]`;
  - `conversations: VisitSheetConversation[]`, each `{ conversationId: string, line: { id: string, label: string }, isMainLine: boolean, messageCount: number }`:
    - the visit's meeting conversations, only as far as the viewer's line rules reach. An agent never sees the main line (owner, 2026-10-14);
    - main line first. The Conversation tab opens the first one and shows a line switcher when there are more (Q30);
    - `messageCount` replaces `conversationMessageCount`, now per conversation;
  - `replyMatches: Record<string, 'matched' | 'unmatched'>`, keyed by `voip_messages.id`:
    - entries are the inbound texts, among the newest `CONVERSATION_TEXT_LIMIT` (200) of each conversation in `conversations`, that `matchReplyKeyword` reads as YES;
    - `'matched'` means that YES confirmed this meeting: it is its conversation's last YES before this meeting's `confirmation_reply` visit message on that conversation;
    - `'unmatched'` means it confirmed nothing here.
- `VisitSheetStep`: as in 3a. Steps stay one per kind until contacts exist. Its `row` is a `VisitMessageFact`:
  - `{ kind, status: 'pending' | 'sent' | 'failed' | 'skipped', reason, forScheduledFor, createdAt }`;
  - no `channel` and no `received`;
  - `kind` is one of `visit_summary`, `day_before_reminder`, `rep_confirmation`, `confirmation_reply`.
- `ComingUpItem`: `{ kind: PausableVisitMessageKind, meetingId, plannedFor, body }`.
- `VisitSheetStep.overridden` and `.body` resolve by `templateKey` (Q19).
- `VisitSheetStep.staleOverrideFor: VisitMessageTemplateKey | null`. The template key of a saved override that will not go out, because the step now uses the other wording; `null` otherwise. Only `day_before_reminder` can have one: when the step's variant is `confirmed` and `day_before_reminder_unconfirmed` has an override, or the reverse. The row then says "Your edit was for the unconfirmed version" (Q19).
- Contract types, `deriveVisitMeter` (in `lib/`) and 3a's components (meter, legend, visit sheet, sequence rows, `MeetingConversation`) live under `src/shared/modules/meetings/conversations/` (Q22).

**VoIP side** (`src/shared/modules/voip/conversations/types.ts`, written by 3a):

```ts
export interface ConversationInput { conversationId: string }

export type ConversationSource
  = | { type: 'homeowner' }
    | { type: 'staff', firstName: string }
    | { type: 'system', label: string }

export interface ConversationMessageItem {
  id: string
  direction: 'inbound' | 'outbound'
  source: ConversationSource
  body: string
  status: VoipMessageStatus
  at: string
  failureReason: string | null
}

export interface ConversationData {
  conversationId: string
  /** The line's label, or the formatted number when it has none (Q28, Q33). */
  line: { id: string, label: string }
  /** The conversation's own customer link; null for a number no single customer owns. */
  customer: { id: string, firstName: string } | null
  items: ConversationMessageItem[]
  texting: { ok: true } | { ok: false, reason: TextingBlockedReason }
}
```

The `{ customerId }` form of `ConversationInput` is gone. A visit has its meeting conversations from booking. The profile tab opens the customer's one phone's main-line conversation (Q31), found through the visit's meeting conversations or through `list({ customerId })`.

**Reads:**
- `meetingsRouter.conversations.forMeeting({ meetingId }) → VisitSheetData`.
- `voipRouter.conversations.get({ conversationId }) → ConversationData` is the one conversation read (Q35). It checks the line rules, and the visit's Conversation tab, the profile tab and HV8's page all call it. Whoever can read a conversation can reply; there is no `canReply`.
- `voipRouter.conversations.list({ customerId }) → Array<{ conversationId: string, line: { id: string, label: string }, isMainLine: boolean, messageCount: number, lastMessageAt: string | null }>`, for the profile's Conversation tab:
  - lists the conversations linked to that customer (`voip_conversations.customer_id`) that the viewer's line rules reach;
  - main line first, then the newest last message first;
  - empty when none, and the tab shows "No conversation with {first name} on your line yet." (Q37);
  - a conversation whose number several customers share has no customer link (spec §4.2). It shows on the tab only through the visit (`forMeeting.conversations`) until HV8 links it by hand;
  - built in Task 8 on `listConversationRows` (Task 7), a multi-table read (conversation, line, count) that the visit sheet's `conversations` also uses;
  - it is the first slice of the one conversation list: HV8 adds its filters (tabs, archived, line) to this same read, and `customerId` becomes optional then. HV8's Upcoming visits tab still starts from meetings (plan ruling 10).
- **The list meter and the visit sheet are dispatcher and super-admin only** (Q36). For a viewer without `read VisitMessages`:
  - `MeetingListRow.visitMeter` and the pipeline item's meter are `null`, and the list read does not run the meter queries;
  - `forMeeting` is refused by `visitMessagesProcedure`.
- **"View conversation"** shows for anyone who can read `VoipConversation` (a type-level check). The profile tab lists only the conversations the viewer's lines reach. Its empty copy is "No conversation with {first name} on your line yet." (Q37).

**Writes:**
- `meetingsRouter.conversations.sendSummary({ meetingId })`. This is the former `meetingsRouter.business.sendVisitSummary`, moved by the Q21 rename.
- `meetingsRouter.conversations.skip` and `.unskip({ meetingId, kind: PausableVisitMessageKind }) → null`:
  - a skip covers the step for every recipient;
  - one recipient today.
- `meetingsRouter.conversations.setOverride({ meetingId, templateKey, body })` and `.clearOverride({ meetingId, templateKey })`. Overrides are frozen at edit time: the client resolves sections before saving (Q12).
- `voipRouter.conversations.send({ conversationId, body }) → { messageId, status, failureReason }`. It is `voipMessageService.sendToConversation`, called from the router, so the same line rule as the read applies.
- `voipRouter.conversations.update({ id, data: { archivedAt?, lastReadAt? } })`. Any ISO time sets the value (the server stamps its own clock); `null` clears it.
- `voipRouter.quickMessages.list() → { messages: QuickMessage[], updatedAt: string | null }`.
- `voipRouter.quickMessages.save({ messages: Array<QuickMessageDraft & { id?: string }>, baseUpdatedAt })`:
  - a stale save is `PRECONDITION_FAILED` with "Someone else changed the quick messages. Reload to see their version, then make your change again.";
  - a taken command is `PRECONDITION_FAILED` with "That command is taken by {name}.";
  - there are no per-item routes.
- `voipRouter.quickMessages.reset()`.

**Labels for texts nobody typed** (HV5's layering, 2026-10-14):
- VoIP knows nothing about visits. The VoIP shaper takes `systemLabels: ReadonlyMap<string, string>` (voip message id → label). An automatic text with no entry reads `CONVERSATION_SYSTEM_LABEL_AUTOMATIC` ('Automatic text'), in `src/shared/modules/voip/conversations/constants/conversation-copy.ts` (3a Task 5).
- The meetings module owns the kind → label map: `VISIT_MESSAGE_LABELS: Record<MeetingMessageKind, string>` in `src/shared/modules/meetings/conversations/constants/visit-step-copy.ts`. 3a Task 6 writes the file, which also holds the step titles and reason copy. HV6's `labelsForTexts` (Task 8) imports it. The strings are:
  - `visit_summary` 'Visit summary';
  - `day_before_reminder` 'Day-before reminder';
  - `rep_confirmation` 'Rep confirmation';
  - `confirmation_reply` 'Automatic reply'.

  The module also owns the read that returns the labels for a set of text ids from `meeting_messages`: `meetingService.conversations.labelsForTexts(ctx, { textIds })`.
- The router puts the two together: `voipRouter.conversations.get` passes `labelsForTexts` to `voipConversationService.get` as its `systemLabelsFor`, which the shaper calls with the ids of the texts no person typed. Routers sit outside the modules, so they may use both.
- `ConversationSource` is unchanged: `{ type: 'system', label }`.
