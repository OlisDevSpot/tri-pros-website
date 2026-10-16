# Visit messages: card meter, visit sheet and conversation components (plan 3a) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** For a dispatcher, every eligible meeting card shows how confirmed its visit is (three strips), and one click opens a visit sheet with the text sequence and the homeowner conversation. "View conversation" opens any customer's conversation in their profile. All of it is built from shared VoIP and meeting-conversation primitives that plan 3b and the agent assistant line reuse.

**Architecture:** Three layers, each a module unit:
- **VoIP primitives** (`src/shared/modules/voip/{core,conversations,quick-messages}`) know nothing about visits: the thread, reply box, quick messages, SMS-editing helpers.
- **Meeting conversation primitives** (`src/shared/modules/meetings/conversations`) compose them with the visit layer: meter, visit sheet, sequence rows, per-visit editor, `MeetingConversation`, and the contract types the backend returns.
- **Features** (schedule, pipeline, dashboard) and entities (meeting actions, the customer profile) place those primitives.

Part A builds everything that needs no new data, with pure libraries under `scripts/verify-*.ts` tests. Part B wires reads, writes, the hosted sheet, the card part, the "View conversation" action and the profile tab, then a read-only Playwright probe checks them.

**Tech Stack:** Next.js 15, React 19, tRPC + TanStack Query (`useTRPC` from `@/trpc/helpers`), Tailwind 4.3, shadcn new-york primitives, the shadcn chat items (`message`, `bubble`, `marker`, `message-scroller`, on `@shadcn/react@0.3.1`), Radix (via `radix-ui`), CASL (`useAbility`), Playwright.

**Spec and rulings:**
- Spec: `docs/superpowers/specs/2026-10-13-visit-messages-control-and-conversations-design.md` (APPROVED 2026-10-13). Its §5 storage, §10.6 code placement, the ⋯ "Visit messages" action and the "hosted by `MeetingActionsHost`" wording are superseded by the rulings below.
- Schema and contract: `docs/superpowers/specs/2026-10-14-voip-conversations-and-visit-links-design.md` (APPROVED 2026-10-14) and the section "Contract this plan returns (for plan 3a's rewrite)" at the end of `docs/superpowers/plans/2026-10-13-visit-messages-backend-gate.md`. That section is the source of every read and write shape Part B uses.
- Research note: `docs/plans/2026-10-12-messaging-ui-components-research.md`. Studies: https://claude.ai/artifact/KGiVahYKFHCMAkPLwmn5zF (round 7).

**Plan 3b** (the Conversations page) is a separate plan. It reuses `ConversationThread`, `ConversationComposer`, `QuickMessagesManageSheet`, `MeetingConversation`, the hooks and the visit quick-message context built here.

## Prerequisites (each is a stop condition)

| Before | What must have landed | How to check |
|---|---|---|
| Task 4 onward | HV6's foundation plan `docs/superpowers/plans/2026-10-14-voip-conversations-and-visit-links.md` Tasks 1–5: the `meetings/messages` → `meetings/conversations` rename, `visitStepReasons` and `VisitStepReasonCode`, `src/shared/modules/voip/messages/constants/twilio-failure.ts` (the client-safe `TwilioFailureCode`), and `VisitMessageFact` without `channel` | `ls src/shared/modules/meetings/conversations/constants/kinds.ts src/shared/modules/voip/messages/constants/twilio-failure.ts` and `grep -n "visitStepReasons\|VisitStepReasonCode" src/shared/modules/meetings/conversations/constants/kinds.ts src/shared/modules/meetings/conversations/types.ts` |
| Part B (Task 13 onward) | HV6's backend-gate plan (`2026-10-13-visit-messages-backend-gate.md`): every route in its contract section exists on dev and `pnpm tsc` passes | the USER GATE below |
| Task 14 onward | HV6a, modal layers (`docs/superpowers/plans/2026-10-14-modal-layers.md`): `openModal(descriptor)` pushes a layer, `useModalLayer()` gives a modal its `{ isOpen, close }`, and `openCustomerProfile(props)` lives at `src/shared/modules/customers/core/lib/open-customer-profile.ts` | `ls src/shared/hooks/use-modal-layer.ts src/shared/modules/customers/core/lib/open-customer-profile.ts` |

Tasks 1–3 have no prerequisite. If a prerequisite is missing, stop and report; do not build a stand-in.

## Global Constraints

- **Tooling:** pnpm only. NEVER `pnpm build`. Verification is `pnpm tsc`, `pnpm lint`, `pnpm theme:check`, the `scripts/verify-*.ts` scripts (run with `pnpm tsx --import ./scripts/lib/stub-server-only.mjs <script>`), and the Playwright probe.
- **Git, the shared tree:** work on local `main`, a dirty workbench other sessions also use.
  - Never `git stash`, `git checkout -- .`, `git restore`, `git reset`, `git add -A`, `git add .` or `git add -u`.
  - Commit only by explicit path, in one Bash call (timeout ≥ 400000; the pre-commit hook takes about 110 s): `git add <paths> && git commit -m "<msg>" -- <paths>`. Use `git mv` / `git rm` for moves and deletes and list both paths after `--`.
  - End each message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  - One commit per task (owner, 2026-10-13).
- **Data:** no DB writes for testing (dev included), no seeding, no `db:push`. Verification never sends a text: the probe intercepts every write and aborts it.
- **Off-limits files** (HV6's, or another session's). Read them; never edit them. A task that seems to need one stops and reports.
  - `src/trpc/**`, every `dal/` folder, `src/shared/db/schema/**`, `src/shared/domains/permissions/**`;
  - every `service.ts` and `*.service.ts`, every `server-spec.ts`;
  - in `src/shared/modules/meetings/conversations/`: `lib/plan-visit-messages.ts`, `lib/run-automatic-kind.ts`, `lib/deliver-visit-text.ts`, `lib/resolve-visit-recipients.ts`, `constants/kinds.ts`, `constants/templates.ts`, `meeting-conversation-server-spec.ts`, `dal/server/meeting-conversations.ts` (meeting conversations; there is no CRUD for them), `eligibleVisitWhere` in `dal/server/queries.ts`, and the types HV6 owns in `types.ts` (`VisitMessageFact`, `VisitMessageStep`, `VisitStepReasonCode`, `VisitMessageVars` and everything above them in the file). Task 6 only appends below them and deletes `ConfirmationTrack`.
  - `src/shared/modules/voip/messages/constants/twilio-failure.ts` (HV6's client-safe `TwilioFailureCode` and `TWILIO_OPTED_OUT`) and `src/shared/modules/voip/messages/lib/twilio-failure.ts` (HV6's server-only `twilioFailureCode(error)`, which imports the Twilio client). This plan imports the first and never imports the second from anything a client component reaches.
  - `CONTEXT.md`, `docs/ubiquitous-language.md`, `docs/plans/2026-10-01-sales-lifecycle-rules-map.md` (another session has edits in flight).
