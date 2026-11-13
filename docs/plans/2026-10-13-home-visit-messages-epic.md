# Home visit page and visit messages: Epic Tracker

> **Status:** 🔨 **BUILDING.** Texts, replies and calendar invites are on prod, but inert: no UI sends anything and no homeowner has been invited. On local `main` (2026-10-15): HV5 built, and the HV6 foundation built with dev migrated and pushed. HV6 built (2026-10-15). Next: plan 3a's USER GATE, then HV7.
> **Run order once the owner pings** (stress test, 2026-10-14):
> 1. plan 3a Tasks 1–3;
> 2. HV6 foundation Task 1 → Task 2 → owner `db:push:dev` → Tasks 3–5;
> 3. plan 3a Tasks 4–12 (HV5 done);
> 4. HV6 foundation Task 6 → owner `--apply` on dev, twice → Task 7 → owner destructive `db:push:dev`;
> 5. HV6 gate plan Tasks 4–10 → owner gate;
> 6. plan 3a USER GATE → Tasks 13–17 (HV7);
> 7. HV8 plan.
>
> Prod follows the foundation plan's Task 7 release order, at launch (HV10).
> **Started:** 2026-09-29.
> **This file is the live index of the order.** Update it as each step lands, and cite its IDs (HV1…) in specs, plans and commits. It holds no design; the design lives in the specs below.
> **Baseline:** `origin/main` at `eff6ff23f`; local `main` adds `34d573511` (spec, research note and plan 3a).

**Goal in one line:** booked visits stick. The decision-makers are home, the homeowner expects the visit, and the sit rate goes up. The baseline is in the 2026-09-29 spec §1: 28 % cancelled or no-show.

Legend: `[ ]` open · `[~]` in progress · `[x]` done · ⏸ waiting on another step.

---

## 1. Sources of truth

