# Omni Search: customer stacks redesign

Status: direction chosen 2026-10-13. Desktop uses Study C with contact quick actions; phone uses Study B's flat list. The spec awaits owner review.

This spec amends the Dialog, States and row sections of `2026-10-12-omni-search-design.md`. The matcher, contract, permissions, registry and entry points in that spec are unchanged.

Mock: https://claude.ai/artifact/FZqpSs8CZTS1RrmKuDkoAe (Study C, version 4).

## 1. Goal

When an agent searches, the dialog should answer "who is this, and what do we have with them?" at a glance. From there the agent should be able to open the record, or call, text, email or map the customer straight away.

While they type, the dialog must show that it is working. It should feel like the Command Desk (glass, depth, our badges) rather than a stock palette. In dark mode the dialog stands clear of a receding page, instead of a grey slab sitting on a half-dimmed one.

On a phone it stays a simple, readable list.

## 2. Decisions already made

| # | Decision | Source |
|---|---|---|
| R1 | Desktop (≥ 640 px wide and ≥ 500 px tall) groups results by customer. The top match is a card with its records nested under it. The next two customers get shorter stacks, and customers 4–5 are single lines. (amended 2026-10-14: a phone on its side is too short for stacks above the keyboard) | Owner pick, Study C |
| R2 | Customers carry contact quick actions (phone, email, address) **instead of the pipeline badge**. They render as one slim capsule of three icon buttons, not three discs. They reuse the profile's contact components, generalized at their existing seam; no ad-hoc components. | Owner amendments (badge → actions; "smaller and less bulky" on mobile) |
| R3 | Phone (< 640 px wide, or < 500 px tall, so landscape phones too) (amended 2026-10-14: owner ruling on touch layout) uses Study B's flat list: groups by record type (Customers, Meetings, Proposals, Projects) and two-line rows with entity badges. Customer rows carry the same contact actions. | Owner amendment |
| R4 | Usage is an even mix of desktop and phone, so touch targets come first. Keyboard hints hide on coarse pointers. | Owner answer |
| R5 | Small additions to the search response are allowed. They are listed in §5 and gated. | Owner answer |
| R6 | The full typing state applies: the input icon becomes a spinner, a hairline sweeps under the input, the footer shows a status, and skeleton rows appear before the first answer. | Studies (shared shell) |
| R7 | 720 px desktop panel on frosted glass, with a scrim backdrop (no blur) (amended 2026-10-14: the panel's own blur already softens the page, and a second blur pass under it costs frames on phones) | Studies |
| R8 | Meeting, proposal and project badges reuse the dashboard's tones and labels. Each gets one extracted badge component next to its constants, and the existing call sites move onto it. | Survey: only `CustomerPipelineBadge` exists today |
| R9 | Meeting and proposal actions stay in their entity menus. | Mock legend |

## 3. Content

| Item | Copy or source |
|---|---|
| Placeholder | `OMNI_COPY.placeholder` (unchanged) |
| Pick-mode placeholder | "Which customer? Name, phone or address" (`OMNI_COPY.pickCustomerPlaceholder`, new value) |
| Mode chip (pick mode) | "Schedule meeting" (new `OMNI_COPY.scheduleMeetingChip`). It replaces the "Schedule meeting for…" heading. |
| Pick-mode empty prompt | "Who is the meeting for?" / "Type a name, phone or address. Backspace goes back." |
| Group headings | Desktop: "More customers" (new). Phone: the existing `customers`, `meetings`, `proposals`, `projects`. Both: `goTo`, `actions`, `recent`. |
| Kind labels in stacks | "Meeting", "Proposal", "Project" (new `OMNI_COPY.kinds`) |
| Footer status | Idle: "Customers, records, pages and actions". Busy: `Searching for “{term}”…`. Done: `{n} customers · {m} related records`. Error: "Search is unavailable". None: "No records match". |
| Footer hints (fine pointer only) | "↑ ↓ move" and "↵ open". "→ contact" shows while a customer is highlighted. Inside the contact group: "← → choose · ↵ open · esc back". |
| No match | "No customers match “{term}”" / "Try a phone number, a street, or fewer letters." |
| Error | "Search is unavailable. Pages and actions still work." plus a selectable "Try again" row |
| Badge labels | `MEETING_OUTCOME_LABELS`. The proposal status is capitalized, as `ProposalOverviewCard.StatusBadge` shows it today. `PROJECT_STATUS_BUCKET_LABELS`. No pipeline badge in the dialog. |
| Meeting line | `formatMeetingShortStamp(scheduledFor)` · `meetingType` |
| Proposal line | `label` · `formatAsDollars(finalTcpCents / 100)` when not null |
| Project line | `title` (phone adds `customerName` · `address ?? city` on line two) |
| Customer sub-line | `city` · the matched excerpt for `matchedOn`: the phone with the match highlighted, the address or zip, or the email. For a `name` match it shows the address (else the zip). |
| Contact menus | Unchanged from `PhoneAction` (Call, Text, Copy), `EmailAction` (Send Email, Copy) and `AddressAction` (Open in Google Maps, Open in Google Earth, Copy Address). |
| Contact button labels | "Call or text {formatPhone(phone)}", "Email {email}", "Address: {singleLine}" |

All new and changed copy lives in `src/features/omni-search/constants/copy.ts`. None of it is a company fact.

## 4. Architecture

### Shell (both layouts)

- **Desktop:** `CommandDialog` gets `className` `sm:max-w-180` (720 px). Its content becomes a column of input row, list and footer. The list is capped at `max-h-[min(60vh,30rem)]`.
- **Anchoring:** the content is anchored to the top at every size, not centred, so it never jumps as results change height and stays above the iOS keyboard (amended 2026-10-14: was phone-only; owner ruling on touch layout).
  - Phone tree: it sits at `top: calc(env(safe-area-inset-top) + 0.5rem)`, `inset-x-2`. Desktop tree: `top: 12vh`. The CSS keys off the same condition as the layout query.
  - The panel's max height is bounded by the visual viewport (`--omni-vvh`, set while open), capped at `30rem` on the phone tree, and the list scrolls inside it (amended 2026-10-14: `dvh` ignores the iOS keyboard; was `max-h-[min(60dvh,30rem)]`).
- **Panel:** the content paints a new `--palette-glass` with the existing `--popover-glass-overlay` sheen and the existing `--popover-glass-shadow`. It has no backdrop blur (amended 2026-10-14: no backdrop blur — the 84–86% glass showed no visible frost and the blur cost ~40 ms per keystroke; was `backdrop-blur-xl`, 24 px, then 8 px). The Command root drops `bg-popover`.
- **Backdrop:** the overlay paints a new `--palette-scrim`, with no blur (amended 2026-10-14: the blurs stacked; was `backdrop-blur-xs`). Under `prefers-reduced-transparency: reduce` the panel paints solid `--popover`.
- **Motion:** the dialog keeps its existing fade, plus a 2% scale-in at 200 ms with `--ease-brand`. Reduced motion is fade only.

### Two new tokens (theme-conventions §11)

Each one is declared in `globals.css` and mapped in `@theme inline`. Each is guarded in `check-theme-contrast.ts`: foreground and muted text against `--palette-glass` over the scrimmed canvas, in both schemes. Both are documented in DESIGN.md beside the Frosted-Glass Popover.

| Token | Light | Dark | Why not an existing token |
|---|---|---|---|
| `--palette-glass` | `color-mix(in oklab, var(--popover) 84%, transparent)` | The same mix of `oklch(calc(var(--canvas-l) + var(--lift) + 1.2 * var(--step)) var(--surface-c) var(--surface-h))` at 86% | The mock's dark panel sits about one rung above the canvas. `--popover-glass` is rung 4 at 62%, which reads over the scrim as the grey slab you rejected. |
| `--palette-scrim` | `oklch(0.2 0.03 258 / 0.26)` | `oklch(0.07 0.03 258 / 0.62)` | `--scrim` (L 0.15) lightens a dark canvas (L 0.125) instead of pushing it back. The over-media tokens are reserved for photos. |

### One render tree per layout

- `useMediaQuery('(min-width: 640px) and (min-height: 500px)')`, built from `BREAKPOINTS.sm`, picks the desktop stacks or the phone list (amended 2026-10-14: was width only; landscape phones get the list). Only one tree mounts, so cmdk never registers hidden duplicate items. This follows the customer profile modal's single-tree pattern.
- The first render after hydration uses the hook's default. The dialog is closed at page load, so the switch is never seen.

### Typing state (R6)

- **Input row:** `OmniInputRow` is feature-local and built on cmdk's `Command.Input`; the shared `CommandInput` stays untouched.
  - **Leading slot:** a spinner while busy (a 16 px ring in `primary` turning every 700 ms; 2 s with reduced motion), otherwise the search icon.
  - **Chips:** the pick-mode chip, plus an "esc" key chip (`pointer-coarse:hidden`).
  - **Bottom edge:** `LoadingHairline`, reused as is.
- **Busy rule:** busy is the existing `pending || query.isFetching`.
- **Skeletons:** while the term is pending with no data held, the record area shows a "Customers" heading and three skeleton rows built on `Skeleton`. On desktop these are stack heads; on phone they are two-line rows.
- **Stale data:** behaviour is unchanged. Rows dim and are disabled.
- **Footer:** `OmniStatusFooter` holds three things:
  - the status text, in an `aria-live="polite"` region;
  - a tone dot: `status-success-dot` when settled, a pulsing `primary` while busy, `status-danger-dot` on error;
  - the key hints.

### Desktop results: customer stacks (R1)

- **Grouping:** `lib/group-records-by-customer.ts` is a pure mapper over the existing response.
  - **Stacks:** the first three customers get stacks. Their records are that customer's `meetings`, `proposals` and `projects` rows, matched on `customerId`, taken one of each kind in turn and shown grouped in that order, so a short cap still shows as many kinds as it can. The first stack is capped at 5 records, the other two at 2. (amended 2026-10-14: owner data decision: the server now caps related records per customer, and the order keeps a kind from vanishing behind another)
  - **More:** customers 4–5 get no stack.
- **`OmniCustomerStack`:** one `CommandGroup` with no heading, wrapped in a well (`bg-band border-border rounded-xl`).
  - The glass background replaces the content's `bg-card`, so band and border resolve at page level (rung 1). Judge them by eye in both schemes.
  - **Head:** a `CommandItem` with a 40 px initials tile, the name (Syne 600 16 px, match highlighted), the sub-line, and the `CustomerContactButtons` capsule.
  - **Records:** each row is a `CommandItem`, indented on a hairline tree rule. The row is the entity's own item component with `layout="nested"`: kind label, one-line text, money where it applies, and the entity badge.
- **More customers:** `OmniCustomerItem` with `layout="compact"`. It is a single line: icon, name · city, count chips (D0), and the capsule. Stack heads carry the same count chips, as the cue that a stack shows only part of a customer's records (amended 2026-10-14: owner data decision: D0 replaces D2; chips on stack heads are a small extension, shown to the owner at the token gate).
- **See all:** "See all matches in Customers" stays after the "More customers" lines, with the existing rule (5 customers returned).

### Phone results: flat list (R3)

- Groups by type in the current order: Customers, Meetings, Proposals, Projects.
- Every row is two lines with a 36 px icon tile. Records are at least 56 px tall.
- Each entity item component renders `layout="line"`:
  - **Customer:** name, the sub-line, then `CustomerContactButtons`.
  - **Meeting:** customer name, `when · type`, then `MeetingOutcomeBadge`.
  - **Proposal:** label, `customerName`, then the money and `ProposalStatusBadge`.
  - **Project:** title, `customerName · address`, then `ProjectStatusBadge`.
- "See all matches in Customers" follows the customers group, as today.

### Shared across both layouts

- **Match highlight:** `lib/split-match.ts` turns text and the term into segments. `OmniMatchText` renders hits as `<mark>`: weight 700 (amended 2026-10-14: the repo lint rule `heavy-font-weight/no-heavy-font-weight` stops weights at bold; was 800), foreground colour, and a 2 px `primary`/60 underline offset 3 px.
  - Phone numbers match on digits.
  - An address or zip match highlights a leading number.
- **Order:**
  - Records come before entries unless `entriesFirst`, which is unchanged.
  - With a term: Go to shows up to 5 rows and Actions up to 4.
  - Empty term: Recent, then the 5 featured Go to rows, then "Schedule meeting…".
  - Go to, Actions and Recent are compact 40 px rows.
- **Highlight:** `lib/first-omni-value.ts` follows the mounted layout's render order: the first enabled customer row (a stack head on desktop), otherwise the first entry. The settle effect is unchanged.
- **Pick mode:** customer rows only, with no records and no contact actions. Selecting a row picks that customer.

### Contact quick actions (R2): generalizing the existing seam

The seam is `CustomerContactButtons` (`src/shared/entities/customers/components/profile/customer-contact-buttons.tsx`). It is the profile hero's round phone and email discs, built from `ContactActionTrigger` inside `PhoneAction` and `EmailAction`. It generalizes as follows:

- **Move:** to `src/shared/entities/customers/components/customer-contact-buttons.tsx`, since it now serves more than the profile.
- **Props:** `{ contact: { phone: string | null, email: string | null, address?: string | null }, surface?: ContactActionSurface, size?: 'md' | 'sm', className? }`.
  - The hero passes `contact={customer}` and `surface="image"` (no address), so it renders exactly what it renders today.
  - The `ml-auto` layout moves from the component to the hero's `className`.
- **Address:** a third trigger, `AddressAction` with `MapPinIcon`, renders when `address` is present.
- **Two presentations:** `variant: 'discs' | 'capsule'`, defaulting to `discs`.
  - **Discs:** today's round triggers, used by the hero, so the hero is unchanged.
  - **Capsule:** used by the dialog. It follows DESIGN.md's grouped-capsule rule ("the items inside a grouped capsule are ghost, and the capsule is the raised control"). The wrapper is `bg-card border border-control-border rounded-lg p-px` with `data-slot="control-group"`. The items are ghost icon buttons.
- **New trigger shape:** `contactActionTriggerVariants` gains `shape: 'icon'`, a ghost icon button:
  - visible size: `h-6.5 w-7` (26×28 px), `rounded-md`, 14 px icon, `text-muted-foreground`;
  - hover: `bg-hover` with foreground text;
  - on a coarse pointer: `pointer-coarse:h-7 pointer-coarse:w-8`;
  - hit area: an `after:absolute after:-inset-y-2` pseudo-element stretches it to at least 40 px tall without changing how it looks. The items sit edge to edge, so their hit areas never overlap.
  - `round` and `row` are unchanged.
- **No edit:** `canEdit` stays off in the dialog. These are quick actions, not profile editing.
- **Click containment:** the capsule wrapper stops click propagation, so tapping a button never triggers the row's cmdk `onSelect`.
- **Keyboard:** the capsule is a toolbar (`role="toolbar"`, roving `tabIndex`) and owns its own keys:
  - ← / → move between buttons, and ← on the first button returns focus to the cmdk input.
  - The group stops propagation of arrow keys, so cmdk does not move the highlight while focus is inside.
  - Enter, Space and ↓ open the focused button's menu through the Radix trigger's native keyboard handling. `PhoneAction`, `EmailAction` and `AddressAction` need no change.
  - Closing a menu returns focus to its button (Radix default).
- **Dialog wiring (omni dialog):**
  - → with the caret at the end of the input focuses the highlighted customer's first contact button.
  - `DialogContent`'s `onEscapeKeyDown` prevents the close and refocuses the input when focus is inside a contact group. A second Esc closes the dialog.
- **Gated phone:** the DAL returns `phone` as null to a viewer without access, so the phone button is absent and no hint shows.
- **Address source:** `formatCustomerAddress({ address, city, zip, state })` → `singleLine`. Without D3 there is no `state`, which Google Maps tolerates.
- **Coexistence:** Radix menus inside a Radix dialog already work this way in the customer profile modal.

### Badges (R8)

These are props-only components. Each has one call-site migration, and all render through `Badge` like `CustomerPipelineBadge`.

| Component | Path | Props | Built from | Call site moved onto it |
|---|---|---|---|---|
| `MeetingOutcomeBadge` | `src/shared/entities/meetings/components/meeting-outcome-badge.tsx` | `{ outcome, className? }` | `MEETING_LIST_STATUS_COLORS`, `MEETING_OUTCOME_LABELS` | `OutcomeField` read-only path in the meeting overview card |
| `ProposalStatusBadge` | `src/shared/modules/proposals/core/components/proposal-status-badge.tsx` | `{ status, className? }` | `PROPOSAL_STATUS_COLORS` | `ProposalOverviewCard.StatusBadge` |
| `ProjectStatusBadge` | `src/shared/modules/projects/core/components/project-status-badge.tsx` | `{ bucket, className? }` | `PROJECT_STATUS_BUCKET_COLORS`, `PROJECT_STATUS_BUCKET_LABELS` | `project-row-details.tsx` |

### Data and types

- The UI reads `AppRouterOutputs['searchRouter']['omni']`.
- New feature types go in `types.ts`:
  - `OmniCustomerStack { customer, records: OmniStackRecord[] }`
  - `OmniStackRecord = { kind: 'meeting', row } | { kind: 'proposal', row } | { kind: 'project', row }`
  - `OmniItemLayout = 'line' | 'nested' | 'compact'`
- Recents keep their shape.

### Accessibility

- cmdk's listbox semantics are unchanged.
- The contact group is a labelled toolbar of real buttons with `aria-haspopup="menu"` and `aria-expanded`. Its keyboard path is reachable without a pointer.
- The `aria-live` footer announces the busy, done and error states.
- Touch targets are at least 40 px.
- The `<mark>` underline gives a match a cue that doesn't rely on colour alone.

## 5. Data access

**Reads used as-is:** `searchRouter.omni`.
- **Customers:** `id, name, city, address, zip, email, phone` (gated), `score, matchedOn, target`. D1 drops `pipeline` from the contract (amended 2026-10-14: owner data decision: no consumer remains, and its derivation is under separate rework).
- **Meetings:** `id, customerId, customerName, scheduledFor, meetingOutcome, meetingType, target`.
- **Proposals:** `id, customerId, customerName, label, status, finalTcpCents, target`.
- **Projects:** `id, customerId, customerName, title, address, city, target`.
- **Also:** `seeAllHref`.

**Writes:** none.

**Required changes, run before the gated tasks.** The UI tasks never touch these files.

| # | Change | Where | Why | If declined |
|---|---|---|---|---|
| D1 | Add `pipelineStage` to the select and to `ProjectSearchRow` | `listProjectsForCustomers` in `src/shared/modules/projects/core/dal/server/queries.ts` | `ProjectStatusBadge` derives its bucket with `deriveProjectStatusBucket(pipelineStage)` | Project rows render without a badge |
| D0 (runs first) | Cap related records per customer in the three existing readers with `row_number() over (partition by customer_id order by <the reader's recency>)`, and return each customer's in-scope total with `count(*) over (partition by customer_id)`. Same queries and read rules; `limit` becomes per customer; all matched customers are read, records listed for the top three only; `counts?: { meetings, proposals, projects }` per customer, optional for rollback safety | `listMeetingsForCustomers`, `listProposalsForCustomers`, `listProjectsForCustomers`; composed in `searchService.omni` | Today one `LIMIT 5` spans all three customers, so a stack can come out empty while its customer has records; the totals feed the count chips | Stacks can show the wrong customer's share; no chips |
| D1 + D3 | D1 as above, plus `state` on `RankedCustomer` (was D3, optional) and `pipeline` dropped | as above, and the `searchCustomersRanked` select | A complete address line for the address button's Maps, Earth and Copy actions | The address line has no state |

**UI adaptations at the edge:** grouping by `customerId`, bucket derivation and the address line all happen client-side in `lib/`.

## 6. Error handling and edge cases

- **Search error:** the error row appears, followed by a selectable "Try again" item (`value="search:retry"`) that calls `query.refetch()`. Go to and Actions keep listing.
- **Missing contact fields:**
  - No phone (or a gated phone), no email, or no address means no button for that field.
  - A customer with none of the three has no capsule, and → moves the caret as usual.
- **Thin results:**
  - A customer with no records is a head alone in its well (desktop).
  - With fewer than 3 customers, there are stacks only and no "More customers" heading.
- **Top-three cap:** a proposal whose customer ranks 4th is not shown on desktop. This is the existing cap of the matcher, accepted in the pick. The phone list shows the same records grouped by type.
- **Long text:** long names and labels truncate with an ellipsis. Badges and the capsule never shrink.
- **Pick mode:** no records and no contact group. Backspace on an empty input leaves pick mode (unchanged).
- **Term changes or dialog closes while a contact menu is open:** the menu closes. On dialog close, focus is restored by Radix.
- **Resize across 640 px with the dialog open:** the layout swaps, and the settle effect re-highlights the first row.

## 7. Verification

**Setup:** Playwright against `http://localhost:3000`, authenticated via `/api/dev/playwright-session?secret=<DEV_LOGIN_SECRET>&redirect=/dashboard`. The Next dev-tools portal is removed before screenshots.

| Check | Viewports | Schemes |
|---|---|---|
| Empty state, "smith" results, a typo ("dextr"), a phone fragment, no match, and pick mode | 1440×900 (stacks), 390×844 (flat list) | light, dark |
| A mid-typing frame shows the spinner, the hairline, "Searching for…" in the footer, and skeletons when there is no prior data | 1440, 390 | both |
| Error: `page.route('**/api/trpc/searchRouter.omni**', r => r.abort())` shows the error row, and "Try again" refetches | 1440 | one |
| Keyboard: → on the top customer focuses the phone button; → → reaches address; Enter opens the address menu; Esc closes the menu; Esc returns to the input; a third Esc closes the dialog | 1440 | one |
| Tapping each capsule button on phone opens its menu without opening the profile | 390, touch | one |
| Enter on the settled top customer opens the profile (root mode) and the meeting form (pick mode) | 1440, 390 | one |
| The profile hero discs look unchanged (phone and email on the photo) | 390 | both |
| Measurements before screenshots: panel 720 wide; list ≤ 60vh; phone panel bottom above the keyboard line; capsule buttons 26–28 px visible with a ≥ 40 px tall hit area on touch; no horizontal overflow | all | both |
| `pnpm theme:check`, `pnpm lint`, `pnpm tsc` | | |

Before judging rendered CSS, the owner stops the dev server; then `rm -rf .next` and restart. The owner's hands-on check happens on a phone in the field and on a laptop.

## 8. Files

**Create**
- `src/features/omni-search/lib/group-records-by-customer.ts`
- `src/features/omni-search/lib/split-match.ts`
- `src/features/omni-search/ui/components/omni-input-row.tsx`
- `src/features/omni-search/ui/components/omni-status-footer.tsx`
- `src/features/omni-search/ui/components/omni-customer-stack.tsx`
- `src/features/omni-search/ui/components/omni-match-text.tsx`
- `src/features/omni-search/ui/components/omni-record-skeleton.tsx`
- `src/features/omni-search/ui/components/omni-record-list.tsx` (the phone flat list composer)
- `src/shared/entities/meetings/components/meeting-outcome-badge.tsx`
- `src/shared/modules/proposals/core/components/proposal-status-badge.tsx`
- `src/shared/modules/projects/core/components/project-status-badge.tsx`

**Move**
- `src/shared/entities/customers/components/profile/customer-contact-buttons.tsx` → `src/shared/entities/customers/components/customer-contact-buttons.tsx`, generalized as in §4

**Modify**
- Omni Search UI (`src/features/omni-search/ui/components/`):
  - `omni-search-dialog.tsx`, `omni-search-panel.tsx`, `omni-search-results.tsx`
  - `omni-entry-groups.tsx`, `omni-recent-group.tsx`
  - `omni-record-groups.tsx`, which becomes the desktop stacks composer
  - `omni-customer-item.tsx`, `omni-meeting-item.tsx`, `omni-proposal-item.tsx`, `omni-project-item.tsx`, each gaining a `layout` prop
- Omni Search logic, copy and types:
  - `src/features/omni-search/lib/first-omni-value.ts`
  - `src/features/omni-search/constants/copy.ts`
  - `src/features/omni-search/types.ts`
- Shared primitives:
  - `src/shared/components/ui/dialog.tsx`: an `overlayClassName` prop on `DialogContent`
  - `src/shared/components/ui/command.tsx`: `CommandDialog` forwards `overlayClassName` and merges `commandProps.className` into the Command root
  - `src/shared/components/contact-actions/ui/contact-action-trigger-variants.ts`: the `icon` shape
- Customer profile: `src/shared/entities/customers/components/profile/customer-hero-header.tsx`, for the new import path and props
- Theme:
  - `src/app/(frontend)/globals.css`: two tokens and their `@theme` mappings
  - `scripts/check-theme-contrast.ts`: guards for both tokens
  - `DESIGN.md`: the token roles
- Badge call sites:
  - `src/shared/entities/meetings/components/overview-card.tsx`
  - `src/shared/modules/proposals/core/components/overview-card.tsx`
  - `src/features/records-management/ui/components/project-row-panel/project-row-details.tsx`

**Off limits to the UI tasks:** every DAL file, `src/trpc/**`, `src/shared/services/search.service.ts`, `src/shared/domains/omni-search/schemas.ts` and the schema files. D1–D3 are their own gated tasks.

## 9. Out of scope and follow-ups

**Out of scope:**
- meeting and proposal actions in the dialog;
- editing contact fields from the dialog;
- records for customers below the top three on desktop;
- an "+N more" line in a stack;
- own-field matchers (from the base spec's Later list).

**Follow-ups:**
- ~~If the hands-on check finds the top-anchored phone panel colliding with the iOS keyboard in the installed PWA, research a `visualViewport`-driven max height (memory: `reference-ios-pwa-viewport-units`).~~ (amended 2026-10-14: now in scope: the panel is bounded by the visual viewport)
- Whether the hero should also show the address disc now that the component supports it. It is unchanged here.
- Whether `MeetingOutcomeBadge` should replace the table's `MEETING_OUTCOME_COLORS` badge in `StatusDropdownCell`. It is left alone here because that badge is an editable trigger.