- **Layering (owner, 2026-10-14):**
  - VoIP code (`src/shared/modules/voip/**`, `src/shared/services/voip/**`) never imports `src/shared/modules/meetings/**`. Visit knowledge reaches VoIP components only through props: tokens, values, labels, notes, slots.
  - Modules and entities never import `src/features/**`.
  - Meeting conversation primitives live in `src/shared/modules/meetings/conversations/{components,constants,hooks,lib,types.ts}`. Nothing in this plan goes under `src/features/home-visit/` (HV9's feature).
- **Coding conventions:**
  - One React component per file. The `MeetingOverviewCard` compound's parts stay in `overview-card.tsx`, the existing exception.
  - No file-level constants in component files; they go in `constants/`.
  - Named exports; a props `interface` per component; `cn` from `@/shared/lib/utils`; app paths only via `ROOTS`.
  - Unions with more than one consumer are `as const` arrays with the type derived from them.
  - Comments say why, never what: no banners, and no citing this plan or the spec in code.
- **Company facts** come only from `src/shared/constants/company/`, through the existing templates. This plan adds none.
- **Design system (spec §4.6):** both schemes, tokens only, no literal colours in class names. Status colour only through `toneClasses(tone)` from `@/shared/constants/status-tones`. Elevation by element:

  | Element | Classes |
  |---|---|
  | Page surface or sheet | `bg-card border rounded-xl shadow-xs` |
  | Panel inside a panel (reply area, step rows, Manage rows, editors) | another `bg-card` + `border`, which climbs a rung by itself |
  | Buttons and chips | `variant="outline"` (`bg-control` + `border-control-border`) |
  | Fields | the `Input` / `Textarea` / `InputGroup` primitives (they sink) |
  | Menus | `Popover` / `Command` (top rung) |
  | Tabs | the `Tabs` primitive |
  | Their bubble | `bg-muted` + `border` |
  | Our bubble | `bg-bubble-ours` |

- **Motion:** only the sheet primitive's own open and close and the Popover's pop, none under `prefers-reduced-motion`. No fades.
- **Breakpoint:** `lg` is the one switch, through `ResponsiveSheet` / `useIsBelowLg`.
- **Research note rules:** the shadcn chat items are the messaging primitives; no Vercel AI Elements; no `tinted` bubble variant (Safari 18+ only).
- **Freshness:** poll the open sheet and the open conversation every 5 s (TanStack pauses in a hidden tab). Lists refetch on window focus (the TanStack default).
- **Who sees what (owner, 2026-10-14):**
  - The meter and the visit sheet are for holders of `read VisitMessages` (dispatcher, super-admin). Agents never see them.
  - A conversation is readable only through the line rules: dispatchers the main line, an agent their own line. Whoever can read a conversation can reply in it.
- **Verification recipe (UI tasks):**
  1. Run `ss -ltnp | grep -E ':(3000|3001)'` first. If a dev server is running, use it; never kill another session's server.
  2. The port comes from `.env.local` `PORT` (default 3000).
  3. Before judging CSS on a long-running server, stop *your own* server, `rm -rf .next`, and restart it.
  4. Playwright auth: `GET /api/dev/playwright-session?secret=$DEV_LOGIN_SECRET&redirect=<path>`.
  5. Viewports: 1440×900, 1024×768, 820×1180 and 390×844, light and dark.
  6. Screenshots go to `.playwright-mcp/`.

## Plan rulings

Owner rulings from the 2026-10-14 grilling (Q1–Q38), as they land in code, plus the calls this plan makes. The owner sees them here before execution.

1. **Where code lives.**
   - `src/shared/modules/voip/core/`: SMS-editing helpers any VoIP editor uses (cursor insert, field chips, editor copy). The campaigns cadence editor moves onto them.
   - `src/shared/modules/voip/conversations/`: the conversation types, thread, message, reply box, drafts, conversation hooks.
   - `src/shared/modules/voip/quick-messages/`: quick-message types, defaults, generic helpers, chips, slash menu, Manage sheet, hook. HV6 adds the `app_settings` schema and service there.
   - `src/shared/modules/meetings/conversations/`: the contract types, `deriveVisitMeter`, the meter, the visit sheet, sequence rows, the per-visit editor, the visit quick-message context, `MeetingConversation`, `CustomerConversations`.
2. **No voip → meetings imports.** The reply box takes a generic `QuickMessageContext<TVars>`. The visit side builds it with `visitQuickContext`. The thread takes a `renderNote(item)` and an `after` slot; the visit side fills them with the YES-match note and "Coming up". Texts nobody typed carry a `system` label the server already resolved.
3. **Per-visit edits are frozen and keyed by template key** (Q12, Q19). The editor resolves `{{#…}}` sections for this visit before editing, so the saved text has none. A reminder edit belongs to the wording it was written for. When the wording has flipped, the row says so (`staleOverrideFor`) and offers **Discard edit**. **Reset to default** is the manual refresh.
4. **The visit sheet is a modal layer** (Q14; HV6a's bounded stack). `openVisitSheet` pushes it through `openModal`. **Edit phone**, **Edit email** and **Open meeting** push the customer profile on top through `openCustomerProfile`, and closing the profile returns to the sheet. No host, no slot of its own.
5. **No ⋯ "Visit messages" action** (Q15, Q24). The sheet opens from the meter on a card. The common meeting action is **View conversation**: it opens the customer profile on a new `conversation` tab, scoped to the meeting. It shows for anyone who can read `VoipConversation` (a type-level check), and hides on a meeting with no customer. Inside a profile, it switches that profile's tab instead of stacking a second profile, through the profile host's `onViewConversation` override (the same seam HV6a used for View).
6. **The profile's Conversation tab** lists the conversations the viewer's lines reach (`voipRouter.conversations.list({ customerId })`). A dispatcher opening it with a highlighted meeting reads `forMeeting` instead, which adds the visit layer. A line switcher shows only when there is more than one. The empty copy is "No conversation with {first name} on your line yet."
7. **On a phone, Close moves to the top of the profile and Conversation takes its cell** (owner, 2026-10-14). The base modal's glass close button, which is already sized to match the map view toggle, shows again below `md`, with the toggle beside it in the same header row. The bar reads Overview · Conversation · New · Meetings · Projects, and a viewer without `read VoipConversation` or `read Project` loses that cell. The owner calls this order "for now, still not ideal". If the label does not fit at 390 px, the executor stops and asks; no new short name is invented. To fit, the bar's labels drop from semibold to medium with `tracking-tight`, staying at 12 px (owner, 2026-10-14; DESIGN.md's 12 px floor holds). Measured on the dev server, "Conversation" goes from 75 px to 68.4 px, and a cell is 74 px at 390 and 71 px at 375. It still truncates at 360 px and below. The owner accepts that, because a new phone navigation for the profile is deferred to its own session (tracker §5).
8. **Quick messages save as one list** (Q6). Each Manage action (add, edit, delete, move) saves the whole list at once, with `baseUpdatedAt`. A stale save or a taken command comes back as `PRECONDITION_FAILED`, and the toast shows the server's message. The array order is the saved order.
9. **The meter replaces the confirmation track** (Q8). `deriveConfirmationTrack` and `ConfirmationTrack` are deleted; their glossary entry is replaced by **Visit signals** once `CONTEXT.md` is free (tracker follow-up).
10. **No `--bubble-theirs` token.** The ladder resolves `var()` where a token is declared: a `--bubble-theirs: var(--muted)` on `:root` would freeze at rung 1. Their bubble uses `bg-muted` + `border`; only `--bubble-ours` / `--bubble-ours-foreground` are added.
11. **The four chat items are written from the registry JSON, not through the CLI.** The CLI would add an npm package literally named `cn` and offer to overwrite our `button.tsx`.
12. **Only `scroll-fade-b` is copied** into `globals.css`, the one `scroll-fade` utility the items use.
13. **Tailwind 4.3 ships `scrollbar-gutter-stable`, `scrollbar-gutter-both` and `scrollbar-none`.** Our two gutter utilities are identical and are deleted; our `scrollbar-none` stays for its `::-webkit-scrollbar` rule (Safari before 18.2).
14. **`ResponsiveSheet` gains only `bodyClassName`.** Radix Tabs must wrap the tab list and the panels, so the visit sheet lays out its own header row, tabs and reply box inside the body.
15. **Shared fixes** (Q10):
    - `useConfirm` resolves `false` when dismissed and takes `confirmLabel` / `confirmVariant`;
    - `formatBusinessWeekday` / `formatBusinessWeekdayTime` join `business-time.ts`;
    - the Twilio code parsing and its plain-words copy join HV6's `twilio-failure.ts`.
16. **An unmatched YES reads "Didn't confirm this visit time"**, true also for a YES that confirmed an earlier time of a rescheduled visit.
17. **"Coordinator" stays** the word homeowners see (`[Coordinator name]`). A glossary entry is a tracker follow-up.

## Review Focus

- **A homeowner reply arriving while the visit sheet is open must not flip the tab.** The reader stays where they are. Pinned by Task 17's poll-intercept check.
- **A fast double Enter in the reply box must send once.** Pinned by Task 17's send-intercept check (the request is aborted, nothing is sent).
- **Clicking the strips on a card opens the visit sheet only**, never the card's own View (the customer profile). Pinned by Task 17's single-dialog check.
- **Edit phone in the sheet opens the profile on top, and closing it returns to the sheet.** Pinned by Task 17's layer check.
- **A long unbroken visit link in a bubble must wrap at 390 px**, with no sideways scroll in the conversation. Pinned by Task 17's overflow check.
- **A mistyped `[Field]` label must warn**, never vanish silently into the text. Pinned by Task 4's and Task 6's unit tests.

---

# Part A: no new data

### Task 1: Shared prerequisites (Tailwind 4.3, `@shadcn/react`, button sizes, chat primitives)

**Files:**
- Modify: `package.json`, `pnpm-lock.yaml`
- Modify: `src/app/(frontend)/globals.css` (around line 1158, the scrollbar utilities)
- Modify: `src/shared/components/ui/button.tsx:27-34` (sizes)
- Create: `src/shared/components/ui/message.tsx`, `bubble.tsx`, `marker.tsx`, `message-scroller.tsx`

**Interfaces:**
- Produces:
  - Button sizes `icon-sm` (`size-8`) and `icon-xs` (`size-6`).
  - From `@/shared/components/ui/message`: `MessageGroup`, `Message` (`align?: 'start' | 'end'`), `MessageAvatar`, `MessageContent`, `MessageHeader`, `MessageFooter`.
  - From `bubble`: `BubbleGroup`, `Bubble` (`variant`, `align`), `BubbleContent` (`asChild`), `BubbleReactions`.
  - From `marker`: `Marker` (`variant?: 'default' | 'separator' | 'border'`), `MarkerIcon`, `MarkerContent`, `markerVariants`.
  - From `message-scroller`: `MessageScrollerProvider` (`autoScroll`, `defaultScrollPosition`), `MessageScroller`, `MessageScrollerViewport` (`preserveScrollOnPrepend`), `MessageScrollerContent` (default `role="log"`), `MessageScrollerItem` (`messageId`), `MessageScrollerButton`, `useMessageScroller`.

- [ ] **Step 1: Update Tailwind inside its `^4` range and confirm the version**

```bash
pnpm update tailwindcss @tailwindcss/postcss
pnpm ls tailwindcss @tailwindcss/postcss
```
Expected: both at `4.3.x` (4.1.18 is installed today; 4.3.3 is current). `package.json` keeps `"^4"`, and only the lockfile moves.

- [ ] **Step 2: Add `@shadcn/react`**

```bash
pnpm add @shadcn/react@0.3.1
```
Expected: `"@shadcn/react": "0.3.1"` (or `^0.3.1`) in `dependencies`.

- [ ] **Step 3: Delete our two gutter utilities, which Tailwind 4.3 now ships with identical CSS**

In `src/app/(frontend)/globals.css`, delete this whole block (the comment and both utilities):

```css
/* Inner scroll containers: the html-level gutter rule never reaches them, and a
   classic scrollbar appearing narrows the content by ~10px. `stable` reserves the
   gutter on overflow auto/hidden/scroll alike, so pair it only with the element that
   scrolls. `both` keeps centered content centered. */
@utility scrollbar-gutter-stable {
  scrollbar-gutter: stable;
}
@utility scrollbar-gutter-both {
  scrollbar-gutter: stable both-edges;
}
```

Keep `@utility scrollbar-none` and its comment, and add one line to that comment so it reads:

```css
/* Data scrollers (tables, boards, the schedule) scroll by touch, trackpad or wheel with no bar: a
   classic desktop bar takes layout room the overlay bars on phones never do. Tailwind's own
   scrollbar-none merges with this; the WebKit rule is for Safari before 18.2. */
```

- [ ] **Step 4: Add the `scroll-fade-b` utility (copied verbatim from `shadcn@4.21.4` `dist/tailwind.css`)**

Append to `src/app/(frontend)/globals.css`, directly after the `@utility scrollbar-none { … }` block:

```css
/* The message scroller fades its last line under the reply box; copied from shadcn's tailwind.css,
   which this app does not import. */
@property --scroll-fade-b {
  syntax: "<length-percentage>";
  inherits: false;
  initial-value: 0px;
}
@property --scroll-fade-mask {
  syntax: "*";
  inherits: false;
}
@theme inline {
  @keyframes scroll-fade-reveal-b {
    from {
      --scroll-fade-b: var(--_scroll-fade-size-b, var(--scroll-fade-size, min(12%, calc(var(--spacing) * 10))));
    }
    to {
      --scroll-fade-b: 0px;
    }
  }
}
@utility scroll-fade-b {
  --_scroll-fade-size-b: var(
    --scroll-fade-b-size,
    var(--scroll-fade-size, min(12%, calc(var(--spacing) * 10)))
  );
  --scroll-fade-mask: linear-gradient(
    to bottom,
    #000 0,
    #000 calc(100% - var(--scroll-fade-b, 0px)),
    transparent 100%
  );
  -webkit-mask-image: var(--scroll-fade-mask);
  mask-image: var(--scroll-fade-mask);
  -webkit-mask-composite: source-in;
  mask-composite: intersect;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;

  @supports (animation-timeline: scroll()) {
    animation: scroll-fade-reveal-b 1ms ease-in-out;
    animation-timeline: scroll(self y);
    animation-range: calc(
        100% - var(--scroll-fade-reveal, calc(var(--spacing) * 24))
      )
      100%;
    animation-fill-mode: both;
  }

  @supports not (animation-timeline: scroll()) {
    --scroll-fade-b: var(--_scroll-fade-size-b);
  }
}
```

- [ ] **Step 5: Add the two icon button sizes**

In `src/shared/components/ui/button.tsx`, replace the `icon:` size line:

```ts
        icon: 'size-9 [--press-scale:0.9]',
```
with:
```ts
        'icon': 'size-9 [--press-scale:0.9]',
        'icon-sm': 'size-8 [--press-scale:0.9]',
        'icon-xs': 'size-6 rounded-sm [--press-scale:0.9] [&_svg:not([class*="size-"])]:size-3.5',
```
Quote the existing keys only if lint asks for consistent quoting (`pnpm eslint --fix` decides).

- [ ] **Step 6: Write the four chat items from the registry, with our imports**

```bash
for item in message bubble marker message-scroller; do
  curl -fsSL "https://ui.shadcn.com/r/styles/new-york-v4/$item.json" \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>process.stdout.write(JSON.parse(s).files[0].content))' \
  | sed -e 's#from "cn"#from "@/shared/lib/utils"#' \
        -e 's#"@/registry/new-york-v4/ui/button"#"@/shared/components/ui/button"#' \
  > "src/shared/components/ui/$item.tsx"
done
pnpm eslint --fix src/shared/components/ui/message.tsx src/shared/components/ui/bubble.tsx src/shared/components/ui/marker.tsx src/shared/components/ui/message-scroller.tsx
```

- [ ] **Step 7: Check the written files match what this plan expects**

```bash
grep -n "from 'cn'\|registry" src/shared/components/ui/{message,bubble,marker,message-scroller}.tsx
grep -n "^export" src/shared/components/ui/{message,bubble,marker,message-scroller}.tsx
grep -n "scroll-fade-b\|scrollbar-thin\|inset-s-1/2\|icon-sm" src/shared/components/ui/message-scroller.tsx
```
Expected:
- The first grep prints nothing.
- The exports match the Interfaces list above. If the registry has changed and an export is missing or renamed, STOP and report.
- The third grep finds all four classes.

- [ ] **Step 8: Static checks**

Run: `pnpm tsc && pnpm lint && pnpm theme:check`
Expected: all pass. `grep -rn "scrollbar-gutter-stable" src --include=*.tsx | head -3` still lists users; they now get Tailwind's built-in.

- [ ] **Step 9: Visual check that the gutter and scrollbar utilities still apply**

With the dev server, open `/dashboard/schedule` and any page with a `ResponsiveSheet` (a meeting's ⋯ → Notes). In DevTools, check that the sheet body element's computed `scrollbar-gutter` is `stable`.

- [ ] **Step 10: Commit**

```bash
git add package.json pnpm-lock.yaml "src/app/(frontend)/globals.css" src/shared/components/ui/button.tsx src/shared/components/ui/message.tsx src/shared/components/ui/bubble.tsx src/shared/components/ui/marker.tsx src/shared/components/ui/message-scroller.tsx && git commit -m "feat(ui): shadcn chat primitives on Tailwind 4.3, icon-sm/icon-xs button sizes

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- package.json pnpm-lock.yaml "src/app/(frontend)/globals.css" src/shared/components/ui/button.tsx src/shared/components/ui/message.tsx src/shared/components/ui/bubble.tsx src/shared/components/ui/marker.tsx src/shared/components/ui/message-scroller.tsx
```

---

### Task 2: Bubble tokens and our bubble variants

**Files:**
- Modify: `src/app/(frontend)/globals.css` (light block after line 118, dark block after line 455, `@theme inline` after line 789)
- Modify: `scripts/check-theme-contrast.ts` (the `pairs` array)
- Modify: `src/shared/components/ui/bubble.tsx` (`bubbleVariants`)

**Interfaces:**
- Consumes: `bubble.tsx` from Task 1.
- Produces:
  - `Bubble` variants `ours`, `theirs` and `scheduled`, plus the shipped `destructive`.
  - The utilities `bg-bubble-ours` and `text-bubble-ours-foreground`.

- [ ] **Step 1: Add the failing contrast pair**

In `scripts/check-theme-contrast.ts`, directly after the line `{ label: 'button label on primary', fg: '--primary-foreground', bg: '--primary', min: 4.5 },` add:

```ts
  // Our texts in a conversation are white on a solid green, iOS style; a lighter green drops the ink under 4.5:1.
  { label: 'text on our message bubble', fg: '--bubble-ours-foreground', bg: '--bubble-ours', min: 4.5 },
```

- [ ] **Step 2: Run it to see it fail**

Run: `pnpm theme:check`
Expected: FAIL with `--bubble-ours-foreground is not declared` (the script throws on an undeclared token).

- [ ] **Step 3: Add the tokens**

In `src/app/(frontend)/globals.css`, after the light block's `  --status-danger-dot: oklch(0.61 0.2 27);` add:

```css
  /* Our side of a conversation. Solid, so white ink holds 4.5:1 on any rung. */
  --bubble-ours: oklch(0.52 0.13 152);
  --bubble-ours-foreground: oklch(1 0 0);
```

After the dark block's `  --status-danger-dot: oklch(0.7 0.17 27);` add:

```css
  --bubble-ours: oklch(0.5 0.12 152);
  --bubble-ours-foreground: oklch(1 0 0);
```

In `@theme inline`, after `  --color-status-danger-dot: var(--status-danger-dot);` add:

```css
  --color-bubble-ours: var(--bubble-ours);
  --color-bubble-ours-foreground: var(--bubble-ours-foreground);
```

- [ ] **Step 4: Run the check**

Run: `pnpm theme:check`
Expected: `all N checks pass`. If the new pair fails in a scheme, lower that scheme's `--bubble-ours` lightness by 0.02 and run again until it passes.

- [ ] **Step 5: Add the variants**

In `src/shared/components/ui/bubble.tsx`, inside `bubbleVariants` → `variants.variant`, add after `destructive: …,`:

```ts
        // Ours and theirs, iOS style: a solid green under white ink, and one rung above the conversation
        // surface with its edge. `scheduled` is a text that has not gone out yet.
        ours: '*:data-[slot=bubble-content]:bg-bubble-ours *:data-[slot=bubble-content]:text-bubble-ours-foreground',
        theirs: '*:data-[slot=bubble-content]:border-border *:data-[slot=bubble-content]:bg-muted *:data-[slot=bubble-content]:text-foreground',
        scheduled: '*:data-[slot=bubble-content]:border-dashed *:data-[slot=bubble-content]:border-border-strong *:data-[slot=bubble-content]:bg-transparent *:data-[slot=bubble-content]:text-muted-foreground',
```

- [ ] **Step 6: Static checks**

Run: `pnpm tsc && pnpm lint && pnpm theme:check`
Expected: all pass.

- [ ] **Step 7: Commit**

```bash
git add "src/app/(frontend)/globals.css" scripts/check-theme-contrast.ts src/shared/components/ui/bubble.tsx && git commit -m "feat(ui): bubble-ours token and ours/theirs/scheduled bubble variants

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- "src/app/(frontend)/globals.css" scripts/check-theme-contrast.ts src/shared/components/ui/bubble.tsx
```

---

### Task 3: Shared fixes: `useConfirm` and the weekday formatters

**Files:**
- Modify: `src/shared/hooks/use-confirm.tsx`
- Modify: `src/shared/lib/business-time.ts`
- Test: `scripts/verify-business-time.ts`

**Interfaces:**
- Produces:
  - `useConfirm({ title, message, confirmLabel?, confirmVariant? })`. It still returns `[Dialog, confirm]`. A dismissed dialog (Escape, outside click, the close button) now resolves `false`. `confirmLabel` defaults to `'Confirm'`, `confirmVariant` to `'destructive'`, so the 20 existing callers behave as before.
  - `formatBusinessWeekday(date): string` ("Fri") and `formatBusinessWeekdayTime(date): string` ("Sat 11:09 AM", with plain spaces).

- [ ] **Step 1: Write the failing test**

Create `scripts/verify-business-time.ts`:

```ts
/* eslint-disable no-console */
import assert from 'node:assert/strict'

import { formatBusinessWeekday, formatBusinessWeekdayTime } from '@/shared/lib/business-time'

assert.equal(formatBusinessWeekday('2026-10-09T16:00:00.000Z'), 'Fri')
assert.equal(formatBusinessWeekdayTime('2026-10-10T18:09:00.000Z'), 'Sat 11:09 AM')
// 01:00 UTC on Monday is still Sunday evening in Los Angeles.
assert.equal(formatBusinessWeekdayTime('2026-10-12T01:00:00.000Z'), 'Sun 6:00 PM')
assert.doesNotMatch(formatBusinessWeekdayTime(new Date()), /[  ]/)

console.log('✅ business-time weekday formatters verified')
```

- [ ] **Step 2: Run it to see it fail**

Run: `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-business-time.ts`
Expected: FAIL, because `formatBusinessWeekday` is not exported.

- [ ] **Step 3: Add the formatters**

In `src/shared/lib/business-time.ts`, after `formatBusinessDayTime`, add:

```ts
/** "Fri" */
export function formatBusinessWeekday(date: Date | string): string {
  return formatBusinessTime(date, { weekday: 'short' })
}

/** "Sat 11:09 AM" */
export function formatBusinessWeekdayTime(date: Date | string): string {
  return plainSpaces(formatBusinessTime(date, { weekday: 'short', hour: 'numeric', minute: '2-digit' }))
}
```

Run the test again. Expected: `✅ business-time weekday formatters verified`.

- [ ] **Step 4: Settle a dismissed confirm, and let callers name the button**

Replace `src/shared/hooks/use-confirm.tsx` with:

```tsx
'use client'

import type { JSX } from 'react'

import { useState } from 'react'

import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'

interface UseConfirmProps {
  title: string
  message: string
  /** Defaults to "Confirm". */
  confirmLabel?: string
  /** Defaults to destructive: most confirms guard a delete. */
  confirmVariant?: 'default' | 'destructive'
}

export function useConfirm({ title, message, confirmLabel = 'Confirm', confirmVariant = 'destructive' }: UseConfirmProps): [() => JSX.Element, () => Promise<boolean>] {
  const [promise, setPromise] = useState<{ resolve: (value: boolean) => void } | null>(null)

  const confirm = () => {
    return new Promise<boolean>((resolve) => {
      setPromise({ resolve })
    })
  }

  // Escape and an outside click close the dialog too; settling `false` there keeps an awaiting caller from hanging.
  const settle = (value: boolean) => {
    promise?.resolve(value)
    setPromise(null)
  }

  const ConfirmDialog = () => (
    <Dialog open={promise !== null} onOpenChange={open => !open && settle(false)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{message}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="pt-2">
          <Button onClick={() => settle(false)} variant="outline">Cancel</Button>
          <Button onClick={() => settle(true)} variant={confirmVariant}>{confirmLabel}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )

  return [ConfirmDialog, confirm]
}
```

- [ ] **Step 5: Static checks**

Run: `pnpm eslint --fix src/shared/hooks/use-confirm.tsx src/shared/lib/business-time.ts scripts/verify-business-time.ts && pnpm tsc && pnpm lint`
Expected: pass. The 20 callers compile unchanged (`grep -rln "useConfirm(" src | wc -l` → 20).

- [ ] **Step 6: Browser check**

Open `/dashboard/meetings`, open any meeting's ⋯ → **Delete**, and press Escape. The dialog closes, nothing is deleted, the console stays clean, and opening ⋯ → **Delete** again shows the dialog again. Press **Cancel** this time.

- [ ] **Step 7: Commit**

```bash
git add src/shared/hooks/use-confirm.tsx src/shared/lib/business-time.ts scripts/verify-business-time.ts && git commit -m "fix(ui): a dismissed confirm resolves false and its button can be named; weekday business-time formatters

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/hooks/use-confirm.tsx src/shared/lib/business-time.ts scripts/verify-business-time.ts
```

---

### Task 4: VoIP SMS-editing core (field labels, cursor insert, field chips, failure copy)

**Prerequisite:** HV6's foundation Task 3 has created `src/shared/modules/voip/messages/constants/twilio-failure.ts` with `TwilioFailureCode` and `TWILIO_OPTED_OUT`. (Its `lib/twilio-failure.ts` holds the server-only `twilioFailureCode(error)`; this task does not touch it.)

**Files:**
- Modify: `src/shared/services/voip/lib/sms-merge-template.ts`
- Create: `src/shared/modules/voip/messages/lib/describe-twilio-failure.ts` (client-safe)
- Create: `src/shared/modules/voip/messages/constants/twilio-failure-copy.ts`
- Move: `src/features/campaigns-admin/lib/insert-at-cursor.ts` → `src/shared/modules/voip/core/lib/insert-at-cursor.ts`
- Create:
  - `src/shared/modules/voip/core/hooks/use-insert-at-cursor.ts`
  - `src/shared/modules/voip/core/components/merge-field-chips.tsx`
  - `src/shared/modules/voip/core/lib/sms-editor-copy.ts`
- Modify: `src/features/campaigns-admin/ui/components/setup/cadence-message-row.tsx`
- Test: `scripts/verify-sms-editing.ts`

**Interfaces:**
- Produces:
  - from `sms-merge-template`:
    - `resolveMergeSections(body, tokens, vars)`;
    - `toFieldLabels(body, tokens)`: `{{visit_time}}` → `[Visit time]`;
    - `fromFieldLabels(text, tokens)`: `[visit time]` → `{{visit_time}}`, ignoring case;
    - `unknownFieldLabels(text, tokens): string[]`;
  - from `describe-twilio-failure` (client-safe; it never imports the Twilio client): `isTwilioFailureCode(reason): reason is TwilioFailureCode`, `twilioFailureCopy(reason: string | null): string`;
  - `insertAtCursor(el, text) → { value, caret }`, unchanged and moved;
  - `useInsertAtCursor(onChange) → { ref, insert(text) }`;
  - `MergeFieldChips({ tokens, form: 'label' | 'token', onInsert(text), disabled? })`;
  - `unknownFieldWarning(label)`, `keepFieldsMessage(labels) → string | null`, `segmentCountCopy(body)`.

- [ ] **Step 1: Write the failing test**

Create `scripts/verify-sms-editing.ts`:

```ts
/* eslint-disable no-console */
import type { MergeToken } from '@/shared/services/voip/lib/sms-merge-template'

import assert from 'node:assert/strict'

import { insertAtCursor } from '@/shared/modules/voip/core/lib/insert-at-cursor'
import { keepFieldsMessage, segmentCountCopy, unknownFieldWarning } from '@/shared/modules/voip/core/lib/sms-editor-copy'
import { isTwilioFailureCode, twilioFailureCopy } from '@/shared/modules/voip/messages/lib/describe-twilio-failure'
import { fromFieldLabels, resolveMergeSections, toFieldLabels, unknownFieldLabels } from '@/shared/services/voip/lib/sms-merge-template'

interface Vars { firstName: string, visitTime: string, specialistName: string | null }
const TOKENS: readonly MergeToken<Vars>[] = [
  { token: 'first_name', label: 'First name', sample: 'Maria', resolve: vars => vars.firstName },
  { token: 'visit_time', label: 'Visit time', sample: '10:00 AM', resolve: vars => vars.visitTime },
  { token: 'specialist_name', label: 'Specialist name', sample: 'Oliver', resolve: vars => vars.specialistName ?? '' },
]
const vars: Vars = { firstName: 'Maria', visitTime: '10:00 AM', specialistName: 'Oliver' }

// Field labels
assert.equal(toFieldLabels('Hi {{first_name}} at {{visit_time}} {{nope}}', TOKENS), 'Hi [First name] at [Visit time] {{nope}}')
assert.equal(fromFieldLabels('Hi [first name] at [Visit time] [Visit tme]', TOKENS), 'Hi {{first_name}} at {{visit_time}} [Visit tme]')
assert.deepEqual(unknownFieldLabels('Hi [First name], see you [Visit tme] [Visit tme]', TOKENS), ['[Visit tme]'])
assert.equal(fromFieldLabels(toFieldLabels('{{visit_time}} {{first_name}}', TOKENS), TOKENS), '{{visit_time}} {{first_name}}')
const sectioned = 'A{{#specialist_name}} with {{specialist_name}}{{/specialist_name}}{{^specialist_name}} soon{{/specialist_name}}'
assert.equal(resolveMergeSections(sectioned, TOKENS, { ...vars, specialistName: null }), 'A soon')
assert.equal(resolveMergeSections(sectioned, TOKENS, vars), 'A with {{specialist_name}}')

// Editor copy
assert.equal(unknownFieldWarning('[Visit tme]'), '[Visit tme] isn\'t a field, so it goes out exactly as typed.')
assert.equal(keepFieldsMessage([]), null)
assert.equal(keepFieldsMessage(['[Visit link]']), 'Keep [Visit link]: this text needs it.')
assert.equal(keepFieldsMessage(['[Specialist name]', '[Arrival window]', '[Visit link]']), 'Keep [Specialist name], [Arrival window] and [Visit link]: this text needs them.')
assert.equal(segmentCountCopy('a'.repeat(160)), '160 characters · 1 text')
assert.equal(segmentCountCopy('a'.repeat(161)), '161 characters · 2 texts')
assert.equal(segmentCountCopy('Hi 👋'), '5 characters · 1 text (an emoji makes each text hold 70 characters)')

// Twilio copy
assert.equal(isTwilioFailureCode('twilio:30006'), true)
assert.equal(isTwilioFailureCode('send_error'), false)
assert.equal(twilioFailureCopy('twilio:30006'), 'landline or can\'t receive texts')
assert.equal(twilioFailureCopy('twilio:21610'), 'they opted out (STOP)')
assert.equal(twilioFailureCopy('twilio:30004'), 'they opted out (STOP)')
assert.equal(twilioFailureCopy('twilio:30007'), 'blocked by the carrier as spam')
assert.equal(twilioFailureCopy('twilio:12345'), 'the carrier didn\'t deliver it (Twilio 12345)')
assert.equal(twilioFailureCopy('twilio:unknown'), 'the send failed')
assert.equal(twilioFailureCopy('send_error'), 'the send failed')
assert.equal(twilioFailureCopy(null), 'the send failed')

// Cursor insert, on a stand-in for the textarea it reads
const textarea = { value: 'Hi there', selectionStart: 3, selectionEnd: 8 } as HTMLTextAreaElement
assert.deepEqual(insertAtCursor(textarea, '[First name]'), { value: 'Hi [First name]', caret: 15 })

console.log('✅ SMS editing helpers verified')
```

- [ ] **Step 2: Run it to see it fail**

Run: `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-sms-editing.ts`
Expected: FAIL with "Cannot find module" for the new files.

- [ ] **Step 3: Field labels in `sms-merge-template.ts`**

(a) Below the `TAG_PATTERN` line add:

```ts
// An editor shows `{{visit_time}}` as `[Visit time]`, which is easier to type around.
const FIELD_LABEL_PATTERN = /\[([^[\]\n]{1,40})\]/g
```

(b) Replace the whole `function render<TVars>(…) { … }` with:

```ts
function resolveSections<TVars>(body: string, tokens: readonly MergeToken<TVars>[], valueOf: (token: MergeToken<TVars>) => string): string {
  return body.replace(SECTION_PATTERN, (match, mark: string, name: string, inner: string) => {
    const token = tokens.find(candidate => candidate.token === name)
    if (!token) {
      return match
    }
    const hasValue = valueOf(token).trim().length > 0
    return hasValue === (mark === '#') ? inner : ''
  })
}

function render<TVars>(body: string, tokens: readonly MergeToken<TVars>[], valueOf: (token: MergeToken<TVars>) => string): string {
  return resolveSections(body, tokens, valueOf).replace(MERGE_TOKEN_PATTERN, (match, name: string) => {
    const token = tokens.find(candidate => candidate.token === name)
    return token ? valueOf(token) : match
  })
}

function findByLabel<TVars>(tokens: readonly MergeToken<TVars>[], label: string): MergeToken<TVars> | undefined {
  const wanted = label.trim().toLowerCase()
  return tokens.find(token => token.label.toLowerCase() === wanted)
}
```

(c) Append at the end of the file:

```ts
/** Keeps or drops each section for these values and leaves plain tokens in place, so an edit starts from what this recipient would get. */
export function resolveMergeSections<TVars>(body: string, tokens: readonly MergeToken<TVars>[], vars: TVars): string {
  return resolveSections(body, tokens, token => token.resolve(vars))
}

/** `{{visit_time}}` → `[Visit time]`. A token with no label stays as typed. */
export function toFieldLabels<TVars>(body: string, tokens: readonly MergeToken<TVars>[]): string {
  return body.replace(MERGE_TOKEN_PATTERN, (match, name: string) => {
    const token = tokens.find(candidate => candidate.token === name)
    return token ? `[${token.label}]` : match
  })
}

/** `[Visit time]` → `{{visit_time}}`, matched without regard to case. A label that names no field stays literal. */
export function fromFieldLabels<TVars>(text: string, tokens: readonly MergeToken<TVars>[]): string {
  return text.replace(FIELD_LABEL_PATTERN, (match, label: string) => {
    const token = findByLabel(tokens, label)
    return token ? `{{${token.token}}}` : match
  })
}

/** Bracketed words that name no field, once each. They would go out exactly as typed. */
export function unknownFieldLabels<TVars>(text: string, tokens: readonly MergeToken<TVars>[]): string[] {
  return [...new Set([...text.matchAll(FIELD_LABEL_PATTERN)].filter(match => !findByLabel(tokens, match[1])).map(match => match[0]))]
}
```

- [ ] **Step 4: The Twilio failure copy**

Create `src/shared/modules/voip/messages/constants/twilio-failure-copy.ts`:

```ts
export const actionableTwilioCodes = ['30003', '30004', '30005', '30006', '30007', '21610'] as const
export type ActionableTwilioCode = (typeof actionableTwilioCodes)[number]

/** The Twilio error codes a dispatcher can act on, in words they would use. */
export const TWILIO_FAILURE_COPY: Record<ActionableTwilioCode, string> = {
  30003: 'the phone is off or unreachable',
  30004: 'they opted out (STOP)',
  30005: 'unknown or inactive number',
  30006: 'landline or can\'t receive texts',
  30007: 'blocked by the carrier as spam',
  21610: 'they opted out (STOP)',
}
```

Create `src/shared/modules/voip/messages/lib/describe-twilio-failure.ts`. It is read by client components (the visit steps and the conversation bubbles), so it imports only constants and types, never `lib/twilio-failure.ts`, whose `RestException` import pulls the server Twilio client into the bundle:

```ts
import type { ActionableTwilioCode } from '@/shared/modules/voip/messages/constants/twilio-failure-copy'
import type { TwilioFailureCode } from '@/shared/modules/voip/messages/constants/twilio-failure'

import { actionableTwilioCodes, TWILIO_FAILURE_COPY } from '@/shared/modules/voip/messages/constants/twilio-failure-copy'

export function isTwilioFailureCode(reason: string): reason is TwilioFailureCode {
  return reason.startsWith('twilio:')
}

function isActionableTwilioCode(code: string): code is ActionableTwilioCode {
  return (actionableTwilioCodes as readonly string[]).includes(code)
}

/** Why a text did not arrive, in plain words. Takes a recorded reason (`twilio:30006`, `send_error`) or null. */
export function twilioFailureCopy(reason: string | null): string {
  const code = reason?.replace(/^twilio:/, '') ?? ''
  if (isActionableTwilioCode(code)) {
    return TWILIO_FAILURE_COPY[code]
  }
  return /^\d+$/.test(code) ? `the carrier didn't deliver it (Twilio ${code})` : 'the send failed'
}
```

If HV6's constants file names its type differently than `TwilioFailureCode`, STOP and report. Then check the bundle boundary:

```bash
grep -rln "voip/messages/lib/twilio-failure'" src/shared/modules/meetings/conversations src/shared/modules/voip/conversations src/shared/modules/voip/core src/shared/modules/voip/quick-messages
```

Expected: no output.

- [ ] **Step 5: Move the cursor insert and add its hook**

```bash
mkdir -p src/shared/modules/voip/core/lib src/shared/modules/voip/core/hooks src/shared/modules/voip/core/components
git mv src/features/campaigns-admin/lib/insert-at-cursor.ts src/shared/modules/voip/core/lib/insert-at-cursor.ts
```

Create `src/shared/modules/voip/core/hooks/use-insert-at-cursor.ts`:

```ts
'use client'

import { useCallback, useRef } from 'react'

import { insertAtCursor } from '@/shared/modules/voip/core/lib/insert-at-cursor'

/** Types `text` over the textarea's selection and puts the caret after it, for a field chip that must not steal the cursor. */
export function useInsertAtCursor(onChange: (value: string) => void) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const insert = useCallback((text: string) => {
    const textarea = ref.current
    if (!textarea) {
      return
    }
    const next = insertAtCursor(textarea, text)
    onChange(next.value)
    // The new value reaches the textarea on the next render; the caret has to wait for it.
    requestAnimationFrame(() => {
      textarea.focus()
      textarea.setSelectionRange(next.caret, next.caret)
    })
  }, [onChange])
  return { ref, insert }
}
```

- [ ] **Step 6: The field chips and the editor copy**

Create `src/shared/modules/voip/core/components/merge-field-chips.tsx`:

```tsx
import type { MergeToken } from '@/shared/services/voip/lib/sms-merge-template'

import { Button } from '@/shared/components/ui/button'

interface MergeFieldChipsProps {
  tokens: readonly Pick<MergeToken<unknown>, 'token' | 'label'>[]
  /** `label` shows "First name" and types "[First name]"; `token` shows and types "{{first_name}}". */
  form: 'label' | 'token'
  onInsert: (text: string) => void
  disabled?: boolean
}

export function MergeFieldChips({ tokens, form, onInsert, disabled }: MergeFieldChipsProps) {
  return (
    <div role="toolbar" aria-label="Insert a field" className="flex flex-wrap items-center gap-1.5">
      {tokens.map((token) => {
        const text = form === 'label' ? `[${token.label}]` : `{{${token.token}}}`
        return (
          <Button
            key={token.token}
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled}
            aria-label={`Insert ${text}`}
            className="h-7 rounded-full px-2.5 text-xs"
            onClick={() => onInsert(text)}
          >
            {form === 'label' ? token.label : text}
          </Button>
        )
      })}
    </div>
  )
}
```

Create `src/shared/modules/voip/core/lib/sms-editor-copy.ts`:

```ts
import { countSmsSegments } from '@/shared/services/voip/lib/sms-segments'

export function unknownFieldWarning(label: string): string {
  return `${label} isn't a field, so it goes out exactly as typed.`
}

/** "Keep [Visit link] and [Visit time]: this text needs them." Null when nothing is missing. */
export function keepFieldsMessage(labels: readonly string[]): string | null {
  if (labels.length === 0) {
    return null
  }
  const list = labels.length === 1 ? labels[0] : `${labels.slice(0, -1).join(', ')} and ${labels.at(-1)}`
  return `Keep ${list}: this text needs ${labels.length === 1 ? 'it' : 'them'}.`
}

/** "161 characters · 2 texts", with the reason when an emoji puts the text on 70-character segments. */
export function segmentCountCopy(body: string): string {
  const { chars, segments, encoding } = countSmsSegments(body)
  const count = `${chars} characters · ${segments} ${segments === 1 ? 'text' : 'texts'}`
  return encoding === 'ucs2' ? `${count} (an emoji makes each text hold 70 characters)` : count
}
```

Run the test again. Expected: `✅ SMS editing helpers verified`. Re-run the visit-message suite too, since `sms-merge-template.ts` changed: `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-messages.ts`. Expected: it passes as before.

- [ ] **Step 7: Move the campaigns editor onto the shared pieces**

In `src/features/campaigns-admin/ui/components/setup/cadence-message-row.tsx`:
- Replace the imports `import { useRef } from 'react'` and `import { insertAtCursor } from '@/features/campaigns-admin/lib/insert-at-cursor'` with:

```ts
import { MergeFieldChips } from '@/shared/modules/voip/core/components/merge-field-chips'
import { useInsertAtCursor } from '@/shared/modules/voip/core/hooks/use-insert-at-cursor'
```
- Replace `const textareaRef = useRef<HTMLTextAreaElement>(null)` and the whole `function handleInsertToken(token: string) { … }` with:

```ts
  const { ref: textareaRef, insert } = useInsertAtCursor(body => onChange({ body }))
```
- Replace the whole `{/* Token chips */}` block (the `<div className="mb-2 flex flex-wrap gap-1.5">` and its `SMS_MERGE_TOKENS.map(…)` buttons) with:

```tsx
      <div className="mb-2">
        <MergeFieldChips tokens={SMS_MERGE_TOKENS} form="token" onInsert={insert} />
      </div>
```

The chips change from the row's hand-styled buttons to the outline chips. The text they show and type (`{{first_name}}`) is unchanged.

- [ ] **Step 8: Static checks and the campaigns editor in the browser**

Run: `pnpm eslint --fix <every file in Files> && pnpm tsc && pnpm lint`
Expected: pass. `grep -rn "campaigns-admin/lib/insert-at-cursor" src` prints nothing.

Open the campaigns setup page that holds the SMS cadence (`/dashboard` → Campaigns → Setup). Click into a message body, place the caret mid-text, and click a `{{first_name}}` chip: the token lands at the caret and the caret sits after it. Do not save the cadence. Screenshot it in both schemes to `.playwright-mcp/cadence-chips-*.png` for the owner.

- [ ] **Step 9: Commit**

```bash
git add src/shared/services/voip/lib/sms-merge-template.ts src/shared/modules/voip/messages/lib/describe-twilio-failure.ts src/shared/modules/voip/messages/constants/twilio-failure-copy.ts src/shared/modules/voip/core/lib/insert-at-cursor.ts src/shared/modules/voip/core/hooks/use-insert-at-cursor.ts src/shared/modules/voip/core/components/merge-field-chips.tsx src/shared/modules/voip/core/lib/sms-editor-copy.ts scripts/verify-sms-editing.ts src/features/campaigns-admin/ui/components/setup/cadence-message-row.tsx && git commit -m "feat(voip): field labels, cursor insert, field chips and failure copy as shared VoIP editing pieces; the cadence editor uses them

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/services/voip/lib/sms-merge-template.ts src/shared/modules/voip/messages/lib/describe-twilio-failure.ts src/shared/modules/voip/messages/constants/twilio-failure-copy.ts src/shared/modules/voip/core/lib/insert-at-cursor.ts src/shared/modules/voip/core/hooks/use-insert-at-cursor.ts src/shared/modules/voip/core/components/merge-field-chips.tsx src/shared/modules/voip/core/lib/sms-editor-copy.ts scripts/verify-sms-editing.ts src/features/campaigns-admin/ui/components/setup/cadence-message-row.tsx src/features/campaigns-admin/lib/insert-at-cursor.ts
```

---

### Task 5: Conversation and quick-message types and helpers (VoIP, generic)

**Files:**
- Create in `src/shared/modules/voip/conversations/`:
  - `types.ts`
  - `constants/texting.ts`
  - `constants/conversation-copy.ts`
  - `lib/conversation-days.ts`
  - `lib/describe-conversation-message.ts`
- Create in `src/shared/modules/voip/quick-messages/`:
  - `types.ts`
  - `constants/defaults.ts`
  - `lib/quick-messages.ts`
- Test: `scripts/verify-conversation-text.ts`

**Interfaces:**
- Consumes: `twilioFailureCopy` (Task 4), `formatBusinessClock`, `formatBusinessTime`, `businessDayKey`, `renderMergeTemplate`, `resolveMergeSections`, `listMergeTokens`, `findSectionErrors`, `fromFieldLabels`, `unknownFieldLabels`, `unknownFieldWarning`.
- Produces (exact names; later tasks and HV6 import them):
  - VoIP conversation types, exactly as HV6's contract writes them: `ConversationInput`, `ConversationSource`, `ConversationMessageItem`, `ConversationData`.
  - `textingBlockedReasons`, `TextingBlockedReason`, `TEXTING_BLOCKED_COPY`, `TEXTING_LANDLINE_REASONS`, `TEXTING_OPTED_OUT_REASONS`.
  - `CONVERSATION_SYSTEM_LABEL_AUTOMATIC`, `COMPOSER_HINT`, `CONVERSATION_LIST_EMPTY`.
  - `groupConversationDays(items, now) → ConversationDay[]`; `messageHeader(source)`, `messageFooter(item)`, `emptyConversationCopy(firstName)`.
  - `QuickMessageDraft`, `QuickMessage`, `QuickMessageSaveItem`, `QuickMessageContext<TVars>`, `QuickMenuItem`, `QuickMenuGroup`, `QuickMessageCheck`.
  - `QUICK_MESSAGE_GROUPS`, `QUICK_MESSAGE_DEFAULTS`, `QUICK_MESSAGE_COMMAND_PATTERN`, `QUICK_MESSAGE_CHIP_LIMIT`, `QUICK_MESSAGES_RESET_CONFIRM`, `QUICK_MESSAGES_DELETE_CONFIRM`.
  - `quickDisabledReason`, `fillQuickMessage`, `groupQuickMessages`, `pickQuickChips`, `quickMenuGroups`, `addQuickMessage`, `replaceQuickMessage`, `removeQuickMessage`, `moveQuickMessage`, `checkQuickMessage`.

- [ ] **Step 1: Write the failing test**

Create `scripts/verify-conversation-text.ts`:

```ts
/* eslint-disable no-console */
import type { ConversationMessageItem } from '@/shared/modules/voip/conversations/types'
import type { QuickMessage, QuickMessageContext } from '@/shared/modules/voip/quick-messages/types'
import type { MergeToken } from '@/shared/services/voip/lib/sms-merge-template'

import assert from 'node:assert/strict'

import { groupConversationDays } from '@/shared/modules/voip/conversations/lib/conversation-days'
import { emptyConversationCopy, messageFooter, messageHeader } from '@/shared/modules/voip/conversations/lib/describe-conversation-message'
import {
  addQuickMessage,
  checkQuickMessage,
  fillQuickMessage,
  moveQuickMessage,
  pickQuickChips,
  quickMenuGroups,
  removeQuickMessage,
  replaceQuickMessage,
} from '@/shared/modules/voip/quick-messages/lib/quick-messages'

interface Vars { firstName: string, visitDate: string, visitLink: string }
const TOKENS: readonly MergeToken<Vars>[] = [
  { token: 'first_name', label: 'First name', sample: 'Maria', resolve: vars => vars.firstName },
  { token: 'visit_date', label: 'Visit date', sample: 'Wed, Oct 7', resolve: vars => vars.visitDate },
  { token: 'visit_link', label: 'Visit link', sample: 'https://x', resolve: vars => vars.visitLink },
]
const vars: Vars = { firstName: 'Maria', visitDate: 'Wed, Oct 7', visitLink: 'https://x' }
const context = (patch: Partial<QuickMessageContext<Vars>> = {}): QuickMessageContext<Vars> => ({
  tokens: TOKENS,
  vars,
  chipCommands: ['confirm', 'link', 'joining'],
  explainMissing: missing => `Needs ${missing.map(token => token.label).join(' and ')}`,
  ...patch,
})

const messages: QuickMessage[] = [
  { id: 'a', sortOrder: 0, groupName: 'Confirm', command: 'confirm', name: 'Ask to confirm', body: 'Hi {{first_name}}, still on for {{visit_date}}?' },
  { id: 'b', sortOrder: 1, groupName: 'Confirm', command: 'link', name: 'Resend visit page', body: 'Your visit page: {{visit_link}}' },
  { id: 'c', sortOrder: 2, groupName: 'Confirm', command: 'joining', name: 'Who\'s joining?', body: 'Will anyone else join us?' },
  { id: 'd', sortOrder: 3, groupName: 'Reschedule', command: 'newtime', name: 'Offer another time', body: 'What time works better?' },
]

// Chips, the slash menu and filling
assert.deepEqual(pickQuickChips(messages, context()).map(message => message.command), ['confirm', 'link', 'joining'])
assert.deepEqual(pickQuickChips(messages, context({ vars: { ...vars, visitLink: '' } })).map(message => message.command), ['confirm', 'joining'])
const menu = quickMenuGroups(messages, context({ vars: { ...vars, visitLink: '' } }), '')
assert.deepEqual(menu.map(group => group.groupName), ['Confirm', 'Reschedule'])
assert.equal(menu[0].items.find(item => item.message.command === 'link')?.disabledReason, 'Needs Visit link')
assert.deepEqual(quickMenuGroups(messages, context(), 'res').flatMap(group => group.items.map(item => item.message.command)), ['link'])
assert.equal(fillQuickMessage(messages[0].body, context()), 'Hi Maria, still on for Wed, Oct 7?')

// Whole-list edits, in display order, with ids kept
assert.deepEqual(moveQuickMessage(messages, 'b', -1).map(item => item.id), ['b', 'a', 'c', 'd'])
assert.deepEqual(moveQuickMessage(messages, 'a', -1).map(item => item.id), ['a', 'b', 'c', 'd'])
assert.deepEqual(moveQuickMessage(messages, 'c', 1).map(item => item.id), ['a', 'b', 'c', 'd'])
assert.deepEqual(removeQuickMessage(messages, 'b').map(item => item.id), ['a', 'c', 'd'])
const added = addQuickMessage(messages, { groupName: 'Confirm', command: 'late', name: 'Running late', body: 'Running late' })
assert.deepEqual(added.map(item => item.id ?? item.command), ['a', 'b', 'c', 'late', 'd'])
assert.equal(replaceQuickMessage(messages, 'd', { ...messages[3], name: 'New time' })[3].name, 'New time')

// The editor's check
const taken = checkQuickMessage({ name: 'Again', command: '/Confirm', groupName: 'Confirm', text: 'See you [Visit dte]' }, messages, null, TOKENS)
assert.equal(taken.draft.command, 'confirm')
assert.equal(taken.errors.command, 'That command is taken by Ask to confirm.')
assert.deepEqual(taken.warnings, ['[Visit dte] isn\'t a field, so it goes out exactly as typed.'])
assert.equal(checkQuickMessage({ name: 'Ask to confirm', command: 'confirm', groupName: 'Confirm', text: 'Hi [First name]' }, messages, 'a', TOKENS).errors.command, undefined)
assert.equal(checkQuickMessage({ name: '', command: 'x', groupName: '', text: '' }, messages, null, TOKENS).errors.name, 'Give it a name.')
assert.equal(checkQuickMessage({ name: 'a', command: 'x', groupName: 'g', text: 'b' }, messages, null, TOKENS).errors.command, 'Use 2 to 20 lowercase letters, numbers or dashes.')
assert.equal(checkQuickMessage({ name: 'a', command: 'ab', groupName: 'g', text: 'Hi [First name]' }, messages, null, TOKENS).draft.body, 'Hi {{first_name}}')

// Days and message lines
const outbound: ConversationMessageItem = { id: 'o', direction: 'outbound', source: { type: 'system', label: 'Visit summary' }, body: 'x', status: 'delivered', at: '2026-10-09T17:00:00.000Z', failureReason: null }
const inbound: ConversationMessageItem = { ...outbound, id: 'i', direction: 'inbound', source: { type: 'homeowner' }, status: 'received', at: '2026-10-09T18:00:00.000Z' }
const days = groupConversationDays([outbound, inbound, { ...inbound, id: 'i2', at: '2026-10-13T18:00:00.000Z' }], new Date('2026-10-13T20:00:00.000Z'))
assert.deepEqual(days.map(day => day.label), ['Friday, Oct 9', 'Today'])
assert.equal(days[0].items.length, 2)
assert.equal(messageHeader({ type: 'system', label: 'Visit summary' }), 'Visit summary')
assert.equal(messageHeader({ type: 'staff', firstName: 'Dana' }), 'Dana')
assert.equal(messageHeader({ type: 'homeowner' }), null)
assert.deepEqual(messageFooter(outbound), { text: '10:00 AM · Delivered', failed: false })
assert.deepEqual(messageFooter({ ...outbound, status: 'queued' }), { text: 'Sending…', failed: false })
assert.deepEqual(messageFooter({ ...outbound, status: 'undelivered', failureReason: 'twilio:30006' }), { text: '10:00 AM · Not delivered: landline or can\'t receive texts', failed: true })
assert.deepEqual(messageFooter(inbound), { text: '11:00 AM', failed: false })
assert.equal(emptyConversationCopy('Maria'), 'No texts with Maria yet.')
assert.equal(emptyConversationCopy(null), 'No texts with this number yet.')

console.log('✅ conversation text helpers verified')
```

- [ ] **Step 2: Run it to see it fail**

Run: `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-conversation-text.ts`
Expected: FAIL with "Cannot find module".

- [ ] **Step 3: The conversation types and constants**

Create `src/shared/modules/voip/conversations/constants/texting.ts`:

```ts
export const textingBlockedReasons = ['no_main_line', 'landline', 'opted_out', 'no_phone'] as const
export type TextingBlockedReason = (typeof textingBlockedReasons)[number]

/** A last failed text with one of these reasons means the number cannot take texts at all. */
export const TEXTING_LANDLINE_REASONS: readonly string[] = ['twilio:30006']

/** A last failed text with one of these reasons means the homeowner opted out, so nothing more may be sent. */
export const TEXTING_OPTED_OUT_REASONS: readonly string[] = ['twilio:21610', 'twilio:30004', 'dnc']

/** The reply box's placeholder while texting this number cannot work. */
export const TEXTING_BLOCKED_COPY: Record<TextingBlockedReason, string> = {
  no_main_line: 'No main line is configured.',
  landline: 'This number can\'t receive texts.',
  opted_out: 'They replied STOP. Texting is off.',
  no_phone: 'There is no phone on file.',
}
```

Create `src/shared/modules/voip/conversations/types.ts`, exactly as HV6's contract writes it:

```ts
import type { VoipMessageStatus } from '@/shared/constants/enums/voip'
import type { TextingBlockedReason } from '@/shared/modules/voip/conversations/constants/texting'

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
  /** The line's label, or the formatted number when it has none. */
  line: { id: string, label: string }
  /** The conversation's own customer link; null for a number no single customer owns. */
  customer: { id: string, firstName: string } | null
  items: ConversationMessageItem[]
  texting: { ok: true } | { ok: false, reason: TextingBlockedReason }
}

/** One row of `voipRouter.conversations.list`: a conversation the viewer's lines reach. */
export interface ConversationListRow {
  conversationId: string
  line: { id: string, label: string }
  isMainLine: boolean
  messageCount: number
  lastMessageAt: string | null
}
```

Create `src/shared/modules/voip/conversations/constants/conversation-copy.ts`:

```ts
/** The header on an automatic text no one labelled. The server fills it when it has nothing better. */
export const CONVERSATION_SYSTEM_LABEL_AUTOMATIC = 'Automatic text'

export const COMPOSER_HINT = 'Enter to send, Shift+Enter for a new line'
```

- [ ] **Step 4: The conversation helpers**

Create `src/shared/modules/voip/conversations/lib/conversation-days.ts`:

```ts
import type { ConversationMessageItem } from '@/shared/modules/voip/conversations/types'

import { businessDayKey, formatBusinessTime } from '@/shared/lib/business-time'

export interface ConversationDay {
  key: string
  label: string
  items: ConversationMessageItem[]
}

/** Splits an oldest-first conversation into business days, each labelled for its day separator. */
export function groupConversationDays(items: readonly ConversationMessageItem[], now: Date): ConversationDay[] {
  const today = businessDayKey(now)
  const days: ConversationDay[] = []
  for (const item of items) {
    const key = businessDayKey(new Date(item.at))
    let day = days.at(-1)
    if (day?.key !== key) {
      day = { key, label: key === today ? 'Today' : formatBusinessTime(item.at, { weekday: 'long', month: 'short', day: 'numeric' }), items: [] }
      days.push(day)
    }
    day.items.push(item)
  }
  return days
}
```

Create `src/shared/modules/voip/conversations/lib/describe-conversation-message.ts`:

```ts
import type { ConversationMessageItem, ConversationSource } from '@/shared/modules/voip/conversations/types'

import { formatBusinessClock } from '@/shared/lib/business-time'
import { twilioFailureCopy } from '@/shared/modules/voip/messages/lib/describe-twilio-failure'

export function messageHeader(source: ConversationSource): string | null {
  switch (source.type) {
    case 'system':
      return source.label
    case 'staff':
      return source.firstName
    case 'homeowner':
      return null
  }
}

export function messageFooter(item: ConversationMessageItem): { text: string, failed: boolean } {
  const time = formatBusinessClock(item.at)
  if (item.direction === 'inbound') {
    return { text: time, failed: false }
  }
  switch (item.status) {
    case 'delivered':
      return { text: `${time} · Delivered`, failed: false }
    case 'sent':
      return { text: `${time} · Sent`, failed: false }
    case 'failed':
    case 'undelivered':
      return { text: `${time} · Not delivered: ${twilioFailureCopy(item.failureReason)}`, failed: true }
    default:
      return { text: 'Sending…', failed: false }
  }
}

export function emptyConversationCopy(firstName: string | null): string {
  return `No texts with ${firstName ?? 'this number'} yet.`
}
```

- [ ] **Step 5: The quick-message types and defaults**

Create `src/shared/modules/voip/quick-messages/types.ts`:

```ts
import type { MergeToken } from '@/shared/services/voip/lib/sms-merge-template'

export interface QuickMessageDraft {
  command: string
  name: string
  groupName: string
  /** In `{{token}}` form, like every SMS template. */
  body: string
}

export interface QuickMessage extends QuickMessageDraft {
  id: string
  sortOrder: number
}

/** One entry of a whole-list save. A new quick message has no id yet; the array order is the saved order. */
export type QuickMessageSaveItem = QuickMessageDraft & { id?: string }

/** What a conversation can fill, supplied by whoever knows the conversation (the visit side today). */
export interface QuickMessageContext<TVars> {
  tokens: readonly MergeToken<TVars>[]
  /** Empty strings for whatever the conversation does not have, so a quick message that needs it is held back. */
  vars: TVars
  /** The commands the chips offer, in order. The first ones the conversation can fill show. */
  chipCommands: readonly string[]
  /** Why a quick message whose fields this conversation can't fill is held back. */
  explainMissing: (missing: readonly MergeToken<TVars>[]) => string
}

export interface QuickMenuItem {
  message: QuickMessage
  disabledReason: string | null
}

export interface QuickMenuGroup {
  groupName: string
  items: QuickMenuItem[]
}

export interface QuickMessageCheck {
  draft: QuickMessageDraft
  errors: Partial<Record<keyof QuickMessageDraft, string>>
  warnings: string[]
}
```

Create `src/shared/modules/voip/quick-messages/constants/defaults.ts`:

```ts
import type { QuickMessageDraft } from '@/shared/modules/voip/quick-messages/types'

export const QUICK_MESSAGE_GROUPS = ['Confirm', 'Reschedule', 'Before the visit', 'Unknown number'] as const