| What | Where |
|---|---|
| Base design: messages, planner, templates, home visit page | `docs/superpowers/specs/2026-09-29-home-visit-page-and-visit-messages-design.md` (D1–D28, §12a build order) |
| Amendment: calendar invites, `rescheduled` outcome, visit notes | `docs/superpowers/specs/2026-10-12-calendar-invites-rescheduled-outcome-visit-notes-design.md` |
| Amendment: card meter, visit sheet, Conversations page (replaces the base spec's §7.5 page and drawer, its §8.3 part, and §12a steps 4–5) | `docs/superpowers/specs/2026-10-13-visit-messages-control-and-conversations-design.md` |
| Messaging UI components research | `docs/plans/2026-10-12-messaging-ui-components-research.md` |
| Studies for plan 3 (round 7 is the spec) | https://claude.ai/artifact/KGiVahYKFHCMAkPLwmn5zF |
| End-to-end smoke test (real services on dev, Twilio, Google and QStash faked, throwaway rows deleted) | `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/smoke-visit-flow.ts`. Re-run it after every visit-message change. |

## 2. Order

| ID | Step | Source of truth | Status |
|---|---|---|---|
| **HV1** | **Foundation.** Schema, the messages unit, the planner, templates, the validator, the `VisitMessages` gate. | plan `docs/superpowers/plans/2026-10-05-visit-messages-foundation.md` | [x] on prod. The plan file is still in the tree (see §5). |
| **HV2** | **Sending and replies.** The main line, the send core, MMS summary, status callbacks, the scheduled runs, reply handling (YES confirms, STOP opts out, anything else reaches a person). | plan `docs/superpowers/plans/2026-10-08-visit-messages-sending-and-replies.md` | [x] on prod. Owner gate partly passed: YES, free text, and reschedule-YES pass. Steps 3, 7 and 8 and all cron testing were deferred to HV10. |
| **HV3** | **Calendar invites, the `rescheduled` outcome, visit notes.** The homeowner joins the one office Google event when the welcome text goes, and Google's emails replace ours. | plan `docs/superpowers/plans/2026-10-12-calendar-invites-rescheduled-outcome-visit-notes.md` | [x] on prod. Owner gate passed 2026-10-12 (four checks on the phone). |
| **HV4** | **Plan 3 design.** `/ui-exploration` rounds 1–7, then the spec. | spec 2026-10-13 | [x] spec approved 2026-10-13, committed `34d573511` |
| **HV5** | **Plan 3a, Part A: UI with no new data.** Tailwind 4.3, the shadcn chat items, bubble tokens, the shared fixes (`useConfirm`, weekday formatters, VoIP editing core), the VoIP conversation and quick-message libraries, the visit-layer libraries and contract types, the meter, conversation messages, reply box, Manage sheet, per-visit editor and sequence rows. Layout: `modules/voip/{core,conversations,quick-messages}` and `modules/meetings/conversations` (owner grilling Q1–Q38, 2026-10-14). | plan `docs/superpowers/plans/2026-10-13-visit-messages-card-and-sheet.md` Tasks 1–12 (rewritten 2026-10-14) | [x] built `318d67938..7d4112e10` 2026-10-15 (Tasks 1–12, each review-clean; UI checked at 390 and 1440 px, light and dark). Interleaved with the HV6 foundation per the run order. |
| **HV6** | **Backend gate (spec §5).** The `visitMeter` list field, `meetingsRouter.messages`, `voipRouter.conversations`, `quickMessagesRouter`, the five schema changes, the dispatcher grant, overrides in the senders. The exact contracts are in plan 3a's USER GATE section. | foundation plan `docs/superpowers/plans/2026-10-14-voip-conversations-and-visit-links.md` (Tasks 1–7; spec `docs/superpowers/specs/2026-10-14-voip-conversations-and-visit-links-design.md`), then gate plan `docs/superpowers/plans/2026-10-13-visit-messages-backend-gate.md` (Tasks 1–3 built; Tasks 4–10 re-planned on the foundation) | [x] built on local main 2026-10-15, each task review-clean: gate Tasks 1–3 `84adb9f0b..1ecc0d07a`; foundation Tasks 1–7 `7c9f8098c..7b2a4d7cd` (dev migrated with `--apply` twice, none/none, and the destructive push applied); gate Tasks 4–9 `eec79fdeb..eed5b0a76` (interleaved with other sessions' commits). Smoke: 39 pass, 0 fail, 1 open (GAP 5). Owner rulings: one concept, the **meeting conversation** (no "visit link"); a main-line switch is accepted with its own refusal message; the meetings conversations service spreads no CRUD. Prod: the release order below. |
| **HV6a** | **Modal layers (a prerequisite of HV7).** `openModal` pushes onto a bounded stack (cap 8) rendered by the one `GlobalDialogs`; each modal reads its own layer; sign-in becomes a layer; `openCustomerProfile` opens the profile everywhere; View on a meeting inside the profile moves that profile. Why HV7 needs it: the profile hosts its own `MeetingActionsHost`, so a visit sheet opened inside a profile reaches **Edit phone** / **Edit email** against the profile already open, and with one slot that does nothing visible. The visit sheet is a layer too (HV7 Task 14 opens it through `openModal`), so the profile pushes over it and closing the profile returns to the sheet. HV7 Task 17's probe owes those checks. The profile `conversation` tab and **View conversation** stay in HV7. | built `b6c689489..86a90067f`, cap 8 in `b426e28fe` (its spec and plan are in git history) | [x] built `b6c689489..86a90067f` 2026-10-14; HV7 Task 14's probe still owes the sheet → profile checks |
| **HV7** | **Plan 3a, Part B: wiring.** Conversation hooks and `MeetingConversation`, the visit sheet as a modal layer, the card part on the schedule, pipeline and dashboard cards (dispatchers and super-admins only), **View conversation** and the profile's Conversation tab (on a phone, Close moves to the modal's top row beside the map view toggle, and the bar reads Overview · Conversation · New · Meetings · Projects), and the read-only Playwright probe. | plan 3a Tasks 13–17 | ⏸ owner go. USER GATE checked 2026-10-16: every contract route exists, tsc, lint and `verify-visit-meter` pass, and `forMeeting` returns data for an upcoming dev meeting as a dispatcher. HV6's review carries are in plan 3a Task 13: the quick-messages save waits for the fresh list (Step 1), and Steps 6–8 make a refused visit summary write nothing, refuse a second while the first is sending, and stop a YES from before the last move matching. |
| **HV8** | **Plan 3b: the Conversations page.** All main-line texts: Upcoming visits, Newest and Archived tabs; the details sheet; the line switcher for super-admins; Conversations replaces Meetings in the dock. HV6 ships the conversation unit, `voipRouter.conversations.{get, list({ customerId }), send, update}` and `conversationFlags`. HV8 adds the list's filters (tabs, archived, line; `customerId` optional), the Upcoming visits tab from eligible meetings, linking an unknown number, and relinking a visit by hand after the main line moves. | spec 2026-10-13 §3.3, §4.5; plan to write | [ ] plan to write. Its data is in HV6. |
| **HV9** | **Plan 4: the home visit page.** `/ui-exploration` first, then the page. It turns on `visitPageLive` and writes `visit_page_opens`. The parked invite switch ships with it. | base spec §8, §12a step 6 | [ ] not started |
| **HV10** | **Launch.** `db:push:prod` for every schema step, Vercel env, 10DLC campaign wording, the deferred HV2 checks and cron testing, the owner's hands-on test (spec 2026-10-13 §7). | base spec §11, §12 | [ ] |

