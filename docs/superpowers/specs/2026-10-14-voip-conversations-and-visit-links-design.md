# VoIP conversations and meeting conversations: design (2026-10-14)

**Status:** approved by the owner, 2026-10-14. §9's open questions were left to HV6 and are ruled there. Amended the same day with the owner's rulings from the plan's stress test and from HV6's stress test (§1, §3.4, §4.1, §4.3, §4.4, §4.5, §4.6, §5, §6). The file name keeps "visit-links" because other plans cite it; the concept is the **meeting conversation** (R1 below).
**Replaces:** the conversation and visit-message schema in HV6's plan (`docs/superpowers/plans/2026-10-13-visit-messages-backend-gate.md`, Tasks 1–3 as committed) and the parts of spec `2026-10-13-visit-messages-control-and-conversations-design.md` §5 that store conversations, replies and visit messages.
**Spun out:** customer contacts (more people per customer, chosen per visit) → `docs/plans/2026-10-14-customer-contacts-handoff.md`. This design leaves the seams in §7.

## 1. Rulings this rests on

| Ruling | Source |
|---|---|
| A conversation is one of our lines talking to one outside number. It owns its texts, and archives as one. | owner, 2026-10-14 (this session) |
| A customer with several visits still has one conversation per number. Visits use it as meeting conversations; they never split it. A new number is a new conversation. | owner Q27, 2026-10-14 |
| Moving from the main line to the specialist's line starts a second conversation with the same customer. Who sees which follows each line. | owner, 2026-10-14 |
| The VoIP code lives in `src/shared/modules/voip/{messages,conversations,quick-messages}`. The visit code lives in `src/shared/modules/meetings/conversations`. The `meeting_messages` table name stays. | owner Q20 (a′), Q21, Q22 |
| `ConversationData.line = { id, label }`; the label falls back to the formatted number | owner Q28, Q33 |
| The visit sheet lists the visit's readable meeting conversations, main line first, with a line switcher | owner Q30 |
| A customer has one phone today; the profile tab shows its main-line conversation | owner Q31 |
| One conversation read, `voipRouter.conversations.get`. Whoever can read a conversation can reply; there is no `canReply`. | owner Q35 (replaces Q32) |
| Agents see none of the pre-visit process: no meter on their cards and no visit sheet. `VisitMessages` stays dispatcher and super-admin. | owner Q36 |
| "View conversation" shows for anyone who can read `VoipConversation`. The profile's tab lists only the conversations the viewer's lines reach. | owner Q37 |
| Assistant-line conversations (the specialist's follow-ups) are a later epic | owner Q38 |
| No defensive code. Consumers move, and old shapes are deleted in the same change. | owner standing rule |
| Meeting conversations are written only by CRUD hooks (the meeting's creation, a phone change) and by the reschedule hand-off. Sends read them; nothing is written "just in case" before a send. No `ensure…` helper. | owner, 2026-10-14 (plan stress test) |
| R1. There is no "visit link" concept: "visit link" is the home-visit URL. A meeting's pre-visit and post-visit conversations are both meeting conversations, and the sequence starts when the dispatcher creates the meeting. | owner, 2026-10-14 (HV6 stress test) |
| R2. When the main line moves, visits whose conversations are on the old line stop texting, with a clear refusal ("This visit has no main-line conversation."). A person relinks by hand; nothing relinks automatically. | owner, 2026-10-14 (HV6 stress test) |
| R3. `meetingService.conversations` exposes verbs only: its unit has two record types, so callers use their CRUDs directly. | owner, 2026-10-14 (HV6 stress test) |
| A meeting's customer is fixed at booking. A meeting is never moved to another customer. | owner, 2026-10-14 (plan stress test) |
| Code with no caller is deleted, not ported: today's `sendSms` and `fetchThread`. The checked open of a conversation and its `create` grant arrive with the first screen that starts one (HV8). | owner, 2026-10-14 (plan stress test) |

## 2. The model

```
voip_dids (a line; deactivated, never deleted)
  └─< voip_conversations          UNIQUE (voip_did_id, remote_e164)
        │   customer_id → customers (nullable)
        ├─< voip_messages         conversation_id NOT NULL
        └─< meeting_conversations >── meetings     UNIQUE (meeting_id, conversation_id)
              └─< meeting_messages                 one visit message per step per meeting conversation
                    voip_message_id → voip_messages (the text, once one exists)
```

Three layers, each owned by one module:
- **What was said** (VoIP): lines, conversations, texts. Generic. It knows nothing about meetings.
- **Which conversations a visit uses** (meetings): `meeting_conversations`.
- **What the visit decided to send** (meetings): `meeting_messages`. It holds only what a text cannot: the claim that stops a double send, skips, and failures before a text exists.

## 3. Tables

### 3.1 `voip_conversations`

| Column | Rule |
|---|---|
| `id` | |
| `voip_did_id` | FK to `voip_dids`. A delete is refused, because lines are deactivated and never deleted. |
| `remote_e164` | the outside number |
| `customer_id` | FK to `customers`, nullable, set null on delete. The customer the number belongs to (§4.2). |
| `archived_at` | set by the team. The conversation reads as archived until a homeowner text arrives after it. That is worked out on read; nothing writes it. |
| `last_read_at` | shared by the team |
| `created_at`, `updated_at` | |

Indexes: unique `(voip_did_id, remote_e164)`; `customer_id`.

### 3.2 `voip_messages`

Keeps `id`, `provider_message_id` (unique), `direction`, `body`, `status`, `failure_reason`, `agent_user_id` (who sent it; null for an automatic text), the sent/delivered/failed times, and `created_at`, `updated_at`.

Adds `conversation_id`: NOT NULL, a FK to `voip_conversations`; a delete is refused.

Drops `voip_did_id`, `remote_e164` and `customer_id`, along with their indexes (`customer_idx`, `thread_idx`, `remote_idx`). The line, the number and the customer are the conversation's.

Index: `(conversation_id, created_at)`.

### 3.3 `meeting_conversations` (new)

| Column | Rule |
|---|---|
| `id` | |
| `meeting_id` | FK to `meetings`, delete cascades |
| `conversation_id` | FK to `voip_conversations`; a delete is refused |
| `created_at` | |

Unique `(meeting_id, conversation_id)`.

No other columns until something belongs to the pair rather than to the meeting or to the conversation. Per-visit wording, the invite and the confirmation stay on `meetings`.

### 3.4 `meeting_messages` (slimmed)

| Column | Rule |
|---|---|
| `id` | |
| `meeting_conversation_id` | FK to `meeting_conversations`, delete cascades. The visit message's meeting and recipient. Replaces `meeting_id`. |
| `kind` | `visit_summary`, `day_before_reminder`, `rep_confirmation`, `confirmation_reply` |
| `for_scheduled_for` | the visit time the step described. A moved visit re-arms its automatic steps. |
| `status` | `pending` (the claim), `sent`, `failed`, `skipped` |
| `reason` | why it failed or was skipped, when no text says it (see below) |
| `voip_message_id` | FK to `voip_messages`; a delete is refused. Set once a text exists. |
| `actor_user_id` | who skipped it. The sender of a text is on the text. |
| `created_at`, `updated_at` | |

The `reason` column holds a code only when no text says it. A visit message with a text stores `reason` null, and its failure is read from the text. The codes:
- the skips the run records when a step comes due (`run-automatic-kind.ts:69`): `manual`, `paused`, `booked_after_noon`, and `dnc` when the customer is do-not-contact before any text exists;
- `sms_disabled` and `send_error`: the send was refused before a text row existed (`deliver-visit-text.ts:67`).

Other codes leave it:
- a text refused for do-not-contact and `twilio:<code>` are on the text's `failure_reason`. A Twilio status callback sets the visit message's `status` only;
- `no_phone` needs no row: a visit with no phone has no meeting conversation, and the planner shows it from live data;
- `no_email` goes with the email channel.

Unique `(meeting_conversation_id, kind, for_scheduled_for)` where `kind` is automatic (`day_before_reminder`, `rep_confirmation`). This index is the double-send guard (QStash delivers at least once), and a manual skip is a row under it. A skip and a send for the same step cannot both happen.

Dropped:
- `meeting_id`, now reached through the meeting conversation;
- `channel` and `email_provider_id`, which only legacy email rows used, from before Google sent invites;
- `note`, which no code reads;
- the kinds `homeowner_reply` (replies are worked out, §4.5) and `visit_cancellation` (legacy email);
- the status `received`.

## 4. Rules

### 4.1 Opening a conversation
- **Sent text:** a text goes into a conversation that already exists and that the sender can reach (`voipConversationCrud.getById`), then `voipMessageCrud.create({ conversationId, … })`. Today every outgoing text is a visit text, and its conversation was opened when the meeting was created (§4.3).
  - A person starting a new conversation from a screen arrives with HV8. That service verb opens it through `voipConversationCrud.create`, checked like any write: the line must be within the sender's reach. A unique violation means another send opened it first, so the verb reads that row. No hook, and no write ahead of the permission check.
- **Inbound text** (system):
  - look up the line by the `To` number;
  - if the number is not one of our lines, log it and answer Twilio 200 with no row. Its STOP still opts the phone out;
  - otherwise upsert the conversation (`ON CONFLICT DO NOTHING`, then read), then insert the text (`ON CONFLICT (provider_message_id) DO UPDATE`, returning whether this delivery inserted it, because the handler acts only on the first delivery).
  - A stored text always has its conversation. The inbound route answers Twilio 200 even when the handler fails, so Twilio does not retry; reliability is the deferred outbox (tracker §4).
- **A meeting's creation** opens each recipient's conversation (§4.3) before any text exists, so a visit sheet has its conversation from booking.

### 4.2 The customer on a conversation
- On creation, set `customer_id` only when exactly one customer owns the number. That check is one function, the number-owner match, which today reads `customers.phone`.
  - Dev holds 10 numbers shared by more than one customer. Those stay unlinked until someone links them.
  - The old "take the first match" is gone.
- Linking by hand is an update of `customer_id` through the conversation CRUD. Its route and permission belong to HV8 (the Conversations page). Until then, `customer_id` is not in the update schema.
- A customer created later for a number that already texted is linked by hand (HV8). No customers-to-VoIP hook.

### 4.3 A meeting's conversations
- **When the meeting is created:** it gets each recipient's main-line conversation as a meeting conversation, eligible or not, because the sequence starts when the dispatcher creates the meeting (R1). One with no visit messages is inert. Recipients come from `resolveVisitRecipients`; today that is the customer's phone, if any.
  - The writers are CRUD hooks: the meeting's `create.after`, and the customer's `update.after` when `phone` changes (compared with the previous row). The phone change adds the new number's conversation to that customer's eligible upcoming visits. Both call one batched write (`addRecipientConversations(where)`); the migration calls it too.
  - A meeting's customer never changes, so the meeting update schema does not accept `customerId`.
  - A send reads the meeting's conversations for its current recipients. A visit whose customer has no phone refuses with "This homeowner has no phone number to text.". A visit with a recipient but no conversation on the current main line refuses with "This visit has no main-line conversation." (R2), and a run logs it. A missing main line is its own refusal.
- **When the specialist texts from their own line about the visit:** that conversation becomes a meeting conversation too. Deferred with assistant-line conversations (owner Q38).
- **On a reschedule:** `handOffVisit` copies the meeting conversations to the replacement, as it already moves the invite and the per-visit wording. The old meeting keeps its own and its visit messages.
- **A visit with no recipient** (no phone) has no meeting conversation and no visit messages. The planner shows `no_phone` from live data, as it does today.

### 4.4 Sending a visit step
- The planner plans per main-line meeting conversation of a current recipient.
- The run claims each step with a `pending` visit message under the unique index, sends through `voipMessageService` into that conversation, and records `sent` or `failed` with `voip_message_id`.
- **A manual skip** writes a `skipped` visit message for every recipient of that step. One recipient today, so one row. The planner counts a manual skip from any of the meeting's conversations, so a skip survives a phone change.
- **Undoing a skip** deletes those rows.

### 4.5 Replies, worked out from the conversation
- **The meter's "waiting on us"** compares the newest inbound and newest outbound texts in the visit's main-line meeting conversations. Two upcoming visits that share a conversation both show the waiting reply. The homeowner is waiting on us either way.
- **`replyMatches`** (owner ruling, shape from HV5):
  - the YES texts (`matchReplyKeyword`) among the meeting conversations' newest `CONVERSATION_TEXT_LIMIT`;
  - `matched` when it is the last YES before this visit's `confirmation_reply` visit message was recorded (both on the database clock);
  - otherwise `unmatched`.
- **The reply handler** finds the visit a YES confirms through the meetings that use the inbound conversation: the soonest eligible upcoming one whose reschedule chain sent a visit message in that same conversation. It gets the meeting conversation back with the visit, so the `confirmation_reply` visit message needs no second lookup. It no longer searches customers by phone, and it no longer writes `homeowner_reply` rows.

### 4.6 Permissions (CASL compiler)
- **`VoipConversation`** is an entity with its own subject, parented by `VoipDid` through `voip_did_id`. `VoipMessage` is parented by `VoipConversation` through `conversation_id`. Reach is decided by the line rules alone:
  - dispatcher: `can('read', 'VoipDid', { isMainLine: true })`;
  - agent: `can('read', 'VoipDid', { assignedUserId })`;
  - super-admin: everything.
- **Grants:**
  - dispatcher and agent get `can(['read', 'update'], 'VoipConversation')` (update: `archivedAt`, `lastReadAt`) and keep `can(['read', 'create'], 'VoipMessage')`. `create` on `VoipConversation` arrives with HV8's open verb;
  - Task 3's field rules on `VoipDid` (`conversations`) and the agent `cannot` go: an agent reads their own line's conversations.
- **`meeting_conversations` and `meeting_messages`** are children of `Meeting`. The meeting rules decide them.
- **A conversation is readable only through the line rules** (owner, 2026-10-14, overriding the earlier path through the visit). An agent never sees the main line: it is the pre-visit part of the process, which belongs to dispatch.
  - An agent sees only the line they belong to: their assistant's line. A conversation on that line with the same customer can become one of the visit's meeting conversations, and carries the specialist's follow-ups (discounts, follow-ups and so on).
  - The visit side reads a meeting conversation only when the viewer's line rules reach it.
- **One read, one rule** (owner Q35): `voipRouter.conversations.get` is the only conversation read. Read and send follow the same line rule, so whoever can read a conversation can reply.
- **Assistant-line follow-ups are a later epic** (owner Q38). `meeting_conversations` already models them.

## 5. Where the code lives

| What | Where |
|---|---|
| Conversation spec, CRUD, open/upsert, reads, flags, shapers, service, types | `src/shared/modules/voip/conversations/` |
| Text spec, CRUD, mutations, queries, service | `src/shared/modules/voip/messages/` (moved, `b6feb0262`) |
| `meeting_conversations` spec (`meeting-conversation-server-spec.ts`, beside the visit-message spec) and its reads and writes (`dal/server/meeting-conversations.ts`; no CRUD for it until something needs one), `resolveVisitRecipients`, visit messages, planner, run, sheet, meter | `src/shared/modules/meetings/conversations/` (after HV6's Task 3.5 rename). Every DAL stays at `modules/<m>/<unit>/dal`. |

## 6. Migration (dev, then prod at launch)

The data is small: dev, a copy of prod, holds 15 texts in 3 conversations, all on the main line, and 17 `meeting_messages` rows.

1. **Additive push:** create `meeting_conversations`; add `voip_conversations.customer_id`; add nullable `voip_messages.conversation_id` and `meeting_messages.meeting_conversation_id`. (`voip_conversations` itself is new; it was never pushed.)
2. **Script** (dry run by default, `--apply`, idempotent):
   - one conversation per distinct (line, number), with `customer_id` when exactly one customer owns the number;
   - fill `voip_messages.conversation_id`;
   - give each meeting the conversation of every text its rows point at, as a meeting conversation;
   - fill `meeting_messages.meeting_conversation_id` from the row's text. A row with no text attaches to the meeting's main-line conversation for the customer's phone;
   - clear `reason` on rows that have a text (§3.4);
   - delete the `homeowner_reply`, `visit_cancellation` and email-channel rows;
   - delete texts that have no line (inbound texts to a number that is not ours, which the old handler stored): they cannot join a conversation, and the new handler stores none.
3. **Destructive push, with explicit owner approval at the gate** (it drops columns):
   - make `conversation_id` and `meeting_conversation_id` NOT NULL;
   - drop `voip_messages.voip_did_id`, `remote_e164` and `customer_id`;
   - drop `meeting_messages.meeting_id`, `channel`, `email_provider_id` and `note`;
   - narrow the `kind` and `status` enums.

**Deploy order** (owner, 2026-10-14 stress test): additive push → script → deploy → script again → destructive push. The destructive push cannot come before the deploy, because the old code still writes the columns it drops.
- The script, the deploy and the second script run after 9 PM and before 8:30 AM Pacific, when no automatic run can send (runs are 6 PM and 8:30 AM; retries stop at 9 PM). A visit message the old code claimed is attached by the second script before the new code's next run, so no reminder goes out twice. Pausing a kind is not a substitute: a pause records a permanent `paused` skip.
- No deploy that carries this code reaches prod before the additive push. A hotfix cut from `main` counts.

## 7. Built to extend

- **More recipients (contacts).** Every visit step already runs once per recipient's meeting conversation. Contacts change `resolveVisitRecipients`, the number-owner match, the opt-out check and the invite guest list. They may add `voip_conversations.contact_id`. Nothing else moves.
- **Calls.** `voip_calls` has the same line and number shape. It gets `conversation_id` when calls join the conversation timeline.
- **Other automations** (proposal reminders, crew-arrival texts, review requests) each get a slim ledger like §3.4 under their own module, sending through `voipMessageService` into conversations. The planner, run, skip and template code is pulled out to be shared when the second one arrives.

## 8. Impact

- **HV6 plan.**
  - Task 1: a text's parent becomes the conversation.
  - Tasks 2 and 3: redone to this model.
  - Task 3.5 (the rename) runs before the shipped visit code changes.
  - Tasks 4–9: re-planned on the new reads.
  - A new task refactors the shipped visit-message code: the planner and run read visit messages per meeting conversation; `deliverVisitText` sends into a conversation; the reply handler finds the visit through its meeting conversations; the smoke test and verify scripts follow.
- **Plan 3a contract (HV5 is holding it).**
  - `VisitSheetStep.row` loses `channel` and the `received` status.
  - The meter's reply facts and `replyMatches` come from the meeting's conversations.
  - `CONVERSATION_SYSTEM_LABELS` loses `homeowner_reply` and `visit_cancellation`.
  - `VisitSheetData.conversationId` becomes `conversations: Array<{ conversationId: string, line: { id: string, label: string }, isMainLine: boolean }>` (owner Q30). It holds the visit's meeting conversations the viewer can read through the line rules (§4.6). An agent never sees the main-line one. The Conversation tab opens the main-line one and shows a line switcher when there are more.
  - Steps stay one per kind (one recipient) until contacts exist.
  - `ConversationData` gains:
    - `line: { id, label }` (owner Q28). The label falls back to the formatted number, because `voip_dids.label` is null on every dev line; the owner sets real labels by hand (Q33);
  - `ConversationData.customer` comes from the conversation row.
  - `ConversationInput` becomes `{ conversationId }`.
  - The profile tab shows the customer's one phone's main-line conversation (owner Q31). It is found through the visit's meeting conversations, or through the customer and the main line. Choosing customer-only or customer plus contacts belongs to the contacts session.

## 9. Questions ruled by HV6 (the owner approved the spec without ruling them)

1. **Replies after a handoff to the specialist's line.** A homeowner text to the main line stays with dispatch and notifies the office as it does today. The specialist is not notified.
   - Cost if wrong: one more notification target in `handleHomeownerReply`, keyed on the visit's specialist-line meeting conversation.
2. **Moving the main line to another number.** Accepted: the old line's conversations leave dispatch's reach with it. It is rare and done by hand.
   - Cost if wrong: a one-off re-link script, or a rule that grants dispatch the former main line.
3. **Skips.** A manual skip skips the step for every recipient. Skipping one recipient is the contacts session's to decide.
   - Cost if wrong: none now, because a visit has one recipient until contacts exist.