/** What the team starts with and what "Reset to defaults" puts back. The team changes the wording live in Manage. */
export const QUICK_MESSAGE_DEFAULTS: readonly QuickMessageDraft[] = [
  { groupName: 'Confirm', command: 'confirm', name: 'Ask to confirm', body: 'Hi {{first_name}}, just checking we\'re still on for {{visit_date}} at {{visit_time}}. Reply YES to confirm.' },
  { groupName: 'Confirm', command: 'link', name: 'Resend visit page', body: 'Here\'s your visit page with the agenda and everything you need: {{visit_link}}' },
  { groupName: 'Confirm', command: 'joining', name: 'Who\'s joining?', body: 'Will anyone else be joining us for the visit? We like to make sure everyone who\'ll be part of the decision can be there.' },
  { groupName: 'Reschedule', command: 'newtime', name: 'Offer another time', body: 'No problem! What day and time work better for you?' },
  { groupName: 'Reschedule', command: 'moved', name: 'Moved, confirm new time', body: 'Done! You\'re now set for {{visit_date}} at {{visit_time}}. Reply YES to confirm.' },
  { groupName: 'Before the visit', command: 'how', name: 'How the visit works', body: 'Your specialist is assigned closer to the visit, and you\'ll get their name the morning of. The agenda is on your visit page: {{visit_link}}' },
  { groupName: 'Unknown number', command: 'who', name: 'Who is this?', body: 'Hi! Thanks for your reply. Who am I texting with? I\'ll find your visit.' },
]

export const QUICK_MESSAGE_CHIP_LIMIT = 4

export const QUICK_MESSAGE_COMMAND_PATTERN = /^[a-z0-9-]{2,20}$/

export const QUICK_MESSAGES_RESET_CONFIRM = {
  title: 'Reset quick messages?',
  message: 'This puts back the default quick messages for the whole team. Messages you added or changed are replaced.',
  confirmLabel: 'Reset',
}

export const QUICK_MESSAGES_DELETE_CONFIRM = {
  title: 'Delete this quick message?',
  message: 'It goes for the whole team.',
  confirmLabel: 'Delete',
}
```

- [ ] **Step 6: The quick-message helpers**

Create `src/shared/modules/voip/quick-messages/lib/quick-messages.ts`:

```ts
import type {
  QuickMenuGroup,
  QuickMessage,
  QuickMessageCheck,
  QuickMessageContext,
  QuickMessageDraft,
  QuickMessageSaveItem,
} from '@/shared/modules/voip/quick-messages/types'
import type { MergeToken } from '@/shared/services/voip/lib/sms-merge-template'

import { unknownFieldWarning } from '@/shared/modules/voip/core/lib/sms-editor-copy'
import {
  QUICK_MESSAGE_CHIP_LIMIT,
  QUICK_MESSAGE_COMMAND_PATTERN,
  QUICK_MESSAGE_GROUPS,
} from '@/shared/modules/voip/quick-messages/constants/defaults'
import {
  findSectionErrors,
  fromFieldLabels,
  listMergeTokens,
  renderMergeTemplate,
  resolveMergeSections,
  unknownFieldLabels,
} from '@/shared/services/voip/lib/sms-merge-template'

// Sections drop out on their own when their field is empty, so only plain fields can leave a hole.
function missingTokens<TVars>(body: string, context: QuickMessageContext<TVars>): MergeToken<TVars>[] {
  return listMergeTokens(resolveMergeSections(body, context.tokens, context.vars)).flatMap((name) => {
    const token = context.tokens.find(candidate => candidate.token === name)
    return token && token.resolve(context.vars).trim() === '' ? [token] : []
  })
}

export function quickDisabledReason<TVars>(message: Pick<QuickMessage, 'body'>, context: QuickMessageContext<TVars>): string | null {
  const missing = missingTokens(message.body, context)
  return missing.length === 0 ? null : context.explainMissing(missing)
}

export function fillQuickMessage<TVars>(body: string, context: QuickMessageContext<TVars>): string {
  return renderMergeTemplate(body, context.tokens, context.vars)
}

/** Groups in the team's order, then any group the team added, each sorted by its saved order. */
export function groupQuickMessages<T extends QuickMessageDraft>(messages: readonly (T & { sortOrder?: number })[]): { groupName: string, items: T[] }[] {
  const ordered = [...messages].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
  const names = [...new Set<string>([...QUICK_MESSAGE_GROUPS, ...ordered.map(message => message.groupName)])]
  return names
    .map(groupName => ({ groupName, items: ordered.filter(message => message.groupName === groupName) }))
    .filter(group => group.items.length > 0)
}

export function pickQuickChips<TVars>(messages: readonly QuickMessage[], context: QuickMessageContext<TVars>): QuickMessage[] {
  return context.chipCommands
    .flatMap(command => messages.filter(message => message.command === command))
    .filter(message => quickDisabledReason(message, context) === null)
    .slice(0, QUICK_MESSAGE_CHIP_LIMIT)
}

export function quickMenuGroups<TVars>(messages: readonly QuickMessage[], context: QuickMessageContext<TVars>, query: string): QuickMenuGroup[] {
  const wanted = query.trim().toLowerCase()
  return groupQuickMessages(messages)
    .map(group => ({
      groupName: group.groupName,
      items: group.items
        .filter(message => !wanted || message.command.includes(wanted) || message.name.toLowerCase().includes(wanted))
        .map(message => ({ message, disabledReason: quickDisabledReason(message, context) })),
    }))
    .filter(group => group.items.length > 0)
}

function toSaveItem(message: QuickMessageSaveItem): QuickMessageSaveItem {
  const { id, command, name, groupName, body } = message
  return id ? { id, command, name, groupName, body } : { command, name, groupName, body }
}

// The display order is the saved order, so every whole-list edit returns the list grouped.
function savedOrder(messages: readonly QuickMessage[]): QuickMessageSaveItem[] {
  return groupQuickMessages(messages).flatMap(group => group.items.map(toSaveItem))
}

function regroup(items: readonly QuickMessageSaveItem[]): QuickMessageSaveItem[] {
  return groupQuickMessages(items.map((item, index) => ({ ...item, sortOrder: index }))).flatMap(group => group.items.map(toSaveItem))
}

export function addQuickMessage(messages: readonly QuickMessage[], draft: QuickMessageDraft): QuickMessageSaveItem[] {
  return regroup([...savedOrder(messages), draft])
}

export function replaceQuickMessage(messages: readonly QuickMessage[], id: string, draft: QuickMessageDraft): QuickMessageSaveItem[] {
  return regroup(savedOrder(messages).map(item => item.id === id ? { ...toSaveItem(draft), id } : item))
}

export function removeQuickMessage(messages: readonly QuickMessage[], id: string): QuickMessageSaveItem[] {
  return savedOrder(messages).filter(item => item.id !== id)
}

/** The whole list after moving one quick message a place within its group. At either end of its group it stays. */
export function moveQuickMessage(messages: readonly QuickMessage[], id: string, direction: -1 | 1): QuickMessageSaveItem[] {
  const groups = groupQuickMessages(messages).map(group => group.items.map(toSaveItem))
  for (const items of groups) {
    const from = items.findIndex(item => item.id === id)
    const to = from + direction
    if (from !== -1 && to >= 0 && to < items.length) {
      items.splice(to, 0, ...items.splice(from, 1))
    }
  }
  return groups.flat()
}

/** Checks the Manage editor's fields, taking the text in `[Field]` form. The server checks the command again on save. */
export function checkQuickMessage<TVars>(
  input: { name: string, command: string, groupName: string, text: string },
  others: readonly QuickMessage[],
  editingId: string | null,
  tokens: readonly MergeToken<TVars>[],
): QuickMessageCheck {
  const command = input.command.trim().replace(/^\//, '').toLowerCase()
  const body = fromFieldLabels(input.text.trim(), tokens)
  const errors: QuickMessageCheck['errors'] = {}

  if (!input.name.trim()) {
    errors.name = 'Give it a name.'
  }
  if (!QUICK_MESSAGE_COMMAND_PATTERN.test(command)) {
    errors.command = 'Use 2 to 20 lowercase letters, numbers or dashes.'
  }
  else {
    const taken = others.find(message => message.command === command && message.id !== editingId)
    if (taken) {
      errors.command = `That command is taken by ${taken.name}.`
    }
  }
  if (!input.groupName.trim()) {
    errors.groupName = 'Pick a group.'
  }
  const sectionErrors = findSectionErrors(body)
  if (!body) {
    errors.body = 'The text is empty.'
  }
  else if (sectionErrors.length > 0) {
    errors.body = sectionErrors.join(' ')
  }

  return {
    draft: { name: input.name.trim(), command, groupName: input.groupName.trim(), body },
    errors,
    warnings: unknownFieldLabels(input.text, tokens).map(unknownFieldWarning),
  }
}
```

- [ ] **Step 7: Run the test to see it pass**

Run: `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-conversation-text.ts`
Expected: `✅ conversation text helpers verified`.

- [ ] **Step 8: Static checks, and the layering check**

Run:
```bash
pnpm eslint --fix <every file in Files> && pnpm tsc && pnpm lint
grep -rn "modules/meetings" src/shared/modules/voip src/shared/services/voip
```
Expected: pass, and the grep prints nothing.

- [ ] **Step 9: Commit**

```bash
git add src/shared/modules/voip/conversations/types.ts src/shared/modules/voip/conversations/constants/texting.ts src/shared/modules/voip/conversations/constants/conversation-copy.ts src/shared/modules/voip/conversations/lib/conversation-days.ts src/shared/modules/voip/conversations/lib/describe-conversation-message.ts src/shared/modules/voip/quick-messages/types.ts src/shared/modules/voip/quick-messages/constants/defaults.ts src/shared/modules/voip/quick-messages/lib/quick-messages.ts scripts/verify-conversation-text.ts && git commit -m "feat(voip): conversation and quick-message types and helpers, generic over what a conversation can fill

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/modules/voip/conversations/types.ts src/shared/modules/voip/conversations/constants/texting.ts src/shared/modules/voip/conversations/constants/conversation-copy.ts src/shared/modules/voip/conversations/lib/conversation-days.ts src/shared/modules/voip/conversations/lib/describe-conversation-message.ts src/shared/modules/voip/quick-messages/types.ts src/shared/modules/voip/quick-messages/constants/defaults.ts src/shared/modules/voip/quick-messages/lib/quick-messages.ts scripts/verify-conversation-text.ts
```

---

### Task 6: Meeting conversation types and helpers (the visit layer)

**Prerequisite:** HV6's foundation Tasks 1–5 (the folder is `src/shared/modules/meetings/conversations/`, and `kinds.ts` exports `visitStepReasons` / `VisitStepReason`).

**Files** (all under `src/shared/modules/meetings/conversations/`):
- Modify: `types.ts` (append below HV6's types; delete `ConfirmationTrack`)
- Delete: `lib/derive-confirmation-track.ts`
- Create:
  - `constants/visit-meter.ts`
  - `constants/visit-steps.ts`
  - `constants/visit-step-copy.ts`
  - `constants/visit-text-fields.ts`
  - `constants/visit-quick-messages.ts`
  - `lib/derive-visit-meter.ts`
  - `lib/visit-meter-copy.ts`
  - `lib/decide-default-tab.ts`
  - `lib/describe-visit-step.ts`
  - `lib/check-visit-message-edit.ts`
  - `lib/sample-visit-message-vars.ts`
  - `lib/visit-quick-context.ts`
- Test: `scripts/verify-visit-meter.ts`

**Interfaces:**
- Consumes:
  - from Task 3: `formatBusinessWeekday`, `formatBusinessWeekdayTime`;
  - from Task 4: `twilioFailureCopy`, `isTwilioFailureCode`, `fromFieldLabels`, `toFieldLabels`, `unknownFieldLabels`, `unknownFieldWarning`;
  - from Task 5: `TextingBlockedReason`, `ConversationMessageItem`, `QuickMessageContext`;
  - HV6's `VisitMessageStep`, `VisitMessageFact`, `VisitStepReason`, `VisitMessageSkipReason`, `pausableVisitMessageKinds`, `VISIT_MESSAGE_TOKENS`, `VISIT_MESSAGE_REQUIRED_TOKENS`, `VISIT_MESSAGE_TEMPLATE_DEFAULTS`, `validateVisitMessageTemplate`.
- Produces (exact names; HV6's backend-gate plan builds against the types):
  - Types: `VisitMeter`, `VisitMeterDetail`, `VisitMeterFacts`, `VisitMeterStrip`, `VisitSheetStep`, `VisitSheetConversation`, `VisitSheetData`, `ComingUpItem`, `VisitStepView`, `VisitInviteView`, `VisitStepHandlers`.
  - Const arrays and their types: `visitMeterSignals` / `VisitMeterSignal`, `visitTextedStates` / `VisitTextedState`, `visitSheetTabs` / `VisitSheetTab`, `visitStepActionIds` / `VisitStepActionId`, `visitStepPanels` / `VisitStepPanel`, `visitReplyMatches` / `VisitReplyMatch`, `visitQuickStates` / `VisitQuickState`.
  - Copy: `VISIT_MESSAGE_LABELS` (HV6's label function imports it), `VISIT_STEP_TITLES`, `VISIT_STEP_REASON_COPY`, `VISIT_INVITE_COPY`, `VISIT_RESEND_CONFIRM`, `VISIT_SEND_AGAIN_BLOCKED`, `VISIT_REPLY_MATCH_COPY`, `VISIT_STALE_EDIT_COPY`.
  - `VISIT_TEXT_FIELD_TOKENS`, `VISIT_ONLY_FIELDS`, `VISIT_QUICK_CHIP_COMMANDS`.
  - `deriveVisitMeter(facts)`, `meterStrips(meter)`, `meterAriaLabel(meter)`, `meterStatusLine(meter)`, `meterLegendLabels(meter)`, `decideDefaultTab(meter)`.
  - `describeVisitStep(step, now)`, `describeInvite(invite, summary)`, `isAutomaticStep(step)`, `stepReasonCopy(reason)`.
  - `checkVisitMessageEdit(templateKey, text)`, `sampleVisitMessageVars()`, `emptyVisitMessageVars(firstName)`, `visitQuickState(input)`, `visitQuickContext(input)`.

- [ ] **Step 1: Write the failing test**

Create `scripts/verify-visit-meter.ts`:

```ts
/* eslint-disable no-console */
import type { VisitMeterDetail, VisitMeterFacts, VisitSheetStep } from '@/shared/modules/meetings/conversations/types'
import type { ConversationMessageItem } from '@/shared/modules/voip/conversations/types'

import assert from 'node:assert/strict'

import { VISIT_MESSAGE_TEMPLATE_DEFAULTS } from '@/shared/modules/meetings/conversations/constants/templates'
import { checkVisitMessageEdit } from '@/shared/modules/meetings/conversations/lib/check-visit-message-edit'
import { decideDefaultTab } from '@/shared/modules/meetings/conversations/lib/decide-default-tab'
import { deriveVisitMeter } from '@/shared/modules/meetings/conversations/lib/derive-visit-meter'
import { describeInvite, describeVisitStep, isAutomaticStep } from '@/shared/modules/meetings/conversations/lib/describe-visit-step'
import { sampleVisitMessageVars } from '@/shared/modules/meetings/conversations/lib/sample-visit-message-vars'
import { meterAriaLabel, meterLegendLabels, meterStatusLine, meterStrips } from '@/shared/modules/meetings/conversations/lib/visit-meter-copy'
import { emptyVisitMessageVars, visitQuickContext, visitQuickState } from '@/shared/modules/meetings/conversations/lib/visit-quick-context'
import { QUICK_MESSAGE_DEFAULTS } from '@/shared/modules/voip/quick-messages/constants/defaults'
import { fillQuickMessage, pickQuickChips, quickMenuGroups } from '@/shared/modules/voip/quick-messages/lib/quick-messages'

const FRI_9AM = '2026-10-09T16:00:00.000Z'
const SAT_1109 = '2026-10-10T18:09:00.000Z'
const MON_6PM = '2026-10-12T01:00:00.000Z'

const facts: VisitMeterFacts = {
  summary: null,
  firstPageOpenAt: null,
  visitPageLive: false,
  homeownerConfirmedAt: null,
  homeownerConfirmedVia: null,
  confirmedAt: null,
  lastInbound: null,
  lastOutboundAt: null,
  reminder: { state: 'scheduled', plannedFor: MON_6PM, skipReason: null },
}

// deriveVisitMeter
assert.equal(deriveVisitMeter(facts).texted, 'not_sent')
assert.equal(deriveVisitMeter({ ...facts, summary: { status: 'pending', voipStatus: null, at: FRI_9AM } }).texted, 'sending')
assert.equal(deriveVisitMeter({ ...facts, summary: { status: 'sent', voipStatus: 'queued', at: FRI_9AM } }).texted, 'sending')
assert.equal(deriveVisitMeter({ ...facts, summary: { status: 'sent', voipStatus: 'sent', at: FRI_9AM } }).texted, 'delivered')
assert.equal(deriveVisitMeter({ ...facts, summary: { status: 'sent', voipStatus: 'undelivered', at: FRI_9AM } }).texted, 'failed')
assert.equal(deriveVisitMeter({ ...facts, summary: { status: 'failed', voipStatus: null, at: FRI_9AM } }).texted, 'failed')
const delivered = deriveVisitMeter({ ...facts, summary: { status: 'sent', voipStatus: 'delivered', at: FRI_9AM } })
assert.equal(delivered.textedAt, FRI_9AM)
assert.deepEqual(delivered.nextReminder, { at: MON_6PM })
assert.equal(deriveVisitMeter({ ...facts, reminder: { state: 'scheduled', plannedFor: MON_6PM, skipReason: 'paused' } }).nextReminder, 'skipped')
assert.equal(deriveVisitMeter({ ...facts, reminder: { state: 'skipped', plannedFor: MON_6PM, skipReason: null } }).nextReminder, 'skipped')
assert.equal(deriveVisitMeter({ ...facts, reminder: { state: 'sent', plannedFor: MON_6PM, skipReason: null } }).nextReminder, null)
assert.deepEqual(deriveVisitMeter({ ...facts, homeownerConfirmedAt: SAT_1109, homeownerConfirmedVia: 'sms_reply' }).confirmed, { via: 'sms_reply', at: SAT_1109 })
assert.deepEqual(deriveVisitMeter({ ...facts, homeownerConfirmedAt: SAT_1109, homeownerConfirmedVia: null }).confirmed, { via: 'in_app', at: SAT_1109 })
assert.deepEqual(deriveVisitMeter({ ...facts, confirmedAt: SAT_1109 }).confirmed, { via: 'office', at: SAT_1109 })
assert.deepEqual(deriveVisitMeter({ ...facts, lastInbound: { body: 'Thursday?', at: SAT_1109 }, lastOutboundAt: FRI_9AM }).waitingReply, { text: 'Thursday?', at: SAT_1109 })
assert.equal(deriveVisitMeter({ ...facts, lastInbound: { body: 'ok', at: FRI_9AM }, lastOutboundAt: SAT_1109 }).waitingReply, null)

// Strips, aria-label, status line
const meter = (patch: Partial<VisitMeterDetail>): VisitMeterDetail => ({ ...deriveVisitMeter(facts), ...patch })
assert.deepEqual(meterStrips(meter({})).map(strip => strip.tone), ['attention', 'idle', 'idle'])
assert.deepEqual(meterStrips(meter({ texted: 'delivered' })).map(strip => strip.tone), ['success', 'idle', 'pending'])
assert.deepEqual(meterStrips(meter({ texted: 'delivered', visitPageLive: true })).map(strip => strip.tone), ['success', 'pending', 'pending'])
assert.deepEqual(meterStrips(meter({ texted: 'delivered', opened: true, waitingReply: { text: 'Thu?', at: SAT_1109 } })).map(strip => strip.tone), ['success', 'success', 'action'])
assert.deepEqual(meterStrips(meter({ texted: 'sending' })).map(strip => strip.tone), ['pending', 'idle', 'idle'])
assert.deepEqual(meterStrips(meter({ texted: 'failed' })).map(strip => strip.tone), ['danger', 'idle', 'idle'])
assert.equal(meterAriaLabel(meter({ texted: 'delivered', opened: true })), '2 of 3 signals: Texted yes, Opened page yes, Confirmed not yet')
assert.equal(meterAriaLabel(meter({ texted: 'delivered', waitingReply: { text: 'x', at: SAT_1109 } })), '1 of 3 signals: Texted yes, Opened page not yet, Confirmed replied, no YES')

assert.deepEqual(meterStatusLine(meter({ texted: 'failed' })), { text: 'Visit summary failed', tone: 'danger' })
assert.deepEqual(meterStatusLine(meter({})), { text: 'Visit summary not sent', tone: 'attention' })
assert.deepEqual(meterStatusLine(meter({ texted: 'sending' })), { text: 'Sending visit summary…', tone: 'info' })
assert.deepEqual(meterStatusLine(meter({ texted: 'delivered', waitingReply: { text: 'Can we\n do  Thursday?', at: SAT_1109 } })), { text: 'Replied: "Can we do Thursday?"', tone: 'action' })
assert.deepEqual(meterStatusLine(meter({ texted: 'delivered', confirmed: { via: 'sms_reply', at: FRI_9AM } })), { text: 'Confirmed by text · Fri', tone: 'success' })
assert.deepEqual(meterStatusLine(meter({ texted: 'delivered', confirmed: { via: 'in_app', at: FRI_9AM } })), { text: 'Confirmed on the page · Fri', tone: 'success' })
assert.deepEqual(meterStatusLine(meter({ texted: 'delivered', confirmed: { via: 'office', at: FRI_9AM } })), { text: 'Confirmed by the office · Fri', tone: 'success' })
assert.deepEqual(meterStatusLine(meter({ texted: 'delivered' })), { text: 'Awaiting YES · reminder Sun 6:00 PM', tone: 'pending' })
assert.deepEqual(meterStatusLine(meter({ texted: 'delivered', nextReminder: 'skipped' })), { text: 'Awaiting YES · reminder skipped', tone: 'pending' })
assert.deepEqual(meterStatusLine(meter({ texted: 'delivered', nextReminder: null })), { text: 'Awaiting YES', tone: 'pending' })

assert.deepEqual(meterLegendLabels(meter({ texted: 'delivered', textedAt: FRI_9AM, openedAt: SAT_1109, opened: true })), { texted: 'Delivered Fri', opened: 'Sat 11:09 AM', confirmed: 'Not yet' })
assert.deepEqual(meterLegendLabels(meter({ texted: 'delivered', waitingReply: { text: 'x', at: SAT_1109 } })).confirmed, 'Replied, no YES')
assert.equal(decideDefaultTab(meter({})), 'sequence')
assert.equal(decideDefaultTab(meter({ waitingReply: { text: 'x', at: SAT_1109 } })), 'conversation')

// Steps
const step = (patch: Partial<VisitSheetStep>): VisitSheetStep => ({
  kind: 'visit_summary',
  plannedFor: null,
  state: 'not_sent',
  reason: 'never_sent',
  skipReason: null,
  late: false,
  variant: null,
  row: null,
  templateKey: 'visit_summary',
  body: VISIT_MESSAGE_TEMPLATE_DEFAULTS.visit_summary,
  overridden: false,
  staleOverrideFor: null,
  sentBody: null,
  deliveredAt: null,
  sentByFirstName: null,
  skippedBy: null,
  ...patch,
})
const now = new Date('2026-10-11T20:00:00.000Z')
const row = { kind: 'visit_summary' as const, status: 'sent' as const, reason: null, forScheduledFor: MON_6PM, createdAt: FRI_9AM }

assert.deepEqual(describeVisitStep(step({}), now), { title: 'Visit summary', status: 'Not sent yet', tone: 'attention', meta: [], actions: ['send', 'view', 'edit'], edited: false, staleEdit: null })
assert.equal(describeVisitStep(step({ reason: 'time_changed' }), now).status, 'Not sent for the new time')
assert.equal(describeVisitStep(step({ overridden: true }), now).edited, true)
assert.deepEqual(
  describeVisitStep(step({ state: 'sent', reason: null, row, deliveredAt: SAT_1109, sentByFirstName: 'Dana' }), now),
  { title: 'Visit summary', status: 'Delivered Sat 11:09 AM · Sent by Dana', tone: 'success', meta: [], actions: ['view', 'resend'], edited: false, staleEdit: null },
)
assert.equal(describeVisitStep(step({ state: 'failed', reason: 'twilio:30006', row }), now).status, 'Failed: landline or can\'t receive texts')
assert.deepEqual(describeVisitStep(step({ state: 'failed', reason: 'twilio:30006', row }), now).actions, ['view', 'editPhone', 'sendAgain'])
assert.equal(describeVisitStep(step({ state: 'failed', reason: 'sms_disabled', row }), now).status, 'Failed: texting is switched off here')
assert.equal(describeVisitStep(step({ kind: 'day_before_reminder', templateKey: 'day_before_reminder_unconfirmed', state: 'failed', reason: 'send_error', row }), now).status, 'Failed: the send failed')

const reminder = (patch: Partial<VisitSheetStep>) => step({ kind: 'day_before_reminder', templateKey: 'day_before_reminder_unconfirmed', plannedFor: MON_6PM, state: 'scheduled', reason: null, variant: 'unconfirmed', ...patch })
assert.deepEqual(describeVisitStep(reminder({}), now), { title: 'Day-before reminder', status: 'Sends Sun 6:00 PM', tone: 'pending', meta: ['Asks them to reply YES.'], actions: ['view', 'edit', 'skip'], edited: false, staleEdit: null })
assert.equal(describeVisitStep(reminder({ skipReason: 'paused' }), now).status, 'Won\'t send: this text is paused for the team')
assert.deepEqual(describeVisitStep(reminder({ state: 'due', late: true }), now).actions, ['skip'])
assert.equal(describeVisitStep(reminder({ state: 'due', late: true }), now).status, 'Late: the run has not sent it')
const flipped = reminder({ templateKey: 'day_before_reminder_confirmed', variant: 'confirmed', staleOverrideFor: 'day_before_reminder_unconfirmed' })
assert.equal(describeVisitStep(flipped, now).staleEdit, 'Your edit was for the unconfirmed version, so the default goes out.')
const skippedRow = { ...row, kind: 'day_before_reminder' as const, status: 'skipped' as const, reason: 'manual' as const }
const skipped = describeVisitStep(reminder({ state: 'skipped', reason: 'manual', row: skippedRow, skippedBy: { firstName: 'Dana', at: FRI_9AM } }), now)
assert.equal(skipped.status, 'Skipped by Dana')
assert.deepEqual(skipped.actions, ['undo'])
assert.ok(skipped.meta.includes('Undo before it is due and it goes out as planned.'))
assert.deepEqual(describeVisitStep(reminder({ state: 'skipped', reason: 'manual', row: skippedRow, skippedBy: null }), new Date('2026-10-13T00:00:00.000Z')).actions, [])
assert.equal(describeVisitStep(step({ kind: 'rep_confirmation', templateKey: 'rep_confirmation', state: 'not_applicable', reason: 'no_rep' }), now).status, 'Won\'t send: no specialist is on the visit')
assert.equal(isAutomaticStep(reminder({})), true)
assert.equal(isAutomaticStep(step({})), false)

// Invite
assert.equal(describeInvite({ invitedAt: null, refusedAt: null }, step({})).status, 'Goes out with the visit summary')
assert.equal(describeInvite({ invitedAt: FRI_9AM, refusedAt: null }, step({})).status, 'Sent Fri 9:00 AM')
assert.equal(describeInvite({ invitedAt: FRI_9AM, refusedAt: SAT_1109 }, step({})).editEmail, true)
assert.equal(describeInvite({ invitedAt: null, refusedAt: null }, step({ state: 'sent', row })).status, 'Not sent: there is no email on file')

// The per-visit editor's check
const rep = checkVisitMessageEdit('rep_confirmation', 'Morning [First name], see you between [Arrival window].')
assert.deepEqual(rep.missing, ['[Specialist name]', '[Visit link]'])
assert.equal(rep.body, 'Morning {{first_name}}, see you between {{arrival_window}}.')
const typo = checkVisitMessageEdit('confirmation_reply', 'Thanks [First name]! See you [Visit date] at [Visit tme].')
assert.deepEqual(typo.missing, ['[Visit time]'])
assert.ok(typo.warnings.includes('[Visit tme] isn\'t a field, so it goes out exactly as typed.'))
const pronoun = checkVisitMessageEdit('day_before_reminder_unconfirmed', 'Hi [First name], he will see you at [Visit time]: [Visit link]. Reply YES')
assert.deepEqual(pronoun.missing, [])
assert.ok(pronoun.warnings.includes('Name the specialist with [Specialist name] instead of a pronoun.'))
assert.deepEqual(checkVisitMessageEdit('confirmation_reply', '').errors, ['The text is empty.'])

// The visit's quick-message context
const vars = sampleVisitMessageVars()
const messages = QUICK_MESSAGE_DEFAULTS.map((draft, index) => ({ ...draft, id: draft.command, sortOrder: index }))
const outbound: ConversationMessageItem = { id: 'o', direction: 'outbound', source: { type: 'system', label: 'Visit summary' }, body: 'x', status: 'delivered', at: FRI_9AM, failureReason: null }
const inbound: ConversationMessageItem = { ...outbound, id: 'i', direction: 'inbound', source: { type: 'homeowner' }, status: 'received', at: SAT_1109 }
const visit = { vars, confirmed: false }

assert.equal(visitQuickState({ hasCustomer: false, visit: null, items: [] }), 'unknown_number')
assert.equal(visitQuickState({ hasCustomer: true, visit: null, items: [] }), 'no_visit')
assert.equal(visitQuickState({ hasCustomer: true, visit, items: [outbound, inbound] }), 'waiting_reply')
assert.equal(visitQuickState({ hasCustomer: true, visit, items: [inbound, outbound] }), 'unconfirmed')
assert.equal(visitQuickState({ hasCustomer: true, visit: { ...visit, confirmed: true }, items: [] }), 'confirmed')

const unconfirmed = visitQuickContext({ customerFirstName: 'Maria', hasCustomer: true, visit, items: [] })
assert.deepEqual(pickQuickChips(messages, unconfirmed).map(message => message.command), ['confirm', 'link', 'joining', 'how'])
const noLink = visitQuickContext({ customerFirstName: 'Maria', hasCustomer: true, visit: { ...visit, vars: { ...vars, visitLink: '' } }, items: [] })
assert.deepEqual(pickQuickChips(messages, noLink).map(message => message.command), ['confirm', 'joining'])
const waiting = visitQuickContext({ customerFirstName: 'Maria', hasCustomer: true, visit, items: [outbound, inbound] })
assert.deepEqual(pickQuickChips(messages, waiting).map(message => message.command), ['newtime', 'moved', 'link'])
const unknown = visitQuickContext({ customerFirstName: null, hasCustomer: false, visit: null, items: [] })
assert.deepEqual(pickQuickChips(messages, unknown).map(message => message.command), ['who'])
const unknownMenu = quickMenuGroups(messages, unknown, '')
assert.deepEqual(unknownMenu.map(group => group.groupName), ['Confirm', 'Reschedule', 'Before the visit', 'Unknown number'])
assert.equal(unknownMenu[0].items.find(item => item.message.command === 'confirm')?.disabledReason, 'Needs a visit')
assert.equal(unknownMenu[0].items.find(item => item.message.command === 'joining')?.disabledReason, null)
assert.equal(fillQuickMessage(messages[0].body, unconfirmed), 'Hi Maria, just checking we\'re still on for Wed, Oct 7 at 10:00 AM. Reply YES to confirm.')
assert.equal(emptyVisitMessageVars('Maria').visitLink, '')

console.log('✅ visit meter, steps, editor check and quick context verified')
```

- [ ] **Step 2: Run it to see it fail**

Run: `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-meter.ts`
Expected: FAIL ("Cannot find module").

The fixtures are fixed instants. `MON_6PM` (01:00 UTC on Mon Oct 12) is Sun Oct 11, 6:00 PM in Los Angeles, which is why the expected copy says "Sun 6:00 PM". Fix the code, not the fixture, unless the fixture's own arithmetic is wrong.

- [ ] **Step 3: The const arrays and their types**

Create `constants/visit-meter.ts`:

```ts
export const visitMeterSignals = ['texted', 'opened', 'confirmed'] as const
export type VisitMeterSignal = (typeof visitMeterSignals)[number]

export const visitTextedStates = ['not_sent', 'sending', 'delivered', 'failed'] as const
export type VisitTextedState = (typeof visitTextedStates)[number]

export const visitSheetTabs = ['sequence', 'conversation'] as const
export type VisitSheetTab = (typeof visitSheetTabs)[number]

export const VISIT_METER_SIGNAL_LABELS: Record<VisitMeterSignal, string> = {
  texted: 'Texted',
  opened: 'Opened page',
  confirmed: 'Confirmed',
}
```

Create `constants/visit-steps.ts`:

```ts
export const visitStepActionIds = ['send', 'resend', 'sendAgain', 'view', 'edit', 'skip', 'undo', 'editPhone'] as const
export type VisitStepActionId = (typeof visitStepActionIds)[number]

export const visitStepPanels = ['view', 'edit'] as const
/** Which panel a sequence row has open, if any. */
export type VisitStepPanel = (typeof visitStepPanels)[number] | null

export const visitReplyMatches = ['matched', 'unmatched'] as const
export type VisitReplyMatch = (typeof visitReplyMatches)[number]
```

Create `constants/visit-quick-messages.ts`:

```ts
export const visitQuickStates = ['unknown_number', 'waiting_reply', 'unconfirmed', 'confirmed', 'no_visit'] as const
export type VisitQuickState = (typeof visitQuickStates)[number]

/** Which quick messages a conversation's chips offer, in order. The first ones it can fill show. */
export const VISIT_QUICK_CHIP_COMMANDS: Record<VisitQuickState, readonly string[]> = {
  unknown_number: ['who'],
  waiting_reply: ['newtime', 'moved', 'link'],
  unconfirmed: ['confirm', 'link', 'joining', 'how'],
  confirmed: ['joining', 'how', 'link'],
  no_visit: [],
}
```

Create `constants/visit-text-fields.ts`:

```ts
import { VISIT_MESSAGE_TOKENS } from '@/shared/modules/meetings/conversations/constants/templates'

/** The fields staff type into a visit text or a quick message. The visit note is set on the meeting and said once, in the summary. */
export const VISIT_TEXT_FIELD_TOKENS = VISIT_MESSAGE_TOKENS.filter(token => token.token !== 'visit_note')

/** The fields only a visit can fill. A conversation without one says "Needs a visit". */
export const VISIT_ONLY_FIELDS: readonly string[] = ['coordinator_name', 'specialist_name', 'visit_date', 'visit_time', 'arrival_window', 'visit_link']
```

- [ ] **Step 4: The copy**

Create `constants/visit-step-copy.ts`:

```ts
import type { MeetingMessageKind, VisitMessageSequenceKind, VisitMessageSkipReason, VisitMessageTemplateKey, VisitStepReason } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitReplyMatch } from '@/shared/modules/meetings/conversations/constants/visit-steps'