Until HV9 ships, the visit link in the welcome text 404s on prod. That is why nothing invites a real homeowner yet.

**Schema transition: done on dev (2026-10-15).** The old columns (`meeting_messages.meeting_id`, `channel`, `email_provider_id`, `note`; `voip_messages.voip_did_id`, `remote_e164`, `customer_id`) are gone from the schema and from dev. One schema: a meeting uses conversations, a conversation holds the texts. Prod still has the old shape until the release order runs.

**Release order (prod), HV6 foundation (owner, 2026-10-14).** Phase A's schema exists only in the commits between foundation Task 2 and Task 7, so its push runs from a worktree at Task 6's last commit, `26ed08fe9`. Every step is the owner's.
1. **Phase A push, from a worktree:**
   ```bash
   git worktree add ../tri-pros-phase-a 26ed08fe9
   cp .env.local ../tri-pros-phase-a/
   (cd ../tri-pros-phase-a && pnpm install && pnpm db:push:prod)
   git worktree remove ../tri-pros-phase-a
   ```
   The tree is shared, so the push may carry other sessions' schema changes. Compare drizzle's statement list with foundation Task 2's gate list before approving, and abort on anything else.
2. **Steps 3–5 run in one overnight window,** after 9 PM and before 8:30 AM Pacific. No automatic run can send then: runs are at 6 PM and 8:30 AM, and retries stop at 9 PM. Rows the old code claims before the deploy are attached by step 5 before the new code's first run, so no reminder goes out twice. Do not pause the kinds instead: a pause records a permanent `paused` skip for every visit it covers.
3. **Migrate, from `main`:** `DRIZZLE_TARGET=prod pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/migrate-voip-conversations.ts`, then the same with `--apply`. Any refusal line stops it before a write. The parity line must be clean.
4. **Deploy `main`.** Prod's code now writes only the new columns; the old ones are still there, nullable.
5. **Migrate again with `--apply`**, to catch texts and visit messages the old code wrote between steps 3 and 4. It must end `none`/`none`.
6. **Phase B push, from `main`:** `pnpm db:push:prod`. Approve exactly:
   - `voip_messages`: `SET NOT NULL` on `conversation_id`; `DROP CONSTRAINT` `voip_messages_customer_id_customers_id_fk` and `voip_messages_voip_did_id_voip_dids_id_fk`; `DROP INDEX` `voip_messages_customer_idx`, `voip_messages_thread_idx`, `voip_messages_remote_idx`; `DROP COLUMN` `customer_id`, `voip_did_id`, `remote_e164`;
   - `meeting_messages`: `SET NOT NULL` on `meeting_conversation_id`; `DROP CONSTRAINT` `meeting_messages_meeting_id_meetings_id_fk`; `DROP INDEX` `meeting_messages_automatic_uniq`, `meeting_messages_meeting_idx`; `CREATE INDEX` `meeting_messages_meeting_conversation_idx`; `DROP COLUMN` `meeting_id`, `channel`, `email_provider_id`, `note`; `CREATE UNIQUE INDEX` `meeting_messages_summary_in_flight_uniq` on (`meeting_conversation_id`, `for_scheduled_for`) where `kind = 'visit_summary' AND status = 'pending'` (e72372151);
   - two no-op recreations drizzle repeats on every push: the `meeting_conversation_id` foreign key dropped and re-added unchanged (its generated name is 68 characters and Postgres keeps 63), and `customers_name_trgm_idx` dropped and recreated unchanged (drizzle cannot read back `gin_trgm_ops`).

   No truncate: one means rows were left unmigrated, so abort and re-run step 5.
7. **Delete `scripts/migrate-voip-conversations.ts`** in its own commit.

No deploy that carries `4d36ce358` (HV6 gate Task 3, which writes `voip_conversations`) or anything after it may reach prod before step 1. A hotfix cut from `main` counts; cut one from `origin/main` with `pnpm hotfix`. `origin/main` also carries reverts of eight HV6 commits from the 2026-10-15 release (`3802c14a1..6716122e7`); the HV10 release must revert those reverts.

