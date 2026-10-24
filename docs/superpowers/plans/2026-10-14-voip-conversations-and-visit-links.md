# VoIP Conversations and Visit Links Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make a conversation (one line, one outside number) own its texts, give each meeting the conversations it uses (meeting conversations), and record each visit message against its meeting conversation. Prod's data moves with it: rows are moved, never re-entered.

**Architecture:**
- **VoIP (`modules/voip`):** lines → conversations → texts. Generic; it knows nothing about meetings.
- **Meetings (`modules/meetings/conversations`):** a meeting conversation (`meeting_conversations`) is a meeting using a conversation: the main line's before the visit, the specialist's line later. Slimmed `meeting_messages` rows (visit messages) record, per meeting conversation, the double-send claim, skips, and failures before a text exists.
- **Rollout:**
  1. an additive schema push;
  2. code that writes only the new columns;
  3. a migration script;
  4. a destructive push.

  Old columns are nullable in between, so each commit runs.

**Tech Stack:** Drizzle (Neon Postgres), tRPC, CASL 6.8 compiled to SQL (`permit`), Zod 4, `node:assert` verify scripts, the dev smoke test.

**Spec:** `docs/superpowers/specs/2026-10-14-voip-conversations-and-visit-links-design.md` (approved 2026-10-14). Read it first; this plan argues from it.

**Comes before:** the feature tasks of `docs/superpowers/plans/2026-10-13-visit-messages-backend-gate.md` (HV6 Tasks 4–10: per-visit wording, refused invite, meter, visit sheet, conversation read, quick messages, final checks). They were amended to these paths and reads on 2026-10-14 and run after this plan's Task 7. HV6's Tasks 1, 2, 2b and 3 are on `main` (`84adb9f0b`, `2df6db876`, `b6feb0262`, `4d36ce358`, `1ecc0d07a`). This plan supersedes parts of Tasks 2 and 3 going forward.

**Also comes before:** plan 3a (`docs/superpowers/plans/2026-10-13-visit-messages-card-and-sheet.md`) from its Task 4. 3a's Task 4 adds `describe-twilio-failure.ts` and `twilio-failure-copy.ts` beside the `twilio-failure.ts` files Task 3 creates (it does not edit them), keys `VISIT_MESSAGE_LABELS` (its Task 6) on the four kinds this plan's Task 5 leaves, and deletes `derive-confirmation-track.ts`, which this plan does not touch.

**Stress-tested 2026-10-14.** The owner's rulings from that test are folded in here and in the spec (§1):
- meeting conversations are written only by CRUD hooks and the hand-off: at creation (eligible or not, since the sequence starts there), on a phone change, and across a reschedule. There is no `ensure…` helper, and nothing is written before a send;
- a visit message's `reason` holds only codes no text carries;
- `sendSms` and `fetchThread` are deleted, not ported;
- the meeting-conversation code stays at `modules/<m>/<unit>/dal` depth;
- a meeting's customer is fixed at booking;
- the release order and its overnight window (Task 7).

**Owner rulings from HV6's stress test (2026-10-14), relayed by HV5:**
- R1: there is no "visit link" concept ("visit link" is the home-visit URL). Everything is a meeting conversation.
- R2: when the main line moves, visits whose conversations are on the old line stop texting. The summary refuses with "This visit has no main-line conversation.", the runs log it, and a person relinks by hand. Nothing relinks automatically.
- R3: `meetingService.conversations` exposes verbs only, with no CRUD spread (Task 1).