/** The header on a visit text in a conversation, and the title of its sequence row. HV6's label lookup reads it too. */
export const VISIT_MESSAGE_LABELS: Record<MeetingMessageKind, string> = {
  visit_summary: 'Visit summary',
  day_before_reminder: 'Day-before reminder',
  rep_confirmation: 'Rep confirmation',
  confirmation_reply: 'Automatic reply',
}

export const VISIT_STEP_TITLES: Record<VisitMessageSequenceKind, string> = {
  visit_summary: VISIT_MESSAGE_LABELS.visit_summary,
  day_before_reminder: VISIT_MESSAGE_LABELS.day_before_reminder,
  rep_confirmation: VISIT_MESSAGE_LABELS.rep_confirmation,
}

/** Planner reasons and skip reasons in a dispatcher's words. A Twilio code goes through `twilioFailureCopy`. */
export const VISIT_STEP_REASON_COPY: Record<VisitStepReason | VisitMessageSkipReason, string> = {
  never_sent: 'it has not gone out',
  time_changed: 'the visit time changed after it went out',
  project_meeting: 'this is a project meeting',
  outcome_decided: 'the visit already has an outcome',
  booked_after_run: 'the visit was booked after this text was due',
  no_record: 'nothing went out when it was due',
  no_rep: 'no specialist is on the visit',
  before_9am: 'the visit starts before 9:00 AM',
  send_interrupted: 'the send was interrupted',
  sms_disabled: 'texting is switched off here',
  send_error: 'the send failed',
  no_main_line: 'no main line is configured',
  booked_after_noon: 'the visit summary went out after noon the day before',
  paused: 'this text is paused for the team',
  no_phone: 'there is no phone on file',
  dnc: 'the customer is on Do Not Contact',
  manual: 'skipped by hand',
}

export const VISIT_REMINDER_VARIANT_COPY = {
  unconfirmed: 'Asks them to reply YES.',
  confirmed: 'The \'see you tomorrow\' version: they already confirmed.',
} as const

/** Which wording an orphaned day-before edit was written for. */
export const VISIT_STALE_EDIT_COPY: Partial<Record<VisitMessageTemplateKey, string>> = {
  day_before_reminder_unconfirmed: 'Your edit was for the unconfirmed version, so the default goes out.',
  day_before_reminder_confirmed: 'Your edit was for the confirmed version, so the default goes out.',
}

export const VISIT_STEP_UNDO_META = 'Undo before it is due and it goes out as planned.'

export const VISIT_STEP_LATE = 'Late: the run has not sent it'

export const VISIT_SEND_AGAIN_BLOCKED = 'Change the phone first: this number did not take the text.'

export const VISIT_INVITE_COPY = {
  title: 'Calendar invite',
  pending: 'Goes out with the visit summary',
  sentMeta: 'Google added them as a guest, so time changes and a cancellation reach them from Google.',
  refused: 'Google rejected the email on file',
  refusedMeta: 'The event is on the calendar without them; fix the email and the next sync adds them.',
  noEmail: 'Not sent: there is no email on file',
} as const

export const VISIT_RESEND_CONFIRM = {
  title: 'Resend the visit summary?',
  message: 'They get the visit summary again, with their visit page link.',
  confirmLabel: 'Resend',
  confirmVariant: 'default' as const,
}

export const VISIT_REPLY_MATCH_COPY: Record<VisitReplyMatch, string> = {
  matched: 'Matched as YES: visit confirmed',
  unmatched: 'Didn\'t confirm this visit time',
}

export const VISIT_COMING_UP_LABEL = 'Coming up'

export const VISIT_CONVERSATION_EMPTY_SUFFIX = 'The visit summary will be the first.'
```

If `kinds.ts` names any of `MeetingMessageKind`, `VisitMessageSequenceKind`, `VisitMessageSkipReason`, `VisitMessageTemplateKey` or `VisitStepReason` differently, STOP and report. If `VISIT_STEP_REASON_COPY` fails `tsc` because `visitStepReasons` has a member this map lacks, add that member with plain wording and say so in the report.

- [ ] **Step 5: Append the contract types and delete the confirmation track**

In `types.ts`, delete the `ConfirmationTrack` interface. Delete `lib/derive-confirmation-track.ts` with `git rm`. Then `grep -rn "ConfirmationTrack\|deriveConfirmationTrack" src scripts` must print nothing.

Add these imports to `types.ts`, merged with its existing `import type` lines (lint sorts them):

```ts
import type { VoipMessageStatus } from '@/shared/constants/enums/voip'
import type { HomeownerConfirmation } from '@/shared/constants/enums/meetings'
import type { StatusTone } from '@/shared/constants/status-tones'
import type { PausableVisitMessageKind, VisitMessageSequenceKind, VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitMeterSignal, VisitTextedState } from '@/shared/modules/meetings/conversations/constants/visit-meter'
import type { VisitReplyMatch, VisitStepActionId } from '@/shared/modules/meetings/conversations/constants/visit-steps'
import type { TextingBlockedReason } from '@/shared/modules/voip/conversations/constants/texting'
```

Append at the end of `types.ts`:

```ts
/** The homeowner's three signals for a visit, in the order they happen. A list computes it in batched queries. */
export interface VisitMeter {
  texted: VisitTextedState
  opened: boolean
  /** False until the home visit page ships, so the Opened strip never waits on a page nobody can open. */
  visitPageLive: boolean
  confirmed: { via: HomeownerConfirmation | 'office', at: string } | null
  /** An inbound text with nothing sent after it. */
  waitingReply: { text: string, at: string } | null
  nextReminder: { at: string } | null | 'skipped'
}

/** The meter with the times the visit sheet prints under each strip. */
export interface VisitMeterDetail extends VisitMeter {
  textedAt: string | null
  openedAt: string | null
}

/** What `deriveVisitMeter` reads. The DAL gathers these per meeting, for its current time. */
export interface VisitMeterFacts {
  /** The summary's step for the current time, with Twilio's latest status for its text. `at` is when it was delivered, else when it was sent. */
  summary: { status: 'pending' | 'sent' | 'failed', voipStatus: VoipMessageStatus | null, at: string } | null
  firstPageOpenAt: string | null
  visitPageLive: boolean
  homeownerConfirmedAt: string | null
  homeownerConfirmedVia: HomeownerConfirmation | null
  confirmedAt: string | null
  lastInbound: { body: string, at: string } | null
  lastOutboundAt: string | null
  reminder: Pick<VisitMessageStep, 'state' | 'plannedFor' | 'skipReason'> | null
}

export interface VisitMeterStrip {
  signal: VisitMeterSignal
  label: string
  tone: StatusTone
  /** How the aria-label says this signal: "yes", "not yet", "sending", "failed", "replied, no YES". */
  spoken: string
  done: boolean
}

/** A step as the visit sheet reads it: the planner's step plus its wording and who did what. */
export interface VisitSheetStep extends VisitMessageStep {
  templateKey: VisitMessageTemplateKey
  /** This visit's saved edit for `templateKey` if there is one, else the team template, in `{{token}}` form. */
  body: string
  overridden: boolean
  /** The other day-before wording's saved edit, which will not go out now that the wording has flipped. */
  staleOverrideFor: VisitMessageTemplateKey | null
  /** The text exactly as it went out, once sent. */
  sentBody: string | null
  deliveredAt: string | null
  sentByFirstName: string | null
  skippedBy: { firstName: string | null, at: string } | null
}

/** A conversation the visit is linked to, as far as the viewer's lines reach. */
export interface VisitSheetConversation {
  conversationId: string
  line: { id: string, label: string }
  isMainLine: boolean
  messageCount: number
}

/** A visit text still to go out, shown at the end of the conversation. */
export interface ComingUpItem {
  kind: PausableVisitMessageKind
  meetingId: string
  plannedFor: string
  /** Rendered for this visit, as it would go out now. */
  body: string
}

export interface VisitSheetData {
  meetingId: string
  customerId: string | null
  customerName: string | null
  scheduledFor: string
  meter: VisitMeterDetail
  steps: VisitSheetStep[]
  invite: { invitedAt: string | null, refusedAt: string | null }
  /** This visit's values, for the editor's preview and the quick messages. */
  vars: VisitMessageVars
  /** False while the phone that failed is still the one on file, so Send again would fail the same way. */
  phoneChangedSinceFailure: boolean
  texting: { ok: true } | { ok: false, reason: TextingBlockedReason }
  /** Main line first. */
  conversations: VisitSheetConversation[]
  comingUp: ComingUpItem[]
  /** Keyed by the inbound text's id: whether that YES confirmed this visit. */
  replyMatches: Record<string, VisitReplyMatch>
}

export interface VisitStepView {
  title: string
  status: string
  tone: StatusTone
  meta: string[]
  actions: VisitStepActionId[]
  /** An editable step whose text was changed for this visit. */
  edited: boolean
  /** Set when an edit was made for the other wording and will not go out. */
  staleEdit: string | null
}

export interface VisitInviteView {
  status: string
  meta: string | null
  tone: StatusTone
  editEmail: boolean
}

export interface VisitStepHandlers {
  onSend: (mode: 'send' | 'resend') => Promise<void>
  onSkip: (kind: PausableVisitMessageKind) => Promise<void>
  onUndo: (kind: PausableVisitMessageKind) => Promise<void>
  onSaveText: (templateKey: VisitMessageTemplateKey, body: string) => Promise<void>
  onResetText: (templateKey: VisitMessageTemplateKey) => Promise<void>
  onEditPhone: () => void
  onEditEmail: () => void
}
```

`VisitMessageStep`, `VisitMessageVars` and `VisitMessageSequenceKind` are already in scope in `types.ts` (HV6's). Keep `VisitMessageSequenceKind` in the import only if `tsc` reports it unused-free; `pnpm eslint --fix` drops an unused import.

- [ ] **Step 6: The meter**

Create `lib/derive-visit-meter.ts`:

```ts
import type { VisitMeter, VisitMeterDetail, VisitMeterFacts } from '@/shared/modules/meetings/conversations/types'

function textedFrom(summary: VisitMeterFacts['summary']): VisitMeter['texted'] {
  if (!summary) {
    return 'not_sent'
  }
  if (summary.status === 'failed' || summary.voipStatus === 'failed' || summary.voipStatus === 'undelivered') {
    return 'failed'
  }
  // Many carriers never return a delivery receipt, so a text Twilio handed on (`sent`) counts as delivered.
  if (summary.status === 'pending' || summary.voipStatus === 'queued') {
    return 'sending'
  }
  return 'delivered'
}

function reminderFrom(reminder: VisitMeterFacts['reminder']): VisitMeter['nextReminder'] {
  if (!reminder) {
    return null
  }
  if (reminder.state === 'skipped') {
    return 'skipped'
  }
  if ((reminder.state === 'scheduled' || reminder.state === 'due') && reminder.plannedFor) {
    return reminder.skipReason ? 'skipped' : { at: reminder.plannedFor }
  }
  return null
}

/** The meter from one meeting's facts. Pure, so the list query and the visit sheet read the same answer. */
export function deriveVisitMeter(facts: VisitMeterFacts): VisitMeterDetail {
  const texted = textedFrom(facts.summary)
  // A homeowner confirmation from before the page recorded its channel can only have come from the page.
  const confirmed = facts.homeownerConfirmedAt
    ? { via: facts.homeownerConfirmedVia ?? 'in_app', at: facts.homeownerConfirmedAt }
    : facts.confirmedAt ? { via: 'office' as const, at: facts.confirmedAt } : null
  const reply = facts.lastInbound
  const unanswered = reply !== null && (facts.lastOutboundAt === null || Date.parse(reply.at) > Date.parse(facts.lastOutboundAt))

  return {
    texted,
    textedAt: texted === 'delivered' ? facts.summary?.at ?? null : null,
    opened: facts.firstPageOpenAt !== null,
    openedAt: facts.firstPageOpenAt,
    visitPageLive: facts.visitPageLive,
    confirmed,
    waitingReply: unanswered ? { text: reply.body, at: reply.at } : null,
    nextReminder: reminderFrom(facts.reminder),
  }
}
```

Create `lib/visit-meter-copy.ts`:

```ts
import type { StatusTone } from '@/shared/constants/status-tones'
import type { VisitMeterSignal } from '@/shared/modules/meetings/conversations/constants/visit-meter'
import type { VisitMeter, VisitMeterDetail, VisitMeterStrip } from '@/shared/modules/meetings/conversations/types'

import { formatBusinessWeekday, formatBusinessWeekdayTime } from '@/shared/lib/business-time'
import { VISIT_METER_SIGNAL_LABELS, visitMeterSignals } from '@/shared/modules/meetings/conversations/constants/visit-meter'

type StripState = Pick<VisitMeterStrip, 'tone' | 'spoken' | 'done'>

const DONE: StripState = { tone: 'success', spoken: 'yes', done: true }

const TEXTED_STATE: Record<VisitMeter['texted'], StripState> = {
  delivered: DONE,
  sending: { tone: 'pending', spoken: 'sending', done: false },
  failed: { tone: 'danger', spoken: 'failed', done: false },
  // Orange, not grey: the office owes this one.
  not_sent: { tone: 'attention', spoken: 'not yet', done: false },
}

const CONFIRMED_BY: Record<NonNullable<VisitMeter['confirmed']>['via'], string> = {
  sms_reply: 'Confirmed by text',
  in_app: 'Confirmed on the page',
  office: 'Confirmed by the office',
}

function stripState(meter: VisitMeter, signal: VisitMeterSignal): StripState {
  const delivered = meter.texted === 'delivered'
  if (signal === 'texted') {
    return TEXTED_STATE[meter.texted]
  }
  if (signal === 'opened') {
    return meter.opened ? DONE : { tone: delivered && meter.visitPageLive ? 'pending' : 'idle', spoken: 'not yet', done: false }
  }
  if (meter.confirmed) {
    return DONE
  }
  if (meter.waitingReply) {
    return { tone: 'action', spoken: 'replied, no YES', done: false }
  }
  return { tone: delivered ? 'pending' : 'idle', spoken: 'not yet', done: false }
}

export function meterStrips(meter: VisitMeter): VisitMeterStrip[] {
  return visitMeterSignals.map(signal => ({ signal, label: VISIT_METER_SIGNAL_LABELS[signal], ...stripState(meter, signal) }))
}

/** "2 of 3 signals: Texted yes, Opened page not yet, Confirmed not yet" */
export function meterAriaLabel(meter: VisitMeter): string {
  const strips = meterStrips(meter)
  const done = strips.filter(strip => strip.done).length
  return `${done} of ${strips.length} signals: ${strips.map(strip => `${strip.label} ${strip.spoken}`).join(', ')}`
}

/** The card's one line. First match wins, in the order a dispatcher has to act on them. */
export function meterStatusLine(meter: VisitMeter): { text: string, tone: StatusTone } {
  if (meter.texted === 'failed') {
    return { text: 'Visit summary failed', tone: 'danger' }
  }
  if (meter.texted === 'not_sent') {
    return { text: 'Visit summary not sent', tone: 'attention' }
  }
  if (meter.texted === 'sending') {
    return { text: 'Sending visit summary…', tone: 'info' }
  }
  if (meter.waitingReply) {
    return { text: `Replied: "${meter.waitingReply.text.replace(/\s+/g, ' ').trim()}"`, tone: 'action' }
  }
  if (meter.confirmed) {
    return { text: `${CONFIRMED_BY[meter.confirmed.via]} · ${formatBusinessWeekday(meter.confirmed.at)}`, tone: 'success' }
  }
  if (meter.nextReminder === 'skipped') {
    return { text: 'Awaiting YES · reminder skipped', tone: 'pending' }
  }
  return { text: meter.nextReminder ? `Awaiting YES · reminder ${formatBusinessWeekdayTime(meter.nextReminder.at)}` : 'Awaiting YES', tone: 'pending' }
}

/** The words under each strip in the visit sheet: "Delivered Fri", "Sat 11:09 AM", "Not yet". */
export function meterLegendLabels(meter: VisitMeterDetail): Record<VisitMeterSignal, string> {
  const texted: Record<VisitMeter['texted'], string> = {
    delivered: meter.textedAt ? `Delivered ${formatBusinessWeekday(meter.textedAt)}` : 'Delivered',
    sending: 'Sending…',
    failed: 'Failed',
    not_sent: 'Not yet',
  }
  return {
    texted: texted[meter.texted],
    opened: meter.openedAt ? formatBusinessWeekdayTime(meter.openedAt) : 'Not yet',
    confirmed: meter.confirmed ? formatBusinessWeekdayTime(meter.confirmed.at) : meter.waitingReply ? 'Replied, no YES' : 'Not yet',
  }
}
```

Create `lib/decide-default-tab.ts`:

```ts
import type { VisitSheetTab } from '@/shared/modules/meetings/conversations/constants/visit-meter'
import type { VisitMeter } from '@/shared/modules/meetings/conversations/types'

/** A reply waiting for an answer opens the conversation; anything else opens the sequence. */
export function decideDefaultTab(meter: VisitMeter): VisitSheetTab {
  return meter.waitingReply ? 'conversation' : 'sequence'
}
```

- [ ] **Step 7: The step rows' words**

Create `lib/describe-visit-step.ts`:

```ts
import type { StatusTone } from '@/shared/constants/status-tones'
import type { PausableVisitMessageKind } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitStepActionId } from '@/shared/modules/meetings/conversations/constants/visit-steps'
import type { VisitInviteView, VisitSheetData, VisitSheetStep, VisitStepReasonCode, VisitStepView } from '@/shared/modules/meetings/conversations/types'

import { formatBusinessWeekdayTime } from '@/shared/lib/business-time'
import { pausableVisitMessageKinds } from '@/shared/modules/meetings/conversations/constants/kinds'
import {
  VISIT_INVITE_COPY,
  VISIT_REMINDER_VARIANT_COPY,
  VISIT_STALE_EDIT_COPY,
  VISIT_STEP_LATE,
  VISIT_STEP_REASON_COPY,
  VISIT_STEP_TITLES,
  VISIT_STEP_UNDO_META,
} from '@/shared/modules/meetings/conversations/constants/visit-step-copy'
import { isTwilioFailureCode, twilioFailureCopy } from '@/shared/modules/voip/messages/lib/describe-twilio-failure'

export function stepReasonCopy(reason: VisitStepReasonCode | null): string {
  if (!reason) {
    return 'no reason was recorded'
  }
  return isTwilioFailureCode(reason) ? twilioFailureCopy(reason) : VISIT_STEP_REASON_COPY[reason]
}

export function isAutomaticStep(step: VisitSheetStep): step is VisitSheetStep & { kind: PausableVisitMessageKind } {
  return (pausableVisitMessageKinds as readonly string[]).includes(step.kind)
}

/** One sequence row's words, tone and buttons, from the planner's state. */
export function describeVisitStep(step: VisitSheetStep, now: Date): VisitStepView {
  const isSummary = step.kind === 'visit_summary'
  const live = step.state === 'scheduled' || step.state === 'due'
  const meta: string[] = []
  if (step.kind === 'day_before_reminder' && step.variant && live && !step.skipReason) {
    meta.push(VISIT_REMINDER_VARIANT_COPY[step.variant])
  }
  const editable = isSummary ? step.state === 'not_sent' : step.state === 'scheduled' && !step.skipReason
  const view = (status: string, tone: StatusTone, actions: VisitStepActionId[]): VisitStepView => ({
    title: VISIT_STEP_TITLES[step.kind],
    status,
    tone,
    meta,
    actions,
    edited: editable && step.overridden,
    staleEdit: live && step.staleOverrideFor ? VISIT_STALE_EDIT_COPY[step.staleOverrideFor] ?? null : null,
  })

  switch (step.state) {
    case 'sent': {
      const at = step.deliveredAt ?? step.row?.createdAt ?? null
      const by = isSummary && step.sentByFirstName ? ` · Sent by ${step.sentByFirstName}` : ''
      return view(`${step.deliveredAt ? 'Delivered' : 'Sent'}${at ? ` ${formatBusinessWeekdayTime(at)}` : ''}${by}`, 'success', isSummary ? ['view', 'resend'] : ['view'])
    }
    case 'sending':
      return view('Sending…', 'info', ['view'])
    case 'failed':
      return view(`Failed: ${stepReasonCopy(step.reason)}`, 'danger', isSummary ? ['view', 'editPhone', 'sendAgain'] : ['view'])
    case 'skipped': {
      if (step.row?.reason !== 'manual') {
        return view(`Skipped: ${stepReasonCopy(step.reason)}`, 'idle', [])
      }
      const canUndo = step.plannedFor !== null && now.getTime() < Date.parse(step.plannedFor)
      if (canUndo) {
        meta.push(VISIT_STEP_UNDO_META)
      }
      return view(`Skipped by ${step.skippedBy?.firstName ?? 'a teammate'}`, 'idle', canUndo ? ['undo'] : [])
    }
    case 'scheduled':
      if (step.skipReason) {
        return view(`Won't send: ${stepReasonCopy(step.skipReason)}`, 'idle', ['view'])
      }
      return view(`Sends ${step.plannedFor ? formatBusinessWeekdayTime(step.plannedFor) : 'soon'}`, 'pending', ['view', 'edit', 'skip'])
    case 'due':
      if (step.skipReason) {
        return view(`Won't send: ${stepReasonCopy(step.skipReason)}`, 'idle', [])
      }
      return view(step.late ? VISIT_STEP_LATE : 'Sending now', step.late ? 'attention' : 'info', ['skip'])
    case 'not_applicable':
      return view(`Won't send: ${stepReasonCopy(step.reason)}`, 'idle', [])
    case 'not_sent':
      if (isSummary) {
        return view(step.reason === 'time_changed' ? 'Not sent for the new time' : 'Not sent yet', 'attention', ['send', 'view', 'edit'])
      }
      return view(`Not sent: ${stepReasonCopy(step.reason)}`, 'idle', [])
  }
}

export function describeInvite(invite: VisitSheetData['invite'], summary: VisitSheetStep | undefined): VisitInviteView {
  if (invite.refusedAt) {
    return { status: VISIT_INVITE_COPY.refused, meta: VISIT_INVITE_COPY.refusedMeta, tone: 'danger', editEmail: true }
  }
  if (invite.invitedAt) {
    return { status: `Sent ${formatBusinessWeekdayTime(invite.invitedAt)}`, meta: VISIT_INVITE_COPY.sentMeta, tone: 'success', editEmail: false }
  }
  if (summary?.state === 'sent') {
    return { status: VISIT_INVITE_COPY.noEmail, meta: null, tone: 'idle', editEmail: true }
  }
  return { status: VISIT_INVITE_COPY.pending, meta: null, tone: 'idle', editEmail: false }
}
```

If HV6's `VisitMessageStep.state` union has a member this `switch` does not handle, `tsc` reports a missing return: STOP and report rather than add a `default`.

- [ ] **Step 8: The editor's check, sample values and the quick-message context**

Create `lib/check-visit-message-edit.ts`:

```ts
import type { VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'

import { VISIT_MESSAGE_REQUIRED_TOKENS, VISIT_MESSAGE_TOKENS } from '@/shared/modules/meetings/conversations/constants/templates'
import { validateVisitMessageTemplate } from '@/shared/modules/meetings/conversations/lib/validate-visit-message-template'
import { unknownFieldWarning } from '@/shared/modules/voip/core/lib/sms-editor-copy'
import { fromFieldLabels, listMergeTokens, toFieldLabels, unknownFieldLabels } from '@/shared/services/voip/lib/sms-merge-template'

export interface VisitMessageEditCheck {
  /** The edit in `{{token}}` form, ready to save. */
  body: string
  /** Required fields the edit removed, as `[Label]`. */
  missing: string[]
  errors: string[]
  warnings: string[]
}

/** The validator's verdict on a `[Field]`-form edit, with its messages in the same `[Field]` words the editor shows. */
export function checkVisitMessageEdit(templateKey: VisitMessageTemplateKey, text: string): VisitMessageEditCheck {
  const body = fromFieldLabels(text, VISIT_MESSAGE_TOKENS)
  const { errors, warnings } = validateVisitMessageTemplate(templateKey, body)
  const used = listMergeTokens(body)
  const missing = VISIT_MESSAGE_REQUIRED_TOKENS[templateKey]
    .filter(token => !used.includes(token))
    .map(token => `[${VISIT_MESSAGE_TOKENS.find(candidate => candidate.token === token)?.label ?? token}]`)

  return {
    body,
    missing,
    errors: errors.filter(issue => issue.code !== 'missing_token').map(issue => toFieldLabels(issue.message, VISIT_MESSAGE_TOKENS)),
    warnings: [
      ...warnings.map(issue => toFieldLabels(issue.message, VISIT_MESSAGE_TOKENS)),
      ...unknownFieldLabels(text, VISIT_MESSAGE_TOKENS).map(unknownFieldWarning),
    ],
  }
}
```

Create `lib/sample-visit-message-vars.ts`:

```ts
import type { VisitMessageVars } from '@/shared/modules/meetings/conversations/types'

import { VISIT_MESSAGE_TOKENS } from '@/shared/modules/meetings/conversations/constants/templates'

function sample(token: string): string {
  return VISIT_MESSAGE_TOKENS.find(candidate => candidate.token === token)?.sample ?? ''
}

/** The tokens' own samples as one visit, for previews that have no real visit behind them. */
export function sampleVisitMessageVars(): VisitMessageVars {
  return {
    firstName: sample('first_name'),
    coordinatorName: sample('coordinator_name'),
    specialistName: sample('specialist_name'),
    visitDate: sample('visit_date'),
    visitTime: sample('visit_time'),
    arrivalWindow: sample('arrival_window'),
    visitLink: sample('visit_link'),
    visitNote: '',
  }
}
```

Create `lib/visit-quick-context.ts`:

```ts
import type { VisitQuickState } from '@/shared/modules/meetings/conversations/constants/visit-quick-messages'
import type { VisitMessageVars } from '@/shared/modules/meetings/conversations/types'
import type { ConversationMessageItem } from '@/shared/modules/voip/conversations/types'
import type { QuickMessageContext } from '@/shared/modules/voip/quick-messages/types'

import { VISIT_QUICK_CHIP_COMMANDS } from '@/shared/modules/meetings/conversations/constants/visit-quick-messages'
import { VISIT_ONLY_FIELDS, VISIT_TEXT_FIELD_TOKENS } from '@/shared/modules/meetings/conversations/constants/visit-text-fields'

interface VisitQuickInput {
  /** False when no single customer owns the number. */
  hasCustomer: boolean
  visit: { confirmed: boolean } | null
  items: readonly ConversationMessageItem[]
}

export function emptyVisitMessageVars(firstName: string | null): VisitMessageVars {
  return { firstName: firstName ?? '', specialistName: null, coordinatorName: null, visitDate: '', visitTime: '', arrivalWindow: '', visitLink: '', visitNote: '' }
}

/** An unanswered homeowner text outranks the visit's own state. */
export function visitQuickState({ hasCustomer, visit, items }: VisitQuickInput): VisitQuickState {
  if (!hasCustomer) {
    return 'unknown_number'
  }
  if (!visit) {
    return 'no_visit'
  }
  if (items.at(-1)?.direction === 'inbound') {
    return 'waiting_reply'
  }
  return visit.confirmed ? 'confirmed' : 'unconfirmed'
}

/** What a conversation with this customer can fill, and which chips suit it. */
export function visitQuickContext(input: Omit<VisitQuickInput, 'visit'> & {
  customerFirstName: string | null
  visit: { vars: VisitMessageVars, confirmed: boolean } | null
}): QuickMessageContext<VisitMessageVars> {
  const state = visitQuickState(input)
  const noVisit = state === 'unknown_number' || state === 'no_visit'
  return {
    tokens: VISIT_TEXT_FIELD_TOKENS,
    vars: input.visit?.vars ?? emptyVisitMessageVars(input.customerFirstName),
    chipCommands: VISIT_QUICK_CHIP_COMMANDS[state],
    explainMissing: missing => noVisit && missing.some(token => VISIT_ONLY_FIELDS.includes(token.token))
      ? 'Needs a visit'
      : `Needs ${missing.map(token => token.label).join(' and ')}`,
  }
}
```

- [ ] **Step 9: Run the test to see it pass**

Run: `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-meter.ts`
Expected: `✅ visit meter, steps, editor check and quick context verified`. Also re-run `scripts/verify-visit-messages.ts` and `scripts/verify-conversation-text.ts`; both pass.

- [ ] **Step 10: Static checks and the layering check**

Run:
```bash
pnpm eslint --fix <every file in Files> && pnpm tsc && pnpm lint
grep -rn "modules/meetings" src/shared/modules/voip src/shared/services/voip
grep -rn "@/features/" src/shared/modules
```
Expected: pass, and both greps print nothing.

- [ ] **Step 11: Commit**

```bash
git add src/shared/modules/meetings/conversations/types.ts src/shared/modules/meetings/conversations/constants/visit-meter.ts src/shared/modules/meetings/conversations/constants/visit-steps.ts src/shared/modules/meetings/conversations/constants/visit-step-copy.ts src/shared/modules/meetings/conversations/constants/visit-text-fields.ts src/shared/modules/meetings/conversations/constants/visit-quick-messages.ts src/shared/modules/meetings/conversations/lib/derive-visit-meter.ts src/shared/modules/meetings/conversations/lib/visit-meter-copy.ts src/shared/modules/meetings/conversations/lib/decide-default-tab.ts src/shared/modules/meetings/conversations/lib/describe-visit-step.ts src/shared/modules/meetings/conversations/lib/check-visit-message-edit.ts src/shared/modules/meetings/conversations/lib/sample-visit-message-vars.ts src/shared/modules/meetings/conversations/lib/visit-quick-context.ts scripts/verify-visit-meter.ts && git rm -q src/shared/modules/meetings/conversations/lib/derive-confirmation-track.ts && git commit -m "feat(visit-messages): the visit meter, step words, editor check and quick context; the meter replaces the confirmation track

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/modules/meetings/conversations/types.ts src/shared/modules/meetings/conversations/constants/visit-meter.ts src/shared/modules/meetings/conversations/constants/visit-steps.ts src/shared/modules/meetings/conversations/constants/visit-step-copy.ts src/shared/modules/meetings/conversations/constants/visit-text-fields.ts src/shared/modules/meetings/conversations/constants/visit-quick-messages.ts src/shared/modules/meetings/conversations/lib/derive-visit-meter.ts src/shared/modules/meetings/conversations/lib/visit-meter-copy.ts src/shared/modules/meetings/conversations/lib/decide-default-tab.ts src/shared/modules/meetings/conversations/lib/describe-visit-step.ts src/shared/modules/meetings/conversations/lib/check-visit-message-edit.ts src/shared/modules/meetings/conversations/lib/sample-visit-message-vars.ts src/shared/modules/meetings/conversations/lib/visit-quick-context.ts scripts/verify-visit-meter.ts src/shared/modules/meetings/conversations/lib/derive-confirmation-track.ts
```

---

### Task 7: The meter components

**Files:**
- Create: `src/shared/modules/meetings/conversations/components/visit-meter.tsx`, `src/shared/modules/meetings/conversations/components/visit-meter-legend.tsx`

**Interfaces:**
- Consumes: `meterStrips`, `meterAriaLabel`, `meterStatusLine`, `meterLegendLabels` (Task 6); `toneClasses`.
- Produces:
  - `VisitMeter({ meter: VisitMeter, variant?: 'line' | 'strips', className? })`. In `line` the strips are 16 × 6 px; in `strips` they fill the width.
  - `VisitMeterLegend({ meter: VisitMeterDetail, className? })`.

- [ ] **Step 1: Write `visit-meter.tsx`**

```tsx
import type { ComponentProps } from 'react'

import type { VisitMeter as VisitMeterData } from '@/shared/modules/meetings/conversations/types'

import { toneClasses } from '@/shared/constants/status-tones'
import { cn } from '@/shared/lib/utils'
import { meterAriaLabel, meterStatusLine, meterStrips } from '@/shared/modules/meetings/conversations/lib/visit-meter-copy'

interface VisitMeterProps extends Omit<ComponentProps<'div'>, 'children'> {
  meter: VisitMeterData
  /** `strips` for tight views (the schedule): no words, the aria-label carries them. */
  variant?: 'line' | 'strips'
}

export function VisitMeter({ meter, variant = 'line', className, ...props }: VisitMeterProps) {
  const strips = meterStrips(meter)
  const bar = (
    <span aria-hidden className={cn('flex shrink-0 gap-1', variant === 'strips' && 'w-full')}>
      {strips.map(strip => (
        <span
          key={strip.signal}
          className={cn('h-1.5 rounded-full', variant === 'strips' ? 'flex-1' : 'w-4', toneClasses(strip.tone).dot)}
        />
      ))}
    </span>
  )

  if (variant === 'strips') {
    return (
      <div role="img" aria-label={meterAriaLabel(meter)} className={cn('flex h-3 items-center', className)} {...props}>
        {bar}
      </div>
    )
  }

  const line = meterStatusLine(meter)
  return (
    <div role="group" aria-label={meterAriaLabel(meter)} className={cn('flex h-5 min-w-0 items-center gap-2', className)} {...props}>
      {bar}
      <span className={cn('min-w-0 truncate text-xs', toneClasses(line.tone).text)}>{line.text}</span>
    </div>
  )
}
```

- [ ] **Step 2: Write `visit-meter-legend.tsx`**

```tsx
import type { VisitMeterDetail } from '@/shared/modules/meetings/conversations/types'

import { toneClasses } from '@/shared/constants/status-tones'
import { cn } from '@/shared/lib/utils'
import { meterAriaLabel, meterLegendLabels, meterStrips } from '@/shared/modules/meetings/conversations/lib/visit-meter-copy'

interface VisitMeterLegendProps {
  meter: VisitMeterDetail
  className?: string
}

export function VisitMeterLegend({ meter, className }: VisitMeterLegendProps) {
  const labels = meterLegendLabels(meter)
  return (
    <ol aria-label={meterAriaLabel(meter)} className={cn('grid grid-cols-3 gap-2', className)}>
      {meterStrips(meter).map(strip => (
        <li key={strip.signal} className="min-w-0 space-y-1">
          <span aria-hidden className={cn('block h-1.5 rounded-full', toneClasses(strip.tone).dot)} />
          <p className="truncate text-xs font-medium">{strip.label}</p>
          <p className={cn('truncate text-xs', strip.done ? 'text-muted-foreground' : toneClasses(strip.tone).text)}>{labels[strip.signal]}</p>
        </li>
      ))}
    </ol>
  )
}
```

- [ ] **Step 3: Static checks**

Run: `pnpm eslint --fix src/shared/modules/meetings/conversations/components/visit-meter.tsx src/shared/modules/meetings/conversations/components/visit-meter-legend.tsx && pnpm tsc && pnpm lint`
Expected: pass. They render once Tasks 14 and 15 place them; there is no route for them before that.

- [ ] **Step 4: Commit**

```bash
git add src/shared/modules/meetings/conversations/components/visit-meter.tsx src/shared/modules/meetings/conversations/components/visit-meter-legend.tsx && git commit -m "feat(visit-messages): meter strips and legend

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/modules/meetings/conversations/components/visit-meter.tsx src/shared/modules/meetings/conversations/components/visit-meter-legend.tsx
```

---

### Task 8: The conversation messages, and the visit layer's notes

**Files:**
- Create in `src/shared/modules/voip/conversations/components/`: `conversation-message.tsx`, `conversation-messages.tsx`
- Create in `src/shared/modules/meetings/conversations/components/`: `visit-coming-up.tsx`, `reply-match-note.tsx`

**Interfaces:**
- Consumes: the Task 1 chat items; `messageHeader`, `messageFooter`, `emptyConversationCopy`, `groupConversationDays` (Task 5); `VISIT_MESSAGE_LABELS`, `VISIT_REPLY_MATCH_COPY`, `VISIT_COMING_UP_LABEL` (Task 6); `formatBusinessWeekdayTime` (Task 3).
- Produces:
  - `ConversationMessages({ items, firstName, emptyCopy?, renderNote?, after?, className? })`. The VoIP side knows no visits: `renderNote(item)` puts a line under one message, and `after` sits at the end of the log. Plan 3b reuses it unchanged.
  - `VisitComingUp({ items, canUpdate, onEdit(item), onSkip(item) })` and `ReplyMatchNote({ match })`, which the visit side passes into those two slots.

- [ ] **Step 1: Write `conversation-message.tsx`**

```tsx
import type { ReactNode } from 'react'

import type { ConversationMessageItem } from '@/shared/modules/voip/conversations/types'

import { Bubble, BubbleContent } from '@/shared/components/ui/bubble'
import { Message, MessageContent, MessageFooter, MessageHeader } from '@/shared/components/ui/message'
import { cn } from '@/shared/lib/utils'
import { messageFooter, messageHeader } from '@/shared/modules/voip/conversations/lib/describe-conversation-message'

interface ConversationMessageProps {
  item: ConversationMessageItem
  /** A line under the message from whoever knows more about it (the visit side's YES note). */
  note?: ReactNode
}

export function ConversationMessage({ item, note }: ConversationMessageProps) {
  const align = item.direction === 'outbound' ? 'end' : 'start'
  const header = messageHeader(item.source)
  const footer = messageFooter(item)
  const variant = footer.failed ? 'destructive' : align === 'end' ? 'ours' : 'theirs'

  return (
    <Message align={align}>
      <MessageContent>
        {header && <MessageHeader>{header}</MessageHeader>}
        <Bubble align={align} variant={variant}>
          <BubbleContent className="whitespace-pre-wrap wrap-anywhere">{item.body}</BubbleContent>
        </Bubble>
        <MessageFooter className={cn(footer.failed && 'text-destructive-text')}>{footer.text}</MessageFooter>
        {note}
      </MessageContent>
    </Message>
  )
}
```

- [ ] **Step 2: Write `conversation-messages.tsx`**

```tsx
'use client'

import type { ReactNode } from 'react'

import type { ConversationMessageItem } from '@/shared/modules/voip/conversations/types'

import { Fragment, useMemo } from 'react'

import { Marker, MarkerContent } from '@/shared/components/ui/marker'
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from '@/shared/components/ui/message-scroller'
import { ConversationMessage } from '@/shared/modules/voip/conversations/components/conversation-message'
import { groupConversationDays } from '@/shared/modules/voip/conversations/lib/conversation-days'
import { emptyConversationCopy } from '@/shared/modules/voip/conversations/lib/describe-conversation-message'

interface ConversationMessagesProps {
  /** Oldest first. */
  items: ConversationMessageItem[]
  firstName: string | null
  /** Replaces the default "No texts with … yet." */
  emptyCopy?: string
  renderNote?: (item: ConversationMessageItem) => ReactNode
  /** Sits at the end of the log, after the newest text (the visit side's "Coming up"). */
  after?: ReactNode
  className?: string
}

export function ConversationMessages({ items, firstName, emptyCopy, renderNote, after, className }: ConversationMessagesProps) {
  const days = useMemo(() => groupConversationDays(items, new Date()), [items])

  return (
    <MessageScrollerProvider autoScroll defaultScrollPosition="end">
      <MessageScroller className={className}>
        <MessageScrollerViewport aria-label={`Texts with ${firstName ?? 'this number'}`} preserveScrollOnPrepend>
          <MessageScrollerContent className="gap-4 p-4">
            {items.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">{emptyCopy ?? emptyConversationCopy(firstName)}</p>
            )}
            {days.map(day => (
              <Fragment key={day.key}>
                <MessageScrollerItem messageId={`day-${day.key}`}>
                  <Marker variant="separator"><MarkerContent>{day.label}</MarkerContent></Marker>
                </MessageScrollerItem>
                {day.items.map(item => (
                  <MessageScrollerItem key={item.id} messageId={item.id}>
                    <ConversationMessage item={item} note={renderNote?.(item)} />
                  </MessageScrollerItem>
                ))}
              </Fragment>
            ))}
            {after && <MessageScrollerItem messageId="after">{after}</MessageScrollerItem>}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  )
}
```

- [ ] **Step 3: Write `reply-match-note.tsx`**

```tsx
import type { VisitReplyMatch } from '@/shared/modules/meetings/conversations/constants/visit-steps'