## 3. Open owner items

| Item | Since | Blocks |
|---|---|---|
| A second YES meant for another texted visit lands on the visit just confirmed (our own thank-you text counts as its latest text), answers "already confirmed" and is forwarded to dispatch. Keep as ruled, or rank only texts that ask for a YES | 2026-10-16 | nothing |
| The welcome text stores the homeowner's calendar invite before it texts, so Google emails the homeowner even when the text fails or texting is off. Decide before the first prod main line | 2026-10-16 | HV10 |
| Nothing writes `visit_message_pauses` yet (only a reader). Plan 3 builds no pause control: team-wide pauses and template editing are out of scope (spec 2026-10-13 §11, likely in a Manage sheet). HV7 only shows a pause as "paused for the team". Decide where pauses are edited | 2026-10-16 | nothing (a follow-up) |
| Stale-edit note on the day-before reminder: show it only after the homeowner confirms (an edit to the "reply YES" wording can no longer go out), or also for a saved confirmed-wording edit while unconfirmed (it does go out on confirm), as built | 2026-10-15 | nothing (HV7 copy) |
| Approve the default quick-message wording (spec 2026-10-13 §3.3) | 2026-10-13 | nothing (changeable live in Manage) |
| Unmatched-YES automatic reply (smoke-test GAP 5) | 2026-10-12 | nothing; a follow-up |
| HV2 deferred checks: gate steps 3, 7 and 8, and cron testing | 2026-10-09 | HV10 |
| vCard bubble photo still blank on iOS (cosmetic; attempt 2 `e79c16af` unconfirmed) | 2026-10-09 | nothing |
| Glossary entries "meeting welcome text", "coordinator" and "specialist": `CONTEXT.md` is held by another session | 2026-10-09 | nothing |

## 4. Rulings this epic follows (summary; the specs hold the detail)

- **Not a screen.** The visit controls are parts of the `MeetingOverviewCard` compound (owner, 2026-10-09). The base spec's Visit messages page and drawer are dropped.
- **Three homeowner signals:** Texted, Opened page, Confirmed. The owner turned down six more. The schedule shows strips only.
- **The calendar invite reports facts only.** Nothing waits on the homeowner's RSVP.
- **Access is per phone line (DID)** (owner, 2026-10-13):
  - super-admins see every line, with a switcher;
  - dispatchers see the main dispatch line, and nobody owns a customer;
  - agents get their own line and digital assistant with the post-meeting conversations, later.
- **Mobile dock:** Conversations replaces Meetings for now. The nav items get rethought later.
- **Quick messages** are team-wide and edited only in a Manage sheet. No next-step bar and no command palette.
- **Polling** (5 s / 15 s), not push. ADR-0006 keeps realtime in the meeting flow.
- **Reliability:** an outbox-style design (the route persists, a worker processes from the DB) comes later (owner, 2026-10-09). Build the working system first.

## 5. Follow-ups (not scheduled)

- **Post-meeting conversations:** each agent's own line with a digital assistant (automated texts, alerts to the agent); agents + super-admins.
- **A homeowner-replies chatbot** for pre-confirmation → confirmed → sat (owner, 2026-10-12).
- **A unified customer timeline:** calls, texts, meetings, proposals.
- **More homeowner signals**, beyond the three kept.
- **Product follow-ups:**
  - MMS images in the thread;
  - per-user read state;
  - push instead of polling;
  - a sidebar unread count;
  - global editing of the team visit-message templates and pauses.
- **Mobile nav rethink** (owner, 2026-10-13).
- **A new phone navigation for the customer profile modal** (owner, 2026-10-14; its own session). HV7 Task 16 is the stopgap: Close moves to the top, and the bar reads Overview · Conversation · New · Meetings · Projects with 12 px medium, tight-tracked labels so "Conversation" fits down to 375 px. It is still cut off at 360 px and below.
- **Tree cleanup:** the HV1–HV3 plan files are shipped and can be deleted once HV2's deferred checks are run (repo rule: a plan goes when it ships).

## 6. Resume notes

- The SDD ledger for HV5 and HV7 will live at `.superpowers/sdd/2026-10-13-visit-messages-card-and-sheet/progress.md`. Read it first on resume.
- Plan 3a's verify scripts: `scripts/verify-conversation-text.ts` and `scripts/verify-visit-meter.ts`, run with `pnpm tsx --import ./scripts/lib/stub-server-only.mjs <script>`.
- Plan 3a's probe never writes: `node scripts/verify-visit-messages-ui.mjs`.