**Execution:** subagent-driven, one commit per task, on local `main` (owner's choice for HV6).

## Global Constraints

- **Tooling:** pnpm only. NEVER `pnpm build`. Verification is:
  - `pnpm tsc` and `pnpm lint`;
  - `scripts/verify-voip-conversations.ts` and `scripts/verify-visit-messages.ts`, each run with `pnpm tsx --import ./scripts/lib/stub-server-only.mjs <script>`;
  - the smoke test, `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/smoke-visit-flow.ts`. It writes throwaway rows to the dev database and deletes them; Twilio and Google are faked.
- **Git, the shared tree:** local `main` is a dirty workbench other sessions use.
  - Never `git stash`, `git checkout -- .`, `git restore`, `git reset`, `git add -A`, `git add .` or `git add -u`.
  - Commit by explicit path in one Bash call (timeout ≥ 400000): `git add <paths> && git commit -m "<msg>" -- <paths>`. Use `git mv` / `git rm` for moves and deletes, and list old and new paths after `--`.
  - End each message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - One commit per task.
- **Database:**
  - Schema reaches dev only at the owner gates (Task 2, Task 7). Prod waits for launch, in the order in Task 7.
  - Scripts reach prod only through `DRIZZLE_TARGET=prod`. NEVER `truncate … cascade`.
  - No DB writes for testing other than the smoke test and the owner-run migration.
- **Scripts** import `./lib/load-env` first, inside the `/* eslint-disable perfectionist/sort-imports */` block.
- **Layers:**
  - Services orchestrate and DAL implements.
  - A service is one object literal that spreads its CRUD. There are two named exceptions:
    - `meetingService.conversations` exposes verbs only, because its unit has two record types and callers use `meetingMessageCrud` directly (owner R3);
    - `voipMessageService` is still the factory `createVoipMessageService()`, which this plan does not reshape.
  - Errors are `ThrowableDalError` inside `dalDbOperation`; there is no `conflict` variant.
  - Code inside `src/shared/modules/` may import any module's `dal/server`. VoIP code never imports `src/shared/modules/meetings`.
  - `src/shared/entities/meetings` is the meetings core that moves to `modules/meetings/core` (see `modules/meetings/service.ts:1`), so its CRUD and DAL may import the meetings units' DAL. The customers CRUD hook importing `addRecipientConversations` is the one cross-module call from `entities/`; it goes away when customers fold into `modules/`.
  - Every module DAL sits at `src/shared/modules/<m>/<unit>/dal` (`docs/codebase-conventions/dal-conventions.md`, only-dal-imports-db). No deeper folders.
  - Meeting conversations are written only by CRUD hooks and the reschedule hand-off. A send reads them; it never creates one. No `ensure…` helpers (owner, 2026-09-29 and 2026-10-14).
- **Vocabulary** (`CONTEXT.md`, amended 2026-10-14): a **conversation** is a line talking to one number; a **meeting conversation** is a meeting using a conversation (never "visit link", which is the home-visit URL); a **visit message** is a `meeting_messages` row. A **step** is a sequence step (summary → reminder → rep confirmation) and nothing else, so stored rows are "visit messages", never "steps".
- **CASL:** rules use `defineRules`' typed `can`/`cannot`. Reach to a conversation or a text is decided by the line rules alone:
  - dispatcher: `can('read', 'VoipDid', { isMainLine: true })`;
  - agent: `can('read', 'VoipDid', { assignedUserId: userId })`;
  - super-admin: everything.
- **Non-defensive:** consumers move and old shapes are deleted in the same change. The only shapes kept across tasks are the nullable old columns (until Task 7) and two interim VoIP helpers, `sendFromMainLine` and `hasOutboundOnLine` (today's `hasOutboundOnThread`), which Task 3 rewrites and Task 5 deletes. The helpers carry no comment about it; this plan is the record. The old columns carry an "On its way out" comment (owner, 2026-10-14), which Task 7 deletes with them.
- **CRLF:** some files are CRLF (`src/trpc/routers/app.ts` and others). Edit with the Edit tool or `sed -i`, then check `git diff --shortstat` per file.
- **Comments say why, never what.** No banners, no citing plans or specs in code.
- **Off limits:**
  - `CONTEXT.md`, `docs/ubiquitous-language.md`, `docs/plans/2026-10-01-sales-lifecycle-rules-map.md`;
  - plan 3a's files: `docs/superpowers/plans/2026-10-13-visit-messages-card-and-sheet.md`, `src/shared/modules/voip/conversations/types.ts`, `src/shared/modules/voip/conversations/{components,hooks,constants}/`, `src/shared/modules/meetings/conversations/types.ts` (the contract types 3a adds), `src/shared/modules/meetings/conversations/components/` and `src/shared/modules/meetings/conversations/constants/visit-step-copy.ts`.

## Review Focus

- **Line reach.**
  - A dispatcher never reads or writes a conversation or text on an agent's line.
  - An agent never reads the main line.
  - Pinned by the compiled-SQL assertions in `verify-voip-conversations.ts` (Task 3) and smoke D2/D3.
- **One send per step per recipient under QStash re-delivery.** The unique index moves from the meeting to the meeting conversation. Pinned by smoke S1 (Task 5): a second claim for the same meeting conversation and time returns null.
- **A text to a number that is not one of our lines** stores nothing, answers Twilio 200, and a STOP still opts the phone out. Pinned by smoke U1 and U1b (Task 3).
- **A phone change gives upcoming visits the new number's conversation**, and a reschedule carries every meeting conversation to the replacement, the old number's included. Pinned by smoke C2 and C3 (Task 4). A meeting's customer cannot be changed after booking: pinned by the update-schema assertion in `verify-visit-messages.ts` (Task 4).
- **A YES confirms only a visit that was texted in the conversation it arrived in.** Pinned by smoke 2 and 2b (Task 5).
- **A carrier failure stays on the text**, and the visit message records only its status. Pinned by smoke D4 (Task 5).
- **The migration** is idempotent, deletes texts with no line, clears reasons on visit messages that have a text, and leaves no text without a conversation. Its parity checks (kind counts, same meeting, same line and number, no reason beside a text) fail the run when the move is wrong. Pinned by two dry runs and two `--apply` runs on dev, which `pnpm db:refresh:dev` can restore from prod (Task 6), then by the NOT NULL push (Task 7).

---

### Task 1: The visit-message unit becomes `meetings/conversations` (owner Q21)

A pure move. Behavior does not change.

**Files:**
- Move with `git mv`: the directory `src/shared/modules/meetings/messages` → `src/shared/modules/meetings/conversations`.
- Create: `src/trpc/routers/meetings.router/conversations.router.ts`
- Modify:
  - every importer of `@/shared/modules/meetings/messages/`. Find them with `grep -rln "modules/meetings/messages" src scripts`. Today that is `scripts/setup-visit-message-crons.ts`, `scripts/verify-visit-messages.ts`, `scripts/visit-messages.ts`, `src/shared/dal/server/specs.ts`, `src/shared/db/schema/{meeting-messages,meetings,visit-message-pauses,visit-message-templates}.ts`, `src/shared/domains/permissions/{abilities,specs}.ts`, `src/shared/entities/meetings/lib/server-spec.ts`, `src/shared/modules/meetings/business/service.ts`, plus `scripts/smoke-visit-flow.ts`;
  - `src/shared/modules/meetings/service.ts` (the getter);
  - `src/shared/modules/meetings/conversations/service.ts` (renamed export, moved verbs);
  - `src/shared/modules/meetings/business/service.ts` (verbs moved out);
  - `src/trpc/routers/meetings.router/business.router.ts`, `src/trpc/routers/meetings.router/index.ts`;
  - `src/app/api/webhooks/twilio/route.ts`, `src/app/api/voip/twiml/messaging-inbound/route.ts`;
  - `src/shared/services/providers/upstash/jobs/send-day-before-reminders.ts`, `src/shared/services/providers/upstash/jobs/send-rep-confirmations.ts`.

**Interfaces:**
- Produces:
  - `meetingConversationService` (was `meetingMessageService`) at `@/shared/modules/meetings/conversations/service`. It exposes verbs only, and its `...meetingMessageCrud` spread goes (owner R3: the unit has two record types, so callers use the CRUDs directly). This is the named exception to "a service spreads its CRUD". It holds `recordDeliveryFailure`, `sendSummary` (was `meetingBusinessService.sendVisitSummary`), `sendDayBeforeReminders`, `sendRepConfirmations` and `handleHomeownerReply`;
  - the type `HomeownerReplyAction` moves to the same file;
  - `meetingService.conversations` (was `.messages`);
  - `meetingsRouter.conversations.sendSummary({ meetingId })` (was `meetingsRouter.business.sendVisitSummary`).

- [x] **Step 1: Move the directory**

```bash
test ! -e src/shared/modules/meetings/conversations && git mv src/shared/modules/meetings/messages src/shared/modules/meetings/conversations
grep -rln "modules/meetings/messages" src scripts | xargs sed -i 's#modules/meetings/messages/#modules/meetings/conversations/#g'
grep -rn "modules/meetings/messages" src scripts
```

Expected: the last grep prints nothing.

- [x] **Step 2: Rename the service and the getter**

In `src/shared/modules/meetings/conversations/service.ts`, rename `meetingMessageService` to `meetingConversationService` and `MeetingMessageService` to `MeetingConversationService`. Delete the `...meetingMessageCrud` spread (owner R3). Keep its import: the verbs Step 3 moves here call `meetingMessageCrud.create`. `grep -rn "meetingService.messages\.\(create\|update\|delete\|getById\|duplicate\)" src scripts` must print nothing first; today nothing calls them.

In `src/shared/modules/meetings/service.ts`:
- import `meetingConversationService` from `./conversations/service`;
- replace the `messages` getter with:

```ts
  get conversations() {
    return meetingConversationService
  },
```

In `src/app/api/webhooks/twilio/route.ts`, replace `meetingService.messages.recordDeliveryFailure` with `meetingService.conversations.recordDeliveryFailure`.

- [x] **Step 3: The visit verbs move to the conversations service**

Cut these from `meetingBusinessService` in `src/shared/modules/meetings/business/service.ts` and paste them, unchanged, onto `meetingConversationService`:
- `sendVisitSummary` (renamed `sendSummary`, with its doc comment);
- `sendDayBeforeReminders`;
- `sendRepConfirmations`;
- `handleHomeownerReply`.

Move the `HomeownerReplyAction` type export with them. Inside `handleHomeownerReply`, `meetingBusinessService.confirmByHomeowner(...)` stays a call to the business service: add `import { meetingBusinessService } from '@/shared/modules/meetings/business/service'` to the conversations service.

Move with the verbs every import only they use, and delete each one from the business service once nothing there uses it (`pnpm lint` reports leftovers). The candidates:

```text
VisitInviteResult, VisitMessageRunReport, MessagingInboundWebhookPayload, MeetingMessage (types)
publicUrl, findCustomersByPhone, formatPhone, meetingMessageCrud, findReplyTargetMeeting,
getVisitMessageContext, getTemplateBodies, deliverVisitText, matchReplyKeyword, runAutomaticKind,
voipMessageService, notificationService, complianceService, voipDidsService
```

`isVisitMessageEligible` is used by both `confirmByHomeowner` and `sendSummary`, so both files import it.

Update the callers:
- `src/shared/services/providers/upstash/jobs/send-day-before-reminders.ts` and `send-rep-confirmations.ts`: `meetingService.business.sendDayBeforeReminders` / `.sendRepConfirmations` → `meetingService.conversations.…`;
- `src/app/api/voip/twiml/messaging-inbound/route.ts`: `meetingService.business.handleHomeownerReply` → `meetingService.conversations.handleHomeownerReply`;
- `scripts/smoke-visit-flow.ts`: every `meetingService.business.handleHomeownerReply` and `meetingService.business.sendVisitSummary` → `meetingService.conversations.handleHomeownerReply` / `meetingService.conversations.sendSummary`;
- `scripts/visit-messages.ts` (lines 38, 53 and 54 today): the same renames for its `summary` and run commands.

- [x] **Step 4: The router**

Create `src/trpc/routers/meetings.router/conversations.router.ts`:

```ts
import z from 'zod'

import { meetingService } from '@/shared/modules/meetings/service'
import { dalToTrpc } from '@/trpc/lib/dal-to-trpc'

import { createTRPCRouter } from '../../init'
import { visitMessagesWriteProcedure } from './procedures'

export const conversationsRouter = createTRPCRouter({
  sendSummary: visitMessagesWriteProcedure
    .input(z.object({ meetingId: z.string().uuid() }))
    .mutation(async ({ input, ctx }) => dalToTrpc(await meetingService.conversations.sendSummary(ctx, input))),
})
```

In `business.router.ts`, delete the `sendVisitSummary` procedure and the `visitMessagesWriteProcedure` import if nothing else there uses it.

In `index.ts`, import `conversationsRouter` and add `conversations: conversationsRouter,` after `business: businessRouter,`.

- [x] **Step 5: Check nothing points at the old names**

```bash
grep -rn "meetingMessageService\|MeetingMessageService\|meetingService\.messages\|business\.sendVisitSummary\|business\.handleHomeownerReply\|business\.sendDayBeforeReminders\|business\.sendRepConfirmations" src scripts
```

Expected: no output.

- [x] **Step 6: Checks**

```bash
pnpm eslint --fix <touched files> && pnpm tsc && pnpm lint
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-messages.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-voip-conversations.ts
```

Expected: all pass.

Do not run the smoke test: the dev database lacks HV6 Task 2's columns until Task 2's owner gate. Its run is owed in Task 3.

- [x] **Step 7: Commit** with `refactor(meetings): visit messages become the meetings conversations unit; the summary, runs and reply handler move onto it`.

---

### Task 2: Schema, phase A (additive; old columns become nullable)

**Files:**
- Create: `src/shared/db/schema/meeting-conversations.ts`
- Modify:
  - `src/shared/db/schema/voip-conversations.ts`
  - `src/shared/db/schema/voip-messages.ts`
  - `src/shared/db/schema/meeting-messages.ts`
  - `src/shared/db/schema/index.ts`
  - the reads a nullable column breaks (Step 4b): `src/shared/modules/meetings/conversations/types.ts` (only `VisitMessageFact`), `src/shared/modules/meetings/conversations/dal/server/queries.ts` (`getMeetingMessageByProviderMessageId`), `scripts/verify-visit-messages.ts`, `src/shared/modules/voip/messages/dal/server/crud.ts`
- Delete: `scripts/backfill-voip-conversations.ts` (Task 6's migration replaces it)

**Interfaces:**
- Produces:
  - `VisitMessageFact` without `channel`;
  - `getMeetingMessageByProviderMessageId(providerMessageId): Promise<(MeetingMessage & { meetingId: string }) | undefined>`;
  - `voipMessageCrud` with no hooks (a text is created inside a conversation that already exists);
  - `voipConversations.customerId`;
  - `voipMessages.conversationId` (nullable until Task 7);
  - `meetingConversations` with `MeetingConversation`, `selectMeetingConversationSchema` and `insertMeetingConversationSchema`;
  - `meetingMessages.meetingConversationId` (nullable until Task 7);
  - the unique index `meeting_messages_send_uniq`.

- [x] **Step 1: `voip_conversations` gains its customer, and a line can no longer be deleted out from under it**

In `src/shared/db/schema/voip-conversations.ts`:
- add `index` to the `drizzle-orm/pg-core` import;
- add `import { customers } from './customers'`;
- change `voipDidId` to `uuid('voip_did_id').notNull().references(() => voipDids.id, { onDelete: 'restrict' }),` and above it add `// Lines are deactivated, never deleted; a delete must not take history with it.`;
- after `remoteE164`, add:

```ts
  // The customer the number belongs to: set only when exactly one customer owns it.
  customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'set null' }),
```

- in the table callback, add `customerIdx: index('voip_conversations_customer_idx').on(table.customerId),`;
- change the insert schema to `createInsertSchema(voipConversations).pick({ voipDidId: true, remoteE164: true, customerId: true })`;
- replace the file's top comment with `// One of our lines talking to one outside number. It owns its texts; archive and read are the team's own decisions.`

- [x] **Step 2: `voip_messages` gains its conversation**

In `src/shared/db/schema/voip-messages.ts`:
- add `import { voipConversations } from './voip-conversations'`;
- replace the block comment above the table with `// One text. It belongs to one conversation, which holds the line, the number and the customer.`;
- after `providerMessageId`, add:

```ts
  conversationId: uuid('conversation_id').references(() => voipConversations.id, { onDelete: 'restrict' }),
```

- change `remoteE164` to `text('remote_e164'),` (the NOT NULL goes; Task 7 drops the column) and delete its comment;
- in the table callback, add `conversationIdx: index('voip_messages_conversation_idx').on(table.conversationId, table.createdAt),`.

- [x] **Step 3: `meeting_conversations`**

`src/shared/db/schema/meeting-conversations.ts`:

```ts
import type z from 'zod'
import { relations } from 'drizzle-orm'
import { index, pgTable, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { createInsertSchema, createSelectSchema } from 'drizzle-zod'
import { createdAt, id } from '../lib/schema-helpers'
import { meetings } from './meetings'
import { voipConversations } from './voip-conversations'

// A visit uses a conversation: one per recipient number per line. A customer's visits share a conversation; they never split it.
export const meetingConversations = pgTable('meeting_conversations', {
  id,
  meetingId: uuid('meeting_id').notNull().references(() => meetings.id, { onDelete: 'cascade' }),
  conversationId: uuid('conversation_id').notNull().references(() => voipConversations.id, { onDelete: 'restrict' }),
  createdAt,
}, table => ({
  uniqMeetingConversation: uniqueIndex('meeting_conversations_meeting_conversation_uniq').on(table.meetingId, table.conversationId),
  conversationIdx: index('meeting_conversations_conversation_idx').on(table.conversationId),
}))

export const meetingConversationsRelations = relations(meetingConversations, ({ one }) => ({
  meeting: one(meetings, { fields: [meetingConversations.meetingId], references: [meetings.id] }),
  conversation: one(voipConversations, { fields: [meetingConversations.conversationId], references: [voipConversations.id] }),
}))

export const selectMeetingConversationSchema = createSelectSchema(meetingConversations)
export type MeetingConversation = z.infer<typeof selectMeetingConversationSchema>

export const insertMeetingConversationSchema = createInsertSchema(meetingConversations).pick({ meetingId: true, conversationId: true })
```

Add `export * from './meeting-conversations'` to `src/shared/db/schema/index.ts`, next to `meeting-messages`.

- [x] **Step 4: `meeting_messages` gains its meeting conversation**

In `src/shared/db/schema/meeting-messages.ts`:
- add `import { meetingConversations } from './meeting-conversations'`;
- after `id,` add:

```ts
  // The visit and the recipient this visit message was for.
  meetingConversationId: uuid('meeting_conversation_id').references(() => meetingConversations.id, { onDelete: 'cascade' }),
```

- change `meetingId` to `uuid('meeting_id').references(() => meetings.id, { onDelete: 'cascade' }),` (NOT NULL goes; Task 7 drops it);
- change `channel` to `text('channel', { enum: meetingMessageChannels }),` (NOT NULL goes; Task 7 drops it);
- in the table callback, add next to `uniqAutomatic`:

```ts
    // The double-send guard, per recipient. QStash delivers at least once; a manual skip is a row under it too.
    uniqSend: uniqueIndex('meeting_messages_send_uniq')
      .on(table.meetingConversationId, table.kind, table.forScheduledFor)
      .where(sql`${table.kind} IN ('day_before_reminder', 'rep_confirmation')`),
```

- change `voipMessageId` to `.references(() => voipMessages.id, { onDelete: 'restrict' })`: the text a visit message points at is history (spec §3.4);
- in `meetingMessagesRelations`, add `meetingConversation: one(meetingConversations, { fields: [meetingMessages.meetingConversationId], references: [meetingConversations.id] }),`.

- [x] **Step 4b: The reads a nullable column breaks**

`meeting_id`, `channel` and `voip_messages.remote_e164` lose NOT NULL, so four files stop type-checking. Fix them here, in the shape the later tasks keep.

In `types.ts`, `VisitMessageFact` drops `channel` and its `MeetingMessageChannel` import. In `scripts/verify-visit-messages.ts`, `fact()` drops `channel: 'sms', `.

`getMeetingMessageByProviderMessageId` returns the visit message with a non-null meeting id. Task 5 switches the join to the meeting conversation:

```ts
/** The visit message behind a Twilio SID, for status callbacks. */
export async function getMeetingMessageByProviderMessageId(providerMessageId: string): Promise<(MeetingMessage & { meetingId: string }) | undefined> {
  const [row] = await db
    .select({ message: meetingMessages, meetingId: meetings.id })
    .from(meetingMessages)
    .innerJoin(meetings, eq(meetings.id, meetingMessages.meetingId))
    .innerJoin(voipMessages, eq(voipMessages.id, meetingMessages.voipMessageId))
    .where(eq(voipMessages.providerMessageId, providerMessageId))
    .limit(1)
  return row ? { ...row.message, meetingId: row.meetingId } : undefined
}
```

`recordDeliveryFailure` then compiles unchanged.

The texts crud's `create.after` hook opened a conversation from the text's own `remoteE164`, which is now nullable. Texts stop carrying their number, so the hook goes rather than being patched: from Task 3 every writer opens the conversation first and writes the text into it. `src/shared/modules/voip/messages/dal/server/crud.ts` becomes:

```ts
import { createCrudDal } from '@/shared/dal/server/lib/create-crud-dal'
import { voipMessageServerSpec } from '@/shared/modules/voip/messages/server-spec'

/** Stable CRUD handlers for texts. A text is created inside a conversation that already exists. */
export const voipMessageCrud = createCrudDal(voipMessageServerSpec)
```

Until Task 3 lands, a text sent on dev opens no conversation; Task 6's migration fills them in.

The backfill script inserts `remoteE164` from the texts, which is now nullable. Task 6's migration replaces it, so delete it:

```bash
git rm scripts/backfill-voip-conversations.ts
```

- [x] **Step 5: Static checks**

Run: `pnpm tsc && pnpm lint`, then `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-messages.ts`.
Expected: pass. Before Step 4b, tsc reports `meetings/conversations/service.ts` (the `meetingId` and `channel` reads), `lib/run-automatic-kind.ts` (through `VisitMessageFact`), `voip/messages/dal/server/crud.ts` and `scripts/backfill-voip-conversations.ts`; Step 4b clears all four. Any other error: report it and stop instead of working around it.

- [x] **Step 6: Commit** every file in **Files** (with `git rm` for the backfill): `feat(schema): conversations own their texts and meetings record the conversations they use; phase A, additive`.

- [x] **Step 7: OWNER GATE: push to dev**

Ask the owner to run `pnpm db:push:dev`. Expect only these statements:
- `CREATE TABLE "voip_conversations"`: new, it was never pushed. It has the `customer_id` FK and the line FK `ON DELETE restrict`, the unique `(voip_did_id, remote_e164)`, and the customer index;
- `CREATE TABLE "meeting_conversations"` with its unique index and its conversation index;
- `ALTER TABLE "voip_messages" ADD COLUMN "conversation_id"`, `ALTER COLUMN "remote_e164" DROP NOT NULL`, and the conversation index;
- `ALTER TABLE "meeting_messages" ADD COLUMN "meeting_conversation_id"`, `ALTER COLUMN "meeting_id" DROP NOT NULL`, `ALTER COLUMN "channel" DROP NOT NULL`, `meeting_messages_send_uniq`, and the `voip_message_id` FK recreated `ON DELETE restrict`;
- `ALTER TABLE "meetings" ADD COLUMN "homeowner_invite_refused_at"` and `"visit_message_overrides_json"`, from HV6 Task 2.

Anything that drops or truncates: the owner aborts. Do not start Task 3 until the owner confirms.

---

### Task 3: The conversation owns its texts

**Files:**
- Modify:
  - `src/shared/modules/voip/conversations/lib/constants.ts`
  - `src/shared/modules/voip/conversations/server-spec.ts`
  - `src/shared/modules/voip/conversations/dal/server/mutations.ts`
  - `src/shared/modules/voip/conversations/dal/server/queries.ts`
  - `src/shared/modules/voip/messages/server-spec.ts`
  - `src/shared/modules/voip/messages/dal/server/mutations.ts`
  - `src/shared/modules/voip/messages/dal/server/queries.ts`
  - `src/shared/modules/voip/messages/service.ts`
  - `src/shared/services/voip/voip-calls.service.ts` (the shared Twilio failure code)
  - `src/shared/modules/meetings/conversations/service.ts` (`handleHomeownerReply`: the unknown line, the new inbound call)
  - `src/shared/modules/meetings/conversations/lib/deliver-visit-text.ts` (one call shape, the shared opted-out code)
  - `src/shared/modules/meetings/conversations/constants/templates.ts`, `src/shared/modules/meetings/conversations/lib/validate-visit-message-template.ts` ("thread" in two comments becomes "conversation")
  - `src/shared/dal/server/lib/scope.ts`
  - `src/shared/domains/permissions/rules/dispatcher.ts`, `agent.ts`
  - `src/shared/domains/permissions/type-checks/must-not-compile.ts` (the pinned subject list)
  - `scripts/verify-voip-conversations.ts`
  - `scripts/smoke-visit-flow.ts`
- Create: `src/shared/modules/voip/messages/constants/twilio-failure.ts` (client-safe) and `src/shared/modules/voip/messages/lib/twilio-failure.ts` (server)

**Interfaces:**
- Produces:
  - `voipConversationServerSpec`: subject `VoipConversation`, parent `VoipDid` through `voip_did_id`;
  - `voipMessageServerSpec.parent`: `VoipConversation` through `conversation_id`;
  - `findNumberOwner(remoteE164): Promise<string | null>`;
  - `getConversationByLine({ voipDidId, remoteE164 }): Promise<VoipConversation | null>` (unscoped, for the server's own callers);
  - `upsertConversation({ voipDidId, remoteE164 }): Promise<VoipConversation>` (system; looks up the number's owner only when it creates the row);
  - `hasOutboundInConversation({ conversationId })`;
  - `voipMessageService.sendToConversation(ctx, { conversationId, body, agentUserId, mediaUrl? })`: the sender must reach the conversation;
  - `voipMessageService.recordInboundMessage(_ctx, { providerMessageId, voipDidId, remoteE164, body })`, which returns the text with `inserted` (and its `conversationId`);
  - `HomeownerReplyAction` gains `'unknown_line'`;
  - in `constants/twilio-failure.ts`, safe for client code: `type TwilioFailureCode = \`twilio:${string}\`` and `TWILIO_OPTED_OUT`;
  - in `lib/twilio-failure.ts`, server only: `twilioFailureCode(error): TwilioFailureCode`.
- Deletes (no caller today; owner ruling): `voipMessageService.sendSms` with `SendSmsInput`, and `fetchThread` (service verb, DAL function and `FetchThreadInput`). HV6's conversation read adds the texts read it needs; HV8 adds the checked open of a new conversation and the `create` grant.
- Kept until Task 5, then removed: `voipMessageService.sendFromMainLine` (now opens the main-line conversation through `upsertConversation`), and `hasOutboundOnThread`, renamed `hasOutboundOnLine` (now a join). Neither carries a comment about it.

- [x] **Step 1: Extend the failing test**

In `scripts/verify-voip-conversations.ts`, delete the block that starts `// Conversations: a field of their line.` (HV6 Task 3's sub-entity assertions). Keep the `voipConversationServerSpec` import, which the new assertions use; drop any import only the deleted block used. Then add, above the final `console.log`:

```ts
// Conversations and their texts are reached through their line only.
const dispatcherConversations = dialect.sqlToQuery(filterFor(dispatcher, 'read', voipConversationServerSpec, undefined))
assert.ok(dispatcherConversations.sql.includes('"is_main_line"'), dispatcherConversations.sql)
const agentConversations = dialect.sqlToQuery(filterFor(agent, 'read', voipConversationServerSpec, undefined))
assert.ok(agentConversations.sql.includes('"assigned_user_id"') && !agentConversations.sql.includes('"is_main_line"'), agentConversations.sql)
const dispatcherTextsThroughConversation = dialect.sqlToQuery(filterFor(dispatcher, 'read', voipMessageServerSpec, undefined))
assert.ok(dispatcherTextsThroughConversation.sql.includes('"voip_conversations"') && dispatcherTextsThroughConversation.sql.includes('"is_main_line"'), dispatcherTextsThroughConversation.sql)
const agentTextsThroughConversation = dialect.sqlToQuery(filterFor(agent, 'read', voipMessageServerSpec, undefined))
assert.ok(agentTextsThroughConversation.sql.includes('"assigned_user_id"'), agentTextsThroughConversation.sql)
// A text with no conversation can't be reached: the compiled read walks through the parent.
assert.ok(dialect.sqlToQuery(filterFor(superAdmin, 'read', voipMessageServerSpec, undefined)).sql.includes('"conversation_id"'))
// Nobody but a super-admin opens a conversation by hand: no role has the create grant.
assert.ok(!defineAbilitiesFor({ id: 'u', role: 'dispatcher' }).can('create', 'VoipConversation'))
```

(`defineAbilitiesFor` is already imported.)

Run: `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-voip-conversations.ts`
Expected: FAIL. The conversation spec is still a sub-entity, so its filter walks the `conversations` field rules and the text filter does not mention `"voip_conversations"`.

- [x] **Step 2: The conversation is an entity of its own, reached through its line**

`src/shared/modules/voip/conversations/lib/constants.ts`:

```ts
/** Entity-name constant. Source of truth for `EntityName` / `AppSubject`. */
export const VOIP_CONVERSATION = 'VoipConversation' as const
```

`src/shared/modules/voip/conversations/server-spec.ts`:

```ts
import z from 'zod'

import { defineEntitySpec } from '@/shared/dal/server/lib/define-spec'
import { insertVoipConversationSchema, selectVoipConversationSchema, voipConversations } from '@/shared/db/schema/voip-conversations'
import { voipDidServerSpec } from '@/shared/entities/voip-dids/lib/server-spec'
import { VOIP_CONVERSATION } from '@/shared/modules/voip/conversations/lib/constants'

// The line and the number never change; archive and read are the only things anyone edits.
const updateVoipConversationSchema = z.object({
  archivedAt: z.iso.datetime({ offset: true }).nullable().optional(),
  lastReadAt: z.iso.datetime({ offset: true }).nullable().optional(),
})

export const voipConversationSchemas = {
  insert: insertVoipConversationSchema,
  update: updateVoipConversationSchema,
}

// Whoever may read a line reads its conversations; nothing on the conversation itself decides who sees it.
export const voipConversationServerSpec = defineEntitySpec({
  entityName: VOIP_CONVERSATION,
  subject: VOIP_CONVERSATION,
  conditionColumns: [],
  parent: { spec: voipDidServerSpec, fk: voipConversations.voipDidId },
  table: voipConversations,
  schemas: {
    insert: insertVoipConversationSchema,
    update: updateVoipConversationSchema,
    select: selectVoipConversationSchema,
  },
})
```

In `src/shared/dal/server/lib/scope.ts`, add `'VoipConversation'` to `COMPILED_SUBJECTS` after `'VoipDid'`.

In `src/shared/domains/permissions/type-checks/must-not-compile.ts`, `TheListIsExact`'s `EntitySubject` union gains `'VoipConversation'` between `'VoipContactField'` and `'VoipDid'` (`docs/how-to/add-an-entity.md` requires it; tsc fails without it).

`src/shared/modules/voip/messages/server-spec.ts`:
- replace the `voipDidServerSpec` import with `import { voipConversationServerSpec } from '@/shared/modules/voip/conversations/server-spec'`;
- set `parent: { spec: voipConversationServerSpec, fk: voipMessages.conversationId },`;
- reword the comment above the spec to `// Whoever may read a conversation reads its texts; the sender column decides nothing about who sees them.`.

- [x] **Step 3: The rules**

In `dispatcher.ts`, delete `can('update', 'VoipDid', ['conversations', 'conversations.*'], { isMainLine: true })` and its comment. Directly after `can('read', 'VoipDid', { isMainLine: true })` add:

```ts
    can(['read', 'update'], 'VoipConversation')
```

In `agent.ts`:
- delete `cannot('read', 'VoipDid', ['conversations', 'conversations.*'])` and its comment;
- change `defineRules((can, cannot) =>` back to `defineRules((can) =>`, since nothing else uses `cannot`;
- directly after `can('read', 'VoipDid', { assignedUserId: userId })` add the same line:

```ts
    can(['read', 'update'], 'VoipConversation')
```

- in the comment `can('create', 'VoipMessage') // sendSms via thread UI`, replace the trailing comment with `// texts into a conversation the agent's line reaches`.

Run the verify script. Expected: `✅ voip rules verified`. tsc still fails on callers; Steps 4–7 fix them.

- [x] **Step 4: The server's own open**

`src/shared/modules/voip/conversations/dal/server/queries.ts`:

```ts
import type { VoipConversation } from '@/shared/db/schema/voip-conversations'

import { and, eq } from 'drizzle-orm'

import { dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { db } from '@/shared/db'
import { voipConversations } from '@/shared/db/schema/voip-conversations'
import { findCustomersByPhone } from '@/shared/entities/customers/dal/server/queries'

/** The customer a number belongs to, only when exactly one customer has it: households and duplicates share numbers. */
export async function findNumberOwner(remoteE164: string): Promise<string | null> {
  const owners = dalVerifySuccess(await findCustomersByPhone(remoteE164))
  return owners.length === 1 ? owners[0]!.id : null
}

/** Unscoped: for the server's own callers. A person's reach goes through `voipConversationCrud.getById`. */
export async function getConversationByLine(input: { voipDidId: string, remoteE164: string }): Promise<VoipConversation | null> {
  const [row] = await db
    .select()
    .from(voipConversations)
    .where(and(eq(voipConversations.voipDidId, input.voipDidId), eq(voipConversations.remoteE164, input.remoteE164)))
    .limit(1)
  return row ?? null
}
```

`src/shared/modules/voip/conversations/dal/server/mutations.ts`:

```ts
import type { VoipConversation } from '@/shared/db/schema/voip-conversations'

import { db } from '@/shared/db'
import { voipConversations } from '@/shared/db/schema/voip-conversations'
import { findNumberOwner, getConversationByLine } from '@/shared/modules/voip/conversations/dal/server/queries'

/** The server's own open, for inbound texts and meeting conversations: no actor, so no permission check. */
export async function upsertConversation(input: { voipDidId: string, remoteE164: string }): Promise<VoipConversation> {
  const existing = await getConversationByLine(input)
  if (existing) {
    return existing
  }
  const [inserted] = await db
    .insert(voipConversations)
    .values({ ...input, customerId: await findNumberOwner(input.remoteE164) })
    .onConflictDoNothing({ target: [voipConversations.voipDidId, voipConversations.remoteE164] })
    .returning()
  // A concurrent first text won the insert.
  return inserted ?? (await getConversationByLine(input))!
}
```

`voipConversationCrud` keeps its update hook unchanged.

- [x] **Step 5: Texts are written into a conversation**

(Task 2 already removed the texts crud's hook, so `voipMessageCrud` has none.)

In `src/shared/modules/voip/messages/dal/server/mutations.ts`:
- delete the `upsertConversation` import;
- change `UpsertInboundMessageInput` to `{ providerMessageId: string, conversationId: string, body: string }`;
- the body of `upsertInboundMessage`'s `dalDbOperation` becomes:

```ts
    const [row] = await db
      .insert(voipMessages)
      .values({
        providerMessageId: input.providerMessageId,
        conversationId: input.conversationId,
        body: input.body,
        direction: 'inbound',
        status: 'received',
      })
      .onConflictDoUpdate({
        target: voipMessages.providerMessageId,
        set: { conversationId: input.conversationId, body: input.body },
      })
      // xmax is zero only on a row this statement inserted; an updated one carries the updater's transaction id.
      .returning({ ...getTableColumns(voipMessages), inserted: sql<boolean>`(xmax = 0)` })

    return row!
```

This keeps HV6 Task 3's `DO UPDATE` with the `inserted` flag (spec §4.1 says `DO NOTHING`): the handler needs to know whether this delivery stored the text, and `DO NOTHING … RETURNING` returns no row for a retry.

`src/shared/modules/voip/messages/dal/server/queries.ts` becomes (`fetchThread` is deleted):

```ts
import { and, desc, eq, notInArray } from 'drizzle-orm'

import { db } from '@/shared/db'
import { voipConversations } from '@/shared/db/schema/voip-conversations'
import { voipMessages } from '@/shared/db/schema/voip-messages'

/** Whether this conversation has ever reached the number: the first text that arrives carries the opt-out line, and a failed send never arrived. */
export async function hasOutboundInConversation(input: { conversationId: string }): Promise<boolean> {
  const [row] = await db
    .select({ id: voipMessages.id })
    .from(voipMessages)
    .where(and(
      eq(voipMessages.conversationId, input.conversationId),
      eq(voipMessages.direction, 'outbound'),
      notInArray(voipMessages.status, ['failed', 'undelivered']),
    ))
    .limit(1)
  return row !== undefined
}

export async function hasOutboundOnLine(input: { voipDidId: string, remoteE164: string }): Promise<boolean> {
  const [conversation] = await db
    .select({ id: voipConversations.id })
    .from(voipConversations)
    .where(and(eq(voipConversations.voipDidId, input.voipDidId), eq(voipConversations.remoteE164, input.remoteE164)))
  return conversation ? hasOutboundInConversation({ conversationId: conversation.id }) : false
}

/** The number this line last texted, counting only sends that reached a carrier. */
export async function getLatestOutboundRemote(input: { voipDidId: string }): Promise<string | null> {
  const [row] = await db
    .select({ remoteE164: voipConversations.remoteE164 })
    .from(voipMessages)
    .innerJoin(voipConversations, eq(voipConversations.id, voipMessages.conversationId))
    .where(and(
      eq(voipConversations.voipDidId, input.voipDidId),
      eq(voipMessages.direction, 'outbound'),
      notInArray(voipMessages.status, ['queued', 'failed', 'undelivered']),
    ))
    .orderBy(desc(voipMessages.createdAt))
    .limit(1)
  return row?.remoteE164 ?? null
}
```

- [x] **Step 6: The text service sends into a conversation**

In `src/shared/modules/voip/messages/service.ts`:

(a) Imports:
- add `import { upsertConversation } from '@/shared/modules/voip/conversations/dal/server/mutations'` and `import { voipConversationCrud } from '@/shared/modules/voip/conversations/dal/server/crud'`;
- delete `fetchThread as fetchThreadDal` from the queries import, and `getStickyDidForUser` if nothing else uses it.

(b) Replace `SendOutboundInput` with:

```ts
interface SendOutboundInput {
  conversation: { id: string, remoteE164: string, lineE164: string }
  body: string
  /** Who sent it: the staff member, or null for an automatic text. */
  agentUserId: string | null
  mediaUrl?: string[]
}
```

(c) In `sendOutbound`:
- the compliance check reads `input.conversation.remoteE164`;
- both `voipMessageCrud.create` calls take `{ conversationId: input.conversation.id, body: input.body, direction: 'outbound', status: …, failureReason?, agentUserId: input.agentUserId }`, with no `customerId`, `voipDidId` or `remoteE164`;
- `dialTarget` is `VOIP_DEV_OVERRIDE_NUMBER ?? input.conversation.remoteE164`;
- `fromE164` is `input.conversation.lineE164`.

`SendSmsResult` gains `conversationId: string`, set from `input.conversation.id` in every return.

(d) Delete `SendSmsInput`, `FetchThreadInput` and the `sendSms` and `fetchThread` verbs. Replace `SendFromMainLineInput` and `RecordInboundMessageInput` with:

```ts
interface SendToConversationInput {
  conversationId: string
  body: string
  /** The staff member who typed it; null for an automatic text. */
  agentUserId: string | null
  mediaUrl?: string[]
}

interface SendFromMainLineInput {
  remoteE164: string
  body: string
  mediaUrl?: string[]
  agentUserId?: string | null
}

interface RecordInboundMessageInput {
  providerMessageId: string
  voipDidId: string
  remoteE164: string
  body: string
}
```

(e) The verbs on the service literal:

```ts
    /** A text into a conversation the sender reaches: the conversation's line decides, through the line rules. */
    sendToConversation: async (ctx: ScopedContext, input: SendToConversationInput): Promise<DalReturn<SendSmsResult>> => {
      return dalDbOperation(async () => {
        const conversation = dalVerifySuccess(await voipConversationCrud.getById(ctx, { id: input.conversationId }))
        if (!conversation) {
          throw new ThrowableDalError({ type: 'not-found' })
        }
        // The scoped read above already proved the line is in reach; this read only fetches its number.
        const line = dalVerifySuccess(await voipDidsService.getDidByIdSystem(conversation.voipDidId))!
        return dalVerifySuccess(await sendOutbound(ctx, {
          conversation: { id: conversation.id, remoteE164: conversation.remoteE164, lineE164: line.e164 },
          body: input.body,
          agentUserId: input.agentUserId,
          mediaUrl: input.mediaUrl,
        }))
      })
    },

    sendFromMainLine: async (ctx: ScopedContext, input: SendFromMainLineInput): Promise<DalReturn<SendSmsResult>> => {
      return dalDbOperation(async () => {
        const mainLine = dalVerifySuccess(await voipDidsService.getMainLineDid())
        if (!mainLine) {
          throw new ThrowableDalError({ type: 'precondition-failed', reason: 'No main line is configured. Flag one DID as the main line first.' })
        }
        const conversation = await upsertConversation({ voipDidId: mainLine.id, remoteE164: input.remoteE164 })
        return dalVerifySuccess(await sendOutbound(ctx, {
          conversation: { id: conversation.id, remoteE164: conversation.remoteE164, lineE164: mainLine.e164 },
          body: input.body,
          agentUserId: input.agentUserId ?? null,
          mediaUrl: input.mediaUrl,
        }))
      })
    },
```

`getById` returns `undefined` for a row outside the caller's reach (`create-crud-dal.ts`, `getByIdImpl`). The conversation's FK guarantees its line exists, hence the `!`. `voipMessageCrud.create` checks the parent once more when it inserts; that is the CRUD's own guard and stays.

`recordInboundMessage` becomes:

```ts
    /** The conversation first, then the text, so a stored text always has its conversation. */
    recordInboundMessage: async (
      _ctx: ScopedContext,
      input: RecordInboundMessageInput,
    ): Promise<DalReturn<VoipMessage & { inserted: boolean }>> => {
      return dalDbOperation(async () => {
        const conversation = await upsertConversation({ voipDidId: input.voipDidId, remoteE164: input.remoteE164 })
        return dalVerifySuccess(await upsertInboundMessage({ providerMessageId: input.providerMessageId, conversationId: conversation.id, body: input.body }))
      })
    },
```

Add the imports this needs: `dalDbOperation` and `dalVerifySuccess` from `@/shared/dal/server/lib/helpers`, and `ThrowableDalError` from `@/shared/dal/server/types`. `SEND_RESULT_CONTEXT` and the two Twilio-patch updates stay as HV6 Task 1 left them.

- [x] **Step 6b: One Twilio failure code, for texts and calls**

`src/shared/services/voip/voip-calls.service.ts` and the text service each hold the same private `describeTwilioError`. It moves into two files, because plan 3a's client components read the code's type and the opted-out value, and `@/shared/services/providers/twilio/client` loads Twilio's server code at import.

`src/shared/modules/voip/messages/constants/twilio-failure.ts` (client-safe):

```ts
/** How a Twilio refusal is recorded on a text or a call: `twilio:<code>`, the code being Twilio's own. */
export type TwilioFailureCode = `twilio:${string}`

// Twilio refuses a send to a number that opted out at the carrier; that is do-not-contact, not a fault.
export const TWILIO_OPTED_OUT: TwilioFailureCode = 'twilio:21610'
```

`src/shared/modules/voip/messages/lib/twilio-failure.ts` (server):

```ts
import type { TwilioFailureCode } from '@/shared/modules/voip/messages/constants/twilio-failure'

import { RestException } from '@/shared/services/providers/twilio/client'

export function twilioFailureCode(error: unknown): TwilioFailureCode {
  if (error instanceof RestException) {
    return `twilio:${error.code ?? error.status ?? 'unknown'}`
  }
  return 'twilio:unknown'
}
```

Plan 3a adds its own client-safe describer and does not edit either file beyond what it states.

In `src/shared/modules/voip/messages/service.ts` and `src/shared/services/voip/voip-calls.service.ts`:
- delete `describeTwilioError`;
- call `twilioFailureCode(e)` where it was called;
- import it from `@/shared/modules/voip/messages/lib/twilio-failure`.

`applyStatusCallback` builds its code from Twilio's number, not from an error. Type it there: `failureReason: terminalFailure ? (\`twilio:${input.errorCode ?? 'unknown'}\` satisfies TwilioFailureCode) : undefined`.

Drop each file's `RestException` import if nothing else there uses it.

- [x] **Step 7: The callers**

In `src/shared/modules/meetings/conversations/lib/deliver-visit-text.ts`:
- delete the local `TWILIO_OPTED_OUT` and import it from `@/shared/modules/voip/messages/constants/twilio-failure`;
- the `sendFromMainLine` call drops `customerId`:

```ts
  const sent = await voipMessageService.sendFromMainLine(ctx, { remoteE164, body, mediaUrl: input.mediaUrl })
```

- Step 5 renamed `hasOutboundOnThread` to `hasOutboundOnLine`: change the import (line 10) and the `stopLine` call (line 49) to the new name. The arguments stay `{ voipDidId: mainLine.data.id, remoteE164 }`. In that line's comment, "the thread" becomes "the conversation".

In `src/shared/modules/meetings/conversations/service.ts`:
- add `| 'unknown_line'` to `HomeownerReplyAction`;
- in `handleHomeownerReply`, replace everything from `const did = …` through the `recordInboundMessage` call with:

```ts
      const did = dalVerifySuccess(await voipDidsService.getDidByE164(input.to))
      const from = await voipMessageService.resolveInboundSender({ from: input.from, voipDidId: did?.id ?? null })
      const matched = dalVerifySuccess(await findCustomersByPhone(from))
      // A text to a number that is not one of our lines has no conversation to live in. Its STOP still opts the phone out.
      if (!did) {
        console.error('[visit messages] inbound text to a number that is not one of our lines', { to: input.to, providerMessageId: input.providerMessageId })
        if (input.optOutType === 'STOP') {
          for (const customer of matched) {
            await complianceService.addToDnc({ customerId: customer.id, reason: 'stop_keyword' })
          }
        }
        return { action: 'unknown_line', meetingId: null }
      }
      const recorded = dalVerifySuccess(await voipMessageService.recordInboundMessage(ctx, {
        providerMessageId: input.providerMessageId,
        voipDidId: did.id,
        remoteE164: from,
        body: input.body,
      }))
```

`did` is non-null below this point, so simplify `did?.isMainLine === true` to `did.isMainLine`.

The rest of the handler (`findReplyTargetMeeting` by customer ids, the `homeowner_reply` row with `meetingId`) is untouched here; Task 5 replaces it.

In `constants/templates.ts` (line 8), "the first text of a thread" becomes "the first text of a conversation". In `lib/validate-visit-message-template.ts` (line 54), "a thread's first text" becomes "a conversation's first text".

- [x] **Step 8: Smoke**

In `scripts/smoke-visit-flow.ts`:

(a) `smokeConversation()` reads through `getConversationByLine` (no ctx):

```ts
async function smokeConversation() {
  const mainLine = await voipDidsService.getMainLineDid()
  return mainLine.success && mainLine.data ? getConversationByLine({ voipDidId: mainLine.data.id, remoteE164: e164(SMOKE_PHONE) }) : null
}
```

with `import { getConversationByLine } from '@/shared/modules/voip/conversations/dal/server/queries'`. G1 becomes:

```ts
  check('G1 the first text opened the conversation, linked to its one customer', conversation != null && conversation.archivedAt == null && conversation.customerId === smokeCustomerId, JSON.stringify(conversation ?? null))
```

and `gateChecks(_visitId: string, _smokeCustomerId: string)` renames its second parameter to `smokeCustomerId`.

(b) Directly after `check('5 unmatched reply …')` and its `gap`, add U1. Its pair is named `unknownBefore`/`unknownAfter` because step 7 already declares `before` in `run()`:

```ts
  // U1. A text to a number that is not one of our lines.
  const unknownBefore = await db.select({ id: voipMessages.id }).from(voipMessages).where(like(voipMessages.providerMessageId, 'SMsmokeunknown%'))
  const unknown = await meetingService.conversations.handleHomeownerReply(SYSTEM_CONTEXT, {
    providerMessageId: `SMsmokeunknown${Date.now()}`,
    from: e164(SMOKE_PHONE),
    to: '+15005550000',
    body: 'Hello?',
    mediaCount: 0,
    optOutType: null,
  })
  const unknownAfter = await db.select({ id: voipMessages.id }).from(voipMessages).where(like(voipMessages.providerMessageId, 'SMsmokeunknown%'))
  check('U1 a text to a number that is not ours stores nothing', unknown.success && unknown.data.action === 'unknown_line' && unknownAfter.length === unknownBefore.length, JSON.stringify(unknown.success ? unknown.data : unknown.error))
```

(b2) Directly before step 9's `at = mark()` (the main-line STOP), U1b sends a STOP to a number that is not ours, then clears the opt-out so step 9 still tests its own:

```ts
  // U1b. A STOP to a number that is not one of our lines still opts the phone out.
  const unknownStop = await meetingService.conversations.handleHomeownerReply(SYSTEM_CONTEXT, {
    providerMessageId: `SMsmokeunknownstop${Date.now()}`,
    from: e164(SMOKE_PHONE),
    to: '+15005550000',
    body: 'STOP',
    mediaCount: 0,
    optOutType: 'STOP',
  })
  const [afterUnknownStop] = await db.select({ dnc: customers.dncOptedOutAt }).from(customers).where(eq(customers.id, customerId))
  check('U1b a STOP to a number that is not ours opts the phone out', unknownStop.success && unknownStop.data.action === 'unknown_line' && afterUnknownStop?.dnc != null, `dnc ${afterUnknownStop?.dnc ?? 'not set'}`)
  await complianceService.removeFromDnc({ customerId })
```

with `complianceService` from `@/shared/services/voip/compliance.service` if the script does not import it (check `removeFromDnc`'s input shape there).

(c) D1's `sendFromMainLine` call drops `customerId`:

```ts
  const lineSend = await voipMessageService.sendFromMainLine(dispatcherCtx, { remoteE164: e164(SMOKE_PHONE), body: 'Smoke: dispatcher on the main line', agentUserId: dispatcherCtx.actor.userId })
```

(d) D3, after D2:

```ts
  const smokeConversationRow = await smokeConversation()
  check('D3 an agent cannot reach the main-line conversation', smokeConversationRow != null && !(await permit(agentCtx, 'read', voipConversationServerSpec).probe(smokeConversationRow.id)), `conversation ${smokeConversationRow?.id ?? 'none'}`)
```

with `import { voipConversationServerSpec } from '@/shared/modules/voip/conversations/server-spec'`. Add `agentCtx` back:
- declare `let agentCtx: ScopedContext` under `let dispatcherCtx: ScopedContext`;
- in `run()`, directly under the `dispatcherCtx = …` line, assign `agentCtx = { actor: { ability: defineAbilitiesFor({ id: officeUserId, role: 'agent' }), userId: officeUserId }, scope: null }`.

(e) `cleanup()` deletes in FK order and finds texts through their conversations:

```ts
  const smokeNumbers = [e164(SMOKE_PHONE), e164(STRANGER_PHONE)]
  const conversationIds = (await db.select({ id: voipConversations.id }).from(voipConversations).where(inArray(voipConversations.remoteE164, smokeNumbers))).map(row => row.id)
  const messageIds = (await db.select({ id: voipMessages.id }).from(voipMessages).where(or(
    like(voipMessages.providerMessageId, 'SMsmoke%'),
    conversationIds.length ? inArray(voipMessages.conversationId, conversationIds) : undefined,
  ))).map(row => row.id)
  if (meetingIds.length) {
    await db.delete(meetingMessages).where(inArray(meetingMessages.meetingId, meetingIds))
    await db.delete(meetingParticipants).where(inArray(meetingParticipants.meetingId, meetingIds))
    await db.delete(meetingConversations).where(inArray(meetingConversations.meetingId, meetingIds))
  }
  if (messageIds.length) {
    await db.delete(meetingMessages).where(inArray(meetingMessages.voipMessageId, messageIds))
    await db.delete(voipMessages).where(inArray(voipMessages.id, messageIds))
  }
  if (conversationIds.length) {
    await db.delete(meetingConversations).where(inArray(meetingConversations.conversationId, conversationIds))
    await db.delete(voipConversations).where(inArray(voipConversations.id, conversationIds))
  }
```

This replaces the old `ourMessages` block through the `voipConversations` delete; the notes, meetings and customer deletes after it stay. Add `import { meetingConversations } from '@/shared/db/schema/meeting-conversations'`.

- [x] **Step 9: Checks**

```bash
pnpm eslint --fix <touched files> && pnpm tsc && pnpm lint
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-voip-conversations.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-messages.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/smoke-visit-flow.ts
grep -rn "sendSms\b\|fetchThread\|describeTwilioError" src/shared/modules src/shared/services/voip scripts
```

Expected: all pass. The smoke keeps every earlier PASS and adds G1 (customer), U1, U1b and D3, with D2 a PASS or its GAP. The grep prints only the dialer's own `sendSms` (`src/shared/services/voip/dialer/types.ts`, `src/shared/services/voip/campaigns/sms-cadence.service.ts`).

- [x] **Step 10: Commit** every file in **Files**: `feat(voip): a conversation owns its texts and is reached through its line; texts to a number that is not ours store nothing`.

---

### Task 4: Meetings get their conversations

A **meeting conversation** (`meeting_conversations`) is a meeting using a conversation. It is one concept for the pre-visit main-line conversation and for the specialist's line later (owner, 2026-10-14). The visit sequence starts when the dispatcher creates the meeting, so the meeting gets its recipients' main-line conversations at creation, eligible or not. A meeting conversation with no visit messages is inert. After that, only a phone change adds one, and a reschedule carries them over. A send reads them and never creates one.

"Visit link" means the home-visit URL (`visitLinkFor`, the template token): never use it for this.

Every module DAL stays at `modules/<m>/<unit>/dal`. The code lives in the unit's own `dal/server/meeting-conversations.ts`, its spec sits beside the visit-message spec, and there is no CRUD for it until something needs one.

**Files:**
- Create:
  - `src/shared/modules/meetings/conversations/meeting-conversation-server-spec.ts`
  - `src/shared/modules/meetings/conversations/dal/server/meeting-conversations.ts`
  - `src/shared/modules/meetings/conversations/lib/resolve-visit-recipients.ts`
- Modify:
  - `src/shared/modules/meetings/conversations/lib/constants.ts` (`MEETING_CONVERSATION`)
  - `src/shared/modules/meetings/conversations/dal/server/queries.ts` (`eligibleVisitWhere`; `findReplyTargetMeeting` uses it)
  - `src/shared/domains/permissions/abilities.ts` (`ENTITY_NAMES`)
  - `src/shared/domains/permissions/specs.ts`, `src/shared/dal/server/specs.ts`
  - `src/shared/entities/meetings/lib/server-spec.ts` (the customer is fixed at booking)
  - `src/shared/entities/meetings/dal/server/crud.ts` (`create.after`; the `update.before` customer check goes)
  - `src/shared/entities/customers/dal/server/crud.ts` (`update.after`)
  - `src/shared/entities/meetings/dal/server/mutations.ts` (`handOffVisit`)
  - `docs/plans/2026-10-14-prod-stress-audit.md` (one line, Step 3). It is untracked, so this task's commit adds the whole file; the owner ruled that is fine (2026-10-14).
  - `scripts/verify-visit-messages.ts`
  - `scripts/smoke-visit-flow.ts`

**Interfaces:**
- Consumes: `upsertConversation` (Task 3).
- Produces:
  - `meetingConversationServerSpec`: a sub-entity of `Meeting`, field `conversations`;
  - `resolveVisitRecipients(context: { customer: { phone: string | null } | null }): Array<{ remoteE164: string }>`;
  - in `dal/server/meeting-conversations.ts`:
    - `type MeetingConversationWithLine = { meetingConversationId, meetingId, conversationId, voipDidId, remoteE164 }`;
    - `listMeetingConversations(meetingIds): Promise<MeetingConversationWithLine[]>`, every one with its conversation's line and number;
    - `listRecipientConversations(context, mainLineId): Promise<MeetingConversationWithLine[]>`, the ones a visit texts now;
    - `insertMeetingConversations(rows, exec?): Promise<Array<{ meetingConversationId, meetingId, conversationId }>>`, the one row writer;
    - `copyMeetingConversations({ fromMeetingId, toMeetingId }, exec)`;
    - `addRecipientConversations(where: SQL): Promise<void>`, the batched write the hooks and the migration call;
  - in `dal/server/queries.ts`: `eligibleVisitWhere(now): SQL`, the SQL twin of `isVisitMessageEligible`;
  - `meetingServerSpec.schemas.update` without `customerId`.

- [x] **Step 1: Extend the failing test**

Append to `scripts/verify-visit-messages.ts`, above its final `console.log`:

```ts
// resolveVisitRecipients: the customer's one phone today; nobody without one.
assert.deepEqual(resolveVisitRecipients({ customer: { phone: '8185550142' } }), [{ remoteE164: '+18185550142' }])
assert.deepEqual(resolveVisitRecipients({ customer: null }), [])
assert.deepEqual(resolveVisitRecipients({ customer: { phone: null } }), [])

// A meeting's customer is fixed at booking: an update cannot carry one.
assert.ok(!('customerId' in meetingServerSpec.schemas.update.parse({ customerId: '00000000-0000-4000-8000-000000000000' })))
```

with `import { resolveVisitRecipients } from '@/shared/modules/meetings/conversations/lib/resolve-visit-recipients'` and `import { meetingServerSpec } from '@/shared/entities/meetings/lib/server-spec'`.

Run it. Expected: FAIL ("Cannot find module").

- [x] **Step 2: The recipients seam**

`src/shared/modules/meetings/conversations/lib/resolve-visit-recipients.ts`:

```ts
import { toE164 } from '@/shared/lib/phone'

/** Who a visit texts. One number today, the customer's; contacts chosen per visit join this list later. */
export function resolveVisitRecipients(context: { customer: { phone: string | null } | null }): Array<{ remoteE164: string }> {
  const remoteE164 = toE164(context.customer?.phone)
  return remoteE164 ? [{ remoteE164 }] : []
}
```

A `VisitMessageContext` satisfies the parameter, and so does a bare `{ customer: { phone } }` row.

- [x] **Step 3: The customer is fixed at booking**

In `src/shared/entities/meetings/lib/server-spec.ts`:

```ts
// A meeting's customer is fixed at booking; no update writes it.
// The jsonb column infers as any JSON; the shape is checked here and the wording by the crud update hook.
const updateMeetingSchema = insertMeetingSchema.omit({ customerId: true }).partial().extend({ visitMessageOverridesJSON: visitMessageOverridesSchema.nullable().optional() })
```

In `src/shared/entities/meetings/dal/server/crud.ts`, `update.before` loses its first `if` (the `data.customerId` check against the creator's Customer reach), since nothing can carry a customer id into an update now. `create.before` still uses `customerServerSpec` and `permit`, so their imports stay.

`docs/plans/2026-10-14-prod-stress-audit.md` cites this hook twice ("Meeting create, update and `assignToProject` check `customerId`…" and "Meeting hooks treat `ctx.actor.userId === null` as trusted", both naming `crud.ts:103`). Append to each of those two lines: ` — update no longer accepts customerId (2026-10-14); create and assignToProject remain.`

Run the verify script. Expected: pass.

- [x] **Step 4: The meeting-conversation spec and its DAL**

In `src/shared/modules/meetings/conversations/lib/constants.ts`, add:

```ts
// A child of Meeting: it is the field `conversations` of the `Meeting` subject, and no grant is defined against this name.
export const MEETING_CONVERSATION = 'MeetingConversation' as const
```

Add `MEETING_CONVERSATION` to `ENTITY_NAMES` in `abilities.ts`, after `MEETING_MESSAGE`, importing it the same way.

`src/shared/modules/meetings/conversations/meeting-conversation-server-spec.ts`:

```ts
import { defineSubEntitySpec } from '@/shared/dal/server/lib/define-spec'
import { insertMeetingConversationSchema, meetingConversations, selectMeetingConversationSchema } from '@/shared/db/schema/meeting-conversations'
import { meetingServerSpec } from '@/shared/entities/meetings/lib/server-spec'
import { MEETING_CONVERSATION } from '@/shared/modules/meetings/conversations/lib/constants'

// Written by the server alone: at booking, on a phone change and on a reschedule.
export const meetingConversationServerSpec = defineSubEntitySpec({
  entityName: MEETING_CONVERSATION,
  table: meetingConversations,
  schemas: {
    insert: insertMeetingConversationSchema,
    update: insertMeetingConversationSchema.partial(),
    select: selectMeetingConversationSchema,
  },
  parent: { spec: meetingServerSpec, fk: meetingConversations.meetingId, field: 'conversations' },
})
```

Register it in both `src/shared/domains/permissions/specs.ts` and `src/shared/dal/server/specs.ts`, the way `meetingMessageServerSpec` is. Task 5 makes it the visit message's parent.

In `src/shared/modules/meetings/conversations/dal/server/queries.ts`, add the SQL twin of `isVisitMessageEligible`. Use it in `findReplyTargetMeeting` in place of its `gte`/`ne`/`eq` predicate lines, and keep the 7-day `lt` bound:

```ts
/** The SQL twin of `isVisitMessageEligible`: not a project meeting, no outcome decided, still to come. */
export function eligibleVisitWhere(now: Date): SQL {
  return and(
    ne(meetings.meetingType, 'Project'),
    eq(meetings.meetingOutcome, 'not_set'),
    gt(meetings.scheduledFor, now.toISOString()),
  )!
}
```

`src/shared/modules/meetings/conversations/dal/server/meeting-conversations.ts`:

```ts
import type { SQL } from 'drizzle-orm'
import type { DbOrTx } from '@/shared/db'
import type { VisitMessageContext } from '@/shared/modules/meetings/conversations/dal/server/queries'

import { eq, inArray, sql } from 'drizzle-orm'

import { dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { db } from '@/shared/db'
import { customers } from '@/shared/db/schema/customers'
import { meetingConversations } from '@/shared/db/schema/meeting-conversations'
import { meetings } from '@/shared/db/schema/meetings'
import { voipConversations } from '@/shared/db/schema/voip-conversations'
import { getMainLineDid } from '@/shared/entities/voip-dids/dal/server/queries'
import { resolveVisitRecipients } from '@/shared/modules/meetings/conversations/lib/resolve-visit-recipients'
import { upsertConversation } from '@/shared/modules/voip/conversations/dal/server/mutations'

export interface MeetingConversationWithLine {
  meetingConversationId: string
  meetingId: string
  conversationId: string
  voipDidId: string
  remoteE164: string
}

/** Every conversation these meetings use, with its line and number. Unscoped: callers checked the meeting. */
export async function listMeetingConversations(meetingIds: string[]): Promise<MeetingConversationWithLine[]> {
  if (meetingIds.length === 0) {
    return []
  }
  return db
    .select({
      meetingConversationId: meetingConversations.id,
      meetingId: meetingConversations.meetingId,
      conversationId: meetingConversations.conversationId,
      voipDidId: voipConversations.voipDidId,
      remoteE164: voipConversations.remoteE164,
    })
    .from(meetingConversations)
    .innerJoin(voipConversations, eq(voipConversations.id, meetingConversations.conversationId))
    .where(inArray(meetingConversations.meetingId, meetingIds))
}

/** The ones a visit texts now: each current recipient's main-line conversation. A moved number's stays as history. */
export async function listRecipientConversations(context: VisitMessageContext, mainLineId: string): Promise<MeetingConversationWithLine[]> {
  const recipients = new Set(resolveVisitRecipients(context).map(recipient => recipient.remoteE164))
  const used = await listMeetingConversations([context.meeting.id])
  return used.filter(row => row.voipDidId === mainLineId && recipients.has(row.remoteE164))
}

/** The one writer of `meeting_conversations`. A row that exists is kept and still returns its id. */
export async function insertMeetingConversations(
  rows: Array<{ meetingId: string, conversationId: string }>,
  exec: DbOrTx = db,
): Promise<Array<{ meetingConversationId: string, meetingId: string, conversationId: string }>> {
  if (rows.length === 0) {
    return []
  }
  return exec
    .insert(meetingConversations)
    .values(rows)
    // A no-op update rather than DO NOTHING, so RETURNING includes the rows that already existed.
    .onConflictDoUpdate({ target: [meetingConversations.meetingId, meetingConversations.conversationId], set: { meetingId: sql`excluded.meeting_id` } })
    .returning({ meetingConversationId: meetingConversations.id, meetingId: meetingConversations.meetingId, conversationId: meetingConversations.conversationId })
}

/** A reschedule carries the visit's conversations to the replacement, inside the hand-off's transaction. */
export async function copyMeetingConversations(input: { fromMeetingId: string, toMeetingId: string }, exec: DbOrTx): Promise<void> {
  const used = await exec
    .select({ conversationId: meetingConversations.conversationId })
    .from(meetingConversations)
    .where(eq(meetingConversations.meetingId, input.fromMeetingId))
  await insertMeetingConversations(used.map(row => ({ meetingId: input.toMeetingId, conversationId: row.conversationId })), exec)
}

/**
 * Gives every meeting `where` matches its recipients' main-line conversations: one read of the main line, one conversation
 * per distinct number, one insert. Booking passes the meeting's id; a phone change and the migration add eligibility.
 */
export async function addRecipientConversations(where: SQL): Promise<void> {
  const mainLine = dalVerifySuccess(await getMainLineDid())
  if (!mainLine) {
    // A missing main line is a setup fault, not a reason to refuse a booking; the summary refuses later with its own message.
    console.error('[meeting conversations] no main line is configured; these meetings have no conversation to text')
    return
  }
  const matched = await db
    .select({ meetingId: meetings.id, phone: customers.phone })
    .from(meetings)
    .innerJoin(customers, eq(customers.id, meetings.customerId))
    .where(where)
  const conversationByNumber = new Map<string, string>()
  const rows: Array<{ meetingId: string, conversationId: string }> = []
  for (const { meetingId, phone } of matched) {
    for (const { remoteE164 } of resolveVisitRecipients({ customer: { phone } })) {
      let conversationId = conversationByNumber.get(remoteE164)
      if (!conversationId) {
        conversationId = (await upsertConversation({ voipDidId: mainLine.id, remoteE164 })).id
        conversationByNumber.set(remoteE164, conversationId)
      }
      rows.push({ meetingId, conversationId })
    }
  }
  await insertMeetingConversations(rows)
}
```

- [x] **Step 5: The hooks and the hand-off**

In `src/shared/entities/meetings/dal/server/crud.ts`, at the end of `create.after` add:

```ts
        // The visit sequence starts when the meeting is created, so it has its conversations from booking, eligible or not:
        // one with no visit messages is inert, and a meeting edited into eligibility later already has them.
        await addRecipientConversations(eq(meetings.id, row.id))
```

with `import { addRecipientConversations } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'` (and `eq` and the `meetings` table if the file does not import them already). The create runs with no transaction (`create-crud-dal.ts`, `createImpl`), so the meeting is committed before this runs. A failure here stays loud, like the job dispatches above it.

In `src/shared/entities/customers/dal/server/crud.ts`, `update.after` becomes:

```ts
      async after(row: Customer, _ctx, meta) {
        await propagateCustomerChangeJob.dispatchOrThrow({ customerId: row.id })
        // A new number is a new conversation; the visits still to come text it from now on.
        if (meta.previousRow.phone !== row.phone) {
          await addRecipientConversations(and(eq(meetings.customerId, row.id), eligibleVisitWhere(new Date()))!)
        }
      },
```

Import `addRecipientConversations` (from `.../dal/server/meeting-conversations`), `eligibleVisitWhere` (from `.../dal/server/queries`), `meetings`, `and` and `eq`. Comparing against `previousRow` matters because a form that saves the whole customer sends `phone` on every save. Keep the long comment above the hook as it is. Rename `_meta` to `meta`.

In `handOffVisit` (`src/shared/entities/meetings/dal/server/mutations.ts`), inside the transaction after the two `update(meetings)` calls:

```ts
      await copyMeetingConversations({ fromMeetingId: input.fromMeetingId, toMeetingId: input.toMeetingId }, tx)
```

with `import { copyMeetingConversations } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'`. Add `and the conversations it used` to the function's doc sentence that lists what belongs to the visit. The replacement's own `create.after` may already have added the current number's conversation; the unique index makes the two meet.

- [x] **Step 6: Smoke C1–C3**

In `scripts/smoke-visit-flow.ts`, add `import { listMeetingConversations } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'` and these checks.

(a) Directly after `check('0 booking', …)`:

```ts
  const bookedConversations = await listMeetingConversations([visit.id])
  check('C1 booking gives the visit its main-line conversation with the homeowner', bookedConversations.length === 1 && bookedConversations[0]!.remoteE164 === e164(SMOKE_PHONE) && bookedConversations[0]!.voipDidId === mainLine.data.id, JSON.stringify(bookedConversations))
```

(b) Directly before step 7's `at = mark()` (the reschedule), change the number. The phone-change job's calendar sync must land before step 7 starts counting:

```ts
  // C2. A new number gives what is still to come a second conversation; the first stays.
  const newNumber = SMOKE_NEW_PHONE
  dalVerifySuccess(await customerCrud.update(SYSTEM_CONTEXT, { id: customerId!, data: { phone: newNumber } }))
  await drainJobs()
  const afterPhoneChange = await listMeetingConversations([visit.id])
  check('C2 a phone change adds the new number\'s conversation to upcoming visits', afterPhoneChange.some(row => row.remoteE164 === e164(newNumber)) && afterPhoneChange.some(row => row.conversationId === bookedConversations[0]?.conversationId), JSON.stringify(afterPhoneChange))
```

(c) Directly after the `check('7a …')` / `check('7b …')` pair:

```ts
  // C3. Only the hand-off can give the replacement the old number's conversation: its own booking sees the new number.
  const movedConversations = await listMeetingConversations([moved.data.id])
  check('C3 the replacement keeps the visit\'s conversations, the old number\'s included', movedConversations.some(row => row.conversationId === bookedConversations[0]?.conversationId) && movedConversations.some(row => row.remoteE164 === e164(newNumber)), JSON.stringify(movedConversations))
  dalVerifySuccess(await customerCrud.update(SYSTEM_CONTEXT, { id: customerId!, data: { phone: SMOKE_PHONE } }))
  await drainJobs()
```

Use the script's existing customer CRUD import if it has one. Otherwise add `import { customerCrud } from '@/shared/entities/customers/dal/server/crud'`. Add `const SMOKE_NEW_PHONE = '8185550199'` under `STRANGER_PHONE`, add it to the pre-run `taken` guard's `inArray(customers.phone, [SMOKE_PHONE, STRANGER_PHONE, SMOKE_NEW_PHONE])`, and add `e164(SMOKE_NEW_PHONE)` to `cleanup()`'s `smokeNumbers`. Cleanup deletes every conversation on that number, so the guard must refuse to run when a real customer owns it. If a step 7 check counts calendar calls from before its own `mark()`, move the mark, not the checks.

- [x] **Step 7: Checks** (the same four commands as Task 3, Step 9, without its grep). Expected: all pass, and the smoke adds C1–C3. Then:

```bash
find src/shared/modules -mindepth 4 -type d -name dal
grep -rn "VisitLink\|visit_link\|linkId" src/shared/modules/meetings src/shared/entities/meetings scripts/smoke-visit-flow.ts
```

Expected: no output from either (no DAL deeper than `modules/<m>/<unit>/dal`, and no identifier that names a meeting conversation a "visit link"). The prose "visit link" stays where it means the home-visit URL (`meetings/business/service.ts`, `entities/meetings/DOCS.md`, smoke check 1b), so the grep looks for identifiers only.

- [x] **Step 8: Commit** every file in **Files**: `feat(meetings): a meeting gets its conversations at booking, on a phone change and across a reschedule; its customer is fixed at booking`.

---

### Task 5: Visit messages are recorded per meeting conversation

A visit message (a `meeting_messages` row) now hangs off a meeting conversation, so it belongs to one visit and one recipient. Sends read the meeting's conversations and never create one. A visit message stores `reason` only when no text says it (spec §3.4); a text's failure is read from the text.

**Files:**
- Modify:
  - `src/shared/modules/meetings/conversations/constants/kinds.ts`
  - `src/shared/modules/meetings/conversations/lib/constants.ts` (the `MEETING_MESSAGE` comment)
  - `src/shared/modules/meetings/conversations/types.ts` (only `VisitStepReasonCode` and `VisitMessageStep.reason`; 3a's contract types are added there later by 3a)
  - `src/shared/modules/meetings/conversations/server-spec.ts`
  - `src/shared/modules/meetings/conversations/dal/server/mutations.ts`
  - `src/shared/modules/meetings/conversations/dal/server/queries.ts`
  - `src/shared/modules/meetings/conversations/lib/plan-visit-messages.ts`
  - `src/shared/modules/meetings/conversations/lib/run-automatic-kind.ts`
  - `src/shared/modules/meetings/conversations/lib/deliver-visit-text.ts`
  - `src/shared/modules/meetings/conversations/service.ts` (`recordDeliveryFailure`, `sendSummary`, `handleHomeownerReply`)
  - `src/app/api/webhooks/twilio/route.ts` (`recordDeliveryFailure` takes no reason)
  - `src/shared/modules/voip/messages/service.ts` (delete `sendFromMainLine`)
  - `src/shared/modules/voip/messages/dal/server/queries.ts` (delete `hasOutboundOnLine`)
  - `scripts/verify-visit-messages.ts`
  - `scripts/smoke-visit-flow.ts`

**Interfaces:**
- Consumes: `listMeetingConversations`, `listRecipientConversations`, `eligibleVisitWhere` (Task 4); `voipMessageService.sendToConversation`, `hasOutboundInConversation`, `TwilioFailureCode` (Task 3).
- Produces:
  - `meetingMessageKinds = ['visit_summary', 'day_before_reminder', 'rep_confirmation', 'confirmation_reply']`;
  - `meetingMessageStatuses = ['pending', 'sent', 'failed', 'skipped']`;
  - `visitStepReasons`, `VisitStepReason`, `VisitStepReasonCode = VisitStepReason | VisitMessageSkipReason | TwilioFailureCode` (the reason a plan shows, which may come from a text), and `VisitMessageStep.reason: VisitStepReasonCode | null`;
  - `meetingMessageServerSpec`: a sub-entity of the meeting conversation, field `visitMessages` (path `conversations.visitMessages` on `Meeting`);
  - `listChainMessages(meetingIds): Promise<ChainVisitMessage[]>`, where `ChainVisitMessage = MeetingMessage & { meetingId: string, conversationId: string }` and `reason` falls back to the text's `failure_reason`;
  - `visitMessageReasons` and `VisitMessageReason`: the closed list of codes a row stores;
  - `claimAutomaticSend({ meetingConversationId, kind, forScheduledFor })` and `recordAutomaticSkip({ …, reason: VisitMessageReason })`. A claim's outcome is written through `meetingMessageCrud.update`; `setMeetingMessageOutcome` is deleted;
  - `deliverVisitText(ctx, { context, conversationId, templateKey, bodies, mediaUrl?, agentUserId? })`;
  - `findReplyTargetMeeting({ conversationId, now }): Promise<{ context: VisitMessageContext, meetingConversationId: string } | null>`;
  - `recordDeliveryFailure(ctx, { providerMessageId })`.

- [x] **Step 1: Update the failing test**

In `scripts/verify-visit-messages.ts`:
- delete the assertion that reads `fact('homeowner_reply', { status: 'received' })`;
- add, above the final `console.log`:

```ts
// A visit message is a field of its meeting conversation, two levels under the meeting.
assert.equal(fieldPathOf(meetingMessageServerSpec), 'conversations.visitMessages')
```

with `import { fieldPathOf } from '@/shared/dal/server/lib/permissions/core'` and `import { meetingMessageServerSpec } from '@/shared/modules/meetings/conversations/server-spec'`.

Run it. Expected: FAIL (`visitMessages` is still a field of the meeting). Then `pnpm tsc`, which reports the `homeowner_reply` and `received` uses still to remove.

- [x] **Step 2: Narrow the kinds and the reasons**

In `constants/kinds.ts`:
- `meetingMessageKinds` becomes `['visit_summary', 'day_before_reminder', 'rep_confirmation', 'confirmation_reply'] as const`, and the comment above it is deleted;
- `meetingMessageStatuses` becomes `['pending', 'sent', 'failed', 'skipped'] as const`, with the comment `/** What Tri Pros sent, or chose not to. Replies are texts in the conversation, not visit messages. */`.

Keep `meetingMessageChannels` until Task 7, which drops the column with it.

Add the reasons the planner gives a step on its own, next to `visitMessageSkipReasons`. Plan 3a keys its plain-words copy on these (`Record<VisitStepReason | VisitMessageSkipReason, string>`), so the list is closed:

```ts
/**
 * Why a step is where it is, when no skip explains it. `sms_disabled` and `send_error` are also stored on
 * visit messages, and older rows hold `no_main_line`; the rest come from the plan alone.
 */
export const visitStepReasons = [
  'never_sent',
  'time_changed',
  'project_meeting',
  'outcome_decided',
  'booked_after_run',
  'no_record',
  'no_rep',
  'before_9am',
  'send_interrupted',
  'sms_disabled',
  'send_error',
  'no_main_line',
] as const
export type VisitStepReason = (typeof visitStepReasons)[number]

/** The codes a visit message stores, only when no text says why. A text's own failure (`dnc`, `twilio:<code>`) stays on the text. */
export const visitMessageReasons = ['manual', 'paused', 'booked_after_noon', 'dnc', 'sms_disabled', 'send_error', 'no_main_line'] as const satisfies readonly (VisitStepReason | VisitMessageSkipReason)[]
export type VisitMessageReason = (typeof visitMessageReasons)[number]
```

`dnc` here is the run's skip when the customer is do-not-contact before any text exists; `no_main_line` is on older rows only.

In `lib/constants.ts`, the comment above `MEETING_MESSAGE` becomes `// A child of a meeting conversation: the field \`conversations.visitMessages\` of the \`Meeting\` subject, and no grant is defined against this name.` (keep its second line).

In `types.ts`:
- add `export type VisitStepReasonCode = VisitStepReason | VisitMessageSkipReason | TwilioFailureCode`, importing `VisitStepReason` from `constants/kinds` and `TwilioFailureCode` from `@/shared/modules/voip/messages/constants/twilio-failure`;
- `VisitMessageStep.reason` becomes `VisitStepReasonCode | null`.

In `lib/plan-visit-messages.ts`, type every reason the planner writes with `VisitStepReasonCode`. That covers `notApplicable`, `ownNotApplicable`, the `reason` in `recorded()`, and the literals `'send_interrupted'`, `'booked_after_run'`, `'no_record'`, `'time_changed'` and `'never_sent'`. A stored reason is free text in the database. Read it as:

```ts
// Rows hold only the codes this module and the text service write.
const reason = row.reason as VisitStepReasonCode | null
```

That is the one cast, in `recorded()`. tsc then proves every planner literal is a member of the closed list.

Also in `lib/plan-visit-messages.ts`:
- `STATUS_RANK` becomes `{ sent: 0, pending: 1, failed: 2, skipped: 3 }`, and its comment becomes `// A sent step outranks a failed one for the same time: the homeowner got the text.`;
- in `recorded()`, the filter becomes `candidate.kind === kind`.

Fix any other `received` or `homeowner_reply` read the compiler reports (the meter derivation, if present; `derive-confirmation-track.ts` reads only `sent`) the same way: drop the read; nothing replaces it.

- [x] **Step 3: Visit messages hang off the meeting conversation**

`server-spec.ts`: set the parent to the meeting conversation:

```ts
import { meetingConversationServerSpec } from '@/shared/modules/meetings/conversations/meeting-conversation-server-spec'
// …
  parent: { spec: meetingConversationServerSpec, fk: meetingMessages.meetingConversationId, field: 'visitMessages' },
```

Replace the doc comment with `/** No visibility of its own: whoever reaches the visit reaches its visit messages. The VisitMessages gate on the procedure decides who reaches the surfaces. */`. Remove the `meetingServerSpec` import.

`dal/server/mutations.ts` becomes (the claim and the skip keep their `ON CONFLICT` inserts; an outcome is a plain `meetingMessageCrud.update`, which has no hooks):

```ts
import type { MeetingMessage } from '@/shared/db/schema/meeting-messages'
import type { MeetingMessageKind, VisitMessageReason } from '@/shared/modules/meetings/conversations/constants/kinds'

import { db } from '@/shared/db'
import { meetingMessages } from '@/shared/db/schema/meeting-messages'

type AutomaticKind = Extract<MeetingMessageKind, 'day_before_reminder' | 'rep_confirmation'>

interface AutomaticRowInput {
  meetingConversationId: string
  kind: AutomaticKind
  forScheduledFor: string
}

/**
 * Claims an automatic send for one recipient and one visit time. Null means another delivery got there first: the
 * partial unique index is the only thing between at-least-once delivery and a double text.
 */
export async function claimAutomaticSend(input: AutomaticRowInput): Promise<MeetingMessage | null> {
  const [row] = await db
    .insert(meetingMessages)
    .values({ ...input, status: 'pending' })
    .onConflictDoNothing()
    .returning()
  return row ?? null
}

/** Records why a run did not send; null when a row for this recipient and time already exists. */
export async function recordAutomaticSkip(input: AutomaticRowInput & { reason: VisitMessageReason }): Promise<MeetingMessage | null> {
  const { reason, ...rest } = input
  const [row] = await db
    .insert(meetingMessages)
    .values({ ...rest, status: 'skipped', reason })
    .onConflictDoNothing()
    .returning()
  return row ?? null
}

```

In `dal/server/queries.ts`:

(a) Replace `listChainMessages` with:

```ts
export type ChainVisitMessage = MeetingMessage & { meetingId: string, conversationId: string }

/**
 * Every visit message across a reschedule chain, oldest first, with the visit and the conversation each was for.
 * `reason` falls back to the text's own failure, so the plan and the sheet read one reason without storing it twice.
 */
export async function listChainMessages(meetingIds: string[]): Promise<ChainVisitMessage[]> {
  if (meetingIds.length === 0) {
    return []
  }
  const rows = await db
    .select({
      message: meetingMessages,
      meetingId: meetingConversations.meetingId,
      conversationId: meetingConversations.conversationId,
      textFailure: voipMessages.failureReason,
    })
    .from(meetingMessages)
    .innerJoin(meetingConversations, eq(meetingConversations.id, meetingMessages.meetingConversationId))
    .leftJoin(voipMessages, eq(voipMessages.id, meetingMessages.voipMessageId))
    .where(inArray(meetingConversations.meetingId, meetingIds))
    .orderBy(asc(meetingMessages.createdAt))
  return rows.map(row => ({ ...row.message, reason: row.message.reason ?? row.textFailure, meetingId: row.meetingId, conversationId: row.conversationId }))
}
```

(b) Replace `findReplyTargetMeeting` with:

```ts
/**
 * The visit a reply is about, with the meeting conversation it arrived on: the soonest eligible visit in the next 7 days that is
 * linked to the reply's conversation and whose chain sent a visit message into that same conversation.
 */
export async function findReplyTargetMeeting(input: { conversationId: string, now: Date }): Promise<{ context: VisitMessageContext, meetingConversationId: string } | null> {
  const linked = await db
    .select({ meetingConversationId: meetingConversations.id, meetingId: meetingConversations.meetingId })
    .from(meetingConversations)
    .where(eq(meetingConversations.conversationId, input.conversationId))
  if (linked.length === 0) {
    return null
  }
  const meetingConversationIdByMeeting = new Map(linked.map(row => [row.meetingId, row.meetingConversationId]))
  const candidates = await listContexts(and(
    inArray(meetings.id, [...meetingConversationIdByMeeting.keys()]),
    eligibleVisitWhere(input.now),
    lt(meetings.scheduledFor, new Date(input.now.getTime() + REPLY_MATCH_WINDOW_MS).toISOString()),
  )!)
  for (const candidate of candidates) {
    const chain = await getRescheduleChain(SYSTEM_CONTEXT, { meetingId: candidate.meeting.id })
    const messages = await listChainMessages(chain.success ? chain.data : [candidate.meeting.id])
    if (messages.some(message => message.status === 'sent' && message.conversationId === input.conversationId)) {
      return { context: candidate, meetingConversationId: meetingConversationIdByMeeting.get(candidate.meeting.id)! }
    }
  }
  return null
}
```

`findReplyTargetMeeting` stays in `queries.ts` beside the file-local `listContexts` and `REPLY_MATCH_WINDOW_MS`.

(c) `getMeetingMessageByProviderMessageId` joins the meeting conversation instead of the meeting:

```ts
/** The visit message behind a Twilio SID, for status callbacks. */
export async function getMeetingMessageByProviderMessageId(providerMessageId: string): Promise<(MeetingMessage & { meetingId: string }) | undefined> {
  const [row] = await db
    .select({ message: meetingMessages, meetingId: meetingConversations.meetingId })
    .from(meetingMessages)
    .innerJoin(meetingConversations, eq(meetingConversations.id, meetingMessages.meetingConversationId))
    .innerJoin(voipMessages, eq(voipMessages.id, meetingMessages.voipMessageId))
    .where(eq(voipMessages.providerMessageId, providerMessageId))
    .limit(1)
  return row ? { ...row.message, meetingId: row.meetingId } : undefined
}
```

Add `import { meetingConversations } from '@/shared/db/schema/meeting-conversations'`, and drop the `meetings` join import if nothing else in the file uses it.

- [x] **Step 4: A visit text goes into its conversation**

`lib/deliver-visit-text.ts`. Replace the function and its imports:

```ts
import type { ScopedContext } from '@/shared/dal/server/types'
import type { VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitMessageContext } from '@/shared/modules/meetings/conversations/dal/server/queries'

import { publicUrl } from '@/shared/config/public-url'
import { ROOTS } from '@/shared/config/roots'
import { displayFirstName } from '@/shared/modules/meetings/conversations/lib/display-first-name'
import { buildVisitMessageVars, renderVisitMessage } from '@/shared/modules/meetings/conversations/lib/render-visit-message'
import { hasOutboundInConversation } from '@/shared/modules/voip/messages/dal/server/queries'
import { TWILIO_OPTED_OUT } from '@/shared/modules/voip/messages/constants/twilio-failure'
import { voipMessageService } from '@/shared/modules/voip/messages/service'

export interface VisitTextOutcome {
  status: 'sent' | 'failed' | 'skipped'
  /** Only when no text exists to say why; otherwise the text's own failure is the record. */
  reason: 'sms_disabled' | 'send_error' | null
  voipMessageId: string | null
}

export function visitLinkFor(meeting: Pick<VisitMessageContext['meeting'], 'id' | 'shareToken'>): string {
  return publicUrl(ROOTS.public.homeVisit(meeting.id, meeting.shareToken))
}

/**
 * Renders one visit text from the current wording and sends it into one of the meeting's conversations. The caller
 * records the outcome: the summary inserts its visit message, a run finishes its claim.
 */
export async function deliverVisitText(ctx: ScopedContext, input: {
  context: VisitMessageContext
  conversationId: string
  templateKey: VisitMessageTemplateKey
  bodies: Record<VisitMessageTemplateKey, string>
  mediaUrl?: string[]
  /** The staff member who sent it; absent for an automatic text. */
  agentUserId?: string | null
}): Promise<VisitTextOutcome> {
  const { meeting, customer, rep, coordinator } = input.context
  // The summary always carries the opt-out, so only the other texts need to know whether the conversation has one already.
  const stopLine = input.templateKey === 'visit_summary' || !(await hasOutboundInConversation({ conversationId: input.conversationId }))
  const body = renderVisitMessage(
    input.bodies[input.templateKey],
    buildVisitMessageVars({
      customerName: customer?.name ?? null,
      specialistName: displayFirstName(rep),
      coordinatorName: displayFirstName(coordinator),
      scheduledFor: meeting.scheduledFor,
      visitLink: visitLinkFor(meeting),
      visitNote: meeting.visitNote,
    }),
    { stopLine },
  )

  const sent = await voipMessageService.sendToConversation(ctx, {
    conversationId: input.conversationId,
    body,
    mediaUrl: input.mediaUrl,
    agentUserId: input.agentUserId ?? null,
  })
  if (!sent.success) {
    console.error('[deliverVisitText] send refused', { meetingId: meeting.id, error: sent.error })
    // A refusal means texting is switched off (no 10DLC approval, or no dev override), not that this send broke.
    return { status: 'failed', reason: sent.error.type === 'precondition-failed' ? 'sms_disabled' : 'send_error', voipMessageId: null }
  }
  const { messageId, status, failureReason } = sent.data
  if (status === 'sent') {
    return { status: 'sent', reason: null, voipMessageId: messageId }
  }
  // Do-not-contact is a choice not to text, not a fault; either way the text row carries the code.
  if (failureReason === 'dnc' || failureReason === TWILIO_OPTED_OUT) {
    return { status: 'skipped', reason: null, voipMessageId: messageId }
  }
  return { status: 'failed', reason: null, voipMessageId: messageId }
}
```

Check `buildVisitMessageVars`' `customerName` type. If it does not accept `null`, keep `customer!.name`: every caller passes a context that has a recipient, so it has a customer.

Delete `sendFromMainLine` (with `SendFromMainLineInput`) from `src/shared/modules/voip/messages/service.ts`, and `hasOutboundOnLine` from its queries. `grep -rn "sendFromMainLine\|hasOutboundOnLine" src scripts` must then return only the smoke script, which Step 7 fixes.

- [x] **Step 5: The runs read the meeting's conversations and claim per recipient**

In `lib/run-automatic-kind.ts`:

(a) After the `bodies, pausedKinds` load, read the main line once:

```ts
  const mainLine = dalVerifySuccess(await getMainLineDid())
  if (!mainLine) {
    console.error(`[${kind}] no main line is configured; nothing can be texted`)
    report.failed = contexts.map(context => ({ meetingId: context.meeting.id, reason: 'no_main_line' }))
    return report
  }
```

(b) Replace the body of the `for (const context of contexts)` loop's `try` with:

```ts
      const recipients = resolveVisitRecipients(context)
      const conversations = await listRecipientConversations(context, mainLine.id)
      // The main line moved after booking: this visit's conversations are on the old line until a person relinks it.
      if (recipients.length > 0 && conversations.length === 0) {
        report.failed.push({ meetingId: meeting.id, reason: 'no_main_line_conversation' })
        continue
      }
      const chain = await getRescheduleChain(SYSTEM_CONTEXT, { meetingId: meeting.id })
      const chainMessages = await listChainMessages(chain.success ? chain.data : [meeting.id])
      const targets = conversations.length > 0 ? conversations : [null]
      for (const target of targets) {
        const step = planVisitMessages({
          meeting: { ...meeting, hasRep: context.rep != null },
          // A manual skip covers every recipient, so one recorded on another of the meeting's conversations (an old number) still counts.
          messages: target ? chainMessages.filter(message => message.conversationId === target.conversationId || (message.status === 'skipped' && message.reason === 'manual')) : [],
          contact: { hasPhone: target != null, doNotContact: customer?.doNotContact ?? false },
          pausedKinds,
          now: runAt,
        }).find(candidate => candidate.kind === kind)
        if (!step || step.state !== 'due') {
          continue
        }
        // No recipient means nowhere to record a visit message; the plan shows it from live data.
        if (!target) {
          report.skipped.push({ meetingId: meeting.id, reason: step.skipReason ?? 'no_phone' })
          continue
        }
        const row = { meetingConversationId: target.meetingConversationId, kind, forScheduledFor: meeting.scheduledFor }
        if (step.skipReason) {
          // A target has a phone, so the plan never skips it for no_phone; the check narrows to the stored codes.
          if (step.skipReason !== 'no_phone' && await recordAutomaticSkip({ ...row, reason: step.skipReason })) {
            report.skipped.push({ meetingId: meeting.id, reason: step.skipReason })
          }
          continue
        }
        const claim = await claimAutomaticSend(row)
        if (!claim) {
          continue
        }
        const outcome = await deliverVisitText(ctx, { context, conversationId: target.conversationId, templateKey: templateKeyFor(kind, step.variant), bodies })
        dalVerifySuccess(await meetingMessageCrud.update(ctx, { id: claim.id, data: outcome }))
        if (outcome.status === 'sent') {
          report.sent.push(meeting.id)
        }
        else if (outcome.status === 'skipped') {
          report.skipped.push({ meetingId: meeting.id, reason: outcome.reason ?? 'dnc' })
        }
        else {
          report.failed.push({ meetingId: meeting.id, reason: outcome.reason ?? 'text_failed' })
        }
      }
```

Update the imports:
- `listChainMessages` keeps its name;
- drop `setMeetingMessageOutcome`;
- add `listRecipientConversations` (`.../dal/server/meeting-conversations`), `resolveVisitRecipients`, `meetingMessageCrud` (`.../dal/server/crud`), `getMainLineDid` (`@/shared/entities/voip-dids/dal/server/queries`) and `dalVerifySuccess`.

The `const { meeting, customer } = context` line stays. The report's reasons are a log for the cron response, not stored codes. `step.skipReason` has type `VisitMessageSkipReason`, which includes `no_phone`; `VisitMessageReason` does not, so the `!== 'no_phone'` check narrows it for `recordAutomaticSkip`.

- [x] **Step 6: The summary, the delivery failure and the reply handler**

In `service.ts`:

(a) `sendSummary`: the main-line check keeps its refusal and keeps the line:

```ts
      const mainLine = dalVerifySuccess(await voipDidsService.getMainLineDid())
      if (!mainLine) {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: 'No main line is configured.' })
      }
```

After the invite block, replace the `deliverVisitText` call and the `meetingMessageCrud.create` call with:

```ts
      if (resolveVisitRecipients(context).length === 0) {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: 'This homeowner has no phone number to text.' })
      }
      const [conversation] = await listRecipientConversations(context, mainLine.id)
      // The main line moved after this visit was booked; a person relinks it by hand.
      if (!conversation) {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: 'This visit has no main-line conversation.' })
      }
      const text = await deliverVisitText(ctx, {
        context,
        conversationId: conversation.conversationId,
        templateKey: 'visit_summary',
        bodies: await getTemplateBodies(),
        mediaUrl: [publicUrl('/api/company/vcard')],
        agentUserId: ctx.actor.userId,
      })
      const sms = dalVerifySuccess(await meetingMessageCrud.create(ctx, {
        meetingConversationId: conversation.meetingConversationId,
        kind: 'visit_summary',
        forScheduledFor: meeting.scheduledFor,
        status: text.status,
        reason: text.reason,
        voipMessageId: text.voipMessageId,
      }))
```

The sender lives on the text (`agentUserId`), so the visit message has no `actorUserId`.

(b) `recordDeliveryFailure` takes `{ providerMessageId }` only, renames `_ctx` to `ctx`, and records the status alone; the code is on the text, which the status callback already patched:

```ts
      dalVerifySuccess(await meetingMessageCrud.update(ctx, { id: message.id, data: { status: 'failed', reason: null } }))
```

It reads `message.meetingId` from the joined result as before. In `src/app/api/webhooks/twilio/route.ts`, the call drops its `reason` argument.

(c) `handleHomeownerReply`, from `const target = …` down to the end of the `if (onMainLine && target) { … meetingMessageCrud.create … }` block, becomes:

```ts
      // Only the main line carries visit replies; a text to an agent's own number is for that agent.
      const onMainLine = did.isMainLine
      const reply = onMainLine ? await findReplyTargetMeeting({ conversationId: recorded.conversationId!, now: new Date() }) : null
      const target = reply?.context ?? null
      const meetingId = target?.meeting.id ?? null
      const scheduledFor = target?.meeting.scheduledFor ?? null
      const customerName = target?.customer?.name ?? matched[0]?.name ?? formatPhone(from)

      // Twilio delivers at least once; the first delivery did everything below.
      if (!recorded.inserted) {
        return { action: 'duplicate', meetingId }
      }
```

There is no `homeowner_reply` row any more: the reply is a text in the meeting's conversation. Further down, the `confirmation_reply` block becomes:

```ts
      if (reply && confirms) {
        const confirmation = dalVerifySuccess(await meetingBusinessService.confirmByHomeowner(ctx, { meetingId: reply.context.meeting.id, via: 'sms_reply' }))
        if (!confirmation.confirmed) {
          return { action: 'already_confirmed', meetingId }
        }
        const outcome = await deliverVisitText(ctx, { context: reply.context, conversationId: recorded.conversationId!, templateKey: 'confirmation_reply', bodies: await getTemplateBodies() })
        dalVerifySuccess(await meetingMessageCrud.create(ctx, {
          meetingConversationId: reply.meetingConversationId,
          kind: 'confirmation_reply',
          forScheduledFor: reply.context.meeting.scheduledFor,
          status: outcome.status,
          reason: outcome.reason,
          voipMessageId: outcome.voipMessageId,
        }))
        return { action: 'confirmed', meetingId }
      }
```

`recorded.conversationId!` holds because Task 3's inbound path always sets it; Task 7 makes the column NOT NULL and the `!` goes. `confirms` reads `target != null && …` as today. Every `did?.` in the handler becomes `did.`.

Add the imports:
- `listRecipientConversations` from `@/shared/modules/meetings/conversations/dal/server/meeting-conversations`;
- `resolveVisitRecipients` from `@/shared/modules/meetings/conversations/lib/resolve-visit-recipients`.

- [x] **Step 7: Smoke: D1 through the meeting's conversation, 2b, S1 and D4**

In `scripts/smoke-visit-flow.ts`:

(a) D1 sends into the visit's main-line conversation:

```ts
  const lineSend = await voipMessageService.sendToConversation(dispatcherCtx, { conversationId: bookedConversations[0]!.conversationId, body: 'Smoke: dispatcher on the main line', agentUserId: dispatcherCtx.actor.userId })
```

The rest of D1 is unchanged.

(b) After `check('2 YES …')`, pin that the confirmation reply is a visit message on the meeting's conversation. (No reply row can exist: Step 2 removed the kind, so tsc rejects one.)

```ts
  const visitMessages = await listChainMessages([visit.id])
  check('2b the confirmation reply is a visit message on the visit\'s conversation', visitMessages.some(message => message.kind === 'confirmation_reply' && message.conversationId === bookedConversations[0]?.conversationId), JSON.stringify(visitMessages.map(message => message.kind)))
```

(c) After `check('C3 …')` and its phone restore:

```ts
  const oldNumberConversation = movedConversations.find(row => row.conversationId === bookedConversations[0]?.conversationId)!
  const firstClaim = await claimAutomaticSend({ meetingConversationId: oldNumberConversation.meetingConversationId, kind: 'rep_confirmation', forScheduledFor: (await readMeeting(moved.data.id)).scheduledFor })
  const secondClaim = await claimAutomaticSend({ meetingConversationId: oldNumberConversation.meetingConversationId, kind: 'rep_confirmation', forScheduledFor: (await readMeeting(moved.data.id)).scheduledFor })
  check('S1 a second claim for the same recipient and time gets nothing', firstClaim != null && secondClaim == null, `first ${firstClaim?.id ?? 'none'}, second ${secondClaim?.id ?? 'none'}`)
```

(d) After D3, D4 pins the delivery-failure path end to end (the status callback the webhook applies, then `recordDeliveryFailure`):

```ts
  // D4. A carrier failure lands on the text; the visit message records the status only, and reads show the text's code.
  const [summary] = await db
    .select({ visitMessageId: meetingMessages.id, providerMessageId: voipMessages.providerMessageId })
    .from(meetingMessages)
    .innerJoin(meetingConversations, eq(meetingConversations.id, meetingMessages.meetingConversationId))
    .innerJoin(voipMessages, eq(voipMessages.id, meetingMessages.voipMessageId))
    .where(and(eq(meetingConversations.meetingId, visit.id), eq(meetingMessages.kind, 'visit_summary')))
  dalVerifySuccess(await voipMessageService.applyStatusCallback(SYSTEM_CONTEXT, { providerMessageId: summary!.providerMessageId!, twilioStatus: 'undelivered', errorCode: 30006, at: new Date().toISOString() }))
  dalVerifySuccess(await meetingService.conversations.recordDeliveryFailure(SYSTEM_CONTEXT, { providerMessageId: summary!.providerMessageId! }))
  const [stored] = await db.select({ status: meetingMessages.status, reason: meetingMessages.reason }).from(meetingMessages).where(eq(meetingMessages.id, summary!.visitMessageId))
  const read = (await listChainMessages([visit.id])).find(message => message.id === summary!.visitMessageId)
  const failedNotice = since(notified, at.notified).find(n => n.kind === 'text_failed')
  check('D4 a carrier failure is on the text; the visit message stores the status only; the office is told', stored?.status === 'failed' && stored.reason == null && read?.reason === 'twilio:30006' && failedNotice?.meetingId === visit.id, JSON.stringify({ stored, read: read?.reason, notified: failedNotice ?? null }))
```

Put `at = mark()` directly above D4's `const [summary]`, so `since(notified, at.notified)` counts only D4's notice.

D4 calls the real `notificationService.notifyVisitTextFailed`, so the script's fakes must hold up:
- the two web-push fakes return the client's real result shape (`PushSendResult`, `src/shared/services/providers/web-push/client.ts`). Today they return `{ sent: 0, failed: 0 }`, and `notifyVisitTextFailed` reads `result.errors.length`, which throws. Both become `async () => ({ delivered: 0, removed: 0, failed: 0, errors: [] })`;
- `Notified['kind']` gains `'text_failed'`, and a third notification fake records it, beside the reply and opt-out fakes:

```ts
;(notificationService as any).notifyVisitTextFailed = async (params: { meetingId: string, customerName: string }) => {
  notified.push({ kind: 'text_failed', customerName: params.customerName, meetingId: params.meetingId })
}
```

with `import { listChainMessages } from '@/shared/modules/meetings/conversations/dal/server/queries'` and `import { claimAutomaticSend } from '@/shared/modules/meetings/conversations/dal/server/mutations'`. If a later check counts notifications from before its own `mark()`, move the mark.

(e) `cleanup()`: visit messages now hang off meeting conversations, which cascade with their meeting. Delete `await db.delete(meetingMessages).where(inArray(meetingMessages.meetingId, meetingIds))`; the `meetingConversations` delete by meeting already removes them. Keep the delete by `voipMessageId`.

- [x] **Step 8: Checks** (the four commands of Task 3, Step 9, without its grep). Expected: all pass, the verify script's path assertion included. The smoke keeps every earlier PASS and adds 2b, S1 and D4.

- [x] **Step 9: Commit** every file in **Files**: `refactor(visit-messages): visit messages are recorded per meeting conversation; replies are texts, and a text's failure stays on the text`.

---

### Task 6: The migration (owner-run, dev now, prod at launch)

**Files:**
- Create: `scripts/migrate-voip-conversations.ts`

**Interfaces:**
- Consumes: `upsertConversation` (Task 3); `insertMeetingConversations`, `addRecipientConversations`, `eligibleVisitWhere` (Task 4).

- [x] **Step 1: The script**

`scripts/migrate-voip-conversations.ts`. It reads the columns Task 7 drops (`voip_messages.voip_did_id` and `remote_e164`; `meeting_messages.meeting_id` and `channel`) through raw SQL, so it still compiles after Task 7 and prod can run it from `main`:

```ts
/**
 * Moves existing texts and visit messages onto conversations and meeting conversations. Dry run by default; `--apply`
 * writes. Idempotent. The columns it reads go in the destructive push, so they are named in SQL, not through the schema.
 *
 *   DRIZZLE_TARGET=dev pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/migrate-voip-conversations.ts [--apply]
 */
/* eslint-disable perfectionist/sort-imports -- load-env must run before any module that reads process.env */
import './lib/load-env'
import process from 'node:process'
import { and, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm'
import { db } from '@/shared/db'
import { customers } from '@/shared/db/schema/customers'
import { meetingMessages } from '@/shared/db/schema/meeting-messages'
import { meetings } from '@/shared/db/schema/meetings'
import { voipMessages } from '@/shared/db/schema/voip-messages'
import { dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { getMainLineDid } from '@/shared/entities/voip-dids/dal/server/queries'
import { toE164 } from '@/shared/lib/phone'
import { addRecipientConversations, insertMeetingConversations } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'
import { eligibleVisitWhere } from '@/shared/modules/meetings/conversations/dal/server/queries'
import { upsertConversation } from '@/shared/modules/voip/conversations/dal/server/mutations'
/* eslint-enable perfectionist/sort-imports */

const APPLY = process.argv.includes('--apply')
const LEGACY_KINDS = new Set(['homeowner_reply', 'visit_cancellation'])

async function rows<T>(query: ReturnType<typeof sql>): Promise<T[]> {
  const result = await db.execute(query)
  return result.rows as T[]
}

async function count(query: ReturnType<typeof sql>): Promise<number> {
  const [row] = await rows<{ count: number }>(query)
  return row!.count
}

async function kindCounts(): Promise<Map<string, number>> {
  const counted = await rows<{ kind: string, count: number }>(sql`select kind, count(*)::int as count from meeting_messages group by kind`)
  return new Map(counted.map(row => [row.kind, row.count]))
}

async function main() {
  // Texts to a number that is not one of our lines: the old handler stored them, the new one stores none, and they cannot join a conversation.
  const lineless = await rows<{ id: string }>(sql`select id from voip_messages where conversation_id is null and voip_did_id is null`)
  console.log(`texts with no line, to delete: ${lineless.length}`)

  // 1. A conversation for every line and number with texts.
  const pairs = await rows<{ voip_did_id: string, remote_e164: string }>(sql`
    select distinct voip_did_id, remote_e164 from voip_messages
    where conversation_id is null and voip_did_id is not null and remote_e164 is not null`)
  console.log(`conversations to open for texts: ${pairs.length}`)

  // 2. Visit messages not yet on a meeting conversation: the legacy kinds and email rows go, the rest attach.
  const unattached = await rows<{ id: string, meeting_id: string | null, kind: string, channel: string | null, voip_message_id: string | null }>(sql`
    select id, meeting_id, kind, channel, voip_message_id from meeting_messages where meeting_conversation_id is null`)
  const legacy = unattached.filter(row => LEGACY_KINDS.has(row.kind) || row.channel === 'email')
  const toAttach = unattached.filter(row => !legacy.includes(row))
  console.log(`legacy visit messages to delete: ${legacy.length}; visit messages to attach: ${toAttach.length}`)

  // 3. A visit message with a text keeps no reason: the text carries it.
  console.log(`reasons to clear on visit messages that have a text: ${await count(sql`
    select count(*)::int as count from meeting_messages where voip_message_id is not null and reason is not null`)}`)

  if (!APPLY) {
    console.log('\nDry run. Re-run with --apply to write.')
    process.exit(0)
  }

  const before = await kindCounts()

  // Legacy rows first: a homeowner_reply row may point at a lineless text, and that reference refuses the delete.
  if (legacy.length > 0) {
    await db.delete(meetingMessages).where(inArray(meetingMessages.id, legacy.map(row => row.id)))
  }
  if (lineless.length > 0) {
    await db.delete(voipMessages).where(inArray(voipMessages.id, lineless.map(row => row.id)))
  }

  for (const pair of pairs) {
    const conversation = await upsertConversation({ voipDidId: pair.voip_did_id, remoteE164: pair.remote_e164 })
    await db.execute(sql`
      update voip_messages set conversation_id = ${conversation.id}
      where conversation_id is null and voip_did_id = ${pair.voip_did_id} and remote_e164 = ${pair.remote_e164}`)
  }

  const mainLine = dalVerifySuccess(await getMainLineDid())
  const dropped: Array<{ id: string, kind: string }> = []
  for (const row of toAttach) {
    let conversationId: string | null = null
    if (row.voip_message_id) {
      const [text] = await db.select({ conversationId: voipMessages.conversationId }).from(voipMessages).where(eq(voipMessages.id, row.voip_message_id))
      conversationId = text?.conversationId ?? null
    }
    if (!conversationId && row.meeting_id && mainLine) {
      const [owner] = await db.select({ phone: customers.phone }).from(meetings).innerJoin(customers, eq(customers.id, meetings.customerId)).where(eq(meetings.id, row.meeting_id))
      const remoteE164 = toE164(owner?.phone)
      conversationId = remoteE164 ? (await upsertConversation({ voipDidId: mainLine.id, remoteE164 })).id : null
    }
    // A visit message with no visit or no number recorded `no_phone`, which the plan now shows from live data.
    if (!conversationId || !row.meeting_id) {
      dropped.push({ id: row.id, kind: row.kind })
      continue
    }
    const [meetingConversation] = await insertMeetingConversations([{ meetingId: row.meeting_id, conversationId }])
    await db.update(meetingMessages).set({ meetingConversationId: meetingConversation!.meetingConversationId }).where(eq(meetingMessages.id, row.id))
  }
  if (dropped.length > 0) {
    await db.delete(meetingMessages).where(inArray(meetingMessages.id, dropped.map(row => row.id)))
  }

  await db.update(meetingMessages).set({ reason: null }).where(and(isNotNull(meetingMessages.voipMessageId), isNotNull(meetingMessages.reason)))

  // Upcoming visits get their conversations, as booking now gives them.
  await addRecipientConversations(eligibleVisitWhere(new Date()))

  // Parity, read against the old columns while they still exist. Each must hold, or the move was wrong.
  const after = await kindCounts()
  const removed = [...legacy, ...dropped]
  const countMismatches = [...new Set([...before.keys(), ...after.keys()])].filter(kind =>
    (before.get(kind) ?? 0) - removed.filter(row => row.kind === kind).length !== (after.get(kind) ?? 0))
  const wrongMeeting = await count(sql`
    select count(*)::int as count from meeting_messages mm
    join meeting_conversations mc on mc.id = mm.meeting_conversation_id
    where mm.meeting_id is not null and mc.meeting_id <> mm.meeting_id`)
  const wrongConversation = await count(sql`
    select count(*)::int as count from voip_messages vm
    join voip_conversations vc on vc.id = vm.conversation_id
    where vm.voip_did_id is not null and (vc.voip_did_id <> vm.voip_did_id or vc.remote_e164 <> vm.remote_e164)`)
  const reasonsLeft = await count(sql`
    select count(*)::int as count from meeting_messages where voip_message_id is not null and reason is not null`)
  const [left] = await db.select({ id: voipMessages.id }).from(voipMessages).where(isNull(voipMessages.conversationId)).limit(1)
  const [leftMessages] = await db.select({ id: meetingMessages.id }).from(meetingMessages).where(isNull(meetingMessages.meetingConversationId)).limit(1)

  console.log(`applied. visit messages dropped for having no number: ${dropped.length}.`)
  console.log(`parity: kind counts ${countMismatches.length ? `WRONG for ${countMismatches.join(', ')}` : 'ok'}; visit messages on another meeting: ${wrongMeeting}; texts on another line or number: ${wrongConversation}; reasons left beside a text: ${reasonsLeft}`)
  console.log(`texts without a conversation: ${left ? 'SOME' : 'none'}. visit messages without a meeting conversation: ${leftMessages ? 'SOME' : 'none'}`)
  const failed = countMismatches.length > 0 || wrongMeeting > 0 || wrongConversation > 0 || reasonsLeft > 0 || left || leftMessages
  process.exit(failed ? 1 : 0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
```

After Task 7's push, `isNull(voipMessages.conversationId)` and `isNull(meetingMessages.meetingConversationId)` are always false. On prod the script runs between the two pushes, as the release order in Task 7 says.

- [x] **Step 2: Checks**

```bash
pnpm eslint --fix scripts/migrate-voip-conversations.ts && pnpm tsc && pnpm lint
DRIZZLE_TARGET=dev pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/migrate-voip-conversations.ts
DRIZZLE_TARGET=dev pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/migrate-voip-conversations.ts
```

Expected: both dry runs print the same counts, with no writes. The parity checks run only on `--apply`; any mismatch exits 1. The dev data as of 2026-10-14 was:
- 0 texts with no line;
- 3 conversations to open;
- 17 visit messages (legacy plus attach);
- upcoming visits are given their conversations on `--apply` (not counted in the dry run).

- [x] **Step 3: Commit** `scripts/migrate-voip-conversations.ts`: `feat(scripts): move texts and visit messages onto conversations and meeting conversations; dry run by default`.

- [x] **Step 4: OWNER STEP: apply on dev**

Ask the owner to run `DRIZZLE_TARGET=dev pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/migrate-voip-conversations.ts --apply`. (Without `--import ./scripts/lib/stub-server-only.mjs` the script throws at import: its imports reach `server-only` modules.) Expected:
- the parity line reads `kind counts ok`, then `0` three times;
- the last line reads `texts without a conversation: none. visit messages without a meeting conversation: none`;
- exit 0.

A second `--apply` must print the same lines and change nothing. Then re-run the smoke test.

If the apply goes wrong, `pnpm db:refresh:dev` restores dev from prod. Then redo Task 2's push and this step.

---

### Task 7: Schema, phase B (the old columns go), and the release order

**Files:**
- Modify:
  - `src/shared/db/schema/voip-messages.ts`
  - `src/shared/db/schema/meeting-messages.ts`
  - `src/shared/modules/meetings/conversations/constants/kinds.ts` (`meetingMessageChannels` goes)
  - every file tsc then flags (the `!` on `recorded.conversationId`, any read of the dropped columns)
  - `docs/plans/2026-10-13-home-visit-messages-epic.md` (tracker). If it is still untracked, this task's commit adds the whole file; it is this epic's own tracker, and the owner ruled that is fine (2026-10-14).

- [x] **Step 1: The texts**

In `voip-messages.ts`:
- delete the `customerId`, `voipDidId` and `remoteE164` columns, with the "On its way out" comment above them;
- delete the `customers` and `voipDids` imports;
- delete the `customerIdx`, `threadIdx` and `remoteIdx` indexes and their comments;
- make the conversation column NOT NULL: `conversationId: uuid('conversation_id').notNull().references(() => voipConversations.id, { onDelete: 'restrict' }),`.

- [x] **Step 2: The visit messages**

In `meeting-messages.ts`:
- delete `meetingId`, `channel`, `emailProviderId` and `note`, with the "On its way out" comment above them and the `meetings` import if unused;
- delete `uniqAutomatic` and `meetingIdx`, and replace them with `meetingConversationIdx: index('meeting_messages_meeting_conversation_idx').on(table.meetingConversationId),`;
- make the meeting-conversation column NOT NULL: `meetingConversationId: uuid('meeting_conversation_id').notNull().references(() => meetingConversations.id, { onDelete: 'cascade' }),`;
- `meetingMessagesRelations` keeps only `meetingConversation`;
- the `reason` comment becomes `// Why a visit message failed or was skipped, only when no text says it: manual, paused, booked_after_noon, dnc, sms_disabled, send_error (older rows: no_main_line). A text's own failure stays on the text.`;
- the `actorUserId` comment becomes `// Who skipped it. The sender of a text is on the text.`.

In `constants/kinds.ts`, delete `meetingMessageChannels` and `MeetingMessageChannel`.

- [x] **Step 3: Static checks**

Run: `pnpm tsc && pnpm lint`. Fix each error by removing the read of a dropped column; nothing replaces one. Remove the `!` after `recorded.conversationId` in `handleHomeownerReply`.

Then:

```bash
grep -rn "voipMessages\.\(voipDidId\|remoteE164\|customerId\)\|meetingMessages\.\(meetingId\|channel\|emailProviderId\|note\)" src scripts
```

must print nothing. The migration script names those columns in raw SQL, so it still compiles. It is deleted after prod's migration (Step 7).

- [x] **Step 4: Commit** every modified file: `feat(schema): texts belong to a conversation and visit messages to a meeting conversation; the old columns go`.

- [x] **Step 5: OWNER GATE: the destructive push to dev**

Before asking the owner, confirm that Task 6's `--apply` ran on dev and printed `none`/`none`.

Ask the owner to run `pnpm db:push:dev`. This push drops columns on purpose. The owner approves exactly these, and aborts on anything else:
- `voip_messages`: `ALTER COLUMN "conversation_id" SET NOT NULL`; `DROP COLUMN` `customer_id`, `voip_did_id`, `remote_e164`; drop indexes `voip_messages_customer_idx`, `voip_messages_thread_idx`, `voip_messages_remote_idx`;
- `meeting_messages`: `ALTER COLUMN "meeting_conversation_id" SET NOT NULL`; `DROP COLUMN` `meeting_id`, `channel`, `email_provider_id`, `note`; drop indexes `meeting_messages_automatic_uniq`, `meeting_messages_meeting_idx`; create `meeting_messages_meeting_conversation_idx`.

No truncate. If drizzle offers a truncate to apply NOT NULL, rows were left unmigrated: abort and re-run Task 6.

- [x] **Step 6: Every check**

```bash
pnpm tsc && pnpm lint
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-voip-conversations.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-messages.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/smoke-visit-flow.ts
```

Expected: all pass, with every smoke check added in this plan (G1, U1, U1b, D1–D4, C1–C3, 2b, S1).

- [x] **Step 7: The release order, in the tracker**

In `docs/plans/2026-10-13-home-visit-messages-epic.md`, add a "Release order (prod)" note under HV6 (owner ruling, 2026-10-14). Phase A's schema exists only in the commits between Task 2 and Task 7, so its push runs from a worktree at Task 6's commit. Every step is the owner's:

1. **Phase A push, from a worktree:**
   ```bash
   git worktree add ../tri-pros-phase-a <Task 6 commit>
   cp .env.local ../tri-pros-phase-a/
   (cd ../tri-pros-phase-a && pnpm install && pnpm db:push:prod)
   git worktree remove ../tri-pros-phase-a
   ```
   The tree is shared, so the push may carry other sessions' schema changes. Compare drizzle's statement list with Task 2's gate list before approving, and abort on anything else.
2. **Steps 3–5 run in one overnight window,** after 9 PM and before 8:30 AM Pacific. No automatic run can send then: runs are at 6 PM and 8:30 AM, and retries stop at 9 PM. Rows the old code claims before the deploy are attached by step 5 before the new code's first run, so no reminder goes out twice. Do not pause the kinds instead: a pause records a permanent `paused` skip for every visit it covers.
3. **Migrate, from `main`:** `DRIZZLE_TARGET=prod pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/migrate-voip-conversations.ts`, then add `--apply`. The parity line must be clean.
4. **Deploy `main`.** Prod's code now writes only the new columns, and the old ones are still there, nullable.
5. **Migrate again with `--apply`**, to catch texts and visit messages the old code wrote between steps 3 and 4. It must end `none`/`none`.
6. **Phase B push, from `main`:** `pnpm db:push:prod`. Approve exactly the drops listed in Step 5, compared against drizzle's statement list as in step 1.
7. **Delete `scripts/migrate-voip-conversations.ts`** in its own commit.

No deploy that carries `4d36ce358` (HV6's Task 3, already on local `main`, which writes `voip_conversations`) or anything after it may reach prod before step 1. A hotfix cut from `main` counts; cut one from `origin/main` with `pnpm hotfix`.

Commit the tracker separately from Step 4's code commit (Task 7 makes two commits): `docs(visit-messages): conversations and meeting conversations built; the prod release order`.

---

## Self-review notes (for the executor)

- Spec §3–§4 map to Tasks 2–5, §6 (migration) to Tasks 6–7, and §7 (extension) to `resolveVisitRecipients` and the per-recipient loop in Task 5.
- Stress-test rulings (2026-10-14), and where each lands:
  - meeting conversations come only from hooks and the hand-off: Task 4, Step 5. Sends read `listRecipientConversations` (Task 5).
  - reasons stay on the text: Task 5 (`deliverVisitText`, `recordDeliveryFailure`, `listChainMessages`) and Task 6 (the reason clear).
  - `sendSms` and `fetchThread` deleted: Task 3.
  - the meeting-conversation code at unit depth: Task 4.
  - a meeting's customer is fixed at booking: Task 4, Step 3.
  - the overnight release window: Task 7, Step 7.
- §4.6's labels for texts nobody typed, the visit sheet, the meter and the conversation read are HV6's feature tasks, re-planned on these reads.