import { CheckIcon, InfoIcon } from 'lucide-react'

import { Marker, MarkerContent, MarkerIcon } from '@/shared/components/ui/marker'
import { VISIT_REPLY_MATCH_COPY } from '@/shared/modules/meetings/conversations/constants/visit-step-copy'

interface ReplyMatchNoteProps {
  match: VisitReplyMatch
}

export function ReplyMatchNote({ match }: ReplyMatchNoteProps) {
  return (
    <Marker className="text-xs">
      <MarkerIcon>{match === 'matched' ? <CheckIcon /> : <InfoIcon />}</MarkerIcon>
      <MarkerContent>{VISIT_REPLY_MATCH_COPY[match]}</MarkerContent>
    </Marker>
  )
}
```

- [ ] **Step 4: Write `visit-coming-up.tsx`**

```tsx
import type { ComingUpItem } from '@/shared/modules/meetings/conversations/types'

import { Bubble, BubbleContent } from '@/shared/components/ui/bubble'
import { Button } from '@/shared/components/ui/button'
import { Marker, MarkerContent } from '@/shared/components/ui/marker'
import { Message, MessageContent, MessageFooter, MessageHeader } from '@/shared/components/ui/message'
import { formatBusinessWeekdayTime } from '@/shared/lib/business-time'
import { VISIT_COMING_UP_LABEL, VISIT_MESSAGE_LABELS } from '@/shared/modules/meetings/conversations/constants/visit-step-copy'

interface VisitComingUpProps {
  items: ComingUpItem[]
  canUpdate: boolean
  onEdit: (item: ComingUpItem) => void
  onSkip: (item: ComingUpItem) => void
}

export function VisitComingUp({ items, canUpdate, onEdit, onSkip }: VisitComingUpProps) {
  return (
    <section aria-label={VISIT_COMING_UP_LABEL} className="space-y-3">
      <Marker variant="separator"><MarkerContent>{VISIT_COMING_UP_LABEL}</MarkerContent></Marker>
      {items.map(item => (
        <Message key={`${item.meetingId}-${item.kind}`} align="end">
          <MessageContent>
            <MessageHeader>{`${VISIT_MESSAGE_LABELS[item.kind]} · scheduled`}</MessageHeader>
            <Bubble align="end" variant="scheduled">
              <BubbleContent className="whitespace-pre-wrap wrap-anywhere">{item.body}</BubbleContent>
            </Bubble>
            <MessageFooter className="flex-wrap gap-1">
              <span>{`${formatBusinessWeekdayTime(item.plannedFor)}: goes out automatically`}</span>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2" disabled={!canUpdate} onClick={() => onEdit(item)}>Edit text</Button>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2" disabled={!canUpdate} onClick={() => onSkip(item)}>Skip</Button>
            </MessageFooter>
          </MessageContent>
        </Message>
      ))}
    </section>
  )
}
```

- [ ] **Step 5: Static checks and the layering check**

Run:
```bash
pnpm eslint --fix src/shared/modules/voip/conversations/components/*.tsx src/shared/modules/meetings/conversations/components/visit-coming-up.tsx src/shared/modules/meetings/conversations/components/reply-match-note.tsx && pnpm tsc && pnpm lint
grep -rn "modules/meetings" src/shared/modules/voip
```
Expected: pass, and the grep prints nothing.

- [ ] **Step 6: Commit**

```bash
git add src/shared/modules/voip/conversations/components/conversation-message.tsx src/shared/modules/voip/conversations/components/conversation-messages.tsx src/shared/modules/meetings/conversations/components/visit-coming-up.tsx src/shared/modules/meetings/conversations/components/reply-match-note.tsx && git commit -m "feat(voip): conversation messages on the shadcn message-scroller, with note and after slots the visit side fills

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/modules/voip/conversations/components/conversation-message.tsx src/shared/modules/voip/conversations/components/conversation-messages.tsx src/shared/modules/meetings/conversations/components/visit-coming-up.tsx src/shared/modules/meetings/conversations/components/reply-match-note.tsx
```

---

### Task 9: The reply box (composer, chips, `/` menu)

**Files:**
- Create:
  - `src/shared/modules/voip/conversations/lib/conversation-drafts.ts`
  - `src/shared/modules/voip/conversations/hooks/use-conversation-draft.ts`
  - `src/shared/modules/voip/quick-messages/components/quick-message-chips.tsx`
  - `src/shared/modules/voip/quick-messages/components/quick-message-menu.tsx`
  - `src/shared/modules/voip/conversations/components/conversation-composer.tsx`

**Interfaces:**
- Consumes: `pickQuickChips`, `quickMenuGroups`, `fillQuickMessage` (Task 5); `toFieldLabels` (Task 4); `COMPOSER_HINT` (Task 5); `InputGroup*`, `Popover*`, `Command*`.
- Produces: `ConversationComposer<TVars>({ draftKey, firstName, lineLabel, quickMessages, quickContext, disabledReason, onSend(body): Promise<void>, onManage(), className? })`.
  - Enter sends; Shift+Enter adds a new line.
  - A chip or a `/` item fills the box and never sends.
  - `onSend` rejecting keeps the draft.

- [ ] **Step 1: Write the draft store and hook**

`src/shared/modules/voip/conversations/lib/conversation-drafts.ts`:

```ts
/** Unsent replies by conversation, for this tab's life, so moving between conversations never loses typing. */
export const conversationDrafts = new Map<string, string>()
```

`src/shared/modules/voip/conversations/hooks/use-conversation-draft.ts`:

```ts
'use client'

import { useCallback, useState } from 'react'

import { conversationDrafts } from '@/shared/modules/voip/conversations/lib/conversation-drafts'

/** The conversation's draft. Remount the caller with `key={draftKey}` when the conversation changes. */
export function useConversationDraft(draftKey: string) {
  const [draft, setDraftState] = useState(() => conversationDrafts.get(draftKey) ?? '')

  const setDraft = useCallback((value: string) => {
    setDraftState(value)
    if (value) {
      conversationDrafts.set(draftKey, value)
    }
    else {
      conversationDrafts.delete(draftKey)
    }
  }, [draftKey])

  return [draft, setDraft] as const
}
```

- [ ] **Step 2: Write `quick-message-chips.tsx`**

```tsx
import type { QuickMessage } from '@/shared/modules/voip/quick-messages/types'

import { Button } from '@/shared/components/ui/button'

interface QuickMessageChipsProps {
  chips: QuickMessage[]
  onPick: (message: QuickMessage) => void
  onManage: () => void
}

export function QuickMessageChips({ chips, onPick, onManage }: QuickMessageChipsProps) {
  return (
    <div role="toolbar" aria-label="Quick messages" className="flex gap-1.5 overflow-x-auto scrollbar-none">
      {chips.map(message => (
        <Button key={message.id} type="button" size="sm" variant="outline" className="h-7 shrink-0 rounded-full px-3 text-xs" onClick={() => onPick(message)}>
          {message.name}
        </Button>
      ))}
      <Button type="button" size="sm" variant="ghost" className="h-7 shrink-0 rounded-full px-3 text-xs" onClick={onManage}>
        Manage…
      </Button>
    </div>
  )
}
```

- [ ] **Step 3: Write `quick-message-menu.tsx`**

```tsx
'use client'

import type { ReactNode } from 'react'

import type { QuickMenuGroup, QuickMessage } from '@/shared/modules/voip/quick-messages/types'
import type { MergeToken } from '@/shared/services/voip/lib/sms-merge-template'

import { SettingsIcon } from 'lucide-react'

import { Command, CommandGroup, CommandItem, CommandList, CommandSeparator } from '@/shared/components/ui/command'
import { Popover, PopoverAnchor, PopoverContent } from '@/shared/components/ui/popover'
import { toFieldLabels } from '@/shared/services/voip/lib/sms-merge-template'

interface QuickMessageMenuProps<TVars> {
  open: boolean
  onOpenChange: (open: boolean) => void
  groups: QuickMenuGroup[]
  /** For the one-line preview under each item, in `[Field]` words. */
  tokens: readonly MergeToken<TVars>[]
  activeCommand: string | null
  onActiveCommandChange: (command: string) => void
  onPick: (message: QuickMessage) => void
  onManage: () => void
  /** The reply box the menu opens above. Focus stays there, so typing keeps filtering and the arrow keys come from it. */
  children: ReactNode
}

export function QuickMessageMenu<TVars>({ open, onOpenChange, groups, tokens, activeCommand, onActiveCommandChange, onPick, onManage, children }: QuickMessageMenuProps<TVars>) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverAnchor asChild>{children}</PopoverAnchor>
      <PopoverContent
        side="top"
        align="start"
        className="w-(--radix-popover-trigger-width) p-0"
        onOpenAutoFocus={event => event.preventDefault()}
        onCloseAutoFocus={event => event.preventDefault()}
      >
        <Command shouldFilter={false} value={activeCommand ?? ''} onValueChange={onActiveCommandChange}>
          <CommandList>
            {groups.length === 0 && <p className="px-3 py-4 text-sm text-muted-foreground">No quick message matches.</p>}
            {groups.map(group => (
              <CommandGroup key={group.groupName} heading={group.groupName}>
                {group.items.map(({ message, disabledReason }) => (
                  <CommandItem
                    key={message.id}
                    value={message.command}
                    disabled={disabledReason !== null}
                    onSelect={() => onPick(message)}
                    className="flex-col items-start gap-0.5"
                  >
                    <span className="flex w-full items-baseline gap-2">
                      <span className="font-medium">{`/${message.command}`}</span>
                      <span className="min-w-0 flex-1 truncate">{message.name}</span>
                      {disabledReason && <span className="shrink-0 text-xs text-muted-foreground">{disabledReason}</span>}
                    </span>
                    <span className="w-full truncate text-xs text-muted-foreground">{toFieldLabels(message.body, tokens)}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
            <CommandSeparator />
            <CommandGroup>
              <CommandItem value="__manage" onSelect={onManage}>
                <SettingsIcon />
                Manage quick messages…
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
```

- [ ] **Step 4: Write `conversation-composer.tsx`**

```tsx
'use client'

import type { KeyboardEvent } from 'react'

import type { QuickMessage, QuickMessageContext } from '@/shared/modules/voip/quick-messages/types'

import { ArrowUpIcon } from 'lucide-react'
import { useRef, useState } from 'react'

import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupText, InputGroupTextarea } from '@/shared/components/ui/input-group'
import { cn } from '@/shared/lib/utils'
import { COMPOSER_HINT } from '@/shared/modules/voip/conversations/constants/conversation-copy'
import { useConversationDraft } from '@/shared/modules/voip/conversations/hooks/use-conversation-draft'
import { QuickMessageChips } from '@/shared/modules/voip/quick-messages/components/quick-message-chips'
import { QuickMessageMenu } from '@/shared/modules/voip/quick-messages/components/quick-message-menu'
import { fillQuickMessage, pickQuickChips, quickMenuGroups } from '@/shared/modules/voip/quick-messages/lib/quick-messages'

interface ConversationComposerProps<TVars> {
  /** Keys the in-memory draft. Remount with `key` when it changes. */
  draftKey: string
  firstName: string | null
  /** The line the text leaves from, for the hint under the box. */
  lineLabel: string
  quickMessages: readonly QuickMessage[]
  quickContext: QuickMessageContext<TVars>
  /** Why texting is off (STOP, a landline, no main line). The box is disabled while set. */
  disabledReason: string | null
  /** Rejects when the send failed; the draft then stays. */
  onSend: (body: string) => Promise<void>
  onManage: () => void
  className?: string
}

export function ConversationComposer<TVars>({ draftKey, firstName, lineLabel, quickMessages, quickContext, disabledReason, onSend, onManage, className }: ConversationComposerProps<TVars>) {
  const [draft, setDraft] = useConversationDraft(draftKey)
  const [menuDismissed, setMenuDismissed] = useState(false)
  const [activeCommand, setActiveCommand] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  // State lags a fast second Enter; the ref does not, so one burst of key presses sends once.
  const sendingRef = useRef(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const query = /^\/(\S*)$/.exec(draft)?.[1] ?? null
  const groups = query === null ? [] : quickMenuGroups(quickMessages, quickContext, query)
  const choices = groups.flatMap(group => group.items).filter(item => item.disabledReason === null).map(item => item.message)
  const menuOpen = query !== null && !menuDismissed && disabledReason === null
  const active = choices.find(message => message.command === activeCommand) ?? choices[0] ?? null

  function fill(message: QuickMessage) {
    const value = fillQuickMessage(message.body, quickContext)
    setDraft(value)
    setActiveCommand(null)
    requestAnimationFrame(() => {
      textareaRef.current?.focus()
      textareaRef.current?.setSelectionRange(value.length, value.length)
    })
  }

  async function send() {
    const body = draft.trim()
    if (!body || sendingRef.current || disabledReason !== null) {
      return
    }
    sendingRef.current = true
    setSending(true)
    try {
      await onSend(body)
      setDraft('')
    }
    catch {
      // The caller's toast says what failed; the draft stays so nothing typed is lost.
    }
    finally {
      sendingRef.current = false
      setSending(false)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) {
      return
    }
    if (menuOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      if (choices.length > 0) {
        const index = active ? choices.indexOf(active) : -1
        const step = event.key === 'ArrowDown' ? 1 : -1
        setActiveCommand(choices[(index + step + choices.length) % choices.length].command)
      }
      return
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      if (menuOpen) {
        if (active) {
          fill(active)
        }
        return
      }
      void send()
    }
  }

  return (
    <div className={cn('space-y-2 rounded-xl border bg-card p-2 shadow-xs', className)}>
      {disabledReason === null && (
        <QuickMessageChips chips={pickQuickChips(quickMessages, quickContext)} onPick={fill} onManage={onManage} />
      )}
      <QuickMessageMenu
        open={menuOpen}
        onOpenChange={open => !open && setMenuDismissed(true)}
        groups={groups}
        tokens={quickContext.tokens}
        activeCommand={active?.command ?? null}
        onActiveCommandChange={setActiveCommand}
        onPick={fill}
        onManage={onManage}
      >
        <InputGroup>
          <InputGroupTextarea
            ref={textareaRef}
            aria-label="Reply"
            rows={1}
            className="max-h-40 min-h-10"
            value={draft}
            placeholder={disabledReason ?? `Text ${firstName ?? 'them'}, or type / for quick messages`}
            disabled={disabledReason !== null}
            onChange={(event) => {
              setDraft(event.target.value)
              setMenuDismissed(false)
              setActiveCommand(null)
            }}
            onKeyDown={handleKeyDown}
          />
          <InputGroupAddon align="block-end" className="justify-between gap-2">
            <InputGroupText className="min-w-0 truncate text-xs">{`From ${lineLabel} · ${COMPOSER_HINT}`}</InputGroupText>
            <InputGroupButton
              size="icon-sm"
              variant="default"
              aria-label="Send"
              disabled={disabledReason !== null || sending || draft.trim() === ''}
              onClick={() => void send()}
            >
              <ArrowUpIcon />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </QuickMessageMenu>
    </div>
  )
}
```

The Popover owns Escape: while the menu is open, Escape goes to the Popover's layer, which calls `onOpenChange(false)`, and the sheet behind it stays open.

- [ ] **Step 5: Static checks**

Run: `pnpm eslint --fix <the five files> && pnpm tsc && pnpm lint`
Expected: pass.

- [ ] **Step 6: Commit**

```bash
git add src/shared/modules/voip/conversations/lib/conversation-drafts.ts src/shared/modules/voip/conversations/hooks/use-conversation-draft.ts src/shared/modules/voip/quick-messages/components/quick-message-chips.tsx src/shared/modules/voip/quick-messages/components/quick-message-menu.tsx src/shared/modules/voip/conversations/components/conversation-composer.tsx && git commit -m "feat(voip): reply box with quick-message chips and slash menu, generic over what a conversation can fill

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/modules/voip/conversations/lib/conversation-drafts.ts src/shared/modules/voip/conversations/hooks/use-conversation-draft.ts src/shared/modules/voip/quick-messages/components/quick-message-chips.tsx src/shared/modules/voip/quick-messages/components/quick-message-menu.tsx src/shared/modules/voip/conversations/components/conversation-composer.tsx
```

---

### Task 10: Quick messages Manage sheet (presentational, whole-list save)

**Files:**
- Create:
  - `src/shared/modules/voip/quick-messages/components/quick-message-editor.tsx`
  - `src/shared/modules/voip/quick-messages/components/quick-messages-manage-sheet.tsx`

**Interfaces:**
- Consumes: `checkQuickMessage`, `fillQuickMessage`, `groupQuickMessages`, `addQuickMessage`, `replaceQuickMessage`, `removeQuickMessage`, `moveQuickMessage`, `QUICK_MESSAGE_*` (Task 5); `MergeFieldChips`, `useInsertAtCursor`, `toFieldLabels` (Task 4); `ResponsiveSheet`; `useConfirm` (Task 3).
- Produces: `QuickMessagesManageSheet<TVars>({ open, onOpenChange, messages, canUpdate, tokens, sampleVars, onSave(next: QuickMessageSaveItem[]): Promise<void>, onReset(): Promise<void> })`. Both handlers reject on failure, after their own toast.

- [ ] **Step 1: Write `quick-message-editor.tsx`**

```tsx
'use client'

import type { QuickMessage, QuickMessageContext, QuickMessageDraft } from '@/shared/modules/voip/quick-messages/types'
import type { MergeToken } from '@/shared/services/voip/lib/sms-merge-template'

import { useId, useState } from 'react'

import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/shared/components/ui/input-group'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import { toneClasses } from '@/shared/constants/status-tones'
import { cn } from '@/shared/lib/utils'
import { MergeFieldChips } from '@/shared/modules/voip/core/components/merge-field-chips'
import { useInsertAtCursor } from '@/shared/modules/voip/core/hooks/use-insert-at-cursor'
import { QUICK_MESSAGE_GROUPS } from '@/shared/modules/voip/quick-messages/constants/defaults'
import { checkQuickMessage, fillQuickMessage, groupQuickMessages } from '@/shared/modules/voip/quick-messages/lib/quick-messages'
import { toFieldLabels } from '@/shared/services/voip/lib/sms-merge-template'

interface QuickMessageEditorProps<TVars> {
  /** Null for a new quick message. */
  message: QuickMessage | null
  messages: readonly QuickMessage[]
  tokens: readonly MergeToken<TVars>[]
  /** Example values for the preview, as one made-up recipient. */
  sampleVars: TVars
  onSave: (draft: QuickMessageDraft) => Promise<void>
  /** Null when there is nothing to delete yet. */
  onDelete: (() => Promise<void>) | null
  onCancel: () => void
}

export function QuickMessageEditor<TVars>({ message, messages, tokens, sampleVars, onSave, onDelete, onCancel }: QuickMessageEditorProps<TVars>) {
  const id = useId()
  const [name, setName] = useState(message?.name ?? '')
  const [command, setCommand] = useState(message?.command ?? '')
  const [groupName, setGroupName] = useState<string>(message?.groupName ?? QUICK_MESSAGE_GROUPS[0])
  const [text, setText] = useState(() => toFieldLabels(message?.body ?? '', tokens))
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const { ref: textareaRef, insert } = useInsertAtCursor(setText)

  const check = checkQuickMessage({ name, command, groupName, text }, messages, message?.id ?? null, tokens)
  const preview: QuickMessageContext<TVars> = { tokens, vars: sampleVars, chipCommands: [], explainMissing: () => '' }
  const hasErrors = Object.keys(check.errors).length > 0
  // The command clashes as it is typed; the other fields wait for a save attempt.
  const show = (field: keyof typeof check.errors) => (touched || field === 'command') ? check.errors[field] : undefined

  async function run(action: () => Promise<void>) {
    setBusy(true)
    try {
      await action()
    }
    catch {
      // The caller's toast says what failed; the editor stays open with the text.
    }
    finally {
      setBusy(false)
    }
  }

  function save() {
    setTouched(true)
    if (!hasErrors) {
      void run(() => onSave(check.draft))
    }
  }

  return (
    <div className="space-y-3 rounded-lg border bg-card p-3 shadow-xs">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-name`}>Name</Label>
          <Input id={`${id}-name`} value={name} aria-invalid={Boolean(show('name'))} onChange={event => setName(event.target.value)} />
          {show('name') && <p className="text-xs text-destructive-text">{show('name')}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-command`}>Command</Label>
          <InputGroup>
            <InputGroupAddon><InputGroupText>/</InputGroupText></InputGroupAddon>
            <InputGroupInput id={`${id}-command`} value={command} aria-invalid={Boolean(command && show('command'))} onChange={event => setCommand(event.target.value)} />
          </InputGroup>
          {command && show('command') && <p className="text-xs text-destructive-text">{show('command')}</p>}
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-group`}>Group</Label>
        <Input id={`${id}-group`} list={`${id}-groups`} value={groupName} aria-invalid={Boolean(show('groupName'))} onChange={event => setGroupName(event.target.value)} />
        <datalist id={`${id}-groups`}>
          {groupQuickMessages(messages).map(group => <option key={group.groupName} value={group.groupName} />)}
        </datalist>
        {show('groupName') && <p className="text-xs text-destructive-text">{show('groupName')}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-text`}>Text</Label>
        <MergeFieldChips tokens={tokens} form="label" onInsert={insert} />
        <Textarea ref={textareaRef} id={`${id}-text`} rows={4} value={text} aria-invalid={Boolean(show('body'))} onChange={event => setText(event.target.value)} />
        {show('body') && <p className="text-xs text-destructive-text">{show('body')}</p>}
        {check.warnings.map(warning => <p key={warning} className={cn('text-xs', toneClasses('attention').text)}>{warning}</p>)}
      </div>
      <div className="space-y-1 rounded-md bg-muted p-3">
        <p className="text-xs font-medium text-muted-foreground">What they get</p>
        <p className="whitespace-pre-wrap wrap-anywhere text-sm">{fillQuickMessage(check.draft.body, preview)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" disabled={busy} onClick={save}>Save for the team</Button>
        {onDelete && (
          <Button type="button" size="sm" variant="ghost" className="text-destructive-text" disabled={busy} onClick={() => void run(onDelete)}>Delete</Button>
        )}
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Write `quick-messages-manage-sheet.tsx`**

```tsx
'use client'

import type { QuickMessage, QuickMessageDraft, QuickMessageSaveItem } from '@/shared/modules/voip/quick-messages/types'
import type { MergeToken } from '@/shared/services/voip/lib/sms-merge-template'

import { ArrowDownIcon, ArrowUpIcon, PencilIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'

import { ResponsiveSheet } from '@/shared/components/dialogs/sheets/responsive-sheet'
import { Button } from '@/shared/components/ui/button'
import { useConfirm } from '@/shared/hooks/use-confirm'
import { QuickMessageEditor } from '@/shared/modules/voip/quick-messages/components/quick-message-editor'
import { QUICK_MESSAGES_DELETE_CONFIRM, QUICK_MESSAGES_RESET_CONFIRM } from '@/shared/modules/voip/quick-messages/constants/defaults'
import { addQuickMessage, groupQuickMessages, moveQuickMessage, removeQuickMessage, replaceQuickMessage } from '@/shared/modules/voip/quick-messages/lib/quick-messages'
import { toFieldLabels } from '@/shared/services/voip/lib/sms-merge-template'

interface QuickMessagesManageSheetProps<TVars> {
  open: boolean
  onOpenChange: (open: boolean) => void
  messages: readonly QuickMessage[]
  canUpdate: boolean
  tokens: readonly MergeToken<TVars>[]
  sampleVars: TVars
  /** Saves the whole list in this order. Rejects, after its toast, when the save failed or someone else saved first. */
  onSave: (next: QuickMessageSaveItem[]) => Promise<void>
  onReset: () => Promise<void>
}

export function QuickMessagesManageSheet<TVars>({ open, onOpenChange, messages, canUpdate, tokens, sampleVars, onSave, onReset }: QuickMessagesManageSheetProps<TVars>) {
  const [editing, setEditing] = useState<QuickMessage | 'new' | null>(null)
  const [ResetDialog, confirmReset] = useConfirm(QUICK_MESSAGES_RESET_CONFIRM)
  const [DeleteDialog, confirmDelete] = useConfirm(QUICK_MESSAGES_DELETE_CONFIRM)

  async function save(draft: QuickMessageDraft) {
    await onSave(editing === 'new' || editing === null ? addQuickMessage(messages, draft) : replaceQuickMessage(messages, editing.id, draft))
    setEditing(null)
  }

  async function remove(message: QuickMessage) {
    if (await confirmDelete()) {
      await onSave(removeQuickMessage(messages, message.id))
      setEditing(null)
    }
  }

  async function reset() {
    if (await confirmReset()) {
      // The rejection has already said why in a toast; the list stays as it was.
      await onReset().catch(() => {})
    }
  }

  function move(message: QuickMessage, direction: -1 | 1) {
    void onSave(moveQuickMessage(messages, message.id, direction)).catch(() => {})
  }

  const footer = editing === null && canUpdate
    ? (
        <div className="flex w-full flex-wrap justify-between gap-2">
          <Button type="button" variant="outline" onClick={() => setEditing('new')}>
            <PlusIcon />
            New quick message
          </Button>
          <Button type="button" variant="ghost" onClick={() => void reset()}>Reset to defaults</Button>
        </div>
      )
    : undefined

  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Quick messages"
      description="Shared by the whole team. Type / in a reply to use one."
      footer={footer}
      sheetClassName="sm:max-w-md"
    >
      <ResetDialog />
      <DeleteDialog />
      {editing !== null
        ? (
            <QuickMessageEditor
              message={editing === 'new' ? null : editing}
              messages={messages}
              tokens={tokens}
              sampleVars={sampleVars}
              onSave={save}
              onDelete={editing === 'new' ? null : () => remove(editing)}
              onCancel={() => setEditing(null)}
            />
          )
        : (
            <div className="space-y-4">
              {groupQuickMessages(messages).map(group => (
                <section key={group.groupName} aria-label={group.groupName} className="space-y-1.5">
                  <h3 className="text-xs font-medium text-muted-foreground">{group.groupName}</h3>
                  <ul className="divide-y rounded-lg border bg-card shadow-xs">
                    {group.items.map((message, index) => (
                      <li key={message.id} className="flex items-center gap-1.5 p-2.5">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm">
                            <span className="font-medium">{`/${message.command}`}</span>
                            {` ${message.name}`}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">{toFieldLabels(message.body, tokens)}</p>
                        </div>
                        {canUpdate && (
                          <>
                            <Button type="button" size="icon-xs" variant="ghost" aria-label={`Move ${message.name} up`} disabled={index === 0} onClick={() => move(message, -1)}>
                              <ArrowUpIcon />
                            </Button>
                            <Button type="button" size="icon-xs" variant="ghost" aria-label={`Move ${message.name} down`} disabled={index === group.items.length - 1} onClick={() => move(message, 1)}>
                              <ArrowDownIcon />
                            </Button>
                            <Button type="button" size="icon-xs" variant="ghost" aria-label={`Edit ${message.name}`} onClick={() => setEditing(message)}>
                              <PencilIcon />
                            </Button>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
    </ResponsiveSheet>
  )
}
```

The editor's `run` catches a rejected save or delete, so neither leaves an unhandled rejection. The `.catch(() => {})` calls on move and reset only stop a second report of a failure the handler's toast already showed.

- [ ] **Step 3: Static checks**

Run: `pnpm eslint --fix <the two files> && pnpm tsc && pnpm lint`
Expected: pass.

- [ ] **Step 4: Commit**

```bash
git add src/shared/modules/voip/quick-messages/components/quick-message-editor.tsx src/shared/modules/voip/quick-messages/components/quick-messages-manage-sheet.tsx && git commit -m "feat(voip): quick messages Manage sheet and editor, saving the whole list

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/modules/voip/quick-messages/components/quick-message-editor.tsx src/shared/modules/voip/quick-messages/components/quick-messages-manage-sheet.tsx
```

---

### Task 11: The per-visit text editor

**Files:**
- Create: `src/shared/modules/meetings/conversations/components/visit-message-text-editor.tsx`

**Interfaces:**
- Consumes: `checkVisitMessageEdit`, `VISIT_TEXT_FIELD_TOKENS` (Task 6); `keepFieldsMessage`, `segmentCountCopy`, `resolveMergeSections`, `toFieldLabels`, `MergeFieldChips`, `useInsertAtCursor` (Task 4); `renderVisitMessage`, `VISIT_MESSAGE_TOKENS`.
- Produces: `VisitMessageTextEditor({ templateKey, body, vars, overridden, canUpdate, onSave(body), onReset(), onCancel() })`. The saved text has no sections (owner, Q12).

- [ ] **Step 1: Write the component**

```tsx
'use client'

import type { VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitMessageVars } from '@/shared/modules/meetings/conversations/types'

import { useId, useState } from 'react'

import { Button } from '@/shared/components/ui/button'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import { toneClasses } from '@/shared/constants/status-tones'
import { VISIT_MESSAGE_TOKENS } from '@/shared/modules/meetings/conversations/constants/templates'
import { VISIT_TEXT_FIELD_TOKENS } from '@/shared/modules/meetings/conversations/constants/visit-text-fields'
import { checkVisitMessageEdit } from '@/shared/modules/meetings/conversations/lib/check-visit-message-edit'
import { renderVisitMessage } from '@/shared/modules/meetings/conversations/lib/render-visit-message'
import { MergeFieldChips } from '@/shared/modules/voip/core/components/merge-field-chips'
import { useInsertAtCursor } from '@/shared/modules/voip/core/hooks/use-insert-at-cursor'
import { keepFieldsMessage, segmentCountCopy } from '@/shared/modules/voip/core/lib/sms-editor-copy'
import { resolveMergeSections, toFieldLabels } from '@/shared/services/voip/lib/sms-merge-template'

interface VisitMessageTextEditorProps {
  templateKey: VisitMessageTemplateKey
  /** The step's current wording, in `{{token}}` form. */
  body: string
  vars: VisitMessageVars
  overridden: boolean
  canUpdate: boolean
  /** Rejects when the save failed; the editor then stays open. */
  onSave: (body: string) => Promise<void>
  onReset: () => Promise<void>
  onCancel: () => void
}

export function VisitMessageTextEditor({ templateKey, body, vars, overridden, canUpdate, onSave, onReset, onCancel }: VisitMessageTextEditorProps) {
  const id = useId()
  // Sections are settled for this visit before editing, so staff edit the words this homeowner gets and never see section syntax.
  const [initialText] = useState(() => toFieldLabels(resolveMergeSections(body, VISIT_MESSAGE_TOKENS, vars), VISIT_MESSAGE_TOKENS))
  const [text, setText] = useState(initialText)
  const [busy, setBusy] = useState(false)
  const { ref: textareaRef, insert } = useInsertAtCursor(setText)

  const check = checkVisitMessageEdit(templateKey, text)
  const keep = keepFieldsMessage(check.missing)
  const preview = renderVisitMessage(check.body, vars, { stopLine: false })
  const counter = templateKey === 'visit_summary'
    ? `${segmentCountCopy(preview)} · the opt-out line is added automatically`
    : segmentCountCopy(preview)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    try {
      await action()
    }
    catch {
      // The caller's toast says what failed; the editor stays open with the text.
    }
    finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3 rounded-lg border bg-card p-3 shadow-xs">
      <Label htmlFor={`${id}-text`} className="sr-only">Text for this visit</Label>
      <MergeFieldChips tokens={VISIT_TEXT_FIELD_TOKENS} form="label" onInsert={insert} disabled={!canUpdate} />
      <Textarea
        ref={textareaRef}
        id={`${id}-text`}
        rows={6}
        value={text}
        aria-describedby={`${id}-issues`}
        aria-invalid={keep !== null || check.errors.length > 0}
        onChange={event => setText(event.target.value)}
      />
      <div id={`${id}-issues`} className="space-y-1 text-xs">
        {keep && <p className="text-destructive-text">{keep}</p>}
        {check.errors.map(error => <p key={error} className="text-destructive-text">{error}</p>)}
        {check.warnings.map(warning => <p key={warning} className={toneClasses('attention').text}>{warning}</p>)}
      </div>
      <div className="space-y-1 rounded-md bg-muted p-3">
        <p className="text-xs font-medium text-muted-foreground">{`What ${vars.firstName} gets`}</p>
        <p className="whitespace-pre-wrap wrap-anywhere text-sm">{preview}</p>
        <p className="text-xs text-muted-foreground">{counter}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={!canUpdate || busy || keep !== null || check.errors.length > 0}
          onClick={() => void run(() => onSave(check.body))}
        >
          Save for this visit
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!canUpdate || busy}
          onClick={() => overridden ? void run(onReset) : setText(initialText)}
        >
          Reset to default
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Static checks**

Run: `pnpm eslint --fix src/shared/modules/meetings/conversations/components/visit-message-text-editor.tsx && pnpm tsc && pnpm lint`
Expected: pass.

- [ ] **Step 3: Commit**

```bash
git add src/shared/modules/meetings/conversations/components/visit-message-text-editor.tsx && git commit -m "feat(visit-messages): per-visit text editor, sections settled before editing

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/modules/meetings/conversations/components/visit-message-text-editor.tsx
```

---

### Task 12: Sequence rows

**Files:**
- Create in `src/shared/modules/meetings/conversations/components/`:
  - `visit-step-row.tsx`
  - `visit-step-actions.tsx`
  - `visit-summary-step.tsx`
  - `visit-invite-step.tsx`
  - `visit-automatic-step.tsx`
  - `visit-message-steps.tsx`

**Interfaces:**
- Consumes: `describeVisitStep`, `describeInvite`, `isAutomaticStep`, `VISIT_*` copy (Task 6); `VisitMessageTextEditor` (Task 11); `TEXTING_BLOCKED_COPY` (Task 5); `renderVisitMessage`.
- Produces: `VisitMessageSteps({ data: VisitSheetData, canUpdate, sending, initialEdit: VisitMessageSequenceKind | null, handlers: VisitStepHandlers })`.

- [ ] **Step 1: Write `visit-step-row.tsx`**

```tsx
import type { ReactNode } from 'react'

import type { StatusTone } from '@/shared/constants/status-tones'

import { toneClasses } from '@/shared/constants/status-tones'
import { cn } from '@/shared/lib/utils'

interface VisitStepRowProps {
  title: string
  status: string
  tone: StatusTone
  meta: string[]
  /** Shows "Edited for this visit · Reset to default". */
  edited?: boolean
  /** An edit for the other wording, which will not go out. Shown with "Discard edit". */
  staleEdit?: string | null
  canUpdate?: boolean
  onResetEdit?: () => void
  onDiscardStaleEdit?: () => void
  actions?: ReactNode
  children?: ReactNode
}

export function VisitStepRow({ title, status, tone, meta, edited, staleEdit, canUpdate, onResetEdit, onDiscardStaleEdit, actions, children }: VisitStepRowProps) {
  const linkButton = 'cursor-pointer underline underline-offset-2 hover:text-foreground disabled:cursor-default disabled:no-underline'
  return (
    <li className="space-y-2.5 rounded-lg border bg-card p-3 shadow-xs">
      <div className="flex items-start gap-2.5">
        <span aria-hidden className={cn('mt-1.5 size-2 shrink-0 rounded-full', toneClasses(tone).dot)} />
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-sm font-medium">{title}</p>
          <p className={cn('text-sm', toneClasses(tone).text)}>{status}</p>
          {meta.map(line => <p key={line} className="text-xs text-muted-foreground">{line}</p>)}
          {edited && (
            <p className="text-xs text-muted-foreground">
              Edited for this visit ·
              {' '}
              <button type="button" className={linkButton} disabled={!canUpdate} onClick={onResetEdit}>Reset to default</button>
            </p>
          )}
          {staleEdit && (
            <p className={cn('text-xs', toneClasses('attention').text)}>
              {staleEdit}
              {' '}
              <button type="button" className={linkButton} disabled={!canUpdate} onClick={onDiscardStaleEdit}>Discard edit</button>
            </p>
          )}
        </div>
      </div>
      {actions && <div className="pl-4.5">{actions}</div>}
      {children}
    </li>
  )
}
```

- [ ] **Step 2: Write `visit-step-actions.tsx`**

```tsx
import type { VisitStepActionId, VisitStepPanel } from '@/shared/modules/meetings/conversations/constants/visit-steps'

import { SendIcon } from 'lucide-react'

import { Button } from '@/shared/components/ui/button'

interface VisitStepActionsProps {
  actions: VisitStepActionId[]
  panel: VisitStepPanel
  onPanelChange: (panel: VisitStepPanel) => void
  canUpdate: boolean
  /** A send in flight, or texting is off for this number. */
  sendDisabled?: boolean
  /** The failed phone is still the one on file. */
  sendAgainDisabled?: boolean
  onSend?: (mode: 'send' | 'resend') => void
  onSkip?: () => void
  onUndo?: () => void
  onEditPhone?: () => void
}

export function VisitStepActions({ actions, panel, onPanelChange, canUpdate, sendDisabled, sendAgainDisabled, onSend, onSkip, onUndo, onEditPhone }: VisitStepActionsProps) {
  if (actions.length === 0) {
    return null
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {actions.map((action) => {
        switch (action) {
          case 'send':
            return (
              <Button key={action} type="button" size="sm" disabled={!canUpdate || sendDisabled} onClick={() => onSend?.('send')}>
                <SendIcon />
                Send visit summary
              </Button>
            )
          case 'resend':
            return <Button key={action} type="button" size="sm" variant="outline" disabled={!canUpdate || sendDisabled} onClick={() => onSend?.('resend')}>Resend</Button>
          case 'sendAgain':
            return <Button key={action} type="button" size="sm" disabled={!canUpdate || sendDisabled || sendAgainDisabled} onClick={() => onSend?.('send')}>Send again</Button>
          case 'view':
            return (
              <Button key={action} type="button" size="sm" variant="outline" aria-expanded={panel === 'view'} onClick={() => onPanelChange(panel === 'view' ? null : 'view')}>
                {panel === 'view' ? 'Hide text' : 'View text'}
              </Button>
            )
          case 'edit':
            return (
              <Button key={action} type="button" size="sm" variant="outline" disabled={!canUpdate} aria-expanded={panel === 'edit'} onClick={() => onPanelChange(panel === 'edit' ? null : 'edit')}>
                Edit text
              </Button>
            )
          case 'skip':
            return <Button key={action} type="button" size="sm" variant="outline" disabled={!canUpdate} onClick={onSkip}>Skip</Button>
          case 'undo':
            return <Button key={action} type="button" size="sm" variant="outline" disabled={!canUpdate} onClick={onUndo}>Undo</Button>
          case 'editPhone':
            return <Button key={action} type="button" size="sm" variant="outline" disabled={!canUpdate} onClick={onEditPhone}>Edit phone</Button>
        }
      })}
    </div>
  )
}
```

- [ ] **Step 3: Write `visit-summary-step.tsx`**

```tsx
'use client'

import type { VisitStepPanel } from '@/shared/modules/meetings/conversations/constants/visit-steps'
import type { VisitMessageVars, VisitSheetStep, VisitStepHandlers } from '@/shared/modules/meetings/conversations/types'

import { VisitMessageTextEditor } from '@/shared/modules/meetings/conversations/components/visit-message-text-editor'
import { VisitStepActions } from '@/shared/modules/meetings/conversations/components/visit-step-actions'
import { VisitStepRow } from '@/shared/modules/meetings/conversations/components/visit-step-row'
import { VISIT_SEND_AGAIN_BLOCKED } from '@/shared/modules/meetings/conversations/constants/visit-step-copy'
import { describeVisitStep } from '@/shared/modules/meetings/conversations/lib/describe-visit-step'
import { renderVisitMessage } from '@/shared/modules/meetings/conversations/lib/render-visit-message'

interface VisitSummaryStepProps {
  step: VisitSheetStep
  vars: VisitMessageVars
  now: Date
  canUpdate: boolean
  sending: boolean
  /** Copy for why texting this number is off; null when it works. */
  textingBlocked: string | null
  phoneChangedSinceFailure: boolean
  panel: VisitStepPanel
  onPanelChange: (panel: VisitStepPanel) => void
  handlers: VisitStepHandlers
}

export function VisitSummaryStep({ step, vars, now, canUpdate, sending, textingBlocked, phoneChangedSinceFailure, panel, onPanelChange, handlers }: VisitSummaryStepProps) {
  const view = describeVisitStep(step, now)
  const sends = view.actions.some(action => action === 'send' || action === 'resend' || action === 'sendAgain')
  const meta = [
    ...view.meta,
    ...(sends && textingBlocked ? [textingBlocked] : []),
    ...(view.actions.includes('sendAgain') && !phoneChangedSinceFailure ? [VISIT_SEND_AGAIN_BLOCKED] : []),
  ]

  return (
    <VisitStepRow
      title={view.title}
      status={view.status}
      tone={view.tone}
      meta={meta}
      edited={view.edited}
      canUpdate={canUpdate}
      onResetEdit={() => void handlers.onResetText(step.templateKey).catch(() => {})}
      actions={(
        <VisitStepActions
          actions={view.actions}
          panel={panel}
          onPanelChange={onPanelChange}
          canUpdate={canUpdate}
          sendDisabled={sending || textingBlocked !== null}
          sendAgainDisabled={!phoneChangedSinceFailure}
          onSend={mode => void handlers.onSend(mode).catch(() => {})}
          onEditPhone={handlers.onEditPhone}
        />
      )}
    >
      {panel === 'view' && (
        <p className="whitespace-pre-wrap wrap-anywhere rounded-md bg-muted p-3 text-sm">
          {step.sentBody ?? renderVisitMessage(step.body, vars, { stopLine: false })}
        </p>
      )}
      {panel === 'edit' && (
        <VisitMessageTextEditor
          templateKey={step.templateKey}
          body={step.body}
          vars={vars}
          overridden={step.overridden}
          canUpdate={canUpdate}
          onSave={async (body) => {
            await handlers.onSaveText(step.templateKey, body)
            onPanelChange(null)
          }}
          onReset={async () => {
            await handlers.onResetText(step.templateKey)
            onPanelChange(null)
          }}
          onCancel={() => onPanelChange(null)}
        />
      )}
    </VisitStepRow>
  )
}
```

- [ ] **Step 4: Write `visit-invite-step.tsx`**

```tsx
import type { VisitSheetData, VisitSheetStep } from '@/shared/modules/meetings/conversations/types'

import { Button } from '@/shared/components/ui/button'
import { VisitStepRow } from '@/shared/modules/meetings/conversations/components/visit-step-row'
import { VISIT_INVITE_COPY } from '@/shared/modules/meetings/conversations/constants/visit-step-copy'
import { describeInvite } from '@/shared/modules/meetings/conversations/lib/describe-visit-step'

interface VisitInviteStepProps {
  invite: VisitSheetData['invite']
  summary: VisitSheetStep | undefined
  canUpdate: boolean
  onEditEmail: () => void
}

export function VisitInviteStep({ invite, summary, canUpdate, onEditEmail }: VisitInviteStepProps) {
  const view = describeInvite(invite, summary)
  return (
    <VisitStepRow
      title={VISIT_INVITE_COPY.title}
      status={view.status}
      tone={view.tone}
      meta={view.meta ? [view.meta] : []}
      actions={view.editEmail
        ? <Button type="button" size="sm" variant="outline" disabled={!canUpdate} onClick={onEditEmail}>Edit email</Button>
        : undefined}
    />
  )
}
```

- [ ] **Step 5: Write `visit-automatic-step.tsx`**

```tsx
'use client'

import type { PausableVisitMessageKind } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitStepPanel } from '@/shared/modules/meetings/conversations/constants/visit-steps'
import type { VisitMessageVars, VisitSheetStep, VisitStepHandlers } from '@/shared/modules/meetings/conversations/types'

import { VisitMessageTextEditor } from '@/shared/modules/meetings/conversations/components/visit-message-text-editor'
import { VisitStepActions } from '@/shared/modules/meetings/conversations/components/visit-step-actions'
import { VisitStepRow } from '@/shared/modules/meetings/conversations/components/visit-step-row'
import { describeVisitStep } from '@/shared/modules/meetings/conversations/lib/describe-visit-step'
import { renderVisitMessage } from '@/shared/modules/meetings/conversations/lib/render-visit-message'

interface VisitAutomaticStepProps {
  step: VisitSheetStep & { kind: PausableVisitMessageKind }
  vars: VisitMessageVars
  now: Date
  canUpdate: boolean
  panel: VisitStepPanel
  onPanelChange: (panel: VisitStepPanel) => void
  handlers: VisitStepHandlers
}

export function VisitAutomaticStep({ step, vars, now, canUpdate, panel, onPanelChange, handlers }: VisitAutomaticStepProps) {
  const view = describeVisitStep(step, now)
  const stale = step.staleOverrideFor
  return (
    <VisitStepRow
      title={view.title}
      status={view.status}
      tone={view.tone}
      meta={view.meta}
      edited={view.edited}
      staleEdit={view.staleEdit}
      canUpdate={canUpdate}
      onResetEdit={() => void handlers.onResetText(step.templateKey).catch(() => {})}
      onDiscardStaleEdit={stale ? () => void handlers.onResetText(stale).catch(() => {}) : undefined}
      actions={(
        <VisitStepActions
          actions={view.actions}
          panel={panel}
          onPanelChange={onPanelChange}
          canUpdate={canUpdate}
          onSkip={() => void handlers.onSkip(step.kind).catch(() => {})}
          onUndo={() => void handlers.onUndo(step.kind).catch(() => {})}
        />
      )}
    >
      {panel === 'view' && (
        <p className="whitespace-pre-wrap wrap-anywhere rounded-md bg-muted p-3 text-sm">
          {step.sentBody ?? renderVisitMessage(step.body, vars, { stopLine: false })}
        </p>
      )}
      {panel === 'edit' && (
        <VisitMessageTextEditor
          templateKey={step.templateKey}
          body={step.body}
          vars={vars}
          overridden={step.overridden}
          canUpdate={canUpdate}
          onSave={async (body) => {
            await handlers.onSaveText(step.templateKey, body)
            onPanelChange(null)
          }}
          onReset={async () => {
            await handlers.onResetText(step.templateKey)
            onPanelChange(null)
          }}
          onCancel={() => onPanelChange(null)}
        />
      )}
    </VisitStepRow>
  )
}
```

The handlers toast before they reject, so the `.catch(() => {})` calls only stop a second, unhandled report.

- [ ] **Step 6: Write `visit-message-steps.tsx`**

```tsx
'use client'

import type { VisitMessageSequenceKind } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitStepPanel } from '@/shared/modules/meetings/conversations/constants/visit-steps'
import type { VisitSheetData, VisitStepHandlers } from '@/shared/modules/meetings/conversations/types'

import { Fragment, useState } from 'react'

import { VisitAutomaticStep } from '@/shared/modules/meetings/conversations/components/visit-automatic-step'
import { VisitInviteStep } from '@/shared/modules/meetings/conversations/components/visit-invite-step'
import { VisitSummaryStep } from '@/shared/modules/meetings/conversations/components/visit-summary-step'
import { isAutomaticStep } from '@/shared/modules/meetings/conversations/lib/describe-visit-step'
import { TEXTING_BLOCKED_COPY } from '@/shared/modules/voip/conversations/constants/texting'

interface VisitMessageStepsProps {
  data: VisitSheetData
  canUpdate: boolean
  sending: boolean
  /** Opens this step's editor on mount, for "Edit text" on a coming-up text in the Conversation tab. */
  initialEdit: VisitMessageSequenceKind | null
  handlers: VisitStepHandlers
}

export function VisitMessageSteps({ data, canUpdate, sending, initialEdit, handlers }: VisitMessageStepsProps) {
  const [open, setOpen] = useState<{ kind: VisitMessageSequenceKind, panel: NonNullable<VisitStepPanel> } | null>(
    initialEdit ? { kind: initialEdit, panel: 'edit' } : null,
  )
  const now = new Date()
  const textingBlocked = data.texting.ok ? null : TEXTING_BLOCKED_COPY[data.texting.reason]
  const panelOf = (kind: VisitMessageSequenceKind): VisitStepPanel => open?.kind === kind ? open.panel : null
  const panelSetter = (kind: VisitMessageSequenceKind) => (panel: VisitStepPanel) => setOpen(panel ? { kind, panel } : null)

  return (
    <ol aria-label="Visit texts" className="space-y-2">
      {data.steps.map(step => isAutomaticStep(step)
        ? (
            <VisitAutomaticStep
              key={step.kind}
              step={step}
              vars={data.vars}
              now={now}
              canUpdate={canUpdate}
              panel={panelOf(step.kind)}
              onPanelChange={panelSetter(step.kind)}
              handlers={handlers}
            />
          )
        : (
            <Fragment key={step.kind}>
              <VisitSummaryStep
                step={step}
                vars={data.vars}
                now={now}
                canUpdate={canUpdate}
                sending={sending}
                textingBlocked={textingBlocked}
                phoneChangedSinceFailure={data.phoneChangedSinceFailure}
                panel={panelOf(step.kind)}
                onPanelChange={panelSetter(step.kind)}
                handlers={handlers}
              />
              <VisitInviteStep invite={data.invite} summary={step} canUpdate={canUpdate} onEditEmail={handlers.onEditEmail} />
            </Fragment>
          ))}
    </ol>
  )
}
```

- [ ] **Step 7: Static checks**

Run: `pnpm eslint --fix src/shared/modules/meetings/conversations/components/visit-*.tsx && pnpm tsc && pnpm lint`
Expected: pass.

- [ ] **Step 8: Commit**

```bash
git add src/shared/modules/meetings/conversations/components/visit-step-row.tsx src/shared/modules/meetings/conversations/components/visit-step-actions.tsx src/shared/modules/meetings/conversations/components/visit-summary-step.tsx src/shared/modules/meetings/conversations/components/visit-invite-step.tsx src/shared/modules/meetings/conversations/components/visit-automatic-step.tsx src/shared/modules/meetings/conversations/components/visit-message-steps.tsx && git commit -m "feat(visit-messages): sequence rows, with a notice for an edit the flipped wording leaves behind

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/modules/meetings/conversations/components/visit-step-row.tsx src/shared/modules/meetings/conversations/components/visit-step-actions.tsx src/shared/modules/meetings/conversations/components/visit-summary-step.tsx src/shared/modules/meetings/conversations/components/visit-invite-step.tsx src/shared/modules/meetings/conversations/components/visit-automatic-step.tsx src/shared/modules/meetings/conversations/components/visit-message-steps.tsx
```

---

## USER GATE: before Part B

Part B reads and writes through HV6's routes. It starts only when all of these hold:
- HV6's backend-gate plan has landed on dev. Its section "Contract this plan returns (for plan 3a's rewrite)" is the list of routes and shapes this part calls:
  - reads: `meetingsRouter.conversations.forMeeting`, `voipRouter.conversations.get`, `voipRouter.conversations.list`, `voipRouter.quickMessages.list`;
  - writes: `meetingsRouter.conversations.{sendSummary, skip, unskip, setOverride, clearOverride}`, `voipRouter.conversations.send`, `voipRouter.quickMessages.{save, reset}`;
  - the list meter fields `MeetingListRow.visitMeter` and `CustomerPipelineItem.meetingVisitMeter`, null for a viewer without `read VisitMessages`;
  - the CASL subject `VoipConversation`.
- `pnpm tsc` passes, and `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-meter.ts` still passes.
- In the browser, `/api/trpc/meetingsRouter.conversations.forMeeting?input=…` returns data for a dev meeting.
- From Task 14 on, HV6a (modal layers) has landed (see Prerequisites).

If a route or field differs from the contract section, stop and report: it is a contract change for the owner, not something to work around.

---

# Part B: wiring (after the USER GATE)

### Task 13: Conversation hooks and `MeetingConversation`

**Files:**
- Create:
  - `src/shared/modules/voip/conversations/hooks/use-conversation.ts`
  - `src/shared/modules/voip/conversations/hooks/use-send-conversation-text.ts`
  - `src/shared/modules/voip/quick-messages/hooks/use-quick-messages.ts`
  - `src/shared/modules/meetings/conversations/components/conversation-line-switcher.tsx`
  - `src/shared/modules/meetings/conversations/components/meeting-conversation.tsx`
- Modify (Steps 6–8, HV6's carries, their own commit):
  - `src/shared/modules/meetings/conversations/service.ts`
  - `src/shared/modules/meetings/conversations/lib/reply-matches-from.ts`
  - `scripts/verify-visit-gate.ts`
  - `scripts/smoke-visit-flow.ts`

**Interfaces:**
- Consumes: the gate's `voipRouter.conversations.get` / `.send` and `voipRouter.quickMessages.*`; `ConversationMessages` (Task 8); `ConversationComposer` (Task 9); `QuickMessagesManageSheet` (Task 10); `visitQuickContext`, `sampleVisitMessageVars`, `VISIT_TEXT_FIELD_TOKENS` (Task 6); `VisitComingUp`, `ReplyMatchNote` (Task 8); `TEXTING_BLOCKED_COPY` (Task 5).
- Produces:
  - `useConversation(input | null)`, `useSendConversationText()` and `useQuickMessages()`, which plan 3b reuses;
  - `ConversationLineSwitcher({ conversations, value, onValueChange })`, which renders nothing for one conversation;
  - `MeetingConversation({ conversationId, visit, className? })`. `visit` is the visit layer (`MeetingConversationVisit`) or `null`;
  - `sendSummary` refuses with `PRECONDITION_FAILED` ("The visit summary is already going out.") while a welcome text is still sending, and a refused call writes nothing. Task 14's toast shows the server's message;
  - `replyMatchesFrom` takes `scheduledForSetAt`.

- [ ] **Step 1: Write the hooks**

`src/shared/modules/voip/conversations/hooks/use-conversation.ts`:

```ts
'use client'

import type { ConversationInput } from '@/shared/modules/voip/conversations/types'

import { skipToken, useQuery } from '@tanstack/react-query'

import { useTRPC } from '@/trpc/helpers'

/** The open conversation, polled every 5 s while the tab is visible (realtime stays in the meeting flow). */
export function useConversation(input: ConversationInput | null) {
  const trpc = useTRPC()
  return useQuery(trpc.voipRouter.conversations.get.queryOptions(input ?? skipToken, { refetchInterval: 5000 }))
}
```

`src/shared/modules/voip/conversations/hooks/use-send-conversation-text.ts`:

```ts
'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useTRPC } from '@/trpc/helpers'

export function useSendConversationText() {
  const trpc = useTRPC()
  const queryClient = useQueryClient()

  return useMutation(trpc.voipRouter.conversations.send.mutationOptions({
    onError: error => toast.error(error.message),
    onSettled: () => {
      void queryClient.invalidateQueries(trpc.voipRouter.conversations.pathFilter())
    },
  }))
}
```

`src/shared/modules/voip/quick-messages/hooks/use-quick-messages.ts`:

```ts
'use client'

import type { QuickMessageSaveItem } from '@/shared/modules/voip/quick-messages/types'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useTRPC } from '@/trpc/helpers'

/** The team's quick messages. Each write rejects after its toast, so an editor can stay open. */
export function useQuickMessages() {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const list = useQuery(trpc.voipRouter.quickMessages.list.queryOptions())
  const options = {
    onError: (error: { message: string }) => toast.error(error.message),
    // Returned, so a save stays pending until the list is fresh: the next save then sends the new updatedAt, not one the server refuses as stale.
    onSettled: () => queryClient.invalidateQueries(trpc.voipRouter.quickMessages.list.pathFilter()),
  }
  const save = useMutation(trpc.voipRouter.quickMessages.save.mutationOptions(options))
  const reset = useMutation(trpc.voipRouter.quickMessages.reset.mutationOptions(options))

  return {
    messages: list.data?.messages ?? [],
    // The server refuses a save made against an older list, so two editors never overwrite each other unseen.
    save: async (next: QuickMessageSaveItem[]) => {
      await save.mutateAsync({ messages: next, baseUpdatedAt: list.data?.updatedAt ?? null })
    },
    reset: async () => {
      await reset.mutateAsync()
    },
  }
}
```

If `trpc.voipRouter.conversations.pathFilter` does not type-check (a router-level filter), use `trpc.voipRouter.conversations.get.pathFilter()` and `trpc.voipRouter.conversations.list.pathFilter()` instead.

- [ ] **Step 2: Write `conversation-line-switcher.tsx`**

```tsx
'use client'

import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group'

interface ConversationLineSwitcherProps {
  conversations: readonly { conversationId: string, line: { label: string } }[]
  value: string
  onValueChange: (conversationId: string) => void
}

export function ConversationLineSwitcher({ conversations, value, onValueChange }: ConversationLineSwitcherProps) {
  if (conversations.length < 2) {
    return null
  }
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      aria-label="Line"
      value={value}
      // A single-select group sends "" when the active item is pressed again; the conversation stays open.
      onValueChange={next => next && onValueChange(next)}
      className="w-full justify-start overflow-x-auto scrollbar-none"
    >
      {conversations.map(conversation => (
        <ToggleGroupItem key={conversation.conversationId} value={conversation.conversationId} className="shrink-0 px-3 text-xs">
          {conversation.line.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
```

- [ ] **Step 3: Write `meeting-conversation.tsx`**

```tsx
'use client'

import type { VisitReplyMatch } from '@/shared/modules/meetings/conversations/constants/visit-steps'
import type { ComingUpItem, VisitMessageVars } from '@/shared/modules/meetings/conversations/types'

import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { Skeleton } from '@/shared/components/ui/skeleton'
import { useInvalidation } from '@/shared/dal/client/hooks/use-invalidation'
import { useAbility } from '@/shared/domains/permissions/client'
import { cn } from '@/shared/lib/utils'
import { ReplyMatchNote } from '@/shared/modules/meetings/conversations/components/reply-match-note'
import { VisitComingUp } from '@/shared/modules/meetings/conversations/components/visit-coming-up'
import { VISIT_CONVERSATION_EMPTY_SUFFIX } from '@/shared/modules/meetings/conversations/constants/visit-step-copy'
import { VISIT_TEXT_FIELD_TOKENS } from '@/shared/modules/meetings/conversations/constants/visit-text-fields'
import { sampleVisitMessageVars } from '@/shared/modules/meetings/conversations/lib/sample-visit-message-vars'
import { visitQuickContext } from '@/shared/modules/meetings/conversations/lib/visit-quick-context'
import { ConversationComposer } from '@/shared/modules/voip/conversations/components/conversation-composer'
import { ConversationMessages } from '@/shared/modules/voip/conversations/components/conversation-messages'
import { TEXTING_BLOCKED_COPY } from '@/shared/modules/voip/conversations/constants/texting'
import { useConversation } from '@/shared/modules/voip/conversations/hooks/use-conversation'
import { useSendConversationText } from '@/shared/modules/voip/conversations/hooks/use-send-conversation-text'
import { emptyConversationCopy } from '@/shared/modules/voip/conversations/lib/describe-conversation-message'
import { QuickMessagesManageSheet } from '@/shared/modules/voip/quick-messages/components/quick-messages-manage-sheet'
import { useQuickMessages } from '@/shared/modules/voip/quick-messages/hooks/use-quick-messages'
import { useTRPC } from '@/trpc/helpers'

export interface MeetingConversationVisit {
  meetingId: string
  vars: VisitMessageVars
  confirmed: boolean
  comingUp: ComingUpItem[]
  replyMatches: Record<string, VisitReplyMatch>
  canUpdate: boolean
  onEditComingUp: (item: ComingUpItem) => void
  onSkipComingUp: (item: ComingUpItem) => void
}

interface MeetingConversationProps {
  conversationId: string
  /** The visit layer (coming up, YES notes, visit fields). Null outside a visit, or on a line the visit texts do not use. */
  visit: MeetingConversationVisit | null
  className?: string
}

export function MeetingConversation({ conversationId, visit, className }: MeetingConversationProps) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const { invalidateMeeting } = useInvalidation()
  const ability = useAbility()
  const conversation = useConversation({ conversationId })
  const quick = useQuickMessages()
  const send = useSendConversationText()
  const [manageOpen, setManageOpen] = useState(false)

  if (conversation.isError) {
    return <p className="p-4 text-sm text-destructive-text">{`Couldn't load the texts. ${conversation.error.message}`}</p>
  }
  if (!conversation.data) {
    return (
      <div aria-busy="true" aria-label="Loading texts" className={cn('flex-1 space-y-3 p-4', className)}>
        <Skeleton className="h-16 w-2/3" />
        <Skeleton className="ml-auto h-24 w-3/4" />
      </div>
    )
  }

  const data = conversation.data
  const firstName = data.customer?.firstName ?? null
  const quickContext = visitQuickContext({
    customerFirstName: firstName,
    hasCustomer: data.customer !== null,
    visit: visit && { vars: visit.vars, confirmed: visit.confirmed },
    items: data.items,
  })

  async function sendText(body: string) {
    await send.mutateAsync({ conversationId, body })
    if (visit) {
      // An answered reply changes the visit sheet and the cards' meter line.
      void queryClient.invalidateQueries(trpc.meetingsRouter.conversations.forMeeting.pathFilter())
      invalidateMeeting({ meetingId: visit.meetingId })
    }
  }

  return (
    <div className={cn('flex min-h-0 flex-col', className)}>
      <ConversationMessages
        items={data.items}
        firstName={firstName}
        emptyCopy={visit ? `${emptyConversationCopy(firstName)} ${VISIT_CONVERSATION_EMPTY_SUFFIX}` : undefined}
        renderNote={visit
          ? (item) => {
              const match = visit.replyMatches[item.id]
              return match ? <ReplyMatchNote match={match} /> : null
            }
          : undefined}
        after={visit && visit.comingUp.length > 0
          ? <VisitComingUp items={visit.comingUp} canUpdate={visit.canUpdate} onEdit={visit.onEditComingUp} onSkip={visit.onSkipComingUp} />
          : undefined}
        className="min-h-0 flex-1"
      />
      <div className="shrink-0 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <ConversationComposer
          key={data.conversationId}
          draftKey={data.conversationId}
          firstName={firstName}
          lineLabel={data.line.label}
          quickMessages={quick.messages}
          quickContext={quickContext}
          disabledReason={data.texting.ok ? null : TEXTING_BLOCKED_COPY[data.texting.reason]}
          onSend={sendText}
          onManage={() => setManageOpen(true)}
        />
      </div>
      <QuickMessagesManageSheet
        open={manageOpen}
        onOpenChange={setManageOpen}
        messages={quick.messages}
        canUpdate={ability.can('update', 'AppSetting')}
        tokens={VISIT_TEXT_FIELD_TOKENS}
        sampleVars={sampleVisitMessageVars()}
        onSave={quick.save}
        onReset={quick.reset}
      />
    </div>
  )
}
```

`ability.can('update', 'AppSetting')` is a type-level check. The server's rule is scoped to the quick-messages feature row, and it refuses anything else.

- [ ] **Step 4: Static checks and the layering check**

Run:
```bash
pnpm eslint --fix <the five files> && pnpm tsc && pnpm lint
grep -rn "modules/meetings" src/shared/modules/voip
```
Expected: pass, and the grep prints nothing. There is no route for these yet; Tasks 14 and 16 place them.

- [ ] **Step 5: Commit**

```bash
git add src/shared/modules/voip/conversations/hooks/use-conversation.ts src/shared/modules/voip/conversations/hooks/use-send-conversation-text.ts src/shared/modules/voip/quick-messages/hooks/use-quick-messages.ts src/shared/modules/meetings/conversations/components/conversation-line-switcher.tsx src/shared/modules/meetings/conversations/components/meeting-conversation.tsx && git commit -m "feat(visit-messages): conversation hooks and MeetingConversation, the VoIP conversation with the visit layer

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/modules/voip/conversations/hooks/use-conversation.ts src/shared/modules/voip/conversations/hooks/use-send-conversation-text.ts src/shared/modules/voip/quick-messages/hooks/use-quick-messages.ts src/shared/modules/meetings/conversations/components/conversation-line-switcher.tsx src/shared/modules/meetings/conversations/components/meeting-conversation.tsx
```

- [ ] **Step 6: Server fix: a refused welcome text writes nothing, and a second one waits for the first**

HV6's review handed these to HV7 (2026-10-16). Task 14's sheet sends through `sendSummary`, so they land before it. Both are in `src/shared/modules/meetings/conversations/service.ts`, `sendSummary`:

1. **Read the visit through `visitFor`.** It does the same reads (the scoped meeting read, the eligibility check, the context) and adds the plan. Replace the opening reads, from `const meeting = dalVerifySuccess(await meetingCrud.getById(...))` through `if (!context) { ... }`, with:

```ts
      const { meeting, context, plan } = await visitFor(ctx, input.meetingId)
      // Two presses of Send while the first text is still going out would text the homeowner twice.
      if (plan.steps.find(step => step.kind === 'visit_summary')?.state === 'sending') {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: 'The visit summary is already going out.' })
      }
      const mainLine = dalVerifySuccess(await voipDidsService.getMainLineDid())
      if (!mainLine) {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: 'No main line is configured.' })
      }
```

   A pending row older than `VISIT_MESSAGE_PENDING_STALE_MS` already plans as `failed` (`send_interrupted`), so an interrupted send never locks Send. Two presses in the same instant can still both pass the check; the sheet disables Send while its mutation is pending (Task 14), which covers one person's double press.

2. **Refuse before the invite.** Move the two refusals, the `resolveVisitRecipients(context).length === 0` check and the `listRecipientConversations` read with its `!conversation` check, above the `let invite: VisitInviteResult` block. A refused welcome text then writes nothing: no `homeownerInvitedAt`, so no Google invite. The invite still goes whatever the text's outcome once a send is attempted; that wider question is the tracker's open HV10 item, not this step.

3. **Update the doc comment** above `sendSummary`: after "a retry texts once.", add "It refuses, writing nothing, when the homeowner has no number, the visit has no main-line conversation, or a welcome text is still going out."

After the change, `isVisitMessageEligible` and `getVisitMessageContext` may have no other use in the file. Remove an import only when `pnpm lint` says it is unused.

- [ ] **Step 7: Server fix: a YES from before the visit's last time change confirms nothing now**

A visit moved away and back to the same time keeps its old `confirmation_reply` row for that time, so the old YES reads `matched` although the homeowner has not confirmed this booking.

In `src/shared/modules/meetings/conversations/lib/reply-matches-from.ts`:
- add `scheduledForSetAt: string` to the input, after `scheduledFor`;
- in the loop, skip a row made before it. After the existing `continue` check, add:

```ts
    // A visit moved away and back keeps the old booking's reply for this time. Moves are minutes apart, so the app's clock (scheduledForSetAt) against the database's (createdAt) is safe here.
    if (Date.parse(row.createdAt) < Date.parse(input.scheduledForSetAt)) {
      continue
    }
```
- end the doc comment's last sentence with: "…confirmed nothing at the current time, and neither did one from before the visit last moved."

In `service.ts`, `forMeeting`'s `replyMatchesFrom({ ... })` call gains `scheduledForSetAt: meeting.scheduledForSetAt,` after `scheduledFor`.

In `scripts/verify-visit-gate.ts`, add `scheduledForSetAt: T(0)` after `scheduledFor: visitTime` in each existing `replyMatchesFrom` call. Then add, after the "edited in place" assertion:

```ts
// The visit moved away and back: its reply for this time is from before the last move, so it confirmed an earlier booking.
assert.equal(replyMatchesFrom({ meetingId: 'm1', scheduledFor: visitTime, scheduledForSetAt: T(10), inbound, rows: [confirmationReply('c1', 4)] })['v-confirming-yes'], 'unmatched')
```

- [ ] **Step 8: The smoke check for Step 6, then every check**

In `scripts/smoke-visit-flow.ts`, after `S-4` and inside the same block, add:

```ts
    // A welcome text still going out refuses a second one; nothing is texted and no second row is written.
    const busy = await createMeeting(7)
    await drainJobs()
    const [busyConversation] = await db.select({ id: meetingConversations.id }).from(meetingConversations).where(eq(meetingConversations.meetingId, busy.id))
    await db.insert(meetingMessages).values({ meetingConversationId: busyConversation!.id, kind: 'visit_summary', forScheduledFor: busy.scheduledFor, status: 'pending' })
    const textsBeforeBusy = texts.length
    const busySend = await meetingService.conversations.sendSummary(SYSTEM_CONTEXT, { meetingId: busy.id })
    const busyRows = await summaryRows(busy.id)
    check('S-5 a second welcome text while the first is still going out is refused and texts nothing', !busySend.success && texts.length === textsBeforeBusy && busyRows.length === 1 && busyRows[0]!.status === 'pending', JSON.stringify({ ok: busySend.success, rows: busyRows }))
```

The meeting is in `meetingIds`, so the cleanup removes it, and its meeting conversation and visit message go with it (cascade).

Run:
```bash
pnpm eslint --fix src/shared/modules/meetings/conversations/service.ts src/shared/modules/meetings/conversations/lib/reply-matches-from.ts scripts/verify-visit-gate.ts scripts/smoke-visit-flow.ts && pnpm tsc && pnpm lint
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-gate.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-messages.ts
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/smoke-visit-flow.ts
```
Expected: pass. The smoke ends with every earlier check passing plus `S-5`, and the same one open item as before (GAP 5).

Commit, separately from Step 5:

```bash
git add src/shared/modules/meetings/conversations/service.ts src/shared/modules/meetings/conversations/lib/reply-matches-from.ts scripts/verify-visit-gate.ts scripts/smoke-visit-flow.ts && git commit -m "fix(visit-messages): a refused welcome text writes nothing, a second waits for the first, and a YES from before the last move confirms nothing

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/modules/meetings/conversations/service.ts src/shared/modules/meetings/conversations/lib/reply-matches-from.ts scripts/verify-visit-gate.ts scripts/smoke-visit-flow.ts
```

---

### Task 14: The visit sheet, as a modal layer

**Prerequisite:** HV6a (modal layers) has landed: `openModal(descriptor)` pushes a layer, `useModalLayer()` from `@/shared/hooks/use-modal-layer` returns the layer's `{ isOpen, close }`, and `openCustomerProfile({ customerId, defaultTab?, highlightMeetingId? })` is at `src/shared/modules/customers/core/lib/open-customer-profile.ts`. If any of these differs, STOP and report.

**Files:**
- Modify: `src/shared/components/dialogs/sheets/responsive-sheet.tsx` (add `bodyClassName`)
- Create in `src/shared/modules/meetings/conversations/`:
  - `lib/visit-sheet-optimistic.ts`
  - `lib/open-visit-sheet.ts`
  - `hooks/use-visit-message-actions.ts`
  - `components/visit-sheet-skeleton.tsx`
  - `components/visit-sheet-conversation-tab.tsx`
  - `components/visit-sheet-body.tsx`
  - `components/visit-sheet.tsx`
- Test: extend `scripts/verify-visit-meter.ts`

**Interfaces:**
- Consumes: the gate's `forMeeting`, `skip`, `unskip`, `setOverride`, `clearOverride` and `sendSummary`; `VisitMessageSteps` (Task 12); `VisitMeterLegend` (Task 7); `MeetingConversation`, `ConversationLineSwitcher` (Task 13).
- Produces:
  - `openVisitSheet(meetingId)`, which pushes the sheet as a modal layer;
  - `VisitSheet({ meetingId })`.

- [ ] **Step 1: Add the failing optimistic tests**

Append to `scripts/verify-visit-meter.ts`, before the final `console.log`:

```ts
// Optimistic skip and undo
const sheet: VisitSheetData = {
  meetingId: 'm1',
  customerId: 'c1',
  customerName: 'Maria Lopez',
  scheduledFor: '2026-10-13T17:00:00.000Z',
  meter: meter({ texted: 'delivered', nextReminder: { at: MON_6PM } }),
  steps: [step({}), reminder({})],
  invite: { invitedAt: null, refusedAt: null },
  vars,
  phoneChangedSinceFailure: false,
  texting: { ok: true },
  conversations: [{ conversationId: 'v1', line: { id: 'l1', label: 'Main line' }, isMainLine: true, messageCount: 1 }],
  comingUp: [],
  replyMatches: {},
}
const skippedSheet = applySkip(sheet, 'day_before_reminder', now)
assert.equal(skippedSheet.steps[1].state, 'skipped')
assert.equal(skippedSheet.steps[1].row?.reason, 'manual')
assert.equal(skippedSheet.meter.nextReminder, 'skipped')
assert.equal(describeVisitStep(skippedSheet.steps[1], now).status, 'Skipped by you')
assert.equal(skippedSheet.steps[0], sheet.steps[0])
const undone = applyUnskip(skippedSheet, 'day_before_reminder')
assert.equal(undone.steps[1].state, 'scheduled')
assert.equal(undone.steps[1].row, null)
assert.deepEqual(undone.meter.nextReminder, { at: MON_6PM })
```

Add the imports:

```ts
import type { VisitSheetData } from '@/shared/modules/meetings/conversations/types'
```
```ts
import { applySkip, applyUnskip } from '@/shared/modules/meetings/conversations/lib/visit-sheet-optimistic'
```

Run: `pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-meter.ts`
Expected: FAIL ("Cannot find module").

- [ ] **Step 2: Write `lib/visit-sheet-optimistic.ts`**

```ts
import type { PausableVisitMessageKind } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitSheetData, VisitSheetStep } from '@/shared/modules/meetings/conversations/types'

/** The sheet as it will read once a skip lands, so the row changes on click. The settle refetch replaces it. */
export function applySkip(data: VisitSheetData, kind: PausableVisitMessageKind, now: Date): VisitSheetData {
  const at = now.toISOString()
  return {
    ...data,
    meter: kind === 'day_before_reminder' ? { ...data.meter, nextReminder: 'skipped' } : data.meter,
    steps: data.steps.map((step): VisitSheetStep => step.kind !== kind
      ? step
      : {
          ...step,
          state: 'skipped',
          reason: 'manual',
          skipReason: null,
          row: { kind, status: 'skipped', reason: 'manual', forScheduledFor: data.scheduledFor, createdAt: at },
          skippedBy: { firstName: 'you', at },
        }),
  }
}

export function applyUnskip(data: VisitSheetData, kind: PausableVisitMessageKind): VisitSheetData {
  const step = data.steps.find(candidate => candidate.kind === kind)
  return {
    ...data,
    meter: kind === 'day_before_reminder' ? { ...data.meter, nextReminder: step?.plannedFor ? { at: step.plannedFor } : null } : data.meter,
    steps: data.steps.map((candidate): VisitSheetStep => candidate.kind !== kind
      ? candidate
      : { ...candidate, state: 'scheduled', reason: null, row: null, skippedBy: null }),
  }
}
```

If HV6's `VisitMessageFact` has a field the `row` literal lacks, `tsc` says which; fill it from `data` or `null` the way the server would, and say so in the report.

Run the test again. Expected: `✅ visit meter, steps, editor check and quick context verified`.

- [ ] **Step 3: Add `bodyClassName` to `ResponsiveSheet`**

In `responsive-sheet.tsx`:
- Add to `ResponsiveSheetProps`, after `drawerClassName`:

```ts
  /** Classes for the body, for content that lays out and scrolls itself (tabs with their own scroller). */
  bodyClassName?: string
```
- Add `bodyClassName,` to the destructured props.
- The Drawer body becomes:

```tsx
          <div className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain scrollbar-gutter-stable px-4', footer === undefined ? 'pb-[max(1rem,env(safe-area-inset-bottom))]' : 'pb-4', bodyClassName)}>{children}</div>
```
- The Sheet body becomes:

```tsx
        <div className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain scrollbar-gutter-stable px-4 pb-4', bodyClassName)}>{children}</div>
```

If the current body `div`s differ from the before-state these replace (`px-4 pb-4` on both, the Drawer one with the safe-area padding when there is no footer), keep their current classes and append `bodyClassName` to each `cn(…)`.

- [ ] **Step 4: The opener**

`lib/open-visit-sheet.ts`:

```ts
import { openModal } from '@/shared/lib/open-modal'
import { VisitSheet } from '@/shared/modules/meetings/conversations/components/visit-sheet'

/** Pushes the sheet as a modal layer, so the profile it opens for Edit phone sits on top and closes back to it. */
export function openVisitSheet(meetingId: string) {
  openModal({ accessor: 'VisitSheet', Component: VisitSheet, props: { meetingId } })
}
```

- [ ] **Step 5: Write `hooks/use-visit-message-actions.ts`**

```ts
'use client'

import type { PausableVisitMessageKind, VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitSheetData, VisitStepHandlers } from '@/shared/modules/meetings/conversations/types'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useInvalidation } from '@/shared/dal/client/hooks/use-invalidation'
import { useConfirm } from '@/shared/hooks/use-confirm'
import { VISIT_RESEND_CONFIRM } from '@/shared/modules/meetings/conversations/constants/visit-step-copy'
import { applySkip, applyUnskip } from '@/shared/modules/meetings/conversations/lib/visit-sheet-optimistic'
import { useTRPC } from '@/trpc/helpers'

/** The visit sheet's writes. Skip and Undo change the cached sheet at once; the rest settle by refetching. Each rejects after its toast. */
export function useVisitMessageActions(meetingId: string) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const { invalidateMeeting } = useInvalidation()
  const sheetKey = trpc.meetingsRouter.conversations.forMeeting.queryKey({ meetingId })
  const [ResendConfirmDialog, confirmResend] = useConfirm(VISIT_RESEND_CONFIRM)

  function settle() {
    void queryClient.invalidateQueries({ queryKey: sheetKey })
    invalidateMeeting({ meetingId })
  }

  async function optimistic(update: (data: VisitSheetData) => VisitSheetData) {
    await queryClient.cancelQueries({ queryKey: sheetKey })
    const previous = queryClient.getQueryData(sheetKey)
    if (previous) {
      queryClient.setQueryData(sheetKey, update(previous))
    }
    return { previous }
  }

  function rollback(context: { previous: VisitSheetData | undefined } | undefined) {
    if (context?.previous) {
      queryClient.setQueryData(sheetKey, context.previous)
    }
  }

  const sendSummary = useMutation(trpc.meetingsRouter.conversations.sendSummary.mutationOptions({
    onSuccess: () => toast.success('Visit summary sent'),
    onError: error => toast.error(error.message),
    onSettled: settle,
  }))
  const skip = useMutation(trpc.meetingsRouter.conversations.skip.mutationOptions({
    onMutate: ({ kind }) => optimistic(data => applySkip(data, kind, new Date())),
    onError: (error, _input, context) => {
      rollback(context)
      toast.error(error.message)
    },
    onSettled: settle,
  }))
  const unskip = useMutation(trpc.meetingsRouter.conversations.unskip.mutationOptions({
    onMutate: ({ kind }) => optimistic(data => applyUnskip(data, kind)),
    onError: (error, _input, context) => {
      rollback(context)
      toast.error(error.message)
    },
    onSettled: settle,
  }))
  const setOverride = useMutation(trpc.meetingsRouter.conversations.setOverride.mutationOptions({
    onSuccess: () => toast.success('Saved for this visit'),
    onError: error => toast.error(error.message),
    onSettled: settle,
  }))
  const clearOverride = useMutation(trpc.meetingsRouter.conversations.clearOverride.mutationOptions({
    onSuccess: () => toast.success('Back to the default text'),
    onError: error => toast.error(error.message),
    onSettled: settle,
  }))

  const handlers: Omit<VisitStepHandlers, 'onEditPhone' | 'onEditEmail'> = {
    onSend: async (mode) => {
      if (mode === 'resend' && !(await confirmResend())) {
        return
      }
      await sendSummary.mutateAsync({ meetingId })
    },
    onSkip: async (kind: PausableVisitMessageKind) => {
      await skip.mutateAsync({ meetingId, kind })
    },
    onUndo: async (kind: PausableVisitMessageKind) => {
      await unskip.mutateAsync({ meetingId, kind })
    },
    onSaveText: async (templateKey: VisitMessageTemplateKey, body: string) => {
      await setOverride.mutateAsync({ meetingId, templateKey, body })
    },
    onResetText: async (templateKey: VisitMessageTemplateKey) => {
      await clearOverride.mutateAsync({ meetingId, templateKey })
    },
  }

  return { handlers, sending: sendSummary.isPending, ResendConfirmDialog }
}
```

- [ ] **Step 6: Write `components/visit-sheet-skeleton.tsx`**

```tsx
import { Skeleton } from '@/shared/components/ui/skeleton'

export function VisitSheetSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading visit texts" className="space-y-2 px-4 pb-4">
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-9 w-48" />
      {[0, 1, 2, 3].map(row => <Skeleton key={row} className="h-20 w-full rounded-lg" />)}
    </div>
  )
}
```

- [ ] **Step 7: Write `components/visit-sheet-conversation-tab.tsx`**

```tsx
'use client'

import type { PausableVisitMessageKind } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitSheetData } from '@/shared/modules/meetings/conversations/types'

import { useState } from 'react'

import { ConversationLineSwitcher } from '@/shared/modules/meetings/conversations/components/conversation-line-switcher'
import { MeetingConversation } from '@/shared/modules/meetings/conversations/components/meeting-conversation'
import { TEXTING_BLOCKED_COPY } from '@/shared/modules/voip/conversations/constants/texting'

interface VisitSheetConversationTabProps {
  data: VisitSheetData
  canUpdate: boolean
  /** "Edit text" on a coming-up text: the sheet switches to Sequence with that step's editor open. */
  onEditText: (kind: PausableVisitMessageKind) => void
  onSkip: (kind: PausableVisitMessageKind) => void
}

export function VisitSheetConversationTab({ data, canUpdate, onEditText, onSkip }: VisitSheetConversationTabProps) {
  const [selectedId, setSelectedId] = useState(data.conversations[0]?.conversationId ?? null)
  const selected = data.conversations.find(conversation => conversation.conversationId === selectedId) ?? data.conversations[0]

  if (!selected) {
    return <p className="p-4 text-sm text-muted-foreground">{TEXTING_BLOCKED_COPY.no_phone}</p>
  }

  return (
    <>
      {data.conversations.length > 1 && (
        <div className="shrink-0 px-4 pt-3">
          <ConversationLineSwitcher conversations={data.conversations} value={selected.conversationId} onValueChange={setSelectedId} />
        </div>
      )}
      <MeetingConversation
        key={selected.conversationId}
        conversationId={selected.conversationId}
        // The visit texts go out from the main line, so the visit layer belongs to that conversation only.
        visit={selected.isMainLine
          ? {
              meetingId: data.meetingId,
              vars: data.vars,
              confirmed: data.meter.confirmed !== null,
              comingUp: data.comingUp,
              replyMatches: data.replyMatches,
              canUpdate,
              onEditComingUp: item => onEditText(item.kind),
              onSkipComingUp: item => onSkip(item.kind),
            }
          : null}
        className="min-h-0 flex-1"
      />
    </>
  )
}
```

- [ ] **Step 8: Write `components/visit-sheet-body.tsx`**

```tsx
'use client'

import type { VisitMessageSequenceKind } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitSheetTab } from '@/shared/modules/meetings/conversations/constants/visit-meter'
import type { VisitSheetData } from '@/shared/modules/meetings/conversations/types'

import { useState } from 'react'

import { Button } from '@/shared/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'
import { toneClasses } from '@/shared/constants/status-tones'
import { useAbility } from '@/shared/domains/permissions/client'
import { cn } from '@/shared/lib/utils'
import { VisitMessageSteps } from '@/shared/modules/meetings/conversations/components/visit-message-steps'
import { VisitMeterLegend } from '@/shared/modules/meetings/conversations/components/visit-meter-legend'
import { VisitSheetConversationTab } from '@/shared/modules/meetings/conversations/components/visit-sheet-conversation-tab'
import { useVisitMessageActions } from '@/shared/modules/meetings/conversations/hooks/use-visit-message-actions'
import { decideDefaultTab } from '@/shared/modules/meetings/conversations/lib/decide-default-tab'
import { openCustomerProfile } from '@/shared/modules/customers/core/lib/open-customer-profile'

interface VisitSheetBodyProps {
  /** Updates with each poll. Only the tab is chosen from the first one. */
  data: VisitSheetData
}

export function VisitSheetBody({ data }: VisitSheetBodyProps) {
  const ability = useAbility()
  const canUpdate = ability.can('update', 'VisitMessages')
  // A useState initializer reads the meter once; a reply arriving while the sheet is open must not move the reader.
  const [tab, setTab] = useState<VisitSheetTab>(() => decideDefaultTab(data.meter))
  const [editKind, setEditKind] = useState<VisitMessageSequenceKind | null>(null)
  const { handlers, sending, ResendConfirmDialog } = useVisitMessageActions(data.meetingId)

  function openProfile(tabName: 'overview' | 'meetings') {
    if (data.customerId) {
      openCustomerProfile({ customerId: data.customerId, defaultTab: tabName, highlightMeetingId: data.meetingId })
    }
  }

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        setTab(value as VisitSheetTab)
        setEditKind(null)
      }}
      className="min-h-0 flex-1 gap-0"
    >
      <ResendConfirmDialog />
      <div className="space-y-3 px-4">
        <div className="flex items-start gap-3">
          <VisitMeterLegend meter={data.meter} className="flex-1" />
          <Button type="button" size="sm" variant="outline" disabled={!data.customerId} onClick={() => openProfile('meetings')}>Open meeting</Button>
        </div>
        <TabsList variant="underline">
          <TabsTrigger value="sequence">Sequence</TabsTrigger>
          <TabsTrigger value="conversation">
            {`Conversation (${data.conversations[0]?.messageCount ?? 0})`}
            {data.meter.waitingReply && (
              <>
                <span aria-hidden className={cn('size-2 rounded-full', toneClasses('action').dot)} />
                <span className="sr-only">, a reply is waiting</span>
              </>
            )}
          </TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="sequence" className="min-h-0 flex-1 overflow-y-auto overscroll-contain scrollbar-gutter-stable px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <VisitMessageSteps
          data={data}
          canUpdate={canUpdate}
          sending={sending}
          initialEdit={editKind}
          handlers={{ ...handlers, onEditPhone: () => openProfile('overview'), onEditEmail: () => openProfile('overview') }}
        />
      </TabsContent>
      <TabsContent value="conversation" className="flex min-h-0 flex-1 flex-col">
        <VisitSheetConversationTab
          data={data}
          canUpdate={canUpdate}
          onEditText={(kind) => {
            setEditKind(kind)
            setTab('sequence')
          }}
          onSkip={kind => void handlers.onSkip(kind).catch(() => {})}
        />
      </TabsContent>
    </Tabs>
  )
}
```

- [ ] **Step 9: Write `components/visit-sheet.tsx`**

```tsx
'use client'

import { skipToken, useQuery } from '@tanstack/react-query'

import { ResponsiveSheet } from '@/shared/components/dialogs/sheets/responsive-sheet'
import { useModalLayer } from '@/shared/hooks/use-modal-layer'
import { formatBusinessClock, formatBusinessDay } from '@/shared/lib/business-time'
import { VisitSheetBody } from '@/shared/modules/meetings/conversations/components/visit-sheet-body'
import { VisitSheetSkeleton } from '@/shared/modules/meetings/conversations/components/visit-sheet-skeleton'
import { useTRPC } from '@/trpc/helpers'

interface VisitSheetProps {
  meetingId: string
}

export function VisitSheet({ meetingId }: VisitSheetProps) {
  const trpc = useTRPC()
  const { isOpen, close } = useModalLayer()
  const sheet = useQuery(trpc.meetingsRouter.conversations.forMeeting.queryOptions(
    isOpen ? { meetingId } : skipToken,
    { refetchInterval: 5000 },
  ))
  const data = sheet.data

  return (
    <ResponsiveSheet
      open={isOpen}
      onOpenChange={open => !open && close()}
      title={data?.customerName ?? 'Visit messages'}
      description={data ? `${formatBusinessDay(data.scheduledFor)} · ${formatBusinessClock(data.scheduledFor)}` : undefined}
      sheetClassName="sm:max-w-lg"
      drawerClassName="h-[92svh]"
      bodyClassName="flex flex-col overflow-hidden px-0 pb-0"
    >
      {data
        ? <VisitSheetBody key={data.meetingId} data={data} />
        : sheet.isError
          ? <p className="px-4 text-sm text-destructive-text">{`Couldn't load the visit texts. ${sheet.error.message}`}</p>
          : <VisitSheetSkeleton />}
    </ResponsiveSheet>
  )
}
```

The layer stays mounted while it closes (HV6a), so `isOpen` turning false plays the exit and stops the poll.

- [ ] **Step 10: Static checks and the unit tests**

Run:
```bash
pnpm eslint --fix <every file in Files> && pnpm tsc && pnpm lint
pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/verify-visit-meter.ts
```
Expected: pass.

- [ ] **Step 11: Commit**

```bash
git add src/shared/components/dialogs/sheets/responsive-sheet.tsx src/shared/modules/meetings/conversations/lib/visit-sheet-optimistic.ts src/shared/modules/meetings/conversations/lib/open-visit-sheet.ts src/shared/modules/meetings/conversations/hooks/use-visit-message-actions.ts src/shared/modules/meetings/conversations/components/visit-sheet-skeleton.tsx src/shared/modules/meetings/conversations/components/visit-sheet-conversation-tab.tsx src/shared/modules/meetings/conversations/components/visit-sheet-body.tsx src/shared/modules/meetings/conversations/components/visit-sheet.tsx scripts/verify-visit-meter.ts && git commit -m "feat(visit-messages): the visit sheet, pushed as a modal layer

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/components/dialogs/sheets/responsive-sheet.tsx src/shared/modules/meetings/conversations/lib/visit-sheet-optimistic.ts src/shared/modules/meetings/conversations/lib/open-visit-sheet.ts src/shared/modules/meetings/conversations/hooks/use-visit-message-actions.ts src/shared/modules/meetings/conversations/components/visit-sheet-skeleton.tsx src/shared/modules/meetings/conversations/components/visit-sheet-conversation-tab.tsx src/shared/modules/meetings/conversations/components/visit-sheet-body.tsx src/shared/modules/meetings/conversations/components/visit-sheet.tsx scripts/verify-visit-meter.ts
```


---

### Task 15: The card part and its three placements

**Files:**
- Modify: `src/shared/entities/meetings/components/overview-card.tsx` (data field, the `VisitMeter` part, the compound export)
- Modify: `src/features/schedule-management/types/index.ts`, `src/features/meeting-flow/lib/to-calendar-event.ts`
- Modify: `src/features/schedule-management/ui/components/meeting-card.tsx`, `src/features/customer-pipelines/ui/components/customer-kanban-card.tsx`, `src/features/agent-dashboard/ui/components/dashboard-meeting-card.tsx`

**Interfaces:**
- Consumes: `VisitMeter` (Task 7); `meterAriaLabel` (Task 6); `openVisitSheet` (Task 14); the gate's `visitMeter` / `meetingVisitMeter` fields.
- Produces:
  - `MeetingOverviewCard.VisitMeter({ variant?: 'line' | 'strips', className? })`. It renders nothing without `meeting.visitMeter` or without `read VisitMessages`;
  - `ScheduleMeetingEvent.visitMeter: VisitMeter | null`.

- [ ] **Step 1: The data field and the part**

In `overview-card.tsx`:
- add imports:

```ts
import type { VisitMeter as VisitMeterData } from '@/shared/modules/meetings/conversations/types'
```
```ts
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/components/ui/tooltip'
import { VisitMeter } from '@/shared/modules/meetings/conversations/components/visit-meter'
import { meterAriaLabel } from '@/shared/modules/meetings/conversations/lib/visit-meter-copy'
import { openVisitSheet } from '@/shared/modules/meetings/conversations/lib/open-visit-sheet'
```
- in `MeetingOverviewCardData`'s object type, after `proposals?: MeetingOverviewCardProposal[]` add:

```ts
      /** Null or absent where no meter applies (project meetings, decided or past visits, viewers without visit messages, lists that do not load it). */
      visitMeter?: VisitMeterData | null
```
- add this part next to the other sub-components, above the compound export:

```tsx
// Its click opens the visit sheet and never the card's own View.
function VisitMeterPart({ variant = 'line', className }: { variant?: 'line' | 'strips', className?: string }) {
  const { meeting } = useMeetingOverviewCard()
  const ability = useAbility()
  if (!meeting.visitMeter || !ability.can('read', 'VisitMessages')) {
    return null
  }
  const label = meterAriaLabel(meeting.visitMeter)
  const button = (
    <button
      type="button"
      aria-label={`Visit messages. ${label}`}
      className={cn('flex w-full min-w-0 cursor-pointer items-center rounded-sm text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50', className)}
      onClick={(event) => {
        event.stopPropagation()
        openVisitSheet(meeting.id)
      }}
    >
      <VisitMeter meter={meeting.visitMeter} variant={variant} className="w-full" />
    </button>
  )
  if (variant === 'line') {
    return button
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
```
- in `Object.assign(MeetingOverviewCardRoot, { … })` add `VisitMeter: VisitMeterPart,` after `Actions,`.

The server already nulls `visitMeter` for a viewer without `read VisitMessages`. The ability check keeps a stale cached row from showing the strips after a role change.

- [ ] **Step 2: The schedule mapping**

In `src/features/schedule-management/types/index.ts`:
- add `import type { VisitMeter } from '@/shared/modules/meetings/conversations/types'`;
- inside `ScheduleMeetingEvent`, after `createdAt: string`, add:

```ts
  visitMeter: VisitMeter | null
```

In `src/features/meeting-flow/lib/to-calendar-event.ts`, after `createdAt: meeting.createdAt,` add:

```ts
    visitMeter: meeting.visitMeter,
```

Run `pnpm tsc`. Any other builder of a `ScheduleMeetingEvent` object literal now fails. Add `visitMeter` from that builder's row, or `null` where the row has none.

- [ ] **Step 3: Place the strips on the schedule card**

In `src/features/schedule-management/ui/components/meeting-card.tsx`:
- in `meetingData`, after `customerZip: event.customerZip,` add `visitMeter: event.visitMeter,`;
- directly after the Row 2 `<MeetingOverviewCard.Fields … />` element add:

```tsx
      <MeetingOverviewCard.VisitMeter variant="strips" />
```

- [ ] **Step 4: Place the line on the kanban meeting sub-card**

In `src/features/customer-pipelines/ui/components/customer-kanban-card.tsx`:
- in the fresh-pipeline `MeetingOverviewCard` `meeting={{ … }}` object, after `proposals: item.proposals as MeetingOverviewCardProposal[],` add:

```ts
                visitMeter: item.meetingVisitMeter,
```
- directly after the meeting time badge's closing `: null}`, before `{/* Individual proposal rows */}`, add:

```tsx
              <MeetingOverviewCard.VisitMeter />
```

- [ ] **Step 5: Place the line on the dashboard card**

In `src/features/agent-dashboard/ui/components/dashboard-meeting-card.tsx`, directly before the closing `</MeetingOverviewCard>`, add:

```tsx
      <MeetingOverviewCard.VisitMeter className="mt-1.5" />
```
`row` is a `MeetingListRow`, which carries `visitMeter` after the gate. For an agent it is null, so nothing renders.

- [ ] **Step 6: Static checks**

Run: `pnpm eslint --fix <every file in Files> && pnpm tsc && pnpm lint && pnpm theme:check`
Expected: pass. `grep -rn "@/features/" src/shared` prints only the lines it printed before this task.

- [ ] **Step 7: Browser check**

Run the verification recipe at 1440 and 390, light and dark, signed in as a dispatcher or super-admin.
- **Schedule:** a card shows three strips filling its width, with no words, and hovering shows a tooltip that spells out the signals.
- **Pipeline (Fresh):** the meeting sub-card shows the strips plus one status line.
- **Dashboard:** the agenda card shows the line.
- **Click:** clicking the strips opens the visit sheet, and the customer profile does not open.
- Screenshot each surface to `.playwright-mcp/` for the owner's eye check.

Do not click Send, Skip, Undo or Save in the sheet: they write. Task 17 checks them with intercepted requests.

- [ ] **Step 8: Commit**

```bash
git add src/shared/entities/meetings/components/overview-card.tsx src/features/schedule-management/types/index.ts src/features/meeting-flow/lib/to-calendar-event.ts src/features/schedule-management/ui/components/meeting-card.tsx src/features/customer-pipelines/ui/components/customer-kanban-card.tsx src/features/agent-dashboard/ui/components/dashboard-meeting-card.tsx && git commit -m "feat(meetings): visit meter on schedule, pipeline and dashboard cards; it opens the visit sheet

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/entities/meetings/components/overview-card.tsx src/features/schedule-management/types/index.ts src/features/meeting-flow/lib/to-calendar-event.ts src/features/schedule-management/ui/components/meeting-card.tsx src/features/customer-pipelines/ui/components/customer-kanban-card.tsx src/features/agent-dashboard/ui/components/dashboard-meeting-card.tsx
```

Add any other `ScheduleMeetingEvent` builder Step 2 touched to both lists.

---

### Task 16: "View conversation" and the profile's Conversation tab

**Files:**
- Modify: `src/shared/entities/meetings/constants/actions.ts`, `src/shared/entities/meetings/hooks/use-meeting-action-configs.tsx`
- Modify: `src/shared/entities/customers/types/profile-modal.ts`, `src/shared/entities/customers/constants/profile-modal.ts`
- Modify: `src/shared/entities/customers/components/profile/customer-profile-modal.tsx`, `customer-profile-modal-content.tsx`, `customer-profile-desktop-layout.tsx`, `customer-profile-phone-hero.tsx`, `customer-profile-phone-layout.tsx`, `customer-profile-loading-skeleton.tsx`, `customer-profile-new-button.tsx`, `customer-profile-tab-bar.tsx`, `customer-profile-tab-panels.tsx`
- Modify: `src/shared/components/ui/tabs.tsx` (the `bar` trigger variant, used only by this tab bar)
- Create: `src/shared/modules/meetings/conversations/components/customer-conversations.tsx`

**Interfaces:**
- Consumes: the gate's `voipRouter.conversations.list({ customerId })` and `meetingsRouter.conversations.forMeeting`; `MeetingConversation`, `ConversationLineSwitcher` (Task 13); `openVisitSheet` (Task 14); HV6a's `openCustomerProfile`.
- Produces:
  - `MEETING_ACTIONS.viewConversation`, and the override `onViewConversation?(entity)`;
  - the profile tab `'conversation'`;
  - on a phone, the profile's Close is the modal header's X, beside the map view toggle; the tab bar has no Close;
  - `CustomerConversations({ customerId, firstName, highlightMeetingId? })`.

- [ ] **Step 1: The action**

In `src/shared/entities/meetings/constants/actions.ts`:
- add `MessagesSquareIcon` to the lucide import;
- after the `viewSchedule` entry add:

```ts
  viewConversation: {
    id: 'viewConversation',
    label: 'View conversation',
    icon: MessagesSquareIcon,
    permission: ['read', 'VoipConversation'],
  },
```

In `src/shared/entities/meetings/hooks/use-meeting-action-configs.tsx`:
- add `import { openCustomerProfile } from '@/shared/modules/customers/core/lib/open-customer-profile'`;
- in `MeetingActionOverrides<T>`, after `onViewSchedule?`, add:

```ts
  /** Inside a customer's profile, the profile switches its own tab instead of stacking a second copy. */
  onViewConversation?: (entity: T) => void
```
- in `configs`, directly after the `MEETING_ACTIONS.viewSchedule` entry, add:

```ts
    {
      action: MEETING_ACTIONS.viewConversation,
      // A meeting with no customer has no number to text, so there is no conversation to open.
      hidden: (entity: T) => !entity.customerId,
      onAction: overrides.onViewConversation ?? ((entity: T) => {
        if (entity.customerId) {
          openCustomerProfile({ customerId: entity.customerId, defaultTab: 'conversation', highlightMeetingId: entity.id })
        }
      }),
    },
```

- [ ] **Step 2: The tab's name and icon**

In `src/shared/entities/customers/types/profile-modal.ts`:

```ts
export type CustomerProfileTab = 'overview' | 'meetings' | 'projects' | 'conversation'
```

In `src/shared/entities/customers/constants/profile-modal.ts`:
- add `MessagesSquareIcon` to the lucide import;
- add `conversation: 'Conversation',` to `PROFILE_TAB_LABELS` and `conversation: MessagesSquareIcon,` to `PROFILE_TAB_ICONS`;
- add the phone bar's grid classes, which must be literal for Tailwind to see them:

```ts
/** The phone tab bar's columns: New, Overview and Meetings, plus Conversation and Projects for a viewer who can read them. */
export const PROFILE_TAB_BAR_COLUMNS: Record<3 | 4 | 5, string> = {
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
}
```

`omni-search`'s schema derives its tab list from `PROFILE_TAB_LABELS`, so omni targets can name the new tab with no change there.

- [ ] **Step 3: On a phone, Close moves to the top**

Plan ruling 7. The base modal already has the right button: in hero mode its corner X is a 28 px glass circle (`h-7 w-7 rounded-full border-white/15 bg-black/40 backdrop-blur-md`), sized to match `HeroViewToggle`. The profile hides it today. Below `md` it shows again, and the toggle goes in the same header row through `Modal`'s existing `headerActions`. The two then share one row, top and height, with no offsets copied into the hero.

In `customer-profile-modal.tsx`:
- add these imports:

```ts
import { PROFILE_RAIL_MEDIA_QUERY } from '@/shared/entities/customers/constants/profile-modal'
import { useMediaQuery } from '@/shared/hooks/use-media-query'
import { HeroViewToggle } from './hero-view-toggle'
```
- after `const [heroView, setHeroView] = useState<HeroView>('street')`, add `const isDesktop = useMediaQuery(PROFILE_RAIL_MEDIA_QUERY)`;
- in the `Modal` className, replace the comment and the `'**:data-modal-close:hidden',` line with:

```ts
        // At md the rail carries Close, and the header's corner X would be a second one. On a phone that
        // X is the profile's Close, in one row with the map view toggle.
        isDesktop && '**:data-modal-close:hidden',
```
- pass the toggle to `Modal`, after `close={close}`:

```tsx
      headerActions={!isDesktop && heroAddress ? <HeroViewToggle onChange={setHeroView} value={heroView} /> : null}
```

While the profile loads, `heroAddress` is `null`, so the phone shows the X alone.

In `customer-profile-phone-hero.tsx`:
- delete the `heroAddress && (…)` block that places `HeroViewToggle`, together with the comment inside it;
- delete the `HeroViewToggle` import and the `onHeroViewChange` prop.

The hero's `pt-[calc(env(safe-area-inset-top)+3.25rem)]` stays: it keeps the identity block clear of the header row.

In `customer-profile-phone-layout.tsx`:
- remove `onClose` and `onHeroViewChange` from `Props` and from the destructuring;
- stop passing `onHeroViewChange` to `CustomerProfilePhoneHero` and `onClose` to `CustomerProfileTabBar`.

`CustomerProfileModalContent` still spreads `shared` (which carries both) into the phone layout. JSX spreads skip the excess-property check, so that compiles. If `tsc` disagrees, pass the phone layout only the props it reads.

In `customer-profile-loading-skeleton.tsx`:
- the phone branch's bottom bar loses its Close button and keeps its height:

```tsx
      <div className="shrink-0 border-t border-border bg-card px-1.5 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))]">
        <div className="h-14" />
      </div>
```
- delete the now-unused `tabsTriggerVariants` import;
- change the comment above the component to:

```tsx
// The loaded modal's geometry (rail and pane, or hero, content and tab bar), so loading ends in a
// content swap rather than a layout jump. On desktop Close is live in the rail, since the header X is
// hidden there; on a phone the header X is showing.
```

- [ ] **Step 4: The triggers**

In `customer-profile-desktop-layout.tsx`, after the `Can` block for projects, add:

```tsx
          <Can permission={['read', 'VoipConversation']}>
            <TabsTrigger className="min-h-13" value="conversation">{PROFILE_TAB_LABELS.conversation}</TabsTrigger>
          </Can>
```

Replace `customer-profile-tab-bar.tsx` with:

```tsx
'use client'

import { TabsList } from '@/shared/components/ui/tabs'
import { useAbility } from '@/shared/domains/permissions/client'
import { PROFILE_TAB_BAR_COLUMNS } from '@/shared/entities/customers/constants/profile-modal'
import { cn } from '@/shared/lib/utils'
import { CustomerProfileNewButton } from './customer-profile-new-button'
import { CustomerProfileTabBarTrigger } from './customer-profile-tab-bar-trigger'

interface Props {
  counts: { meetings: number, projects: number }
  newSheetOpen: boolean
  onToggleNew: () => void
}

// Phone only. New is a plain button outside the tablist so it holds tabs only. The tablist spans the
// whole bar as a subgrid and leaves New's column empty: Overview · Conversation · New · Meetings · Projects.
export function CustomerProfileTabBar({ counts, newSheetOpen, onToggleNew }: Props) {
  // A tab the viewer cannot read has no cell, and the bar closes up rather than keep an empty slot.
  const ability = useAbility()
  const showsConversation = ability.can('read', 'VoipConversation')
  const showsProjects = ability.can('read', 'Project')
  return (
    <nav
      aria-label="Customer profile"
      className={cn(
        'relative z-30 grid shrink-0 gap-0.5 border-t border-border bg-card px-1.5 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))]',
        PROFILE_TAB_BAR_COLUMNS[(3 + Number(showsConversation) + Number(showsProjects)) as 3 | 4 | 5],
      )}
      data-profile-tab-bar
    >
      <CustomerProfileNewButton className={cn('row-start-1', showsConversation ? 'col-start-3' : 'col-start-2')} onToggle={onToggleNew} open={newSheetOpen} />
      <TabsList
        className="col-span-full col-start-1 row-start-1 grid grid-cols-subgrid"
        onClick={() => newSheetOpen && onToggleNew()}
        variant="bar"
      >
        {/* Radix onValueChange skips a tap on the already-active tab; this catches that case too
            so tapping any tab closes the New sheet. */}
        <CustomerProfileTabBarTrigger className="col-start-1" value="overview" />
        {showsConversation && <CustomerProfileTabBarTrigger className="col-start-2" value="conversation" />}
        <CustomerProfileTabBarTrigger className={showsConversation ? 'col-start-4' : 'col-start-3'} count={counts.meetings} value="meetings" />
        {showsProjects && <CustomerProfileTabBarTrigger className={showsConversation ? 'col-start-5' : 'col-start-4'} count={counts.projects} value="projects" />}
      </TabsList>
    </nav>
  )
}
```

`New` keeps `relative z-10` (in `CustomerProfileNewButton`), so it stays above the tablist that now spans its column. The tablist spanned New's column before too.

The labels must fit five cells (plan ruling 7). In `src/shared/components/ui/tabs.tsx`, in the `bar` variant, replace `text-xs font-semibold` with `text-xs font-medium tracking-tight`. In `customer-profile-new-button.tsx`, make the same replacement in the button's className, so the New label matches its neighbours. Only this tab bar uses the `bar` variant: Step 3 removed the loading skeleton's use of it.

- [ ] **Step 5: Write `customer-conversations.tsx`**

```tsx
'use client'

import { skipToken, useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { Skeleton } from '@/shared/components/ui/skeleton'
import { useAbility } from '@/shared/domains/permissions/client'
import { ConversationLineSwitcher } from '@/shared/modules/meetings/conversations/components/conversation-line-switcher'
import { MeetingConversation } from '@/shared/modules/meetings/conversations/components/meeting-conversation'
import { openVisitSheet } from '@/shared/modules/meetings/conversations/lib/open-visit-sheet'
import { useTRPC } from '@/trpc/helpers'

interface CustomerConversationsProps {
  customerId: string
  firstName: string | null
  /** The meeting the profile was opened for; its visit layer shows when the viewer may see visit messages. */
  highlightMeetingId?: string
}

export function CustomerConversations({ customerId, firstName, highlightMeetingId }: CustomerConversationsProps) {
  const trpc = useTRPC()
  const ability = useAbility()
  const visitMeetingId = highlightMeetingId && ability.can('read', 'VisitMessages') ? highlightMeetingId : null
  const sheet = useQuery(trpc.meetingsRouter.conversations.forMeeting.queryOptions(visitMeetingId ? { meetingId: visitMeetingId } : skipToken, { refetchInterval: 5000 }))
  // A past or decided meeting has no visit sheet; the customer's own conversations stand in.
  const useList = !visitMeetingId || sheet.isError
  const list = useQuery(trpc.voipRouter.conversations.list.queryOptions(useList ? { customerId } : skipToken))
  const conversations = useList ? list.data : sheet.data?.conversations
  const [selectedId, setSelectedId] = useState<string | null>(null)

  if (!conversations) {
    return (
      <div aria-busy="true" aria-label="Loading conversations" className="space-y-3">
        <Skeleton className="h-16 w-2/3" />
        <Skeleton className="ml-auto h-24 w-3/4" />
      </div>
    )
  }
  const selected = conversations.find(conversation => conversation.conversationId === selectedId) ?? conversations[0]
  if (!selected) {
    return <p className="py-8 text-center text-sm text-muted-foreground">{`No conversation with ${firstName ?? 'them'} on your line yet.`}</p>
  }

  const data = useList ? null : sheet.data
  return (
    <div className="flex h-[min(70svh,40rem)] flex-col gap-3 rounded-xl border bg-card shadow-xs">
      {conversations.length > 1 && (
        <div className="px-4 pt-3">
          <ConversationLineSwitcher conversations={conversations} value={selected.conversationId} onValueChange={setSelectedId} />
        </div>
      )}
      <MeetingConversation
        key={selected.conversationId}
        conversationId={selected.conversationId}
        visit={data && selected.isMainLine
          ? {
              meetingId: data.meetingId,
              vars: data.vars,
              confirmed: data.meter.confirmed !== null,
              comingUp: data.comingUp,
              replyMatches: data.replyMatches,
              canUpdate: ability.can('update', 'VisitMessages'),
              // The sequence's controls live in the visit sheet, which opens over the profile.
              onEditComingUp: () => openVisitSheet(data.meetingId),
              onSkipComingUp: () => openVisitSheet(data.meetingId),
            }
          : null}
        className="min-h-0 flex-1"
      />
    </div>
  )
}
```

The empty copy is the contract's ("No conversation with {first name} on your line yet.").

- [ ] **Step 6: The panel, and View conversation inside the profile**

In `customer-profile-modal-content.tsx`, let the existing meeting opener pick its tab:

```ts
  function handleOpenMeeting(meetingId: string, nextTab: 'meetings' | 'conversation' = 'meetings') {
    setActiveHighlightId(meetingId)
    showTab(nextTab)
  }
```

The layouts pass `onOpenMeeting` through unchanged; their `(meetingId: string) => void` prop type still accepts it.

In `customer-profile-tab-panels.tsx`:
- change the `onOpenMeeting` prop type to `(meetingId: string, tab?: 'meetings' | 'conversation') => void`;
- add `import { CustomerConversations } from '@/shared/modules/meetings/conversations/components/customer-conversations'`;
- extend the host's overrides so the comment and the element read:

```tsx
  // A meeting's View and View conversation, inside its own customer's profile, move this profile instead of stacking a second copy.
  return (
    <MeetingActionsHost overrides={{ onView: meeting => onOpenMeeting(meeting.id), onViewConversation: meeting => onOpenMeeting(meeting.id, 'conversation') }}>
```
- after the projects `Can` block add:

```tsx
          <Can permission={['read', 'VoipConversation']}>
            <TabsContent className="mt-0 p-4 md:p-6" value="conversation">
              <CustomerConversations key={highlightMeetingId ?? 'customer'} customerId={data.customer.id} firstName={data.customer.name.trim().split(/\s+/)[0] || null} highlightMeetingId={highlightMeetingId} />
            </TabsContent>
          </Can>
```

`CustomerProfileData.customer` carries the full `name`; its first word is the first name, as `buildVisitMessageVars` does. If `name` is nullable there, `tsc` says so: guard it the same way. The `key` resets the line choice when View conversation moves the profile to another meeting.

- [ ] **Step 7: Static checks**

Run: `pnpm eslint --fix <every file in Files> && pnpm tsc && pnpm lint && pnpm theme:check`
Expected: pass.

- [ ] **Step 8: Browser check**

Signed in as a dispatcher (or super-admin), at 1440 and 390, light and dark:
- A meeting's ⋯ menu shows **View conversation** when the meeting has a customer, and opens the profile on the Conversation tab.
- With the profile opened that way for an upcoming visit, the conversation shows the visit layer: "Coming up" and the YES notes.
- Opened from a past meeting, the tab shows the customer's main-line conversation with no visit layer.
- Inside the profile, a meeting's ⋯ → **View conversation** switches this profile to its Conversation tab; there is still one dialog.
- At 390, the profile's top row holds the map view toggle and the round glass X: same height, same top, same glass. Tapping the X closes the profile, and closes only that layer when the profile sits over the visit sheet. A customer with no address shows the X alone. While the profile loads, the X shows and the bottom bar is empty.
- At 390, the bar reads Overview · Conversation · New · Meetings · Projects, with New's disc centred, and all five labels are 12 px medium. "Conversation" shows in full at 390 and at 375, and truncates with an ellipsis at 360 or below, which the owner has accepted. If it truncates at 375, or wraps into another cell, STOP and ask the owner (plan ruling 7); do not shorten the name or go below 12 px.
- At 1440 there is still no header X: Close stays in the rail, and the toggle stays on the rail's photo.
- Signed in as an agent (no `read VoipConversation`), the phone bar reads Overview · New · Meetings · Projects.
- Screenshot both layouts to `.playwright-mcp/profile-conversation-*.png`.

- [ ] **Step 9: Commit**

```bash
git add src/shared/entities/meetings/constants/actions.ts src/shared/entities/meetings/hooks/use-meeting-action-configs.tsx src/shared/entities/customers/components/profile/customer-profile-modal.tsx src/shared/entities/customers/components/profile/customer-profile-modal-content.tsx src/shared/entities/customers/components/profile/customer-profile-phone-hero.tsx src/shared/entities/customers/components/profile/customer-profile-phone-layout.tsx src/shared/entities/customers/components/profile/customer-profile-loading-skeleton.tsx src/shared/entities/customers/types/profile-modal.ts src/shared/entities/customers/constants/profile-modal.ts src/shared/entities/customers/components/profile/customer-profile-desktop-layout.tsx src/shared/components/ui/tabs.tsx src/shared/entities/customers/components/profile/customer-profile-new-button.tsx src/shared/entities/customers/components/profile/customer-profile-tab-bar.tsx src/shared/entities/customers/components/profile/customer-profile-tab-panels.tsx src/shared/modules/meetings/conversations/components/customer-conversations.tsx && git commit -m "feat(meetings): View conversation opens the customer's conversation in their profile, with the visit layer for the meeting

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/entities/meetings/constants/actions.ts src/shared/entities/meetings/hooks/use-meeting-action-configs.tsx src/shared/entities/customers/components/profile/customer-profile-modal.tsx src/shared/entities/customers/components/profile/customer-profile-modal-content.tsx src/shared/entities/customers/components/profile/customer-profile-phone-hero.tsx src/shared/entities/customers/components/profile/customer-profile-phone-layout.tsx src/shared/entities/customers/components/profile/customer-profile-loading-skeleton.tsx src/shared/entities/customers/types/profile-modal.ts src/shared/entities/customers/constants/profile-modal.ts src/shared/entities/customers/components/profile/customer-profile-desktop-layout.tsx src/shared/components/ui/tabs.tsx src/shared/entities/customers/components/profile/customer-profile-new-button.tsx src/shared/entities/customers/components/profile/customer-profile-tab-bar.tsx src/shared/entities/customers/components/profile/customer-profile-tab-panels.tsx src/shared/modules/meetings/conversations/components/customer-conversations.tsx
```

---

### Task 17: Read-only Playwright probe and audits

**Files:**
- Create: `scripts/verify-visit-messages-ui.mjs`

**Interfaces:**
- Consumes: everything above, on the running dev server, with dev data that has upcoming meetings carrying a `visitMeter`. The probe signs in through `/api/dev/playwright-session`, which must sign in as a user with `read VisitMessages` (dispatcher or super-admin).

- [ ] **Step 1: Write the probe**

```js
// Read-only UI probe for the visit meter, the visit sheet and the profile's Conversation tab, against the running dev server.
// It never writes: every mutation it triggers is intercepted and aborted before it leaves the browser.
import process from 'node:process'
import { chromium } from 'playwright'

process.loadEnvFile('.env.local')
const secret = process.env.DEV_LOGIN_SECRET
if (!secret) {
  console.error('DEV_LOGIN_SECRET is missing from .env.local')
  process.exit(1)
}
const BASE = `http://localhost:${process.env.PORT ?? 3000}`
const OUT = '.playwright-mcp'
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 820, height: 1180 },
  { width: 390, height: 844 },
]
const INTERACTIVE = new Set([1440, 390])
const WRITES = /\/api\/trpc\/.*(voipRouter\.conversations\.(send|update)|voipRouter\.quickMessages\.(save|reset)|meetingsRouter\.conversations\.(sendSummary|skip|unskip|setOverride|clearOverride))/
const SHEET_READ = /meetingsRouter\.conversations\.forMeeting/
const failures = []

// Playwright's errors quote the URL, which carries the secret.
const redact = text => String(text).replaceAll(encodeURIComponent(secret), '***').replaceAll(secret, '***')

function check(ok, label) {
  console.log(`${ok ? '✅' : '❌'} ${label}`)
  if (!ok) {
    failures.push(label)
  }
}

async function signIn(page, redirect) {
  try {
    await page.goto(`${BASE}/api/dev/playwright-session?secret=${encodeURIComponent(secret)}&redirect=${encodeURIComponent(redirect)}`, { timeout: 180000 })
  }
  catch (error) {
    throw new Error(redact(error.message))
  }
}

// Any write the probe could trigger is aborted; the count proves how many left the client.
async function blockWrites(page) {
  const writes = { send: 0, other: 0 }
  await page.route(WRITES, async (route) => {
    if (route.request().url().includes('voipRouter.conversations.send')) {
      writes.send++
    }
    else {
      writes.other++
    }
    await new Promise(resolve => setTimeout(resolve, 800))
    await route.abort()
  })
  return writes
}

const browser = await chromium.launch()

for (const scheme of ['light', 'dark']) {
  for (const viewport of VIEWPORTS) {
    const tag = `${scheme}-${viewport.width}`
    const context = await browser.newContext({ viewport, colorScheme: scheme })
    await context.addInitScript(value => localStorage.setItem('theme', value), scheme)
    const page = await context.newPage()
    const writes = await blockWrites(page)

    // 1. Schedule: strips only, with the spoken label.
    await signIn(page, '/dashboard/schedule')
    const strips = page.locator('button[aria-label^="Visit messages."]').first()
    if (await strips.count() === 0) {
      console.log(`⚠️  ${tag}: no schedule card with a meter this week; skipping the schedule checks`)
    }
    else {
      const label = await strips.getAttribute('aria-label')
      check(/\d of 3 signals: Texted .+, Opened page .+, Confirmed .+/.test(label ?? ''), `${tag} schedule meter aria-label names the three signals`)
      check((await strips.innerText()).trim() === '', `${tag} schedule meter shows strips only`)
    }

    // 2. Pipeline: the line variant; equal heights across states.
    await page.goto(`${BASE}/dashboard/pipeline/fresh`)
    const lines = page.locator('button[aria-label^="Visit messages."]')
    await lines.first().waitFor({ timeout: 20000 }).catch(() => {})
    if (await lines.count() === 0) {
      console.log(`⚠️  ${tag}: no pipeline card with a meter; skipping the sheet checks`)
      await context.close()
      continue
    }
    const heights = new Set(await lines.evaluateAll(nodes => nodes.map(node => Math.round(node.getBoundingClientRect().height))))
    check(heights.size === 1, `${tag} pipeline meter rows are one height (${[...heights].join(', ')})`)
    const line = lines.first()
    const statusText = (await line.innerText()).trim()
    check(statusText.length > 0, `${tag} pipeline meter shows a status line`)

    // 3. The sheet: a click opens it and nothing else; the tab follows the reply state.
    await line.click()
    const dialog = page.getByRole('dialog')
    await dialog.first().waitFor()
    check(await dialog.count() === 1, `${tag} meter click opens one dialog (the visit sheet only)`)
    const expected = statusText.startsWith('Replied:') ? 'Conversation' : 'Sequence'
    check((await page.getByRole('tab', { selected: true }).innerText()).startsWith(expected), `${tag} sheet opens on ${expected}`)
    await page.screenshot({ path: `${OUT}/visit-sheet-${tag}-open.png` })

    if (INTERACTIVE.has(viewport.width)) {
      // Review Focus: the profile opens over the sheet as its own layer, and closing it returns to the sheet.
      await page.getByRole('button', { name: 'Open meeting' }).click()
      await page.waitForTimeout(800)
      check(await page.getByRole('dialog').count() === 2, `${tag} Open meeting opens the profile over the sheet`)
      if (viewport.width === 390) {
        // On a phone the profile's Close is the round X in its top row, beside the map view toggle.
        const profileClose = page.getByRole('dialog').last().getByRole('button', { name: 'Close', exact: true })
        check(await profileClose.isVisible(), `${tag} the profile shows its Close at the top`)
        await profileClose.click()
      }
      else {
        await page.keyboard.press('Escape')
      }
      await page.waitForTimeout(800)
      check(await page.getByRole('dialog').count() === 1 && await page.getByRole('tab', { name: 'Sequence' }).count() === 1, `${tag} closing the profile returns to the visit sheet`)
    }

    if (INTERACTIVE.has(viewport.width) && expected === 'Sequence') {
      // Review Focus: a reply arriving on a poll must not flip the tab.
      await page.route(SHEET_READ, async (route) => {
        const response = await route.fetch()
        const body = (await response.text()).replace('"waitingReply":null', '"waitingReply":{"text":"Can we do Thursday?","at":"2026-10-13T17:00:00.000Z"}')
        await route.fulfill({ response, body })
      })
      await page.waitForTimeout(6500)
      check((await page.getByRole('tab', { selected: true }).innerText()).startsWith('Sequence'), `${tag} a reply arriving mid-view leaves the tab on Sequence`)
      check(await page.getByText('Replied, no YES').count() > 0, `${tag} the poll did reach the sheet (legend shows the reply)`)
      await page.unroute(SHEET_READ)

      // The sheet does not remount on Skip: mark the node, click Skip (aborted), check the mark survives.
      const list = page.locator('ol[aria-label="Visit texts"]')
      await list.evaluate((node) => {
        node.dataset.probe = 'kept'
      })
      const skip = page.getByRole('button', { name: 'Skip', exact: true }).first()
      if (await skip.count() > 0) {
        await skip.click()
        await page.waitForTimeout(1500)
        check(await page.locator('ol[aria-label="Visit texts"][data-probe="kept"]').count() === 1, `${tag} Skip updates rows without remounting the sheet`)
      }

      // The editor blocks Save without the required fields and counts an emoji's segments.
      const edit = page.getByRole('button', { name: 'Edit text' }).first()
      if (await edit.count() > 0) {
        await edit.click()
        const textarea = page.getByRole('textbox').last()
        await textarea.fill('Hi [First name] 👋')
        check(await page.getByRole('button', { name: 'Save for this visit' }).isDisabled(), `${tag} Save stays disabled without the required fields`)
        check(await page.getByText(/^Keep \[/).count() > 0, `${tag} the editor names the fields to keep`)
        check(await page.getByText(/each text hold 70 characters/).count() > 0, `${tag} an emoji switches the counter to 70-character texts`)
        check(await page.getByText(/\{\{[#^]/).count() === 0, `${tag} the editor never shows section syntax`)
        await page.getByRole('button', { name: 'Cancel' }).click()
      }
    }

    // 4. Conversation: log role, no sideways scroll, slash menu, single send.
    await page.getByRole('tab', { name: /^Conversation/ }).click()
    const log = page.getByRole('log')
    await log.waitFor({ timeout: 20000 }).catch(() => {})
    if (await log.count() === 0) {
      console.log(`⚠️  ${tag}: this visit has no conversation the viewer's lines reach; skipping the conversation checks`)
    }
    else {
      const viewportNode = page.locator('[data-slot="message-scroller-viewport"]')
      const overflow = await viewportNode.evaluate(node => node.scrollWidth - node.clientWidth)
      check(overflow <= 1, `${tag} the conversation has no sideways scroll (${overflow}px)`)
      await page.screenshot({ path: `${OUT}/visit-sheet-${tag}-conversation.png` })

      const reply = page.getByRole('textbox', { name: 'Reply' })
      if (INTERACTIVE.has(viewport.width) && await reply.isEnabled()) {
        check(/^From .+ · Enter to send/.test(await page.locator('[data-slot="input-group"]').last().innerText()), `${tag} the reply box names its line`)
        await reply.fill('/')
        check(await page.getByRole('listbox').count() > 0, `${tag} / opens the quick-message menu`)
        await page.keyboard.press('Escape')
        check(await page.getByRole('dialog').count() === 1, `${tag} Escape closes the menu and keeps the sheet`)
        await reply.fill('probe text, never sent')
        await reply.press('Enter')
        await reply.press('Enter')
        await page.waitForTimeout(2000)
        check(writes.send === 1, `${tag} a double Enter sends once (${writes.send} request, aborted)`)
        check(await reply.inputValue() === 'probe text, never sent', `${tag} a failed send keeps the draft`)
        await reply.fill('')

        if (viewport.width === 390) {
          const gap = await page.evaluate(() => {
            const box = document.querySelector('[data-slot="input-group"]')?.closest('.rounded-xl')
            const sheet = box?.closest('[role="dialog"]')
            if (!box || !sheet) {
              return null
            }
            return Math.round(sheet.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom)
          })
          check(gap !== null && gap <= 40, `${tag} the reply box sits at the bottom of the drawer (${gap}px incl. safe area)`)
          const pageScrolled = await page.evaluate(() => document.scrollingElement.scrollTop)
          await log.hover()
          await page.mouse.wheel(0, -600)
          check(await page.evaluate(() => document.scrollingElement.scrollTop) === pageScrolled, `${tag} scrolling the conversation does not scroll the page`)
        }
      }
    }

    // 5. Elevation: the sheet differs from the page, rows differ from the sheet, each has an edge.
    await page.getByRole('tab', { name: 'Sequence' }).click()
    const surfaces = await page.evaluate(() => {
      const sheet = document.querySelector('[role="dialog"]')
      const row = document.querySelector('ol[aria-label="Visit texts"] > li')
      const style = node => node && getComputedStyle(node)
      return {
        page: getComputedStyle(document.body).backgroundColor,
        sheet: style(sheet)?.backgroundColor,
        row: style(row)?.backgroundColor,
        rowEdge: style(row)?.borderTopWidth,
      }
    })
    check(surfaces.sheet !== surfaces.page, `${tag} the sheet sits off the page (${surfaces.sheet} vs ${surfaces.page})`)
    check(surfaces.row !== surfaces.sheet, `${tag} a step row climbs a rung inside the sheet (${surfaces.row} vs ${surfaces.sheet})`)
    check(surfaces.rowEdge !== '0px', `${tag} a step row has an edge`)
    await page.screenshot({ path: `${OUT}/visit-sheet-${tag}-sequence.png` })
    await page.keyboard.press('Escape')

    // 6. View conversation: the meeting action opens the profile on its Conversation tab.
    if (INTERACTIVE.has(viewport.width)) {
      const menu = page.getByRole('button', { name: /actions|more/i }).first()
      if (await menu.count() > 0) {
        await menu.click()
        const item = page.getByRole('menuitem', { name: 'View conversation' })
        if (await item.count() > 0) {
          await item.click()
          await page.waitForTimeout(1500)
          check((await page.getByRole('tab', { selected: true }).innerText()).includes('Conversation'), `${tag} View conversation opens the profile on the Conversation tab`)
          await page.screenshot({ path: `${OUT}/profile-conversation-${tag}.png` })
          await page.keyboard.press('Escape')
        }
        else {
          console.log(`⚠️  ${tag}: the first ⋯ menu has no View conversation (meeting without a customer?)`)
          await page.keyboard.press('Escape')
        }
      }
    }

    check(writes.other <= 1, `${tag} no write left the browser except the aborted Skip`)
    await context.close()
  }
}

await browser.close()
if (failures.length > 0) {
  console.error(`\n${failures.length} check(s) failed`)
  process.exit(1)
}
console.log('\n✅ visit messages UI verified')
```

- [ ] **Step 2: Run it against the dev server**

Run: `node scripts/verify-visit-messages-ui.mjs`
Expected: `✅ visit messages UI verified`.

A `⚠️` line means the dev data has no card for that check; report it rather than seeding data. Fix the code for each `❌`, never the check, unless the check reads the DOM wrong. In that case, fix the selector and say so in the report. The ⋯ menu's button name varies by card: if the selector misses, find the card's ⋯ trigger by its real accessible name and use that.

- [ ] **Step 3: Audits**

1. `pnpm tsc && pnpm lint && pnpm theme:check`, plus every verify script this plan added or touched (`verify-business-time`, `verify-sms-editing`, `verify-conversation-text`, `verify-visit-meter`, `verify-visit-messages`). Everything passes.
2. Check the layering:
   - `grep -rn "modules/meetings" src/shared/modules/voip src/shared/services/voip` prints nothing;
   - `grep -rn "@/features/" src/shared/modules src/shared/entities` prints nothing this plan added.
3. Review the `.playwright-mcp/visit-sheet-*` and `profile-conversation-*` screenshots in both schemes and at every viewport:
   - each surface reads as its own rung (sheet, rows, editor, reply area);
   - nothing is flat;
   - nothing overflows at 390.

   This feeds the owner's eye check; it does not replace it.
4. Keyboard, at 1440, with no mouse:
   - Tab reaches the meter button, and Enter opens the sheet;
   - the arrow keys move between the tabs;
   - in the reply box, `/` then arrow keys then Enter fills a quick message;
   - Escape closes the menu, then the sheet, and focus returns to the meter button.
5. Reduced motion: emulate `prefers-reduced-motion: reduce` and open the sheet. The primitives' motion respects it, and nothing this plan added animates.
6. Report every `⚠️` from the probe as a data gap for the owner's hands-on check (spec §7).

- [ ] **Step 4: Commit**

```bash
git add scripts/verify-visit-messages-ui.mjs && git commit -m "test(visit-messages): read-only UI probe for the meter, the visit sheet and the profile's conversation

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- scripts/verify-visit-messages-ui.mjs
```

---

## Hands-on (owner)

On a phone and a laptop, signed in as a dispatcher:
1. One booking call: send the summary and walk through the link.
2. One day-before scan: the schedule strips, then the sheet.
3. One reply: answer with a chip, then with `/`.
4. **View conversation** from a meeting's ⋯ menu.
5. Manage: add, edit, reorder and reset quick messages. Check that a second browser sees each change after a reload, and that saving from a stale tab is refused with the reload message (the probe never writes, so this is the only check of it).
6. Sign in as an agent and check that no meter shows on their dashboard cards.

Then plan 3b.
