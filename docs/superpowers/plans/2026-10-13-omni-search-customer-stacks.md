# Omni Search Customer Stacks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the ⌘K Omni Search dialog: customer stacks on desktop, Study B's flat list on phone, a visible typing state, a top-anchored frosted-glass shell over a scrim, entity badges, and a slim phone/email/address quick-action capsule built on the existing contact components. Fix the related-records reader so each top customer gets its own records, with per-customer totals as count chips.

**Architecture:** The dialog keeps its single `searchRouter.omni` query. The panel lifts the query state up, so the input row (spinner and hairline), the results and the status footer all read one `OmniQueryState`. `useMediaQuery(OMNI_DESKTOP_QUERY)`, which is `(min-width: 640px) and (min-height: 500px)`, mounts exactly one results tree: `OmniRecordGroups` (stacks) or `OmniRecordList` (phone list; landscape phones get it too). Pure mappers in `lib/` group records by customer, split match highlights, and derive the footer status and key hints from what is actually shown. `CustomerContactButtons` is generalized at its seam (a `discs | capsule` variant, an address trigger, toolbar keyboard, tap-to-open on touch), and `ContactActionTrigger` gains an `icon` shape. In the palette the capsule is the cmdk option's sibling, never its child. The record composers are memoized behind stable callbacks, and the footer and input row read the highlight through cmdk's `useCommandState`, so a keystroke or a highlight move re-renders only what changed. The panel is top-anchored at every size and bounded by the visual viewport, so the iOS keyboard never covers it. Two owner-approved data tasks come last, after the token gate: D0 caps related records per customer and returns per-customer totals, and D1 gives project rows their stage and the address line its state.

**Tech Stack:** Next.js 15, React 19, cmdk 1.1.1, Radix Dialog and DropdownMenu, Tailwind v4 with tw-animate-css, tRPC 11, Drizzle, Playwright (local scripts in the session scratchpad), and `tsx` + `node:assert` throwaway checks for the pure libs. The repo has no unit-test runner.

**Spec:** `docs/superpowers/specs/2026-10-13-omni-search-customer-stacks-design.md` (approved 2026-10-13; amended in place 2026-10-14 for the stress-test rulings). Mock: https://claude.ai/artifact/FZqpSs8CZTS1RrmKuDkoAe (Study C, v4).

## Global Constraints

- Work on `main` in the shared tree; per-task commits, in the task order below (owner, 2026-10-14). Never use `git stash`, `git checkout .`, `git restore`, `git reset` or `git add -A`, and never push.
- **Commits.** Each commit step is ONE Bash call that starts with `git commit -m "<subject>" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- <every path>`, naming every path the task touched, rename sources and destinations included. No `git add` precedes it in that call. When a task creates files, run `git add <the new paths>` first as its own Bash call: the pre-commit hook fires only on a command that starts with `git commit`, and it runs `pnpm tsc && pnpm lint && pnpm theme:check` against the working tree (about 110 s of a 120 s timeout), so run those three yourself first.
- Never run `pnpm build`. The gates are `pnpm tsc`, `pnpm lint`, `pnpm theme:check` and Playwright.
- Never start or stop the dev server. The owner runs it on `:3000`. Before judging rendered CSS on a long-running server, ask the owner to stop it; then run `rm -rf .next` (check `ss -ltnp | grep 3000` first) and have them restart it.
- No DB writes for testing. Never submit the meeting form (opening and closing it is fine).
- **Files off limits to every UI task (Tasks 1–10):** every DAL file (`**/dal/**`), `src/trpc/**`, `src/shared/services/search.service.ts`, `src/shared/domains/omni-search/schemas.ts` (importing it is fine), `src/shared/db/schema/**`. Only Tasks 12–13 (D0, D1) touch them.
- **No modal-loading changes (owner, 2026-10-14):** no `next/dynamic` and no lazy seam in omni. `CreateMeetingModal` and `useOpenOmniTarget` stay exactly as they are.
- All new and changed omni copy lives in `src/features/omni-search/constants/copy.ts`. No company facts.
- Comments say why, never what. Code never cites plans, specs or tasks.
- One component per file, named exports, constants in `constants/`, pure functions and helpers in `lib/`; no file-level helpers in component files.
- Use theme tokens only, with no literal colours in components. Touch targets are at least 40 px: rows are 44 px on a coarse pointer (`pointer-coarse:h-11`), and capsule buttons are 40 px wide there. Key hints carry `pointer-coarse:hidden`.
- The desktop tree query is `OMNI_DESKTOP_QUERY` = `(min-width: ${BREAKPOINTS.sm}px) and (min-height: 500px)`. The panel's CSS anchoring keys off the same condition through literal `[@media(min-width:640px)_and_(min-height:500px)]:` variants, and the throwaway check asserts they match.
- Lint fails on unused imports. Run `pnpm lint` from the package script. perfectionist import-order errors are autofixable: after adding imports, run `pnpm lint:fix`.
- After any scripted edit, run `git diff --shortstat` on the file; a whole-file diff means line endings flipped.

## Rulings made while planning (spec gaps and drift)

1. ⚠️ **Stale ref, spec §4 Badges:** the spec moves `ProposalOverviewCard.StatusBadge` onto `ProposalStatusBadge`. That badge is not built from `PROPOSAL_STATUS_COLORS`: it is an outline badge in `PROPOSAL_ROW_STYLES[status].textClass`, sitting inside a tile tinted by status (kanban, meeting proposal rows). Moving it onto a fill pill would double-tint those tiles. The only `Badge` + `PROPOSAL_STATUS_COLORS` site, `src/shared/entities/customers/components/lists/proposal-row.tsx`, is dead code (nothing imports it). **Ruling:** `ProposalStatusBadge` ships with the omni rows as its only consumer, and `ProposalOverviewCard.StatusBadge` is left alone. The dead file is a follow-up.
2. **Spec §4 props list vs. presentations:** the props line says `size?: 'md' | 'sm'`, while "Two presentations" says `variant: 'discs' | 'capsule'`. **Ruling:** `variant` only, with no `size`.
3. `CommandDialog` gains `contentProps` (forwarded to `DialogContent`) instead of a lone `overlayClassName`, because the omni dialog also needs `style`, `onFocus` and `onEscapeKeyDown` on the content. `overlayClassName` travels inside it.
4. **Glass blur is inline, not `backdrop-blur-xl`.** `src/shared/constants/glass-surface.ts` records the trap: Chrome's compositor drops the class's CSS-variable chain on portal-rendered, transformed elements, and the dialog content is both. The values match the spec: blur 24 px (`xl`) and saturate 150%. The overlay carries no blur at all (C3d).
5. `stopReactPropagationOnly` is exported from `dialog.tsx`, so the capsule contains clicks without breaking Radix's touch tap-away.
6. `CustomerContactButtons` gains `onLeave(group)`: ← on the first button, ↑, and closing a menu that a pointer opened all hand focus back to whatever holds the capsule, without tying a shared component to cmdk. (Was `onExitStart`; renamed when C4 gave it three triggers.)
7. `contact-action-trigger.tsx` changes as well: an `icon` button shows no text, so its label becomes its `aria-label`, as a `round` disc's does.
8. `CommandDialog`'s item-icon default narrows from every descendant `svg` (`[&_[cmdk-item]_svg]`) to direct children (`>svg`). The omni dialog is its only consumer. Otherwise the 20 px rule outranks the icon-tile and kind-chip sizes.
9. **Files beyond the spec's list:** `lib/{omni-focus,omni-status,omni-hint-set,list-records-by-kind,count-phrase,omni-row-label,customer-excerpt,customer-contact,record-counts-phrase}.ts`, `ui/components/{omni-see-all-item,omni-count-chips}.tsx`, `src/shared/hooks/use-visual-viewport-height.ts`, `src/shared/components/contact-actions/types.ts`, `src/shared/entities/customers/lib/contact-capsule-keys.ts`, plus the throwaway `scripts/tmp-omni-stacks.ts`. `constants/omni-search.ts` grows the caps, row recipes, panel style and panel classes.
10. The type the spec calls `OmniCustomerStack` is named `OmniStack`, because the component `OmniCustomerStack` takes that name.
11. Pick mode uses the `line` layout at both breakpoints, without the capsule, and its skeleton and footer match (C4).
12. The address button shows only when the customer has a street `address`. A city alone is not a useful Maps target.
13. ~~Footer counts pluralize: "1 customer · 2 related records".~~ Superseded by C6: entity nouns for what is shown.
14. ~~The desktop panel stays vertically centred.~~ Reversed by O4: top-anchored at every size.

## Stress-test rulings (2026-10-14)

Evidence lives in the stress-test reports (`executability`, `interaction`, `performance`, `backend-security`, `scope-ux`), cited by finding id.

- **O1** (owner 2026-10-14) Data = D0 + D1 with D3 folded in; old D2 dropped. D0 caps related records per customer with `row_number()`/`count(*) over (partition by customer_id)` in the three existing readers, `limit` becomes per customer, `OMNI_STACK_CAPS` is tied to `OMNI_LIMITS`, counts reach the client optional, chips render on compact lines and stack heads, counts are verified against the records pages, D0 runs first; D1 drops the unused `pipeline`; the grouping fixture keeps c1's project and stacks take kinds in turn. → Tasks 5, 11, 12, 13.
- **O2** (owner 2026-10-14) Build order as written: 14 tasks in this order, per-task commits on main. → whole plan.
- **O3** (owner 2026-10-14) Keep the full keyboard/footer spec (roving stop, → into the capsule, hints, footer counts, plurals, skeletons) plus every interaction fix. → Tasks 4–10.
- **O4** (owner 2026-10-14) Top-anchored panel at every size; desktop tree = `(min-width: 640px) and (min-height: 500px)` from `BREAKPOINTS.sm`, CSS keyed to the same condition; landscape phones get the phone list; nested and compact rows `pointer-coarse:h-11`, capsule buttons 40 px wide on coarse pointers; panel max-height bounded by the visual viewport (new `use-visual-viewport-height.ts`, none existed). Reverses ruling 14. → Tasks 4, 5, 9, 10.
- **O5** (owner 2026-10-14) No modal-loading changes in omni; the lazy-loading follow-up goes in Task 14's report. → Global Constraints, Task 14.
- **C1** (controller; executability B1) The `<mark>` uses `font-bold`: `heavy-font-weight/no-heavy-font-weight` bans 800; spec line amended. → Task 6.
- **C2** (controller; executability H1–H2, memory `reference-claude-pre-commit-hook`) Every commit is one Bash call starting `git commit -m … -- <paths>`; new files get `git add` in a separate call first. → every commit step.
- **C3** (controller; performance HIGH 1–2, MEDIUM 3) (a) keyed entries/records blocks, order frozen while stale rows show → Task 9; (b) memoized composers with stable callbacks, footer reads the highlight via `useCommandState` → Tasks 6, 8, 9; (c) dev-server profiling gate: input ≤ 50 ms, highlight ≤ 16 ms at 1440 → Task 10; (d) no scrim blur, solid fill under `prefers-reduced-transparency` → Tasks 1, 5, 9; (e) skeleton pulse respects reduced motion (`Skeleton` already uses `motion-safe:animate-pulse`) → Task 6.
- **C4** (controller; interaction 1–17, executability L12) Capsule is the option's sibling with explicit row names; `aria-activedescendant` synced from the selected row; focus recovery (→ skips disabled rows, container focus returns to the input); pointer-closed menus return to the input; touch opens on click; settled-only live region; Home/End, ↑ leaves; non-stop buttons out of the Tab order; all keys contained; open menu counts as "in contact"; no hit-area overlap; pick skeleton/footer consistent; named stack groups and toolbar; dedicated `data-contact-actions` attribute; Esc-during-exit probe only. → Tasks 4–10.
- **C5** (controller; executability B1–B4, H1–H2, M1–M6, L1–L17) All folded: B2 → Task 4; B3, L9, L15 → Task 5; B1 → Task 6; B4 → Task 8; H1–H2 → commit steps; M1, L7, L8 → Task 4 (hero check compares class sets); M2, M3, M6, L10, L13 → Tasks 9–10; M4 → Tasks 4, 5, 7; M5, L6 → Tasks 12–13; L1 → moot (capsule no longer inside an item); L2 → Task 5; L3 → Task 9; L4 → every Files list; L5 → Task 12; L11 → Task 14 (v1's own Task 7 planned the deletion); L12, L16 → Task 5; L14 → Task 3; L17 → Global Constraints.
- **C6** (controller; scope-ux F6–F9, F12–F16, F19) Badge call sites `meeting-row-details.tsx:22` and projects `columns-registry.tsx:63` move onto the new badges (classes verified identical); `MeetingOutcomeBadge` keeps the overview card's fallbacks; footer counts what is shown; "related records" replaced; excerpt on compact lines and first on phone; `splitMatch` reuses `toPhoneSearchDigits` (accents a known limitation); no-match note never above matching Go to rows; one "no match" phrasing; skeleton without a heading the stacks lack; derived `OMNI_DESKTOP_QUERY`. → Tasks 3, 5, 6, 7, 9.
- **C7** (controller) Spec lines changed by O1, O4, C1 and C3d are amended in place with "(amended 2026-10-14: …)". Spec and plan stay uncommitted.
- **Ruling (reviser): ↓ in the capsule still opens the focused button's menu; only ↑ leaves.** C4 says "↑/↓ leave"; spec §4 and interaction-9 keep ↓ = open. Cost if wrong: one case in `capsuleKeyTarget`.
- **Ruling (reviser): every capsule button is `tabIndex={-1}`; the roving stop is `data-roving-stop`.** Read C4's "non-roving buttons get tabIndex −1" with interaction-10's fix; the capsule is entered by → only. Cost if wrong: one prop in `triggerProps`.
- **Ruling (reviser): a stack takes one record of each kind in turn, in the spec's kind order (meeting, proposal, project), and shows them grouped in that order.** Closest to spec §4's order while meeting O1. Cost if wrong: reorder `OMNI_STACK_KIND_ORDER`.
- **Ruling (reviser): stack-head chips follow the compact-line rule (every non-zero total), not "only when the stack hides some".** Closest to the spec's D2 chip. Cost if wrong: one filter in `OmniCountChips`.
- **Ruling (reviser): the phone list keeps at most 5 rows per kind (`OMNI_LIST_KIND_CAP = OMNI_LIMITS.related`), newest first.** D0 lets the server return up to 5 per customer; this keeps the phone list as v1 showed it and keeps its row count down. Cost if wrong: one constant.
- **Ruling (reviser): footer "done" text uses entity nouns for the rows shown ("2 customers · 3 meetings · 1 proposal"), zero kinds left out; pick mode counts customers only.** No glossary term covers "related records". Owner-visible copy change, flagged at Task 11. Cost if wrong: copy and one lib.
- **Ruling (reviser): D0 reads all matched customers in the same three queries; the service drops the rows of customers past the top three but keeps their totals.** Gives compact lines their counts with no extra query (backend H-1). Cost: at most 75 rows read per search.
- **Ruling (reviser): `counts` is optional in the server contract (`counts?: OmniRecordCounts`).** A required field read with `?.` hides the rollback case from the type; optional makes every client read handle it. Cost if wrong: none at runtime.
- **Ruling (reviser): the visual-viewport hook lives in `src/shared/hooks/` and subscribes only while the dialog is open.** It holds no omni logic, and the closed palette adds no listener (performance answer 1). Cost if wrong: a file move.
- **Ruling (reviser): a stale (disabled) customer row dims its capsule and drops its pointer events, as the option does.** Cost if wrong: one class.
- **Ruling (reviser): C4's "contain all keys, or `vimBindings={false}`" is met by containment (every key but Tab).** cmdk's Ctrl+N/P keep working from the input. Cost if wrong: one prop on the Command.
- **Ruling (reviser): the profiling gate measures "highlight move" as CDP script time per hovered row, the v1 baseline's method.** Event Timing duration floors near one frame, so a 16 ms budget on it would fail any handler. Cost if wrong: re-measure.

## Review Focus

1. **A tap or click on a capsule button or a menu item never selects the row.** The capsule is the option's sibling, and portaled menu events bubble through the fiber tree. → Task 10 step 1 check 11.
2. **Enter, Space or ↓ on a focused capsule button opens its menu; keys inside an open menu (arrows, Ctrl+N) don't move the cmdk highlight.** → Task 10 check 9.
3. **Customers with missing contact fields:** each missing button is absent, a customer with none has no capsule, and → then moves the caret as normal. → Task 9 smoke; Task 10 check 9.
4. **Phone highlighting across separators and a country code, and regex characters in the term.** → Task 5 `splitMatch` cases.
5. **Crossing the desktop query with the dialog open** (resize or rotation) swaps trees and re-highlights the first row. → Task 10 check 10.
6. **Focus recovery after unmount:** a focused capsule whose row unmounts (layout swap, stale answer replaced) leaves focus on the input, not the dialog container; → never enters a stale row. → Task 10 check 10.
7. **Keyboard overlap:** the panel is bounded by the visual viewport, so its footer stays above an iOS keyboard. → Task 10 check 3.
8. **No remount on order flip:** a settled customer row survives the next keystroke. → Task 10 check 7.
9. **`aria-activedescendant` names the selected row** after open, settle, arrows and a resize. → Task 10 check 8.
10. **No control inside `role="option"`**, and every option has an explicit name. → Task 10 check 4.
11. **A touch swipe that starts on a capsule never opens a menu; a menu closed after pointer use returns focus to the input.** → Task 10 checks 11–12.
12. **Per-customer cap:** a top customer's records are never crowded out by another customer's, and the chip totals match the records pages. → Task 12 step 6.
13. **Typing and highlight cost stay inside budget on dev** (input ≤ 50 ms, highlight ≤ 16 ms at 1440). → Task 10 step 2.

---

## File Structure

| File | Role |
|---|---|
| `src/app/(frontend)/globals.css` | `--palette-glass`, `--palette-scrim` and their `@theme inline` colours |
| `scripts/check-theme-contrast.ts` | Multi-layer `base`; ink-on-glass guards |
| `DESIGN.md` | Token roles beside the Frosted-Glass Popover |
| `src/shared/components/ui/dialog.tsx` | `overlayClassName`; export `stopReactPropagationOnly` |
| `src/shared/components/ui/command.tsx` | `contentProps`, merged `commandProps.className`, `>svg` default |
| `src/shared/entities/meetings/components/meeting-outcome-badge.tsx` | Outcome pill (new) |
| `src/shared/modules/proposals/core/components/proposal-status-badge.tsx` | Proposal status pill (new) |
| `src/shared/modules/projects/core/components/project-status-badge.tsx` | Project bucket pill (new) |
| `src/shared/entities/meetings/components/overview-card.tsx`, `src/features/records-management/ui/components/{meeting-row-panel/meeting-row-details,project-row-panel/project-row-details}.tsx`, `src/shared/modules/projects/core/lib/columns-registry.tsx` | Badge call sites moved onto the pills |
| `src/shared/components/contact-actions/types.ts` | `ContactMenuControl` (new) |
| `src/shared/components/contact-actions/ui/{phone,email,address}-action.tsx` | Optional menu control |
| `src/shared/components/contact-actions/ui/contact-action-trigger-variants.ts` | `shape: 'icon'` |
| `src/shared/components/contact-actions/ui/contact-action-trigger.tsx` | Icon-only labelling |
| `src/shared/entities/customers/components/customer-contact-buttons.tsx` | Moved and generalized: discs or capsule, address, toolbar keys, tap-to-open |
| `src/shared/entities/customers/lib/contact-capsule-keys.ts` | Capsule key map (new) |
| `src/shared/hooks/use-visual-viewport-height.ts` | Visual viewport height while enabled (new) |
| `src/features/omni-search/types.ts` | Data aliases, `OmniStack`, layouts, `OmniView`, `OmniQueryState`, status, records props, counts |
| `src/features/omni-search/constants/{copy,omni-search}.ts` | Copy; query, caps, row recipes, panel style and classes |
| `src/features/omni-search/lib/*.ts` | `split-match`, `group-records-by-customer`, `list-records-by-kind`, `omni-status`, `omni-hint-set`, `omni-focus`, `first-omni-value`, `count-phrase`, `omni-row-label`, `customer-excerpt`, `customer-contact`, `record-counts-phrase` |
| `src/features/omni-search/ui/components/omni-{match-text,record-skeleton,input-row,status-footer,count-chips}.tsx` | Atoms |
| `src/features/omni-search/ui/components/omni-{customer,meeting,proposal,project}-item.tsx` | Row per kind, with `layout` |
| `src/features/omni-search/ui/components/omni-{customer-stack,record-groups,record-list,see-all-item}.tsx` | Composers |
| `src/features/omni-search/ui/components/omni-{search-dialog,search-panel,search-results,entry-groups,recent-group}.tsx` | Shell and wiring |
| `src/shared/{entities/meetings,modules/proposals/core,modules/projects/core}/dal/server/queries.ts`, `src/shared/services/search.service.ts`, `src/shared/domains/omni-search/schemas.ts` | D0: per-customer related records and totals |
| `src/shared/entities/customers/dal/server/search-customers-ranked.ts` | D1: `state` in, `pipeline` out |

---

### Task 1: Palette tokens and their guards

**Files:**
- Modify: `src/app/(frontend)/globals.css` (light block near `--popover-glass`, about line 164; dark `.dark` block near line 499; `@theme inline` near `--color-popover`, about line 711)
- Modify: `scripts/check-theme-contrast.ts` (`Pair.base`, `contrast()`, `pairs`)
- Modify: `DESIGN.md` (§ Frosted-Glass Popover, about line 552)

**Interfaces:**
- Produces the CSS variables `--palette-glass` and `--palette-scrim`, and the Tailwind colours `bg-palette-glass` and `bg-palette-scrim`. Task 5's `OMNI_PANEL_STYLE` uses `var(--palette-glass)`; Task 9 uses `bg-palette-scrim`.

- [ ] **Step 1: Add the guards first, so the check fails**

In `scripts/check-theme-contrast.ts`, widen `Pair.base`:

```ts
  /** Resolves a translucent `bg` against these tokens first, nearest layer first (e.g. a pill fill over the card). */
  base?: string | string[]
```

Replace `contrast()`:

```ts
function contrast(pair: Pair, mode: Mode, place: Place): number {
  const layers = [pair.bg, ...[pair.base ?? []].flat()].map(name => toLinearRgba(resolve(name, mode, place)))
  const background = layers.reduceRight((below, above) => composite(above, below))
  const foreground = composite(toLinearRgba(resolve(pair.fg, mode, place)), background)
  const [high, low] = [luminance(foreground), luminance(background)].sort((x, y) => y - x)
  return (high + 0.05) / (low + 0.05)
}
```

Append to `pairs`, after the identity entries:

```ts
  // The ⌘K palette: its glass over its scrim over the page. Blur is ignored, so the plain page is the case checked.
  { label: 'body text on the palette glass', fg: '--foreground', bg: '--palette-glass', base: ['--palette-scrim', '--background'], min: 4.5 },
  { label: 'muted text on the palette glass', fg: '--muted-foreground', bg: '--palette-glass', base: ['--palette-scrim', '--background'], min: 4.5 },
```

- [ ] **Step 2: Run the guard and confirm it fails**

Run: `pnpm theme:check`
Expected: FAIL, with `--palette-glass is not declared` for both pairs in both schemes.

- [ ] **Step 3: Declare the tokens**

In the light block (`:root, .funnel-light {`), directly after the `--popover-glass-shadow` declaration:

```css
  /* The ⌘K palette's panel: thinned less than --popover-glass, so it holds as a panel over the palette's scrim. */
  --palette-glass: color-mix(in oklab, var(--popover) 84%, transparent);
  /* Pushes the page back behind the palette without lightening it. */
  --palette-scrim: oklch(0.2 0.03 258 / 0.26);
```

In the `.dark {` block that holds the dark `--popover-glass`, directly after its `--popover-glass-shadow`:

```css
  /* About one rung above the canvas, not the popover rung: rung 4 at 62% read as a grey slab over the scrim. */
  --palette-glass: color-mix(
    in oklab,
    oklch(calc(var(--canvas-l) + var(--lift) + 1.2 * var(--step)) var(--surface-c) var(--surface-h)) 86%,
    transparent
  );
  /* Darker than the dark canvas, so the page recedes; --scrim (L 0.15) would lighten it. */
  --palette-scrim: oklch(0.07 0.03 258 / 0.62);
```

In `@theme inline`, next to `--color-popover-foreground`:

```css
  --color-palette-glass: var(--palette-glass);
  --color-palette-scrim: var(--palette-scrim);
```

- [ ] **Step 4: Run the guard and confirm it passes**

Run: `pnpm theme:check`
Expected: PASS (all checks), including the four new palette lines. If the guard's comment stripper or block reader chokes on the multi-line `color-mix`, put the dark value on one line instead; do not loosen the guard.

- [ ] **Step 5: Document the roles**

In `DESIGN.md` under `### Frosted-Glass Popover (signature)`, append:

```markdown
- **The ⌘K palette** takes its own pair. `--palette-glass` is the popover rung at 84% in light and,
  in dark, about one rung above the canvas at 86% (rung 4 at 62% read as a grey slab over the
  scrim). `--palette-scrim` is a blue-black veil with no blur that pushes the page back (the panel's
  own blur already softens the page behind it, and a second blur pass costs frames); `--scrim` would
  lighten a dark canvas. The palette keeps `--popover-glass-overlay` and `--popover-glass-shadow`, and
  paints a solid `--popover` for viewers who ask for reduced transparency. `theme:check` holds both
  inks on the glass over the scrim over the page.
```

- [ ] **Step 6: Commit**

Run `pnpm tsc && pnpm lint && pnpm theme:check`, then one Bash call:

```bash
git commit -m "feat(theme): palette glass and scrim tokens for the ⌘K dialog, guarded on both schemes" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- "src/app/(frontend)/globals.css" scripts/check-theme-contrast.ts DESIGN.md
```

---

### Task 2: Dialog and command primitives

**Files:**
- Modify: `src/shared/components/ui/dialog.tsx` (`DialogContent` props and overlay; export list)
- Modify: `src/shared/components/ui/command.tsx` (`CommandDialog`)

**Interfaces:**
- Produces `DialogContent` prop `overlayClassName?: string`.
- Produces `export function stopReactPropagationOnly(e: React.SyntheticEvent): void` from `@/shared/components/ui/dialog`.
- Produces `CommandDialog` prop `contentProps?: Omit<React.ComponentProps<typeof DialogContent>, 'children' | 'className' | 'showCloseButton'>`; Task 9 passes `style`, `overlayClassName`, `onFocus` and `onEscapeKeyDown` through it. `commandProps.className` is merged with `cn` after the defaults.

- [ ] **Step 1: `DialogContent` takes an overlay class**

In `dialog.tsx`, add `overlayClassName` to the destructure and the type, then pass it on:

```tsx
function DialogContent({
  className,
  children,
  showCloseButton = true,
  overlayClassName,
  onClick,
  onKeyDown,
  onInteractOutside,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean
  overlayClassName?: string
}) {
  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogOverlay className={overlayClassName} />
```

Add `stopReactPropagationOnly` to the `export { … }` list, after `DialogTrigger`.

- [ ] **Step 2: `CommandDialog` forwards content props and merges the Command class**

Replace `CommandDialog` in `command.tsx`:

```tsx
function CommandDialog({
  title = 'Command Palette',
  description = 'Search for a command to run...',
  children,
  className,
  showCloseButton = true,
  commandProps,
  contentProps,
  ...props
}: React.ComponentProps<typeof Dialog> & {
  title?: string
  description?: string
  className?: string
  showCloseButton?: boolean
  commandProps?: React.ComponentProps<typeof CommandPrimitive>
  /** Forwarded to DialogContent: an overlay class, an inline style, focus and Escape handling. */
  contentProps?: Omit<React.ComponentProps<typeof DialogContent>, 'children' | 'className' | 'showCloseButton'>
}) {
  return (
    <Dialog {...props}>
      <DialogHeader className="sr-only">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <DialogContent
        {...contentProps}
        className={cn('overflow-hidden p-0', className)}
        showCloseButton={showCloseButton}
      >
        <Command
          {...commandProps}
          className={cn(
            // Direct-child icons only: a nested icon (a tile, a contact button) keeps its own size.
            '[&_[cmdk-group-heading]]:text-muted-foreground **:data-[slot=command-input-wrapper]:h-12 [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group]]:px-2 [&_[cmdk-group]:not([hidden])_~[cmdk-group]]:pt-0 [&_[cmdk-input-wrapper]_svg]:h-5 [&_[cmdk-input-wrapper]_svg]:w-5 [&_[cmdk-input]]:h-12 [&_[cmdk-item]]:px-2 [&_[cmdk-item]]:py-3 [&_[cmdk-item]>svg]:h-5 [&_[cmdk-item]>svg]:w-5',
            commandProps?.className,
          )}
        >
          {children}
        </Command>
      </DialogContent>
    </Dialog>
  )
}
```

- [ ] **Step 3: Confirm the merge resolves as intended**

Run:
```bash
node -e "const { twMerge } = require('tailwind-merge'); console.log(twMerge('[&_[cmdk-item]]:py-3 [&_[cmdk-item]>svg]:h-5 [&_[cmdk-item]>svg]:w-5', '[&_[cmdk-item]]:py-0 [&_[cmdk-item]>svg]:size-4'))"
```
Expected: `[&_[cmdk-item]]:py-0 [&_[cmdk-item]>svg]:size-4`

- [ ] **Step 4: Type-check and lint**

Run: `pnpm tsc && pnpm lint`
Expected: both clean. The omni dialog still compiles, because the new props are optional.

- [ ] **Step 5: Commit**

Run `pnpm theme:check`, then one Bash call:

```bash
git commit -m "feat(ui): DialogContent overlay class, CommandDialog content props and merged command class" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/components/ui/dialog.tsx src/shared/components/ui/command.tsx
```

---

### Task 3: Entity status badges

**Files:**
- Create: `src/shared/entities/meetings/components/meeting-outcome-badge.tsx`
- Create: `src/shared/modules/proposals/core/components/proposal-status-badge.tsx`
- Create: `src/shared/modules/projects/core/components/project-status-badge.tsx`
- Modify: `src/shared/entities/meetings/components/overview-card.tsx:308-315` (the `OutcomeField` read-only return)
- Modify: `src/features/records-management/ui/components/meeting-row-panel/meeting-row-details.tsx:22-24`
- Modify: `src/features/records-management/ui/components/project-row-panel/project-row-details.tsx:21`
- Modify: `src/shared/modules/projects/core/lib/columns-registry.tsx:63` (the `status` cell)

**Interfaces:**
- Produces `MeetingOutcomeBadge({ outcome: MeetingOutcome, className?: string })` (keeps the overview card's `?? ''` colour and `?? outcome.replace(/_/g, ' ')` label fallbacks)
- Produces `ProposalStatusBadge({ status: Proposal['status'], className?: string })`
- Produces `ProjectStatusBadge({ bucket: ProjectStatusBucket, className?: string })`
- Task 7 renders all three; Task 13 renders `ProjectStatusBadge` in project rows.

- [ ] **Step 1: Create the three badges**

`meeting-outcome-badge.tsx`:

```tsx
import type { MeetingOutcome } from '@/shared/constants/enums'

import { Badge } from '@/shared/components/ui/badge'
import { MEETING_LIST_STATUS_COLORS, MEETING_OUTCOME_LABELS } from '@/shared/entities/meetings/constants/status-colors'
import { cn } from '@/shared/lib/utils'

interface Props {
  outcome: MeetingOutcome
  className?: string
}

export function MeetingOutcomeBadge({ outcome, className }: Props) {
  // The fallbacks keep an outcome the maps don't know yet (a newer enum value) readable instead of blank.
  return (
    <Badge variant="outline" className={cn('text-xs', MEETING_LIST_STATUS_COLORS[outcome] ?? '', className)}>
      {MEETING_OUTCOME_LABELS[outcome] ?? outcome.replace(/_/g, ' ')}
    </Badge>
  )
}
```

`proposal-status-badge.tsx`:

```tsx
import type { Proposal } from '@/shared/db/schema'

import { Badge } from '@/shared/components/ui/badge'
import { cn } from '@/shared/lib/utils'
import { PROPOSAL_STATUS_COLORS } from '@/shared/modules/proposals/core/constants/proposal-status-colors'

interface Props {
  status: Proposal['status']
  className?: string
}

export function ProposalStatusBadge({ status, className }: Props) {
  return (
    <Badge variant="secondary" className={cn('text-xs capitalize', PROPOSAL_STATUS_COLORS[status], className)}>
      {status}
    </Badge>
  )
}
```

`project-status-badge.tsx`:

```tsx
import type { ProjectStatusBucket } from '@/shared/constants/enums'

import { Badge } from '@/shared/components/ui/badge'
import { cn } from '@/shared/lib/utils'
import { PROJECT_STATUS_BUCKET_COLORS } from '@/shared/modules/projects/core/constants/status-colors'
import { PROJECT_STATUS_BUCKET_LABELS } from '@/shared/modules/projects/core/constants/status-labels'

interface Props {
  bucket: ProjectStatusBucket
  className?: string
}

export function ProjectStatusBadge({ bucket, className }: Props) {
  return (
    <Badge className={cn('text-xs', PROJECT_STATUS_BUCKET_COLORS[bucket], className)}>
      {PROJECT_STATUS_BUCKET_LABELS[bucket]}
    </Badge>
  )
}
```

- [ ] **Step 2: Move the meeting badges onto `MeetingOutcomeBadge`**

In `src/shared/entities/meetings/components/overview-card.tsx`, replace the final `return (<Badge variant="outline" …>…</Badge>)` of `OutcomeField` with:

```tsx
  return <MeetingOutcomeBadge outcome={outcome} />
```

Add `import { MeetingOutcomeBadge } from '@/shared/entities/meetings/components/meeting-outcome-badge'`. Keep `Badge`, `cn`, `MEETING_LIST_STATUS_COLORS` and `MEETING_OUTCOME_LABELS`: the file still uses all four elsewhere.

In `meeting-row-details.tsx`, replace the `<Badge variant="outline" …>…</Badge>` (lines 22–24) with:

```tsx
      <MeetingOutcomeBadge outcome={meeting.meetingOutcome} />
```

Then replace its `Badge`, `MEETING_LIST_STATUS_COLORS`/`MEETING_OUTCOME_LABELS` and `cn` imports (nothing else in the file uses them) with `import { MeetingOutcomeBadge } from '@/shared/entities/meetings/components/meeting-outcome-badge'`.

- [ ] **Step 3: Move the project badges onto `ProjectStatusBadge`**

In `project-row-details.tsx`, replace line 21 with:

```tsx
      <ProjectStatusBadge bucket={bucket} />
```

In `columns-registry.tsx`'s `status` cell, replace the `<Badge className={cn('shrink-0 text-xs', …)}>…</Badge>` on line 63 with:

```tsx
          <ProjectStatusBadge bucket={bucket} className="shrink-0" />
```

In both files add `import { ProjectStatusBadge } from '@/shared/modules/projects/core/components/project-status-badge'` and remove the now-unused `PROJECT_STATUS_BUCKET_COLORS` and `PROJECT_STATUS_BUCKET_LABELS` imports. `Badge` and `cn` stay in both: the Public/Draft badges use them. Then run `pnpm lint:fix` to sort the imports.

- [ ] **Step 4: Type-check and lint**

Run: `pnpm tsc && pnpm lint`
Expected: clean.

- [ ] **Step 5: Confirm the four call sites render identically**

Read `git diff` on the four modified files. Each removed `<Badge>` must match what its new component renders: the meeting ones `variant="outline"`, `text-xs`, `MEETING_LIST_STATUS_COLORS[outcome]` and the label (with the fallbacks); the project ones the default variant, `text-xs` and `PROJECT_STATUS_BUCKET_COLORS[bucket]`, plus `shrink-0` on the table cell through `className`. Class order inside `cn` may differ; the set may not. No browser check is needed for a class-identical move.

- [ ] **Step 6: Commit**

Run `pnpm theme:check`. Then, as its own Bash call:

```bash
git add src/shared/entities/meetings/components/meeting-outcome-badge.tsx src/shared/modules/proposals/core/components/proposal-status-badge.tsx src/shared/modules/projects/core/components/project-status-badge.tsx
```

Then one Bash call:

```bash
git commit -m "feat(badges): MeetingOutcomeBadge, ProposalStatusBadge, ProjectStatusBadge; four call sites move onto them" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/entities/meetings/components/meeting-outcome-badge.tsx src/shared/modules/proposals/core/components/proposal-status-badge.tsx src/shared/modules/projects/core/components/project-status-badge.tsx src/shared/entities/meetings/components/overview-card.tsx src/features/records-management/ui/components/meeting-row-panel/meeting-row-details.tsx src/features/records-management/ui/components/project-row-panel/project-row-details.tsx src/shared/modules/projects/core/lib/columns-registry.tsx
```

---

### Task 4: Contact quick actions, generalized at their seam

**Files:**
- Create: `src/shared/components/contact-actions/types.ts`
- Modify: `src/shared/components/contact-actions/ui/phone-action.tsx`, `email-action.tsx`, `address-action.tsx` (optional menu control)
- Modify: `src/shared/components/contact-actions/ui/contact-action-trigger-variants.ts`
- Modify: `src/shared/components/contact-actions/ui/contact-action-trigger.tsx`
- Create: `src/shared/entities/customers/lib/contact-capsule-keys.ts`
- Move: `src/shared/entities/customers/components/profile/customer-contact-buttons.tsx` → `src/shared/entities/customers/components/customer-contact-buttons.tsx` (`git mv`, then rewrite)
- Modify: `src/shared/entities/customers/components/profile/customer-hero-header.tsx:13,59`

**Interfaces:**
- Consumes `stopReactPropagationOnly` (Task 2).
- Produces `interface ContactMenuControl { open?: boolean, onOpenChange?: (open: boolean) => void, onCloseAutoFocus?: (event: Event) => void }`. `PhoneAction`, `EmailAction` and `AddressAction` props extend it and forward it to their `DropdownMenu` / `DropdownMenuContent`; left out, they behave exactly as today.
- Produces the `contactActionTriggerVariants` shape `'icon'`.
- Produces:
  ```ts
  CustomerContactButtons({
    contact: { phone: string | null, email: string | null, address?: string | null },
    surface?: ContactActionSurface,           // default 'card'
    variant?: 'discs' | 'capsule',            // default 'discs'
    label?: string,                           // capsule: the toolbar's accessible name
    onLeave?: (group: HTMLElement) => void,   // capsule: ← on the first button, ↑, or a pointer-opened menu closing
    className?: string,
  })
  ```
  A capsule renders `role="toolbar"` with `data-slot="control-group"` (the design's grouped-capsule styling) and `data-contact-actions` (the hook Tasks 5 and 7 select on). Every button has `tabindex="-1"`, and exactly one has `data-roving-stop`. Every key but Tab stops at the capsule. On touch, a menu opens on the tap's click, never on touch-down.
- Produces `capsuleButtons(group: HTMLElement): HTMLButtonElement[]` and `capsuleKeyTarget(key: string, index: number, count: number): number | 'leave' | null`.

- [ ] **Step 1: Baseline the hero discs before touching them**

With the owner's dev server up, write `<scratchpad>/hero.mjs`. Read the secret with `grep DEV_LOGIN_SECRET .env.local | cut -d= -f2-` into `<scratchpad>/s.txt`. The script opens the profile at 390×844 in both schemes, then records the disc wrapper's markup and an element screenshot. Class order and generated Radix ids are normalized, because the move reorders the wrapper's classes (`ml-auto` now arrives through `className`) without changing what renders:

```js
import { chromium } from '/home/olis-solutions/olis-v3/nextjs/tri-pros-website/node_modules/playwright/index.mjs'
import fs from 'node:fs'
const [S, tag] = process.argv.slice(2)
const secret = fs.readFileSync(`${S}/s.txt`, 'utf8').trim()
const b = await chromium.launch()
const out = {}
for (const scheme of ['light', 'dark']) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme: scheme, hasTouch: true })
  await ctx.addInitScript(s => { try { localStorage.setItem('theme', s) } catch {} }, scheme)
  const p = await ctx.newPage()
  await p.goto(`http://localhost:3000/api/dev/playwright-session?secret=${secret}`); await p.waitForTimeout(1200)
  await p.goto('http://localhost:3000/dashboard', { waitUntil: 'networkidle' })
  await p.evaluate(() => document.querySelector('nextjs-portal')?.remove())
  await p.locator('nav[aria-label=Main] button[aria-label=Search]').click()
  await p.waitForSelector('[cmdk-input]'); await p.keyboard.type('smith'); await p.waitForTimeout(2500)
  await p.keyboard.press('Enter'); await p.waitForTimeout(2500)
  const wrap = p.locator('button[aria-label^="Call or text"]').first().locator('xpath=..')
  out[scheme] = await wrap.evaluate((el) => {
    const copy = el.cloneNode(true)
    for (const node of [copy, ...copy.querySelectorAll('*')]) {
      if (node.hasAttribute('class')) node.setAttribute('class', node.getAttribute('class').split(/\s+/).filter(Boolean).sort().join(' '))
      for (const name of ['id', 'aria-controls']) if (node.hasAttribute(name)) node.setAttribute(name, '')
    }
    return copy.outerHTML
  })
  await wrap.screenshot({ path: `${S}/hero-${tag}-${scheme}.png` })
  await ctx.close()
}
fs.writeFileSync(`${S}/hero-${tag}.json`, JSON.stringify(out, null, 1))
await b.close()
```

Run: `node <scratchpad>/hero.mjs <scratchpad> before`
Expected: writes `hero-before.json` and two PNGs. The `PhoneAction` trigger is a `DropdownMenuTrigger asChild`, so the wrapper is the disc row. (390 shows the mobile dock, so the dock's Search button opens the palette here.)

- [ ] **Step 2: Optional menu control on the three contact actions**

Create `src/shared/components/contact-actions/types.ts`:

```ts
/** Optional control over a contact action's menu. Left out, the menu opens and closes as Radix does by default. */
export interface ContactMenuControl {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Runs when the menu closes; `event.preventDefault()` keeps focus off the trigger. */
  onCloseAutoFocus?: (event: Event) => void
}
```

In each of `phone-action.tsx`, `email-action.tsx` and `address-action.tsx`:
- add `import type { ContactMenuControl } from '@/shared/components/contact-actions/types'`;
- make the props interface extend it (`interface PhoneActionProps extends ContactMenuControl {`, likewise `EmailActionProps` and `AddressActionProps`);
- add `open, onOpenChange, onCloseAutoFocus` to the function's destructure;
- change `<DropdownMenuContent align="start">` to `<DropdownMenuContent align="start" onCloseAutoFocus={onCloseAutoFocus}>`;
- change every `<DropdownMenu>` in the file (two in Phone and Email, one in Address) to `<DropdownMenu open={open} onOpenChange={onOpenChange}>`.

The result for `EmailAction`'s head:

```tsx
interface EmailActionProps extends ContactMenuControl {
  canEdit?: boolean
  children?: React.ReactNode
  className?: string
  compact?: boolean
  email: string
  onEdit?: () => void
}

export function EmailAction({ canEdit, children, className, compact = false, email, onEdit, open, onOpenChange, onCloseAutoFocus }: EmailActionProps) {
  const menu = (
    <DropdownMenuContent align="start" onCloseAutoFocus={onCloseAutoFocus}>
```

Run `pnpm lint:fix` (the type import sorts above `lucide-react`).

- [ ] **Step 3: Add the `icon` shape**

Replace `contact-action-trigger-variants.ts` with:

```ts
import type { VariantProps } from 'class-variance-authority'
import { cva } from 'class-variance-authority'

// `row` is a labeled 32px line (icon + truncated text): stacked rows read as one address block, and
// the 40px `round` disc carries the thumb-sized target where one is needed. `icon` is a slim ghost
// button for a grouped capsule in a dense row: it looks 26×28, and its ::after stretches the hit area
// to the height of a 40px row (44px on a coarse pointer, where the button is also 40px wide). The
// capsule's items sit edge to edge, so those areas never overlap each other or the rows around them.
// `image` is for triggers sitting on a photo, which is dark in both themes, so it keeps literal white.
export const contactActionTriggerVariants = cva(
  'flex min-w-0 cursor-pointer items-center outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      shape: {
        row: 'min-h-8 w-full gap-2.5 rounded-md px-2.5 text-left text-sm font-medium',
        round: 'size-10 shrink-0 justify-center rounded-full border',
        icon: 'relative h-6.5 w-7 shrink-0 justify-center rounded-md after:absolute after:inset-x-0 after:-inset-y-[7px] pointer-coarse:h-7 pointer-coarse:w-10 pointer-coarse:after:-inset-y-2 [&_svg]:size-3.5',
      },
      surface: {
        card: 'text-foreground hover:bg-hover pressed:bg-press [&_svg]:text-muted-foreground',
        image: 'text-white/90 hover:bg-white/10 [&_svg]:text-white/75',
      },
    },
    compoundVariants: [
      { shape: 'round', surface: 'card', class: 'border-control-border bg-control hover:bg-control-hover [&_svg]:text-foreground' },
      { shape: 'round', surface: 'image', class: 'border-white/20 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20 [&_svg]:text-white' },
      { shape: 'icon', surface: 'card', class: 'text-muted-foreground hover:text-foreground data-[state=open]:bg-hover data-[state=open]:text-foreground [&_svg]:text-current' },
    ],
    defaultVariants: { shape: 'row', surface: 'card' },
  },
)

export type ContactActionTriggerVariants = VariantProps<typeof contactActionTriggerVariants>

export type ContactActionSurface = NonNullable<ContactActionTriggerVariants['surface']>
```

The 7 px pseudo-element on a 26 px button fills exactly a 40 px row; on a coarse pointer 8 px on a 28 px button fills a 44 px row. Neither spills into the rows above and below.

- [ ] **Step 4: Icon-only triggers are labelled like discs**

In `contact-action-trigger.tsx`, replace the body:

```tsx
// Presentational only: it forwards every prop and its ref, so it can be the asChild child of
// PhoneAction, EmailAction or AddressAction (their DropdownMenuTrigger supplies the handlers).
export function ContactActionTrigger({ className, icon: Icon, label, shape, surface, type = 'button', ...props }: ContactActionTriggerProps) {
  const iconOnly = shape === 'round' || shape === 'icon'
  return (
    <button
      aria-label={iconOnly ? label : undefined}
      className={cn(contactActionTriggerVariants({ shape, surface }), className)}
      title={iconOnly ? undefined : label}
      type={type}
      {...props}
    >
      <Icon />
      {!iconOnly && <span className="truncate">{label}</span>}
    </button>
  )
}
```

Update the `label` prop comment to read: `// Visible text for a row; the accessible name for a disc or an icon button, which show no text.`

- [ ] **Step 5: The capsule's key map**

Create `src/shared/entities/customers/lib/contact-capsule-keys.ts`:

```ts
/** The capsule's buttons in visual order. */
export function capsuleButtons(group: HTMLElement): HTMLButtonElement[] {
  return [...group.querySelectorAll<HTMLButtonElement>('button')]
}

/**
 * Where a key sends focus from the button at `index` of `count`: another button's index, `'leave'` to hand
 * focus back to whatever the capsule sits in, or null for a key the capsule leaves to the button (Enter,
 * Space and ↓ open its menu).
 */
export function capsuleKeyTarget(key: string, index: number, count: number): number | 'leave' | null {
  switch (key) {
    case 'ArrowRight': return Math.min(index + 1, count - 1)
    case 'ArrowLeft': return index === 0 ? 'leave' : index - 1
    case 'Home': return 0
    case 'End': return count - 1
    case 'ArrowUp': return 'leave'
    default: return null
  }
}
```

- [ ] **Step 6: Move and generalize `CustomerContactButtons`**

```bash
git mv src/shared/entities/customers/components/profile/customer-contact-buttons.tsx src/shared/entities/customers/components/customer-contact-buttons.tsx
```

Replace its contents:

```tsx
'use client'

import type { PointerEvent, ReactElement } from 'react'
import type { ContactMenuControl } from '@/shared/components/contact-actions/types'
import type { ContactActionSurface } from '@/shared/components/contact-actions/ui/contact-action-trigger-variants'

import { MailIcon, MapPinIcon, PhoneIcon } from 'lucide-react'
import { useRef, useState } from 'react'

import { AddressAction } from '@/shared/components/contact-actions/ui/address-action'
import { ContactActionTrigger } from '@/shared/components/contact-actions/ui/contact-action-trigger'
import { EmailAction } from '@/shared/components/contact-actions/ui/email-action'
import { PhoneAction } from '@/shared/components/contact-actions/ui/phone-action'
import { stopReactPropagationOnly } from '@/shared/components/ui/dialog'
import { capsuleButtons, capsuleKeyTarget } from '@/shared/entities/customers/lib/contact-capsule-keys'
import { formatPhone } from '@/shared/lib/phone'
import { cn } from '@/shared/lib/utils'

interface CustomerContact {
  phone: string | null
  email: string | null
  /** One line, ready for Maps. */
  address?: string | null
}

interface Props {
  contact: CustomerContact
  surface?: ContactActionSurface
  /** `discs`: round thumb targets (the phone hero). `capsule`: one slim toolbar of icon buttons, for dense rows. */
  variant?: 'discs' | 'capsule'
  /** Capsule only: the toolbar's accessible name, e.g. "Contact Dexter Smith". */
  label?: string
  /** Capsule only: hands focus back to whatever the capsule sits in (← on the first button, ↑, or closing a menu opened by pointer). */
  onLeave?: (group: HTMLElement) => void
  className?: string
}

type ContactKind = 'phone' | 'email' | 'address'
type Trigger = (rovingStop: boolean) => ReactElement

export function CustomerContactButtons({ contact, surface = 'card', variant = 'discs', label, onLeave, className }: Props) {
  const [stop, setStop] = useState(0)
  const [openKind, setOpenKind] = useState<ContactKind | null>(null)
  const lastInput = useRef<'touch' | 'pointer' | 'keyboard'>('keyboard')
  const groupRef = useRef<HTMLDivElement>(null)
  const { phone, email, address } = contact
  const capsule = variant === 'capsule'
  const shape = capsule ? 'icon' : 'round'

  // Capsule only: the menu opens on a tap's click, not on touch-down, so a scroll that starts on a button never opens one.
  const menuControl = (kind: ContactKind): ContactMenuControl => capsule
    ? {
        open: openKind === kind,
        onOpenChange: open => setOpenKind(open ? kind : null),
        onCloseAutoFocus: (event) => {
          // A pointer user goes back to typing; a keyboard user stays on the button, as Radix does.
          if (lastInput.current !== 'keyboard' && onLeave && groupRef.current) {
            event.preventDefault()
            onLeave(groupRef.current)
          }
        },
      }
    : {}
  const triggerProps = (kind: ContactKind, rovingStop: boolean) => capsule
    ? {
        // Every button stays out of the Tab order: the capsule is entered from its row (→ in the omni palette).
        'tabIndex': -1,
        'data-roving-stop': rovingStop ? '' : undefined,
        'onPointerDown': (event: PointerEvent<HTMLButtonElement>) => {
          lastInput.current = event.pointerType === 'touch' ? 'touch' : 'pointer'
          if (event.pointerType === 'touch') {
            event.preventDefault()
          }
        },
        'onClick': () => {
          if (lastInput.current === 'touch') {
            setOpenKind(kind)
          }
        },
      }
    : {}

  const triggers = [
    phone && ((rovingStop: boolean) => (
      <PhoneAction key="phone" phone={phone} {...menuControl('phone')}>
        <ContactActionTrigger icon={PhoneIcon} label={`Call or text ${formatPhone(phone)}`} shape={shape} surface={surface} {...triggerProps('phone', rovingStop)} />
      </PhoneAction>
    )),
    email && ((rovingStop: boolean) => (
      <EmailAction key="email" email={email} {...menuControl('email')}>
        <ContactActionTrigger icon={MailIcon} label={`Email ${email}`} shape={shape} surface={surface} {...triggerProps('email', rovingStop)} />
      </EmailAction>
    )),
    address && ((rovingStop: boolean) => (
      <AddressAction key="address" address={address} {...menuControl('address')}>
        <ContactActionTrigger icon={MapPinIcon} label={`Address: ${address}`} shape={shape} surface={surface} {...triggerProps('address', rovingStop)} />
      </AddressAction>
    )),
  ].filter((trigger): trigger is Trigger => !!trigger)

  if (triggers.length === 0) {
    return null
  }

  if (!capsule) {
    return <div className={cn('flex shrink-0 items-center gap-2', className)}>{triggers.map(trigger => trigger(false))}</div>
  }

  const active = Math.min(stop, triggers.length - 1)

  return (
    <div
      ref={groupRef}
      aria-label={label}
      className={cn('flex shrink-0 items-center rounded-lg border border-control-border bg-card p-px', className)}
      data-contact-actions=""
      data-slot="control-group"
      role="toolbar"
      // Contains the click so a clickable row behind the capsule doesn't fire, without stopping the native click Radix's touch tap-away needs.
      onClick={stopReactPropagationOnly}
      onFocus={(event) => {
        // React's focus target is typed as the div; a focused button is the element that contains it.
        const index = capsuleButtons(event.currentTarget).findIndex(button => button.contains(event.target))
        if (index >= 0) {
          setStop(index)
        }
      }}
      onKeyDown={(event) => {
        // Tab belongs to the dialog's focus trap. Every other key would reach a list behind the capsule
        // (cmdk moves or opens its highlighted row on arrows, Enter and Ctrl+N/P), even from an open menu,
        // which is portaled but still bubbles here through React.
        if (event.key === 'Tab') {
          return
        }
        event.stopPropagation()
        const group = event.currentTarget
        const buttons = capsuleButtons(group)
        const index = buttons.findIndex(button => button === event.target)
        if (index === -1) {
          return
        }
        // A key on a button (not inside its menu) marks a keyboard user, whose menu closes back onto its button.
        lastInput.current = 'keyboard'
        const target = capsuleKeyTarget(event.key, index, buttons.length)
        if (target === null) {
          return
        }
        event.preventDefault()
        if (target === 'leave') {
          onLeave?.(group)
          return
        }
        buttons[target]?.focus()
      }}
    >
      {triggers.map((trigger, index) => trigger(index === active))}
    </div>
  )
}
```

Why each capsule behaviour exists:
- `tabIndex={-1}` on every button: up to five capsules would otherwise each be a Tab stop on rows that aren't highlighted. The palette enters a capsule with → at its `data-roving-stop`.
- Touch-down is cancelled and the menu opens on the tap's click: Radix's trigger opens on `pointerdown`, so a right-thumb swipe that starts on a capsule would open a modal menu and kill the scroll.
- `onCloseAutoFocus` hands focus back after pointer use: Radix returns focus to the trigger after every close, so the next keystrokes would land on a button and the phone keyboard would drop.
- Every key but Tab stops at the capsule: cmdk's root moves or opens its highlighted row on arrows, Enter and Ctrl+N/J/P/K, and an open menu's keys bubble here through React. Tab belongs to the dialog's focus trap.

- [ ] **Step 7: Point the hero at the moved component, keeping its look**

In `customer-hero-header.tsx`, delete `import { CustomerContactButtons } from './customer-contact-buttons'`, add `import { CustomerContactButtons } from '@/shared/entities/customers/components/customer-contact-buttons'`, and change line 59 to:

```tsx
        {showDiscs && <CustomerContactButtons className="ml-auto" contact={{ phone: customer.phone, email: customer.email }} surface="image" />}
```

The hero passes no address and no capsule props, so it renders exactly the phone and email discs it does today.

- [ ] **Step 8: Type-check, lint, and check nothing else imported the old path**

Run: `pnpm lint:fix && pnpm tsc && pnpm lint && grep -rnE "(profile/|\./)customer-contact-buttons" src`
Expected: tsc and lint clean; grep prints nothing (it catches the relative `./customer-contact-buttons` form too).

- [ ] **Step 9: Prove the hero is unchanged**

Run: `node <scratchpad>/hero.mjs <scratchpad> after && diff <scratchpad>/hero-before.json <scratchpad>/hero-after.json && echo SAME`
Expected: `SAME`. Classes are compared as sets and Radix ids are blanked, so the only real difference (the wrapper's class order) drops out. Open the four PNGs and confirm by eye.

- [ ] **Step 10: Commit**

Run `pnpm theme:check`. Then, as its own Bash call:

```bash
git add src/shared/components/contact-actions/types.ts src/shared/entities/customers/lib/contact-capsule-keys.ts
```

Then one Bash call (the old path is listed so the commit records the rename):

```bash
git commit -m "feat(contact-actions): icon trigger shape and optional menu control; CustomerContactButtons moves up and gains a capsule variant with address and toolbar keys" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/components/contact-actions/types.ts src/shared/components/contact-actions/ui/phone-action.tsx src/shared/components/contact-actions/ui/email-action.tsx src/shared/components/contact-actions/ui/address-action.tsx src/shared/components/contact-actions/ui/contact-action-trigger-variants.ts src/shared/components/contact-actions/ui/contact-action-trigger.tsx src/shared/entities/customers/lib/contact-capsule-keys.ts src/shared/entities/customers/components/customer-contact-buttons.tsx src/shared/entities/customers/components/profile/customer-contact-buttons.tsx src/shared/entities/customers/components/profile/customer-hero-header.tsx
```

---

### Task 5: Omni types, copy, constants and pure libs

**Files:**
- Modify: `src/features/omni-search/types.ts`
- Modify: `src/features/omni-search/constants/copy.ts`
- Modify: `src/features/omni-search/constants/omni-search.ts`
- Create: `src/features/omni-search/lib/split-match.ts`
- Create: `src/features/omni-search/lib/group-records-by-customer.ts`
- Create: `src/features/omni-search/lib/list-records-by-kind.ts`
- Create: `src/features/omni-search/lib/count-phrase.ts`
- Create: `src/features/omni-search/lib/omni-row-label.ts`
- Create: `src/features/omni-search/lib/omni-status.ts`
- Create: `src/features/omni-search/lib/omni-hint-set.ts`
- Create: `src/features/omni-search/lib/omni-focus.ts`
- Modify: `src/features/omni-search/lib/first-omni-value.ts`
- Modify: `src/features/omni-search/ui/components/omni-entry-groups.tsx` (per-group caps)
- Modify: `src/features/omni-search/ui/components/omni-search-results.tsx` (two removed copy keys; Task 9 rewrites the file)
- Test: `scripts/tmp-omni-stacks.ts` (throwaway, never committed, deleted in Task 14)

**Interfaces (produced, used by Tasks 6–13):**

```ts
// types.ts
export type OmniData = AppRouterOutputs['searchRouter']['omni']
export type OmniCustomer = OmniData['customers'][number]
export type OmniMeeting = OmniData['meetings'][number]
export type OmniProposal = OmniData['proposals'][number]
export type OmniProject = OmniData['projects'][number]
export type OmniStackRecord = { kind: 'meeting', row: OmniMeeting } | { kind: 'proposal', row: OmniProposal } | { kind: 'project', row: OmniProject }
export interface OmniStack { customer: OmniCustomer, records: OmniStackRecord[] }
export interface OmniRecordLists { meetings: OmniMeeting[], proposals: OmniProposal[], projects: OmniProject[] }
export type OmniItemLayout = 'line' | 'nested' | 'compact'
export type OmniRecordLayout = Exclude<OmniItemLayout, 'compact'>
export type OmniView = 'stacks' | 'list' | 'pick'
export interface OmniQueryState { search: string, term: string | null, data: OmniData | undefined, pending: boolean, busy: boolean, failed: boolean, answeredTerm: string, retry: () => void }
export type OmniStatusKind = 'idle' | 'busy' | 'done' | 'none' | 'error'
export interface OmniStatus { kind: OmniStatusKind, text: string }
export type OmniHintSet = 'default' | 'customer' | 'contact'

// lib
splitMatch(text: string, term: string, mode?: MatchMode): MatchSegment[]   // MatchMode = 'text' | 'digits'; MatchSegment = { text, start, hit }
groupRecordsByCustomer(data: OmniData): { stacks: OmniStack[], more: OmniCustomer[] }
listRecordsByKind(data: OmniData): OmniRecordLists
countPhrase(count: number, nouns: readonly [string, string]): string
omniRowLabel(...parts: (string | null | undefined | false)[]): string
omniStatus(state: Pick<OmniQueryState, 'term' | 'data' | 'busy' | 'failed'>, view: OmniView): OmniStatus
omniHintSet(input: { highlighted: string, data: OmniData | undefined, pending: boolean, view: OmniView, inContact: boolean }): OmniHintSet
isInContactGroup(element: Element | null): boolean          // [data-contact-actions] or an open Radix menu
focusOmniInput(from: Element | null): void
focusHighlightedContact(input: HTMLInputElement): boolean   // skips disabled rows; finds the capsule via [data-omni-contact-row]
firstOmniValue(ranked: RankedOmniEntry[], data: OmniData | undefined, entriesFirst: boolean): string | undefined

// constants (omni-search.ts)
OMNI_DESKTOP_MIN_HEIGHT, OMNI_DESKTOP_QUERY, OMNI_ENTRY_CAPS, OMNI_STACK_CAPS, OMNI_STACK_KIND_ORDER, OMNI_LIST_KIND_CAP,
OMNI_SKELETON_ROWS, OMNI_RECORD_ICONS, OMNI_ROW_CLASSES, OMNI_CONTACT_ROW_CLASS, OMNI_ICON_TILE_CLASS, OMNI_KIND_LABEL_CLASS,
OMNI_STATUS_DOT_CLASSES, OMNI_PANEL_STYLE, OMNI_PANEL_CLASS, OMNI_LIST_CLASS
// copy (copy.ts): new keys nouns, contactLabel, status.pickIdle; status.done/none and the plural helper are gone
```

- [ ] **Step 1: Write the failing checks**

Create `scripts/tmp-omni-stacks.ts`:

```ts
import type { OmniData, RankedOmniEntry } from '@/features/omni-search/types'

import assert from 'node:assert/strict'

import { OMNI_DESKTOP_MIN_HEIGHT, OMNI_LIST_CLASS, OMNI_PANEL_CLASS, OMNI_STACK_CAPS } from '@/features/omni-search/constants/omni-search'
import { firstOmniValue } from '@/features/omni-search/lib/first-omni-value'
import { groupRecordsByCustomer } from '@/features/omni-search/lib/group-records-by-customer'
import { listRecordsByKind } from '@/features/omni-search/lib/list-records-by-kind'
import { omniHintSet } from '@/features/omni-search/lib/omni-hint-set'
import { omniStatus } from '@/features/omni-search/lib/omni-status'
import { splitMatch } from '@/features/omni-search/lib/split-match'
import { BREAKPOINTS } from '@/shared/constants/css-breakpoints'
import { OMNI_LIMITS } from '@/shared/domains/omni-search/schemas'

const hits = (text: string, term: string, mode?: 'text' | 'digits') => splitMatch(text, term, mode).filter(s => s.hit).map(s => s.text)

assert.deepEqual(splitMatch('Dexter Smith', 'smi'), [{ text: 'Dexter ', start: 0, hit: false }, { text: 'Smi', start: 7, hit: true }, { text: 'th', start: 10, hit: false }])
assert.deepEqual(hits('Dexter Smith', 'dextr'), [])
assert.deepEqual(hits('Joan Smithers', 'jo smi'), ['Jo', 'Smi'])
assert.deepEqual(hits('Bosmith Lane', 'smi'), [], 'only word starts highlight')
assert.deepEqual(hits('(818) 555-1234', '5551', 'digits'), ['555-1'])
assert.deepEqual(hits('(714) 555-1234', '+1 714 555 1234', 'digits'), ['714) 555-1234'], 'a country code is dropped, as the server does')
assert.deepEqual(hits('(818) 555-1234', '81', 'digits'), [], 'fewer than 3 digits never highlight')
assert.deepEqual(hits('1234 Elm St', '1234 elm'), ['1234', 'Elm'])
assert.deepEqual(hits('A+B Corp', 'a+b'), ['A+B'], 'regex characters are literal')
assert.deepEqual(hits('Dexter Smith', 'smi smith'), ['Smi', 'th'], 'overlaps never repeat text')
assert.deepEqual(splitMatch('', 'x'), [])
assert.equal(splitMatch('Dexter Smith', 'smi').map(s => s.text).join(''), 'Dexter Smith')

const target = { kind: 'profile' as const, customerId: 'x' }
const customer = (id: string, contact: { phone?: string, email?: string, address?: string } = {}) => ({ id, name: `Customer ${id}`, city: 'Van Nuys', address: contact.address ?? null, zip: '91406', email: contact.email ?? null, phone: contact.phone ?? null, score: 1, matchedOn: 'name' as const, target })
const meeting = (id: string, customerId: string) => ({ id, customerId, customerName: '', scheduledFor: '2026-10-13T17:00:00Z', meetingOutcome: 'not_set' as const, meetingType: 'Fresh' as const, target })
const proposal = (id: string, customerId: string) => ({ id, customerId, customerName: '', label: id, status: 'sent' as const, finalTcpCents: null, target: { kind: 'route' as const, href: '/x' } })
const project = (id: string, customerId: string) => ({ id, customerId, customerName: '', title: id, address: null, city: 'Van Nuys', target: { kind: 'route' as const, href: '/x' } })
function data(customers: string[]) {
  return ({
    customers: customers.map(id => customer(id, id === 'c1' ? { phone: '8185551234' } : {})),
    meetings: [meeting('m1', 'c1'), meeting('m2', 'c1'), meeting('m3', 'c1')],
    proposals: [proposal('p1', 'c1'), proposal('p2', 'c1'), proposal('p3', 'c2'), proposal('p4', 'c2'), proposal('p5', 'c2')],
    projects: [project('j1', 'c1'), project('j2', 'c3')],
    seeAllHref: '/dashboard/customers',
  }) as unknown as OmniData
}

const grouped = groupRecordsByCustomer(data(['c1', 'c2', 'c3', 'c4', 'c5']))
assert.deepEqual(grouped.stacks.map(s => s.records.map(r => r.row.id)), [['m1', 'm2', 'p1', 'p2', 'j1'], ['p3', 'p4'], ['j2']], 'one of each kind first, so c1 keeps its project')
assert.deepEqual(grouped.more.map(c => c.id), ['c4', 'c5'])
const thin = groupRecordsByCustomer(data(['c1', 'c2']))
assert.equal(thin.stacks.length, 2)
assert.deepEqual(thin.more, [])
assert.equal(OMNI_STACK_CAPS.length, OMNI_LIMITS.relatedCustomers)

const many = { ...data(['c1']), meetings: ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(id => meeting(id, 'c1')) } as unknown as OmniData
assert.deepEqual(listRecordsByKind(many).meetings.map(m => m.id), ['a', 'b', 'c', 'd', 'e'], 'the phone list keeps the first five of a kind')

const entry = { entry: { id: 'page:/dashboard', group: 'go-to' }, score: 1 } as unknown as RankedOmniEntry
assert.equal(firstOmniValue([entry], data(['c1']), false), 'customer:c1')
assert.equal(firstOmniValue([entry], data(['c1']), true), 'page:/dashboard')
assert.equal(firstOmniValue([entry], undefined, false), 'page:/dashboard')
assert.equal(firstOmniValue([entry], { ...data([]), meetings: [meeting('m1', 'c1')] } as unknown as OmniData, false), 'page:/dashboard', 'a record row never renders first without its customer')

assert.equal(omniStatus({ term: null, data: undefined, busy: false, failed: false }, 'stacks').kind, 'idle')
assert.equal(omniStatus({ term: null, data: undefined, busy: false, failed: false }, 'pick').text, 'Customers by name, phone or address')
assert.deepEqual(omniStatus({ term: 'smith', data: undefined, busy: true, failed: false }, 'stacks'), { kind: 'busy', text: 'Searching for “smith”…' })
assert.equal(omniStatus({ term: 'smith', data: undefined, busy: false, failed: true }, 'stacks').kind, 'error')
assert.deepEqual(omniStatus({ term: 'smith', data: data(['c1', 'c2']), busy: false, failed: false }, 'stacks'), { kind: 'done', text: '2 customers · 2 meetings · 4 proposals · 1 project' }, 'counts what the stacks show')
assert.equal(omniStatus({ term: 'smith', data: data(['c1', 'c2']), busy: false, failed: false }, 'list').text, '2 customers · 3 meetings · 5 proposals · 2 projects')
assert.equal(omniStatus({ term: 'smith', data: data(['c1', 'c2']), busy: false, failed: false }, 'pick').text, '2 customers')
assert.deepEqual(omniStatus({ term: 'smith', data: data([]), busy: false, failed: false }, 'stacks'), { kind: 'none', text: 'No customers match “smith”' })
assert.equal(omniStatus({ term: 'smith', data: { ...data(['c1']), meetings: [meeting('m1', 'c1')], proposals: [], projects: [] } as unknown as OmniData, busy: false, failed: false }, 'list').text, '1 customer · 1 meeting')

const settled = { highlighted: 'customer:c1', data: data(['c1', 'c2']), pending: false, view: 'stacks' as const, inContact: false }
assert.equal(omniHintSet(settled), 'customer')
assert.equal(omniHintSet({ ...settled, highlighted: 'customer:c2' }), 'default', 'no contact fields, no → hint')
assert.equal(omniHintSet({ ...settled, pending: true }), 'default', 'a stale row offers no →')
assert.equal(omniHintSet({ ...settled, view: 'pick' }), 'default')
assert.equal(omniHintSet({ ...settled, inContact: true }), 'contact')

// The panel's literal Tailwind variants must spell the same condition as OMNI_DESKTOP_QUERY.
const variant = `[@media(min-width:${BREAKPOINTS.sm}px)_and_(min-height:${OMNI_DESKTOP_MIN_HEIGHT}px)]:`
assert.ok(OMNI_PANEL_CLASS.includes(variant) && OMNI_LIST_CLASS.includes(variant), 'panel and list variants match the desktop query')
console.log('✓ omni stacks cases')
```

The `groupRecordsByCustomer` case is the one v1's fixture got wrong: a customer with meetings, proposals and a project keeps its project in a five-record stack. The last `firstOmniValue` case fails against v1's implementation, which would put a meeting row first.

- [ ] **Step 2: Run the checks and confirm they fail**

Run: `pnpm tsx scripts/tmp-omni-stacks.ts`
Expected: FAIL with a module-not-found error for `group-records-by-customer`.

- [ ] **Step 3: Types**

Add `import type { AppRouterOutputs } from '@/trpc/routers/app'` under the existing `OmniTarget` import in `src/features/omni-search/types.ts`, and append:

```ts
export type OmniData = AppRouterOutputs['searchRouter']['omni']
export type OmniCustomer = OmniData['customers'][number]
export type OmniMeeting = OmniData['meetings'][number]
export type OmniProposal = OmniData['proposals'][number]
export type OmniProject = OmniData['projects'][number]

export type OmniStackRecord
  = | { kind: 'meeting', row: OmniMeeting }
    | { kind: 'proposal', row: OmniProposal }
    | { kind: 'project', row: OmniProject }

/** A customer with the records listed under it on desktop. */
export interface OmniStack {
  customer: OmniCustomer
  records: OmniStackRecord[]
}

/** The phone list's records, one capped list per kind. */
export interface OmniRecordLists {
  meetings: OmniMeeting[]
  proposals: OmniProposal[]
  projects: OmniProject[]
}

/**
 * `line`: the phone list's two-line row. `nested`: inside a customer stack: the stack's head for a customer, an
 * indented tree row for a record. `compact`: a single line, for customers below the stacks.
 */
export type OmniItemLayout = 'line' | 'nested' | 'compact'
export type OmniRecordLayout = Exclude<OmniItemLayout, 'compact'>

/** What the results show: desktop stacks, the phone list, or customers only while picking one for a meeting. */
export type OmniView = 'stacks' | 'list' | 'pick'

/** One read of the search, shared by the input row, the results and the footer. */
export interface OmniQueryState {
  search: string
  /** The instant term; null below the minimum length. */
  term: string | null
  data: OmniData | undefined
  /** The rows shown describe an earlier term than the one typed. */
  pending: boolean
  busy: boolean
  failed: boolean
  /** The term the shown rows answer, for match highlighting. */
  answeredTerm: string
  retry: () => void
}

export type OmniStatusKind = 'idle' | 'busy' | 'done' | 'none' | 'error'

export interface OmniStatus {
  kind: OmniStatusKind
  text: string
}

export type OmniHintSet = 'default' | 'customer' | 'contact'
```

(If the antfu `style/indent-binary-ops` rule rewrites the union's layout, accept `pnpm lint:fix`'s formatting.)

- [ ] **Step 4: Copy**

Replace `src/features/omni-search/constants/copy.ts`:

```ts
export const OMNI_COPY = {
  title: 'Search',
  description: 'Find customers, their records, pages and actions',
  placeholder: 'Search customers, phone, address, pages…',
  pickCustomerPlaceholder: 'Which customer? Name, phone or address',
  scheduleMeetingChip: 'Schedule meeting',
  escKey: 'esc',
  pickPrompt: { title: 'Who is the meeting for?', body: 'Type a name, phone or address. Backspace goes back.' },
  recent: 'Recent',
  goTo: 'Go to',
  actions: 'Actions',
  customers: 'Customers',
  meetings: 'Meetings',
  proposals: 'Proposals',
  projects: 'Projects',
  moreCustomers: 'More customers',
  seeAllCustomers: 'See all matches in Customers',
  kinds: { meeting: 'Meeting', proposal: 'Proposal', project: 'Project' },
  /** One and many, for counts: "1 customer", "3 meetings". */
  nouns: {
    customer: ['customer', 'customers'],
    meeting: ['meeting', 'meetings'],
    proposal: ['proposal', 'proposals'],
    project: ['project', 'projects'],
  },
  contactLabel: (name: string) => `Contact ${name}`,
  unavailable: 'Search is unavailable. Pages and actions still work.',
  retry: 'Try again',
  noMatch: {
    title: (term: string) => `No customers match “${term}”`,
    body: 'Try a phone number, a street, or fewer letters.',
  },
  status: {
    idle: 'Customers, records, pages and actions',
    pickIdle: 'Customers by name, phone or address',
    busy: (term: string) => `Searching for “${term}”…`,
    error: 'Search is unavailable',
  },
  hints: {
    default: ['↑ ↓ move', '↵ open'],
    customer: ['↑ ↓ move', '↵ open', '→ contact'],
    contact: ['← → choose', '↵ open', 'esc back'],
  },
} as const
```

"No match" has one phrasing, `noMatch.title`, used by both the note and the footer. The footer's "done" text is built from `nouns` in `omni-status.ts`.

- [ ] **Step 5: Constants**

Replace `src/features/omni-search/constants/omni-search.ts`:

```ts
import type { CSSProperties } from 'react'
import type { OmniEntryGroup, OmniItemLayout, OmniStackRecord, OmniStatusKind } from '@/features/omni-search/types'

import { FileTextIcon, HandshakeIcon, ImageIcon, UsersRoundIcon } from 'lucide-react'

import { BREAKPOINTS } from '@/shared/constants/css-breakpoints'
import { OMNI_LIMITS } from '@/shared/domains/omni-search/schemas'

export const OMNI_DEBOUNCE_MS = 150
export const OMNI_STALE_MS = 30_000
/** Shorter than this (a phone on its side) leaves too little room above the keyboard for stacks, so the phone list shows. */
export const OMNI_DESKTOP_MIN_HEIGHT = 500
export const OMNI_DESKTOP_QUERY = `(min-width: ${BREAKPOINTS.sm}px) and (min-height: ${OMNI_DESKTOP_MIN_HEIGHT}px)`
export const OMNI_ENTRY_CAPS: Record<OmniEntryGroup, number> = { 'go-to': 5, 'actions': 4 }
/** Records under each of the top customers on desktop: one stack per related customer, the first as deep as the server's per-customer cap. */
export const OMNI_STACK_CAPS = [OMNI_LIMITS.related, 2, 2] as const satisfies { length: typeof OMNI_LIMITS.relatedCustomers }
/** A stack takes one record of each kind at a time, in this order, then shows them grouped in it. */
export const OMNI_STACK_KIND_ORDER = ['meeting', 'proposal', 'project'] as const satisfies readonly OmniStackRecord['kind'][]
/** Rows per kind in the phone list. */
export const OMNI_LIST_KIND_CAP = OMNI_LIMITS.related
export const OMNI_SKELETON_ROWS = [0, 1, 2] as const

// Same icons as the sidebar's records group, so a result reads as the page it belongs to.
export const OMNI_RECORD_ICONS = {
  customer: UsersRoundIcon,
  meeting: HandshakeIcon,
  proposal: FileTextIcon,
  project: ImageIcon,
} as const

// The dialog zeroes cmdk items' vertical padding, so each recipe sets its own height. 44px rows on a coarse pointer.
export const OMNI_ROW_CLASSES: Record<OmniItemLayout, string> = {
  line: 'min-h-14 gap-3 rounded-lg',
  nested: 'h-9 gap-2.5 rounded-md pointer-coarse:h-11',
  compact: 'h-10 gap-2.5 rounded-md pointer-coarse:h-11',
}
// A customer row and its capsule sit side by side, so the capsule's buttons are never inside the option; the
// wrapper paints the highlight across both.
export const OMNI_CONTACT_ROW_CLASS = 'flex items-center has-[[cmdk-item][data-selected=true]]:bg-row-hover'
export const OMNI_ICON_TILE_CLASS = 'grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground [&_svg]:size-4'
export const OMNI_KIND_LABEL_CLASS = 'w-16 shrink-0 text-xs font-medium text-muted-foreground'

export const OMNI_STATUS_DOT_CLASSES: Record<OmniStatusKind, string> = {
  idle: 'bg-status-idle-dot',
  busy: 'bg-primary motion-safe:animate-pulse',
  done: 'bg-status-success-dot',
  none: 'bg-status-idle-dot',
  error: 'bg-status-danger-dot',
}

// Inline, not backdrop-blur-*: Chrome's compositor drops the class's CSS-var chain on portal-rendered, transformed
// elements, and the dialog content is both (same reason as GLASS_SURFACE_STYLE).
export const OMNI_PANEL_STYLE = {
  backgroundColor: 'var(--palette-glass)',
  backgroundImage: 'var(--popover-glass-overlay)',
  backdropFilter: 'blur(24px) saturate(150%)',
  WebkitBackdropFilter: 'blur(24px) saturate(150%)',
  boxShadow: 'var(--popover-glass-shadow)',
} as const satisfies CSSProperties

// Top-anchored at every size, so the panel never jumps as results change height and stays above a keyboard;
// --omni-vvh (the visual viewport's height, set while open) bounds it there. Tailwind needs literal classes, so
// OMNI_DESKTOP_QUERY's condition is spelled out again in the [@media…] variants: change both together. The
// !important fallback beats the inline glass for viewers who ask for less transparency.
export const OMNI_PANEL_CLASS = [
  'flex flex-col gap-0 rounded-xl border-0 ease-(--ease-brand)',
  'data-[state=closed]:zoom-out-98! data-[state=open]:zoom-in-98! motion-reduce:data-[state=closed]:zoom-out-100! motion-reduce:data-[state=open]:zoom-in-100!',
  'top-[calc(env(safe-area-inset-top)_+_0.5rem)] translate-y-0 max-w-[calc(100%-1rem)] sm:max-w-180',
  'max-h-[min(calc(var(--omni-vvh,100dvh)_-_env(safe-area-inset-top)_-_1rem),30rem)]',
  '[@media(min-width:640px)_and_(min-height:500px)]:top-[12vh] [@media(min-width:640px)_and_(min-height:500px)]:max-h-[calc(var(--omni-vvh,100dvh)_-_12vh_-_1rem)]',
  '[@media(prefers-reduced-transparency:reduce)]:bg-popover! [@media(prefers-reduced-transparency:reduce)]:bg-none! [@media(prefers-reduced-transparency:reduce)]:[backdrop-filter:none]! [@media(prefers-reduced-transparency:reduce)]:[-webkit-backdrop-filter:none]!',
].join(' ')
/** The list flexes inside the bounded panel; desktop also caps it, as the stacks are judged at that height. */
export const OMNI_LIST_CLASS = 'max-h-none min-h-0 flex-auto scroll-py-2 py-1 [@media(min-width:640px)_and_(min-height:500px)]:max-h-[min(60vh,30rem)]'
```

`OMNI_STACK_CAPS` is tied to the server: if `OMNI_LIMITS.relatedCustomers` changes, the `satisfies` fails tsc, and the first stack's depth follows `OMNI_LIMITS.related`.

`OMNI_ENTRY_CAP` is gone. In `omni-entry-groups.tsx`, import `OMNI_ENTRY_CAPS` instead, give each group object a literal key, key the group on it, and cap by it:

```tsx
  const groups = [
    { key: 'go-to' as const, heading: OMNI_COPY.goTo, entries: ranked.filter(r => r.entry.group === 'go-to') },
    { key: 'actions' as const, heading: OMNI_COPY.actions, entries: ranked.filter(r => r.entry.group === 'actions') },
  ]
  return groups.map(group => group.entries.length > 0 && (
    <CommandGroup key={group.key} heading={group.heading}>
      {group.entries.slice(0, OMNI_ENTRY_CAPS[group.key]).map(({ entry }) => (
```

(`as const` matters: a plain string key cannot index `Record<OmniEntryGroup, number>`.)

- [ ] **Step 6: `split-match.ts`**

```ts
import { toPhoneSearchDigits } from '@/shared/lib/phone'

export type MatchMode = 'text' | 'digits'

export interface MatchSegment {
  text: string
  /** Offset in the source text; unique per segment, so it doubles as a React key. */
  start: number
  hit: boolean
}

const MIN_DIGITS = 3
const WORD_CHARACTER = /[\p{L}\p{N}]/u

// Matches only at a word start, the way the customer matcher accepts address words, so "smi" never lights up "Bosmith".
function wordStartIndex(haystack: string, needle: string): number {
  for (let from = 0; ;) {
    const at = haystack.indexOf(needle, from)
    if (at <= 0 || !WORD_CHARACTER.test(haystack[at - 1])) {
      return at
    }
    from = at + 1
  }
}

function textRanges(text: string, term: string): [number, number][] {
  const haystack = text.toLowerCase()
  return term.toLowerCase().split(/\s+/).filter(Boolean).flatMap((token): [number, number][] => {
    const at = wordStartIndex(haystack, token)
    return at === -1 ? [] : [[at, at + token.length]]
  })
}

// Phone numbers match on digits alone, read the way the server reads the term (a leading country code dropped),
// so "5551" lights up "555-1" across the separator and "+1 714…" lights up "(714)…".
function digitRanges(text: string, term: string): [number, number][] {
  const needle = toPhoneSearchDigits(term) ?? ''
  if (needle.length < MIN_DIGITS) {
    return []
  }
  const positions: number[] = []
  for (let i = 0; i < text.length; i++) {
    if (/\d/.test(text[i])) {
      positions.push(i)
    }
  }
  const at = positions.map(i => text[i]).join('').indexOf(needle)
  return at === -1 ? [] : [[positions[at], positions[at + needle.length - 1] + 1]]
}

export function splitMatch(text: string, term: string, mode: MatchMode = 'text'): MatchSegment[] {
  const ranges = (mode === 'digits' ? digitRanges(text, term) : textRanges(text, term)).sort((a, b) => a[0] - b[0])
  const segments: MatchSegment[] = []
  let cursor = 0
  for (const [rangeStart, end] of ranges) {
    const start = Math.max(rangeStart, cursor)
    if (end <= start) {
      continue
    }
    if (start > cursor) {
      segments.push({ text: text.slice(cursor, start), start: cursor, hit: false })
    }
    segments.push({ text: text.slice(start, end), start, hit: true })
    cursor = end
  }
  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), start: cursor, hit: false })
  }
  return segments
}
```

Accents are a known limitation: "jose" does not highlight "José", and the server's matcher has no `unaccent` either.

- [ ] **Step 7: `group-records-by-customer.ts` and `list-records-by-kind.ts`**

```ts
import type { OmniCustomer, OmniData, OmniStack, OmniStackRecord } from '@/features/omni-search/types'

import { OMNI_STACK_CAPS, OMNI_STACK_KIND_ORDER } from '@/features/omni-search/constants/omni-search'

type RecordsByKind = Record<OmniStackRecord['kind'], OmniStackRecord[]>

// One record of each kind at a time, so a short cap still shows as many kinds as it can; then grouped by kind,
// so a kind's rows sit together.
function takeAcrossKinds(byKind: RecordsByKind, cap: number): OmniStackRecord[] {
  const taken: Record<OmniStackRecord['kind'], number> = { meeting: 0, proposal: 0, project: 0 }
  let total = 0
  for (let round = 0; total < cap; round++) {
    const before = total
    for (const kind of OMNI_STACK_KIND_ORDER) {
      if (total < cap && round < byKind[kind].length) {
        taken[kind]++
        total++
      }
    }
    if (total === before) {
      break
    }
  }
  return OMNI_STACK_KIND_ORDER.flatMap(kind => byKind[kind].slice(0, taken[kind]))
}

/** The desktop grouping: the top customers each carry their own records, the rest are single lines. */
export function groupRecordsByCustomer(data: OmniData): { stacks: OmniStack[], more: OmniCustomer[] } {
  const stacks = data.customers.slice(0, OMNI_STACK_CAPS.length).map((customer, index): OmniStack => {
    const byKind: RecordsByKind = {
      meeting: data.meetings.filter(row => row.customerId === customer.id).map(row => ({ kind: 'meeting', row })),
      proposal: data.proposals.filter(row => row.customerId === customer.id).map(row => ({ kind: 'proposal', row })),
      project: data.projects.filter(row => row.customerId === customer.id).map(row => ({ kind: 'project', row })),
    }
    return { customer, records: takeAcrossKinds(byKind, OMNI_STACK_CAPS[index]) }
  })
  return { stacks, more: data.customers.slice(OMNI_STACK_CAPS.length) }
}
```

```ts
import type { OmniData, OmniRecordLists } from '@/features/omni-search/types'

import { OMNI_LIST_KIND_CAP } from '@/features/omni-search/constants/omni-search'

/** The phone list's records: each kind newest first, as the server orders them, capped. */
export function listRecordsByKind(data: OmniData): OmniRecordLists {
  return {
    meetings: data.meetings.slice(0, OMNI_LIST_KIND_CAP),
    proposals: data.proposals.slice(0, OMNI_LIST_KIND_CAP),
    projects: data.projects.slice(0, OMNI_LIST_KIND_CAP),
  }
}
```

- [ ] **Step 8: `count-phrase.ts` and `omni-row-label.ts`**

```ts
/** "1 customer", "3 customers". */
export function countPhrase(count: number, [one, many]: readonly [string, string]): string {
  return `${count} ${count === 1 ? one : many}`
}
```

```ts
/** A row's accessible name from its visible parts, so the option reads as one line and never picks up nested controls. */
export function omniRowLabel(...parts: (string | null | undefined | false)[]): string {
  return parts.filter(Boolean).join(', ')
}
```

- [ ] **Step 9: `omni-status.ts` and `omni-hint-set.ts`**

```ts
import type { OmniData, OmniQueryState, OmniStatus, OmniView } from '@/features/omni-search/types'

import { OMNI_COPY } from '@/features/omni-search/constants/copy'
import { countPhrase } from '@/features/omni-search/lib/count-phrase'
import { groupRecordsByCustomer } from '@/features/omni-search/lib/group-records-by-customer'
import { listRecordsByKind } from '@/features/omni-search/lib/list-records-by-kind'

// The records the view actually shows, so the footer never counts a row the agent can't see.
function shownRecords(data: OmniData, view: OmniView): { meetings: number, proposals: number, projects: number } {
  if (view === 'pick') {
    return { meetings: 0, proposals: 0, projects: 0 }
  }
  if (view === 'list') {
    const lists = listRecordsByKind(data)
    return { meetings: lists.meetings.length, proposals: lists.proposals.length, projects: lists.projects.length }
  }
  const records = groupRecordsByCustomer(data).stacks.flatMap(stack => stack.records)
  return {
    meetings: records.filter(record => record.kind === 'meeting').length,
    proposals: records.filter(record => record.kind === 'proposal').length,
    projects: records.filter(record => record.kind === 'project').length,
  }
}

export function omniStatus({ term, data, busy, failed }: Pick<OmniQueryState, 'term' | 'data' | 'busy' | 'failed'>, view: OmniView): OmniStatus {
  if (!term) {
    return { kind: 'idle', text: view === 'pick' ? OMNI_COPY.status.pickIdle : OMNI_COPY.status.idle }
  }
  // A retry after an error is in flight: say so rather than repeat the error.
  if (busy) {
    return { kind: 'busy', text: OMNI_COPY.status.busy(term) }
  }
  if (failed) {
    return { kind: 'error', text: OMNI_COPY.status.error }
  }
  if (!data) {
    return { kind: 'idle', text: OMNI_COPY.status.idle }
  }
  // Records only ever hang under a matched customer, so no customers means nothing matched.
  if (data.customers.length === 0) {
    return { kind: 'none', text: OMNI_COPY.noMatch.title(term) }
  }
  const shown = shownRecords(data, view)
  const parts = [
    countPhrase(data.customers.length, OMNI_COPY.nouns.customer),
    shown.meetings > 0 && countPhrase(shown.meetings, OMNI_COPY.nouns.meeting),
    shown.proposals > 0 && countPhrase(shown.proposals, OMNI_COPY.nouns.proposal),
    shown.projects > 0 && countPhrase(shown.projects, OMNI_COPY.nouns.project),
  ]
  return { kind: 'done', text: parts.filter(Boolean).join(' · ') }
}
```

```ts
import type { OmniData, OmniHintSet, OmniView } from '@/features/omni-search/types'

interface HintInput {
  /** cmdk's highlighted value. */
  highlighted: string
  data: OmniData | undefined
  pending: boolean
  view: OmniView
  /** Focus is in a contact capsule or its open menu. */
  inContact: boolean
}

/** Which key hints the footer shows: → is offered only where it works (a settled customer row with a capsule). */
export function omniHintSet({ highlighted, data, pending, view, inContact }: HintInput): OmniHintSet {
  if (inContact) {
    return 'contact'
  }
  if (view === 'pick' || pending) {
    return 'default'
  }
  const customer = data?.customers.find(row => `customer:${row.id}` === highlighted)
  return customer && (customer.phone || customer.email || customer.address) ? 'customer' : 'default'
}
```

- [ ] **Step 10: `omni-focus.ts`**

```ts
const ROOT = '[cmdk-root]'
const CONTACT_GROUP = '[data-contact-actions]'
// An open contact menu is portaled out of its capsule but is still part of the contact flow.
const CONTACT_FLOW = `${CONTACT_GROUP}, [data-radix-menu-content]`

export function isInContactGroup(element: Element | null): boolean {
  return !!element?.closest(CONTACT_FLOW)
}

/** Hands focus back to the palette's input from anywhere inside the palette. */
export function focusOmniInput(from: Element | null): void {
  from?.closest(ROOT)?.querySelector<HTMLInputElement>('[cmdk-input]')?.focus()
}

/** → with the caret at the end of the input: focus the highlighted customer's capsule at its roving stop. */
export function focusHighlightedContact(input: HTMLInputElement): boolean {
  const caretAtEnd = input.selectionStart === input.value.length && input.selectionEnd === input.value.length
  // A disabled row is a stale answer about to unmount; focus inside it would drop to the dialog container.
  const row = caretAtEnd ? input.closest(ROOT)?.querySelector('[cmdk-item][data-selected="true"]:not([data-disabled="true"])') : null
  const button = row?.closest('[data-omni-contact-row]')?.querySelector<HTMLButtonElement>(`${CONTACT_GROUP} button[data-roving-stop]`)
  button?.focus()
  return !!button
}
```

- [ ] **Step 11: `first-omni-value.ts`**

Replace it:

```ts
import type { OmniData, RankedOmniEntry } from '@/features/omni-search/types'

/** The cmdk `value` of the row that renders first: the top customer (a stack head on desktop), else the first entry. */
export function firstOmniValue(ranked: RankedOmniEntry[], data: OmniData | undefined, entriesFirst: boolean): string | undefined {
  const entry = (ranked.find(r => r.entry.group === 'go-to') ?? ranked.find(r => r.entry.group === 'actions'))?.entry.id
  // Every record row hangs under a customer, so the first record row in either layout is the first customer.
  const customer = data?.customers[0]
  const record = customer && `customer:${customer.id}`
  return entriesFirst ? (entry ?? record) : (record ?? entry)
}
```

- [ ] **Step 12: Keep the current results compiling**

The removed keys `scheduleMeetingHeading` and `noRecords` are consumed only in `omni-search-results.tsx`, which Task 9 rewrites. Until then, use `OMNI_COPY.scheduleMeetingChip` for the pick-mode heading and `OMNI_COPY.noMatch.title(term)` for the empty line.

- [ ] **Step 13: Run the checks and confirm they pass**

Run: `pnpm tsx scripts/tmp-omni-stacks.ts && pnpm lint:fix && pnpm tsc && pnpm lint`
Expected: `✓ omni stacks cases`, then tsc and lint clean.

- [ ] **Step 14: Commit**

`scripts/tmp-omni-stacks.ts` stays uncommitted. Run `pnpm theme:check`. Then, as its own Bash call:

```bash
git add src/features/omni-search/lib/split-match.ts src/features/omni-search/lib/group-records-by-customer.ts src/features/omni-search/lib/list-records-by-kind.ts src/features/omni-search/lib/count-phrase.ts src/features/omni-search/lib/omni-row-label.ts src/features/omni-search/lib/omni-status.ts src/features/omni-search/lib/omni-hint-set.ts src/features/omni-search/lib/omni-focus.ts
```

Then one Bash call:

```bash
git commit -m "feat(search): omni stack grouping, phone list caps, match splitting, footer status and hints, focus moves and copy" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/features/omni-search/types.ts src/features/omni-search/constants/copy.ts src/features/omni-search/constants/omni-search.ts src/features/omni-search/lib/split-match.ts src/features/omni-search/lib/group-records-by-customer.ts src/features/omni-search/lib/list-records-by-kind.ts src/features/omni-search/lib/count-phrase.ts src/features/omni-search/lib/omni-row-label.ts src/features/omni-search/lib/omni-status.ts src/features/omni-search/lib/omni-hint-set.ts src/features/omni-search/lib/omni-focus.ts src/features/omni-search/lib/first-omni-value.ts src/features/omni-search/ui/components/omni-entry-groups.tsx src/features/omni-search/ui/components/omni-search-results.tsx
```

---

### Task 6: Omni atoms: match text, skeleton, input row, status footer

**Files:**
- Create: `src/features/omni-search/ui/components/omni-match-text.tsx`
- Create: `src/features/omni-search/ui/components/omni-record-skeleton.tsx`
- Create: `src/features/omni-search/ui/components/omni-input-row.tsx`
- Create: `src/features/omni-search/ui/components/omni-status-footer.tsx`

**Interfaces:**
- Consumes Task 5's `splitMatch`, `omniStatus`, `omniHintSet`, copy and constants.
- Produces:
  - `OmniMatchText({ text: string, term: string, mode?: MatchMode, className?: string })`
  - `OmniRecordSkeleton({ layout: OmniRecordLayout })`
  - `OmniInputRow({ busy: boolean, chip?: string } & ComponentProps<typeof CommandPrimitive.Input>)`: keeps the input's `aria-activedescendant` on the selected row.
  - `OmniStatusFooter({ state: OmniQueryState, view: OmniView, inContact: boolean })`: reads the highlight itself through cmdk's `useCommandState`.
- Both the input row and the footer call `useCommandState`, so they must render inside the cmdk `Command` (Task 9's panel does).

- [ ] **Step 1: `omni-match-text.tsx`**

```tsx
import type { MatchMode } from '@/features/omni-search/lib/split-match'

import { splitMatch } from '@/features/omni-search/lib/split-match'

interface Props {
  text: string
  term: string
  mode?: MatchMode
  className?: string
}

// Weight plus underline, so a match never leans on colour alone.
export function OmniMatchText({ text, term, mode, className }: Props) {
  return (
    <span className={className}>
      {splitMatch(text, term, mode).map(segment => segment.hit
        ? <mark key={segment.start} className="bg-transparent font-bold text-foreground underline decoration-primary/60 decoration-2 underline-offset-3">{segment.text}</mark>
        : <span key={segment.start}>{segment.text}</span>)}
    </span>
  )
}
```

`font-bold`, not the spec's 800: the repo's `heavy-font-weight/no-heavy-font-weight` lint rule stops weights at 700.

- [ ] **Step 2: `omni-record-skeleton.tsx`**

```tsx
import type { OmniRecordLayout } from '@/features/omni-search/types'

import { OMNI_COPY } from '@/features/omni-search/constants/copy'
import { OMNI_SKELETON_ROWS } from '@/features/omni-search/constants/omni-search'
import { Skeleton } from '@/shared/components/ui/skeleton'

interface Props {
  layout: OmniRecordLayout
}

// Shown before a term's first answer: the footer announces the search, so this stays out of the accessibility tree.
// It mirrors the answer's shape, so nothing moves when rows arrive: stacks carry no heading, the list does.
export function OmniRecordSkeleton({ layout }: Props) {
  if (layout === 'nested') {
    return (
      <div aria-hidden className="px-2 pb-1">
        {OMNI_SKELETON_ROWS.map(row => (
          <div key={row} className="mx-2 mb-2 flex items-center gap-3 rounded-xl border border-border bg-band p-2">
            <Skeleton className="size-10 rounded-lg" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="h-3 w-3/5" />
            </div>
            <Skeleton className="h-7 w-22 rounded-lg" />
          </div>
        ))}
      </div>
    )
  }
  return (
    <div aria-hidden className="px-2 pb-1">
      <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">{OMNI_COPY.customers}</div>
      {OMNI_SKELETON_ROWS.map(row => (
        <div key={row} className="flex min-h-14 items-center gap-3 px-2">
          <Skeleton className="size-9 rounded-lg" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  )
}
```

`Skeleton` already pulses only under `motion-safe:`, so reduced motion gets static blocks.

- [ ] **Step 3: `omni-input-row.tsx`**

```tsx
'use client'

import type { ComponentProps } from 'react'

import { Command as CommandPrimitive, useCommandState } from 'cmdk'
import { SearchIcon } from 'lucide-react'
import { useLayoutEffect, useRef } from 'react'

import { OMNI_COPY } from '@/features/omni-search/constants/copy'
import { LoadingHairline } from '@/shared/components/loading-hairline'

type Props = ComponentProps<typeof CommandPrimitive.Input> & {
  busy: boolean
  /** Names the mode the palette is in, e.g. picking a customer for a meeting. */
  chip?: string
}

export function OmniInputRow({ busy, chip, ...props }: Props) {
  const input = useRef<HTMLInputElement>(null)
  // Subscribing re-renders this row on every highlight move, so the effect below runs for each one.
  useCommandState(state => state.value)
  // cmdk recomputes aria-activedescendant only on its own selection moves. When the dialog sets the value, or the
  // rows remount, it points at nothing, so a screen reader would announce no option; the selected row is the truth.
  useLayoutEffect(() => {
    const element = input.current
    const id = element?.closest('[cmdk-root]')?.querySelector('[cmdk-item][data-selected="true"]')?.id
    if (id) {
      element?.setAttribute('aria-activedescendant', id)
    }
    else {
      element?.removeAttribute('aria-activedescendant')
    }
  })

  return (
    <div className="relative flex h-14 shrink-0 items-center gap-2.5 border-b border-border px-4">
      {busy
        ? <span aria-hidden className="size-4 shrink-0 animate-spin rounded-full border-2 border-primary/25 border-t-primary [animation-duration:700ms] motion-reduce:[animation-duration:2s]" />
        : <SearchIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />}
      {chip && <span className="shrink-0 rounded-md bg-control-selected px-2 py-0.5 text-xs font-semibold text-foreground">{chip}</span>}
      {/* 16px on phones so iOS doesn't zoom the page on focus. */}
      <CommandPrimitive.Input className="h-full min-w-0 flex-1 bg-transparent text-base outline-hidden placeholder:text-muted-foreground sm:text-sm" {...props} ref={input} />
      <kbd className="shrink-0 rounded border border-border px-1.5 py-0.5 font-mono text-xs text-muted-foreground pointer-coarse:hidden">{OMNI_COPY.escKey}</kbd>
      <LoadingHairline isLoading={busy} />
    </div>
  )
}
```

- [ ] **Step 4: `omni-status-footer.tsx`**

```tsx
'use client'

import type { OmniQueryState, OmniView } from '@/features/omni-search/types'

import { useCommandState } from 'cmdk'

import { OMNI_COPY } from '@/features/omni-search/constants/copy'
import { OMNI_STATUS_DOT_CLASSES } from '@/features/omni-search/constants/omni-search'
import { omniHintSet } from '@/features/omni-search/lib/omni-hint-set'
import { omniStatus } from '@/features/omni-search/lib/omni-status'
import { cn } from '@/shared/lib/utils'

interface Props {
  state: OmniQueryState
  view: OmniView
  /** Focus is in a contact capsule or its open menu. */
  inContact: boolean
}

// Reads the highlight itself, so moving it re-renders the footer, not the results.
export function OmniStatusFooter({ state, view, inContact }: Props) {
  const highlighted = useCommandState(command => command.value)
  const status = omniStatus(state, view)
  const hints = omniHintSet({ highlighted, data: state.data, pending: state.pending, view, inContact })
  // Only settled states are announced: a busy line that changes with every keystroke would talk over the typing.
  const announcement = status.kind === 'done' || status.kind === 'none' || status.kind === 'error' ? status.text : ''
  return (
    <div className="flex h-10 shrink-0 items-center gap-2.5 border-t border-border px-4 text-xs text-muted-foreground">
      <span aria-hidden className={cn('size-1.5 shrink-0 rounded-full', OMNI_STATUS_DOT_CLASSES[status.kind])} />
      <p aria-hidden className="min-w-0 flex-1 truncate">{status.text}</p>
      <p aria-atomic aria-live="polite" className="sr-only">{announcement}</p>
      <p aria-hidden className="flex shrink-0 items-center gap-3 pointer-coarse:hidden">
        {OMNI_COPY.hints[hints].map(hint => <span key={hint}>{hint}</span>)}
      </p>
    </div>
  )
}
```

The visible line may say "Searching…"; only the `sr-only` region is live, and it holds settled text only.

- [ ] **Step 5: Type-check and lint**

Run: `pnpm lint:fix && pnpm tsc && pnpm lint`
Expected: clean. These atoms are not mounted yet; Task 9 mounts them.

- [ ] **Step 6: Commit**

Run `pnpm theme:check`. Then, as its own Bash call:

```bash
git add src/features/omni-search/ui/components/omni-match-text.tsx src/features/omni-search/ui/components/omni-record-skeleton.tsx src/features/omni-search/ui/components/omni-input-row.tsx src/features/omni-search/ui/components/omni-status-footer.tsx
```

Then one Bash call:

```bash
git commit -m "feat(search): omni input row with spinner, hairline and active-option sync; status footer with settled-only announcements; skeleton; match text" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/features/omni-search/ui/components/omni-match-text.tsx src/features/omni-search/ui/components/omni-record-skeleton.tsx src/features/omni-search/ui/components/omni-input-row.tsx src/features/omni-search/ui/components/omni-status-footer.tsx
```

---

### Task 7: Result rows per kind, with layouts

**Files:**
- Create: `src/features/omni-search/lib/customer-excerpt.ts`
- Create: `src/features/omni-search/lib/customer-contact.ts`
- Modify: `src/features/omni-search/ui/components/omni-customer-item.tsx`
- Modify: `src/features/omni-search/ui/components/omni-meeting-item.tsx`
- Modify: `src/features/omni-search/ui/components/omni-proposal-item.tsx`
- Modify: `src/features/omni-search/ui/components/omni-project-item.tsx`
- Modify: `src/features/omni-search/ui/components/omni-entry-groups.tsx`, `omni-recent-group.tsx` (40 px compact rows, explicit names)
- Modify: `src/features/omni-search/ui/components/omni-record-groups.tsx`, `omni-search-results.tsx` (pass the new required props, so tsc stays green until Tasks 8–9)

**Interfaces:**
- Consumes the badges (Task 3), `CustomerContactButtons` (Task 4), Task 5's types, constants, `focusOmniInput` and `omniRowLabel`, plus `OmniMatchText` (Task 6).
- Produces:
  - `customerExcerpt(customer: OmniCustomer): { text: string, mode: MatchMode } | null`
  - `customerContact(customer: OmniCustomer): { phone: string | null, email: string | null, address: string | null }` (Task 13 adds `state`)
  - `OmniCustomerItem({ customer: OmniCustomer, layout: OmniItemLayout, term: string, onSelect: (item: RecentOmniItem) => void, disabled?: boolean, withContact?: boolean /* default true */, onHighlight?: (value: string) => void })`
  - `OmniMeetingItem({ meeting: OmniMeeting, layout: OmniRecordLayout, onSelect, disabled? })`
  - `OmniProposalItem({ proposal: OmniProposal, layout: OmniRecordLayout, onSelect, disabled? })`
  - `OmniProjectItem({ project: OmniProject, layout: OmniRecordLayout, onSelect, disabled? })`
  - The cmdk `value`s are unchanged: `customer:<id>`, `meeting:<id>`, `proposal:<id>`, `project:<id>`.
  - DOM contract: a customer row with a capsule is `div[data-omni-contact-row]` holding the `[cmdk-item]` and, as its sibling, the capsule. Every `CommandItem` carries an explicit `aria-label`.

- [ ] **Step 1: The two customer helpers**

`lib/customer-excerpt.ts`:

```ts
import type { MatchMode } from '@/features/omni-search/lib/split-match'
import type { OmniCustomer } from '@/features/omni-search/types'

import { formatPhone } from '@/shared/lib/phone'

/** What the customer matched on; a name match shows where they live instead (the street, else the zip). */
export function customerExcerpt(customer: OmniCustomer): { text: string, mode: MatchMode } | null {
  switch (customer.matchedOn) {
    case 'phone': return customer.phone ? { text: formatPhone(customer.phone), mode: 'digits' } : null
    case 'email': return customer.email ? { text: customer.email, mode: 'text' } : null
    case 'address':
    case 'name': {
      const text = customer.address ?? customer.zip
      return text ? { text, mode: 'text' } : null
    }
  }
}
```

`lib/customer-contact.ts`:

```ts
import type { OmniCustomer } from '@/features/omni-search/types'

import { formatCustomerAddress } from '@/shared/lib/formatters'

/** The capsule's contact fields. A city alone is not a useful Maps target, so the address needs a street. */
export function customerContact(customer: OmniCustomer): { phone: string | null, email: string | null, address: string | null } {
  const address = customer.address
    ? formatCustomerAddress({ address: customer.address, city: customer.city, zip: customer.zip }).singleLine
    : null
  return { phone: customer.phone, email: customer.email, address }
}
```

- [ ] **Step 2: `omni-customer-item.tsx`**

```tsx
'use client'

import type { OmniCustomer, OmniItemLayout, RecentOmniItem } from '@/features/omni-search/types'

import { OMNI_COPY } from '@/features/omni-search/constants/copy'
import { OMNI_CONTACT_ROW_CLASS, OMNI_ICON_TILE_CLASS, OMNI_RECORD_ICONS, OMNI_ROW_CLASSES } from '@/features/omni-search/constants/omni-search'
import { customerContact } from '@/features/omni-search/lib/customer-contact'
import { customerExcerpt } from '@/features/omni-search/lib/customer-excerpt'
import { focusOmniInput } from '@/features/omni-search/lib/omni-focus'
import { omniRowLabel } from '@/features/omni-search/lib/omni-row-label'
import { OmniMatchText } from '@/features/omni-search/ui/components/omni-match-text'
import { CommandItem } from '@/shared/components/ui/command'
import { CustomerContactButtons } from '@/shared/entities/customers/components/customer-contact-buttons'
import { getInitials } from '@/shared/entities/users/lib/get-initials'
import { cn } from '@/shared/lib/utils'

interface Props {
  customer: OmniCustomer
  layout: OmniItemLayout
  term: string
  onSelect: (item: RecentOmniItem) => void
  disabled?: boolean
  /** Off when picking a customer: the row is a choice, not a contact card. */
  withContact?: boolean
  /** Keeps the highlight on this row while the pointer is on its capsule, which sits outside the option. */
  onHighlight?: (value: string) => void
}

export function OmniCustomerItem({ customer, layout, term, onSelect, disabled, withContact = true, onHighlight }: Props) {
  const Icon = OMNI_RECORD_ICONS.customer
  const excerpt = customerExcerpt(customer)
  const contact = customerContact(customer)
  const hasCapsule = withContact && !!(contact.phone || contact.email || contact.address)
  const value = `customer:${customer.id}`
  const select = () => onSelect({ key: value, kind: 'customer', label: customer.name, sublabel: customer.city, target: customer.target })
  const excerptText = excerpt && <OmniMatchText text={excerpt.text} term={term} mode={excerpt.mode} />
  const itemProps = {
    'aria-label': omniRowLabel(customer.name, customer.city, excerpt?.text),
    disabled,
    value,
    'onSelect': select,
  }
  // Beside a capsule the row shares its wrapper, which paints the highlight across both.
  const besideCapsule = hasCapsule && 'min-w-0 flex-1 data-[selected=true]:bg-transparent'

  let item
  if (layout === 'nested') {
    item = (
      <CommandItem {...itemProps} className={cn(OMNI_ROW_CLASSES.line, besideCapsule)}>
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted font-sans text-sm font-semibold text-foreground">
          {getInitials(customer.name)}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <OmniMatchText className="truncate font-sans text-base font-semibold text-foreground" text={customer.name} term={term} />
          <span className="truncate text-xs text-muted-foreground">
            {customer.city}
            {excerptText && (
              <>
                {' · '}
                {excerptText}
              </>
            )}
          </span>
        </span>
      </CommandItem>
    )
  }
  else if (layout === 'compact') {
    item = (
      <CommandItem {...itemProps} className={cn(OMNI_ROW_CLASSES.compact, besideCapsule)}>
        <Icon aria-hidden className="text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate">
          <OmniMatchText className="font-medium text-foreground" text={customer.name} term={term} />
          {/* The excerpt tells apart two customers with the same name in the same city. */}
          <span className="text-muted-foreground">
            {` · ${customer.city}`}
            {excerptText && (
              <>
                {' · '}
                {excerptText}
              </>
            )}
          </span>
        </span>
      </CommandItem>
    )
  }
  else {
    item = (
      <CommandItem {...itemProps} className={cn(OMNI_ROW_CLASSES.line, besideCapsule)}>
        <span aria-hidden className={OMNI_ICON_TILE_CLASS}><Icon /></span>
        <span className="flex min-w-0 flex-1 flex-col">
          <OmniMatchText className="truncate font-medium text-foreground" text={customer.name} term={term} />
          {/* Excerpt first: a phone's narrow line would otherwise truncate away what explains the match. */}
          <span className="truncate text-xs text-muted-foreground">
            {excerptText && (
              <>
                {excerptText}
                {' · '}
              </>
            )}
            {customer.city}
          </span>
        </span>
      </CommandItem>
    )
  }

  if (!hasCapsule) {
    return item
  }
  // The capsule is the option's sibling, not its child: inside role="option" its buttons would be presentational
  // and read into every row's name.
  return (
    <div data-omni-contact-row="" className={cn(OMNI_CONTACT_ROW_CLASS, layout === 'compact' ? 'rounded-md' : 'rounded-lg')}>
      {item}
      <div
        className={cn('shrink-0 pr-2', disabled && 'pointer-events-none opacity-50')}
        onPointerMove={disabled ? undefined : () => onHighlight?.(value)}
      >
        <CustomerContactButtons contact={contact} label={OMNI_COPY.contactLabel(customer.name)} variant="capsule" onLeave={focusOmniInput} />
      </div>
    </div>
  )
}
```

The sub-line order differs by layout on purpose: a stack head reads `city · excerpt` (spec §3); the phone and pick `line` puts the excerpt first, because at 390 px the city would truncate it away; a compact "More customers" line adds the excerpt, so two customers with the same name and city can be told apart.

- [ ] **Step 3: `omni-meeting-item.tsx`**

```tsx
'use client'

import type { OmniMeeting, OmniRecordLayout, RecentOmniItem } from '@/features/omni-search/types'

import { OMNI_COPY } from '@/features/omni-search/constants/copy'
import { OMNI_ICON_TILE_CLASS, OMNI_KIND_LABEL_CLASS, OMNI_RECORD_ICONS, OMNI_ROW_CLASSES } from '@/features/omni-search/constants/omni-search'
import { omniRowLabel } from '@/features/omni-search/lib/omni-row-label'
import { CommandItem } from '@/shared/components/ui/command'
import { MeetingOutcomeBadge } from '@/shared/entities/meetings/components/meeting-outcome-badge'
import { MEETING_OUTCOME_LABELS } from '@/shared/entities/meetings/constants/status-colors'
import { formatMeetingShortStamp } from '@/shared/lib/formatters'

interface Props {
  meeting: OmniMeeting
  layout: OmniRecordLayout
  onSelect: (item: RecentOmniItem) => void
  disabled?: boolean
}

export function OmniMeetingItem({ meeting, layout, onSelect, disabled }: Props) {
  const Icon = OMNI_RECORD_ICONS.meeting
  const when = formatMeetingShortStamp(meeting.scheduledFor)
  const value = `meeting:${meeting.id}`
  const select = () => onSelect({ key: value, kind: 'meeting', label: meeting.customerName, sublabel: when, target: meeting.target })
  const detail = `${when} · ${meeting.meetingType}`
  const label = omniRowLabel(OMNI_COPY.kinds.meeting, meeting.customerName, detail, MEETING_OUTCOME_LABELS[meeting.meetingOutcome])
  const badge = <MeetingOutcomeBadge outcome={meeting.meetingOutcome} />

  if (layout === 'nested') {
    return (
      <CommandItem aria-label={label} disabled={disabled} value={value} onSelect={select} className={OMNI_ROW_CLASSES.nested}>
        <span className={OMNI_KIND_LABEL_CLASS}>{OMNI_COPY.kinds.meeting}</span>
        <span className="min-w-0 flex-1 truncate text-foreground">{detail}</span>
        {badge}
      </CommandItem>
    )
  }

  return (
    <CommandItem aria-label={label} disabled={disabled} value={value} onSelect={select} className={OMNI_ROW_CLASSES.line}>
      <span aria-hidden className={OMNI_ICON_TILE_CLASS}><Icon /></span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium text-foreground">{meeting.customerName}</span>
        <span className="truncate text-xs text-muted-foreground">{detail}</span>
      </span>
      {badge}
    </CommandItem>
  )
}
```

- [ ] **Step 4: `omni-proposal-item.tsx`**

```tsx
'use client'

import type { OmniProposal, OmniRecordLayout, RecentOmniItem } from '@/features/omni-search/types'

import { OMNI_COPY } from '@/features/omni-search/constants/copy'
import { OMNI_ICON_TILE_CLASS, OMNI_KIND_LABEL_CLASS, OMNI_RECORD_ICONS, OMNI_ROW_CLASSES } from '@/features/omni-search/constants/omni-search'
import { omniRowLabel } from '@/features/omni-search/lib/omni-row-label'
import { CommandItem } from '@/shared/components/ui/command'
import { formatAsDollars } from '@/shared/lib/formatters'
import { ProposalStatusBadge } from '@/shared/modules/proposals/core/components/proposal-status-badge'

interface Props {
  proposal: OmniProposal
  layout: OmniRecordLayout
  onSelect: (item: RecentOmniItem) => void
  disabled?: boolean
}

export function OmniProposalItem({ proposal, layout, onSelect, disabled }: Props) {
  const Icon = OMNI_RECORD_ICONS.proposal
  const value = `proposal:${proposal.id}`
  const select = () => onSelect({ key: value, kind: 'proposal', label: proposal.label, sublabel: proposal.customerName, target: proposal.target })
  const amount = proposal.finalTcpCents === null ? null : formatAsDollars(proposal.finalTcpCents / 100)
  const label = omniRowLabel(OMNI_COPY.kinds.proposal, proposal.label, proposal.customerName, amount, proposal.status)
  const money = amount && <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{amount}</span>
  const badge = <ProposalStatusBadge status={proposal.status} />

  if (layout === 'nested') {
    return (
      <CommandItem aria-label={label} disabled={disabled} value={value} onSelect={select} className={OMNI_ROW_CLASSES.nested}>
        <span className={OMNI_KIND_LABEL_CLASS}>{OMNI_COPY.kinds.proposal}</span>
        <span className="min-w-0 flex-1 truncate text-foreground">{proposal.label}</span>
        {money}
        {badge}
      </CommandItem>
    )
  }

  return (
    <CommandItem aria-label={label} disabled={disabled} value={value} onSelect={select} className={OMNI_ROW_CLASSES.line}>
      <span aria-hidden className={OMNI_ICON_TILE_CLASS}><Icon /></span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium text-foreground">{proposal.label}</span>
        <span className="truncate text-xs text-muted-foreground">{proposal.customerName}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        {money}
        {badge}
      </span>
    </CommandItem>
  )
}
```

- [ ] **Step 5: `omni-project-item.tsx`**

The project badge needs `pipelineStage`, which arrives with D1 (Task 13). Until then the row carries no badge.

```tsx
'use client'

import type { OmniProject, OmniRecordLayout, RecentOmniItem } from '@/features/omni-search/types'

import { OMNI_COPY } from '@/features/omni-search/constants/copy'
import { OMNI_ICON_TILE_CLASS, OMNI_KIND_LABEL_CLASS, OMNI_RECORD_ICONS, OMNI_ROW_CLASSES } from '@/features/omni-search/constants/omni-search'
import { omniRowLabel } from '@/features/omni-search/lib/omni-row-label'
import { CommandItem } from '@/shared/components/ui/command'

interface Props {
  project: OmniProject
  layout: OmniRecordLayout
  onSelect: (item: RecentOmniItem) => void
  disabled?: boolean
}

export function OmniProjectItem({ project, layout, onSelect, disabled }: Props) {
  const Icon = OMNI_RECORD_ICONS.project
  const value = `project:${project.id}`
  const select = () => onSelect({ key: value, kind: 'project', label: project.title, sublabel: project.customerName, target: project.target })
  const place = project.address ?? project.city
  const label = omniRowLabel(OMNI_COPY.kinds.project, project.title, project.customerName, place)

  if (layout === 'nested') {
    return (
      <CommandItem aria-label={label} disabled={disabled} value={value} onSelect={select} className={OMNI_ROW_CLASSES.nested}>
        <span className={OMNI_KIND_LABEL_CLASS}>{OMNI_COPY.kinds.project}</span>
        <span className="min-w-0 flex-1 truncate text-foreground">{project.title}</span>
      </CommandItem>
    )
  }

  return (
    <CommandItem aria-label={label} disabled={disabled} value={value} onSelect={select} className={OMNI_ROW_CLASSES.line}>
      <span aria-hidden className={OMNI_ICON_TILE_CLASS}><Icon /></span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium text-foreground">{project.title}</span>
        <span className="truncate text-xs text-muted-foreground">{`${project.customerName} · ${place}`}</span>
      </span>
    </CommandItem>
  )
}
```

- [ ] **Step 6: Compact 40 px entry and recent rows, with explicit names**

In `omni-entry-groups.tsx`, import `OMNI_ROW_CLASSES` beside `OMNI_ENTRY_CAPS` and `omniRowLabel` from `@/features/omni-search/lib/omni-row-label`, and give the `CommandItem`:

```tsx
        <CommandItem key={entry.id} aria-label={omniRowLabel(entry.label, entry.parent)} value={entry.id} onSelect={() => onSelect(entry)} className={OMNI_ROW_CLASSES.compact}>
```

In `omni-recent-group.tsx`, import the same two, and give the `CommandItem`:

```tsx
          <CommandItem key={item.key} aria-label={omniRowLabel(item.label, item.sublabel)} value={`recent:${item.key}`} onSelect={() => onSelect(item)} className={OMNI_ROW_CLASSES.compact}>
```

- [ ] **Step 7: Keep the current composers compiling**

In `omni-record-groups.tsx`:
- pass `layout="line"` to all four item kinds;
- add `term={term}` to `OmniCustomerItem`;
- add `term: string` to its `Props` and destructure it.

In `omni-search-results.tsx`:
- pass `term={term ?? ''}` to `<OmniRecordGroups>`;
- in pick mode, pass `layout="line" term={term ?? ''} withContact={false}` to `OmniCustomerItem`.

Tasks 8 and 9 replace both files.

- [ ] **Step 8: Type-check and lint**

Run: `pnpm lint:fix && pnpm tsc && pnpm lint`
Expected: clean.

- [ ] **Step 9: Commit**

Run `pnpm theme:check`. Then, as its own Bash call:

```bash
git add src/features/omni-search/lib/customer-excerpt.ts src/features/omni-search/lib/customer-contact.ts
```

Then one Bash call:

```bash
git commit -m "feat(search): omni rows take line, nested and compact layouts with entity badges, explicit names and the contact capsule beside the option" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/features/omni-search/lib/customer-excerpt.ts src/features/omni-search/lib/customer-contact.ts src/features/omni-search/ui/components/omni-customer-item.tsx src/features/omni-search/ui/components/omni-meeting-item.tsx src/features/omni-search/ui/components/omni-proposal-item.tsx src/features/omni-search/ui/components/omni-project-item.tsx src/features/omni-search/ui/components/omni-entry-groups.tsx src/features/omni-search/ui/components/omni-recent-group.tsx src/features/omni-search/ui/components/omni-record-groups.tsx src/features/omni-search/ui/components/omni-search-results.tsx
```

---

### Task 8: Composers: desktop stacks and the phone list

**Files:**
- Modify: `src/features/omni-search/types.ts` (append `OmniRecordsProps`)
- Create: `src/features/omni-search/ui/components/omni-see-all-item.tsx`
- Create: `src/features/omni-search/ui/components/omni-customer-stack.tsx`
- Create: `src/features/omni-search/ui/components/omni-record-list.tsx`
- Modify (rewrite): `src/features/omni-search/ui/components/omni-record-groups.tsx`
- Modify: `src/features/omni-search/ui/components/omni-search-results.tsx` (pass `onHighlight`; Task 9 rewrites the file)

**Interfaces:**
- Consumes `groupRecordsByCustomer` and `listRecordsByKind` (Task 5) and the item components (Task 7).
- Produces two memoized composers that share one props type (Task 9 picks one by view):
  ```ts
  export interface OmniRecordsProps {
    data: OmniData
    term: string
    onSelectRecord: (item: RecentOmniItem) => void
    onSeeAll: (href: string) => void
    onHighlight: (value: string) => void
    stale: boolean
  }
  OmniRecordGroups(props: OmniRecordsProps)   // desktop stacks, memo
  OmniRecordList(props: OmniRecordsProps)     // phone list, memo
  ```
  They skip a render only when every prop keeps its identity, so Task 9 passes stable callbacks.
- `OmniCustomerStack({ stack, term, onSelect, onHighlight, stale })`, memo. Each stack is a `[cmdk-group].bg-band` whose group is named by the customer (an `sr-only` heading).
- `OmniSeeAllItem({ href, onSeeAll, disabled? })`.

- [ ] **Step 1: Append the shared props type**

Append to `src/features/omni-search/types.ts`:

```ts
/** What both result composers take; the panel mounts one of them by layout. */
export interface OmniRecordsProps {
  data: OmniData
  term: string
  onSelectRecord: (item: RecentOmniItem) => void
  onSeeAll: (href: string) => void
  /** Moves the highlight; a customer row calls it while the pointer is on its capsule. */
  onHighlight: (value: string) => void
  /** Records of an earlier term: shown dimmed and skipped by the keyboard until the current term answers. */
  stale: boolean
}
```

- [ ] **Step 2: `omni-see-all-item.tsx`**

```tsx
'use client'

import { ArrowRightIcon } from 'lucide-react'

import { OMNI_COPY } from '@/features/omni-search/constants/copy'
import { OMNI_ROW_CLASSES } from '@/features/omni-search/constants/omni-search'
import { CommandItem } from '@/shared/components/ui/command'

interface Props {
  href: string
  onSeeAll: (href: string) => void
  disabled?: boolean
}

export function OmniSeeAllItem({ href, onSeeAll, disabled }: Props) {
  return (
    <CommandItem aria-label={OMNI_COPY.seeAllCustomers} value="customers:see-all" disabled={disabled} onSelect={() => onSeeAll(href)} className={OMNI_ROW_CLASSES.compact}>
      <ArrowRightIcon aria-hidden className="text-muted-foreground" />
      <span className="text-muted-foreground">{OMNI_COPY.seeAllCustomers}</span>
    </CommandItem>
  )
}
```

- [ ] **Step 3: `omni-customer-stack.tsx`**

```tsx
'use client'

import type { OmniStack, RecentOmniItem } from '@/features/omni-search/types'

import { memo } from 'react'

import { OmniCustomerItem } from '@/features/omni-search/ui/components/omni-customer-item'
import { OmniMeetingItem } from '@/features/omni-search/ui/components/omni-meeting-item'
import { OmniProjectItem } from '@/features/omni-search/ui/components/omni-project-item'
import { OmniProposalItem } from '@/features/omni-search/ui/components/omni-proposal-item'
import { CommandGroup } from '@/shared/components/ui/command'

interface Props {
  stack: OmniStack
  term: string
  onSelect: (item: RecentOmniItem) => void
  onHighlight: (value: string) => void
  stale: boolean
}

function OmniCustomerStackImpl({ stack, term, onSelect, onHighlight, stale }: Props) {
  return (
    // The customer's name labels the group for screen readers; the head row already shows it, so it stays hidden.
    <CommandGroup heading={stack.customer.name} className="mx-2 mb-2 rounded-xl border border-border bg-band p-1 [&_[cmdk-group-heading]]:sr-only">
      <OmniCustomerItem customer={stack.customer} layout="nested" term={term} onSelect={onSelect} onHighlight={onHighlight} disabled={stale} />
      {stack.records.length > 0 && (
        // The tree rule hangs from under the initials tile, so each record reads as the customer's own.
        <div className="ml-7 border-l border-border pl-2">
          {stack.records.map(record => record.kind === 'meeting'
            ? <OmniMeetingItem key={`meeting:${record.row.id}`} meeting={record.row} layout="nested" onSelect={onSelect} disabled={stale} />
            : record.kind === 'proposal'
              ? <OmniProposalItem key={`proposal:${record.row.id}`} proposal={record.row} layout="nested" onSelect={onSelect} disabled={stale} />
              : <OmniProjectItem key={`project:${record.row.id}`} project={record.row} layout="nested" onSelect={onSelect} disabled={stale} />)}
        </div>
      )}
    </CommandGroup>
  )
}

export const OmniCustomerStack = memo(OmniCustomerStackImpl)
```

(A ternary, not a `switch`, inside the `map`: `array-callback-return` rejects a switch with no final return.)

- [ ] **Step 4: Rewrite `omni-record-groups.tsx` as the desktop composer**

```tsx
'use client'

import type { OmniRecordsProps } from '@/features/omni-search/types'

import { memo } from 'react'

import { OMNI_COPY } from '@/features/omni-search/constants/copy'
import { groupRecordsByCustomer } from '@/features/omni-search/lib/group-records-by-customer'
import { OmniCustomerItem } from '@/features/omni-search/ui/components/omni-customer-item'
import { OmniCustomerStack } from '@/features/omni-search/ui/components/omni-customer-stack'
import { OmniSeeAllItem } from '@/features/omni-search/ui/components/omni-see-all-item'
import { CommandGroup } from '@/shared/components/ui/command'
import { OMNI_LIMITS } from '@/shared/domains/omni-search/schemas'

// Memoized with stable callbacks, so a keystroke re-renders the input and entries, not the stacks.
function OmniRecordGroupsImpl({ data, term, onSelectRecord, onSeeAll, onHighlight, stale }: OmniRecordsProps) {
  const { stacks, more } = groupRecordsByCustomer(data)
  return (
    <>
      {stacks.map(stack => <OmniCustomerStack key={stack.customer.id} stack={stack} term={term} onSelect={onSelectRecord} onHighlight={onHighlight} stale={stale} />)}
      {more.length > 0 && (
        <CommandGroup heading={OMNI_COPY.moreCustomers}>
          {more.map(customer => <OmniCustomerItem key={customer.id} customer={customer} layout="compact" term={term} onSelect={onSelectRecord} onHighlight={onHighlight} disabled={stale} />)}
          {data.customers.length >= OMNI_LIMITS.customers && <OmniSeeAllItem href={data.seeAllHref} onSeeAll={onSeeAll} disabled={stale} />}
        </CommandGroup>
      )}
    </>
  )
}

export const OmniRecordGroups = memo(OmniRecordGroupsImpl)
```

- [ ] **Step 5: `omni-record-list.tsx` (phone)**

```tsx
'use client'

import type { OmniRecordsProps } from '@/features/omni-search/types'

import { memo } from 'react'

import { OMNI_COPY } from '@/features/omni-search/constants/copy'
import { listRecordsByKind } from '@/features/omni-search/lib/list-records-by-kind'
import { OmniCustomerItem } from '@/features/omni-search/ui/components/omni-customer-item'
import { OmniMeetingItem } from '@/features/omni-search/ui/components/omni-meeting-item'
import { OmniProjectItem } from '@/features/omni-search/ui/components/omni-project-item'
import { OmniProposalItem } from '@/features/omni-search/ui/components/omni-proposal-item'
import { OmniSeeAllItem } from '@/features/omni-search/ui/components/omni-see-all-item'
import { CommandGroup } from '@/shared/components/ui/command'
import { OMNI_LIMITS } from '@/shared/domains/omni-search/schemas'

// Memoized with stable callbacks, so a keystroke re-renders the input and entries, not the list.
function OmniRecordListImpl({ data, term, onSelectRecord, onSeeAll, onHighlight, stale }: OmniRecordsProps) {
  const { meetings, proposals, projects } = listRecordsByKind(data)
  return (
    <>
      {data.customers.length > 0 && (
        <CommandGroup heading={OMNI_COPY.customers}>
          {data.customers.map(customer => <OmniCustomerItem key={customer.id} customer={customer} layout="line" term={term} onSelect={onSelectRecord} onHighlight={onHighlight} disabled={stale} />)}
          {data.customers.length >= OMNI_LIMITS.customers && <OmniSeeAllItem href={data.seeAllHref} onSeeAll={onSeeAll} disabled={stale} />}
        </CommandGroup>
      )}
      {meetings.length > 0 && (
        <CommandGroup heading={OMNI_COPY.meetings}>
          {meetings.map(meeting => <OmniMeetingItem key={meeting.id} meeting={meeting} layout="line" onSelect={onSelectRecord} disabled={stale} />)}
        </CommandGroup>
      )}
      {proposals.length > 0 && (
        <CommandGroup heading={OMNI_COPY.proposals}>
          {proposals.map(proposal => <OmniProposalItem key={proposal.id} proposal={proposal} layout="line" onSelect={onSelectRecord} disabled={stale} />)}
        </CommandGroup>
      )}
      {projects.length > 0 && (
        <CommandGroup heading={OMNI_COPY.projects}>
          {projects.map(project => <OmniProjectItem key={project.id} project={project} layout="line" onSelect={onSelectRecord} disabled={stale} />)}
        </CommandGroup>
      )}
    </>
  )
}

export const OmniRecordList = memo(OmniRecordListImpl)
```

- [ ] **Step 6: Keep the current results compiling**

`onHighlight` is now required. In `omni-search-results.tsx`, add `onHighlight={onHighlight}` to `<OmniRecordGroups …>` (the component already takes `onHighlight` as a prop).

- [ ] **Step 7: Type-check and lint**

Run: `pnpm lint:fix && pnpm tsc && pnpm lint && pnpm tsx scripts/tmp-omni-stacks.ts`
Expected: clean, plus `✓ omni stacks cases`.

- [ ] **Step 8: Commit**

Run `pnpm theme:check`. Then, as its own Bash call:

```bash
git add src/features/omni-search/ui/components/omni-see-all-item.tsx src/features/omni-search/ui/components/omni-customer-stack.tsx src/features/omni-search/ui/components/omni-record-list.tsx
```

Then one Bash call:

```bash
git commit -m "feat(search): memoized customer stacks composer for desktop and a flat grouped list for phone" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/features/omni-search/types.ts src/features/omni-search/ui/components/omni-see-all-item.tsx src/features/omni-search/ui/components/omni-customer-stack.tsx src/features/omni-search/ui/components/omni-record-list.tsx src/features/omni-search/ui/components/omni-record-groups.tsx src/features/omni-search/ui/components/omni-search-results.tsx
```

---

### Task 9: Shell and wiring: dialog, panel, results

**Files:**
- Create: `src/shared/hooks/use-visual-viewport-height.ts`
- Modify (rewrite): `src/features/omni-search/ui/components/omni-search-results.tsx`
- Modify (rewrite): `src/features/omni-search/ui/components/omni-search-panel.tsx`
- Modify (rewrite): `src/features/omni-search/ui/components/omni-search-dialog.tsx`

**Interfaces:**
- Consumes everything from Tasks 1–8.
- Produces `useVisualViewportHeight(enabled: boolean): number | null`.
- `OmniSearchPanel({ onHighlight, onDone, onPickCustomer })`, memo. It no longer takes `highlighted`: the footer and input row read it through `useCommandState`. It owns `useMediaQuery(OMNI_DESKTOP_QUERY)` and the `OmniView`, and tracks `answeredTerm` (the term whose own data is on screen, not the debounced term).
- `OmniSearchResults({ state: OmniQueryState, view: OmniView, onHighlight, onDone, onEnterMode, onPickCustomer })`.
- The dialog passes stable `onHighlight` (`setHighlighted`), `onDone` and `onPickCustomer` (`useCallback`), sets `--omni-vvh` on the content while open, and keeps its hooks, effects and `CreateMeetingModal` exactly as they are.

- [ ] **Step 1: `use-visual-viewport-height.ts`**

No hook or util in the repo reads `visualViewport` today (`grep -rn visualViewport src` is empty), so add the smallest one:

```ts
'use client'

import { useCallback, useSyncExternalStore } from 'react'

// iOS keeps `dvh` at the full screen while the keyboard is up; the visual viewport is the part left visible above
// it. Subscribes only while `enabled`, so a surface that is usually closed adds no listener until it opens.
export function useVisualViewportHeight(enabled: boolean): number | null {
  const subscribe = useCallback((onChange: () => void) => {
    const viewport = enabled ? window.visualViewport : null
    viewport?.addEventListener('resize', onChange)
    return () => viewport?.removeEventListener('resize', onChange)
  }, [enabled])

  return useSyncExternalStore(
    subscribe,
    () => (enabled && window.visualViewport ? Math.round(window.visualViewport.height) : null),
    () => null,
  )
}
```

- [ ] **Step 2: Rewrite `omni-search-results.tsx`**

```tsx
'use client'

import type { OmniEntry, OmniMode, OmniPickedCustomer, OmniQueryState, OmniView, RecentOmniItem } from '@/features/omni-search/types'

import { RotateCwIcon } from 'lucide-react'
import { Fragment, useEffect, useMemo, useState } from 'react'

import { OMNI_COPY } from '@/features/omni-search/constants/copy'
import { OMNI_ROW_CLASSES } from '@/features/omni-search/constants/omni-search'
import { useOmniActions } from '@/features/omni-search/hooks/use-omni-actions'
import { useOpenOmniTarget } from '@/features/omni-search/hooks/use-open-omni-target'
import { buildOmniRegistry } from '@/features/omni-search/lib/build-omni-registry'
import { firstOmniValue } from '@/features/omni-search/lib/first-omni-value'
import { rankOmniEntries } from '@/features/omni-search/lib/rank-omni-entries'
import { pushRecentOmniItem, readRecentOmniItems } from '@/features/omni-search/lib/recent-omni-items'
import { OmniCustomerItem } from '@/features/omni-search/ui/components/omni-customer-item'
import { OmniEntryGroups } from '@/features/omni-search/ui/components/omni-entry-groups'
import { OmniRecentGroup } from '@/features/omni-search/ui/components/omni-recent-group'
import { OmniRecordGroups } from '@/features/omni-search/ui/components/omni-record-groups'
import { OmniRecordList } from '@/features/omni-search/ui/components/omni-record-list'
import { OmniRecordSkeleton } from '@/features/omni-search/ui/components/omni-record-skeleton'
import { CommandGroup, CommandItem } from '@/shared/components/ui/command'
import { useSession } from '@/shared/domains/auth/client'
import { useAbility } from '@/shared/domains/permissions/client'
import { useStableCallbacks } from '@/shared/hooks/use-stable-callbacks'

interface Props {
  state: OmniQueryState
  view: OmniView
  /** Moves the cmdk highlight; the dialog owns the value because cmdk never re-selects when rows flip from disabled to enabled. */
  onHighlight: (value: string) => void
  onDone: () => void
  onEnterMode: (mode: OmniMode) => void
  onPickCustomer: (customer: OmniPickedCustomer) => void
}

export function OmniSearchResults({ state, view, onHighlight, onDone, onEnterMode, onPickCustomer }: Props) {
  const ability = useAbility()
  const registry = useMemo(() => buildOmniRegistry(ability), [ability])
  const userId = useSession().data?.user.id
  const recent = useMemo(() => (userId ? readRecentOmniItems(userId) : []), [userId])
  const openTarget = useOpenOmniTarget()
  const runAction = useOmniActions()
  const { search, term, data, pending, busy, failed, answeredTerm } = state
  // Stable identities, so the memoized record composers skip the renders a keystroke causes.
  const { selectRecord, seeAll } = useStableCallbacks({
    selectRecord: (item: RecentOmniItem) => {
      if (userId) {
        pushRecentOmniItem(userId, item)
      }
      onDone()
      openTarget(item.target)
    },
    seeAll: (href: string) => {
      onDone()
      openTarget({ kind: 'route', href })
    },
  })

  const isEmpty = !!data && data.customers.length + data.meetings.length + data.proposals.length + data.projects.length === 0
  const ranked = rankOmniEntries(registry, search)
  const liveEntriesFirst = (ranked[0]?.score ?? 0) > (pending ? 0 : Math.min(data?.customers[0]?.score ?? 0, 1))
  const [entriesFirst, setEntriesFirst] = useState(liveEntriesFirst)
  // While stale rows are on screen they keep the order they were placed in: flipping it mid-typing would move every row.
  if (!(pending && data) && entriesFirst !== liveEntriesFirst) {
    setEntriesFirst(liveEntriesFirst)
  }
  const first = view === 'pick'
    ? (data?.customers[0] && `customer:${data.customers[0].id}`)
    : firstOmniValue(ranked, data, entriesFirst)
  // Keyed on the settled term (and the mounted view) only, so refetches and arrow keys don't pull the highlight back to the top.
  const settledTerm = pending || (term && !data && !failed) ? null : term
  useEffect(() => {
    if (settledTerm && first) {
      onHighlight(first)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `first` and `onHighlight` are read at the moment the term settles
  }, [settledTerm, view])

  const note = (title: string, body: string) => (
    <div className="px-4 py-6 text-center">
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="mt-1 text-xs text-muted-foreground">{body}</p>
    </div>
  )
  const failedRows = failed && (
    <CommandGroup>
      <p className="px-2 py-2 text-sm text-muted-foreground">{OMNI_COPY.unavailable}</p>
      <CommandItem aria-label={OMNI_COPY.retry} value="search:retry" onSelect={state.retry} className={OMNI_ROW_CLASSES.compact}>
        <RotateCwIcon aria-hidden className="text-muted-foreground" />
        <span className="text-foreground">{OMNI_COPY.retry}</span>
      </CommandItem>
    </CommandGroup>
  )
  const noMatch = isEmpty && !busy && term && note(OMNI_COPY.noMatch.title(term), OMNI_COPY.noMatch.body)
  const skeleton = busy && !data && !failed && <OmniRecordSkeleton layout={view === 'stacks' ? 'nested' : 'line'} />

  if (view === 'pick') {
    return (
      <>
        {!term && note(OMNI_COPY.pickPrompt.title, OMNI_COPY.pickPrompt.body)}
        {failedRows}
        {noMatch}
        {skeleton}
        {data && data.customers.length > 0 && (
          <CommandGroup heading={OMNI_COPY.customers}>
            {data.customers.map(customer => (
              <OmniCustomerItem
                key={customer.id}
                customer={customer}
                layout="line"
                term={answeredTerm}
                withContact={false}
                disabled={pending}
                onSelect={() => onPickCustomer({ id: customer.id, name: customer.name })}
              />
            ))}
          </CommandGroup>
        )}
      </>
    )
  }

  function selectEntry(entry: OmniEntry) {
    if ('href' in entry) {
      onDone()
      openTarget({ kind: 'route', href: entry.href })
      return
    }
    if (entry.action === 'schedule-meeting') {
      onEnterMode('schedule-meeting')
      return
    }
    onDone()
    runAction(entry.action)
  }

  const Records = view === 'stacks' ? OmniRecordGroups : OmniRecordList
  // No match sits in the records' place, so it never stands above Go to rows that do match.
  const records = data
    ? (isEmpty ? noMatch : <Records data={data} term={answeredTerm} onSelectRecord={selectRecord} onSeeAll={seeAll} onHighlight={onHighlight} stale={pending} />)
    : skeleton
  // Keyed, so a change of order moves the two blocks instead of remounting every row in them.
  const recordsBlock = <Fragment key="records">{records}</Fragment>
  const entriesBlock = <Fragment key="entries"><OmniEntryGroups ranked={ranked} onSelect={selectEntry} /></Fragment>

  return (
    <>
      {!search.trim() && <OmniRecentGroup items={recent} onSelect={selectRecord} />}
      {failedRows}
      {entriesFirst ? [entriesBlock, recordsBlock] : [recordsBlock, entriesBlock]}
    </>
  )
}
```

Three behaviours here fix defects measured in v1:
- The records and entries blocks are keyed fragments, so when their order flips React moves them; v1's unkeyed swap remounted every row (3 of 6 one-letter transitions in the probe).
- While stale rows are on screen, the order they were placed in holds; the order is recomputed only once the term settles or when nothing but the skeleton shows.
- `selectRecord` and `seeAll` come from `useStableCallbacks`, so the memoized composers skip the renders a keystroke causes.

The no-match note sits in the records' slot, so it renders below any Go to rows that match (when `entriesFirst`) instead of above them.

- [ ] **Step 3: Rewrite `omni-search-panel.tsx`**

```tsx
'use client'

import type { OmniMode, OmniPickedCustomer, OmniQueryState, OmniView } from '@/features/omni-search/types'

import { memo, useState } from 'react'

import { OMNI_COPY } from '@/features/omni-search/constants/copy'
import { OMNI_DESKTOP_QUERY, OMNI_LIST_CLASS } from '@/features/omni-search/constants/omni-search'
import { useOmniSearchQuery } from '@/features/omni-search/hooks/use-omni-search-query'
import { focusHighlightedContact, isInContactGroup } from '@/features/omni-search/lib/omni-focus'
import { OmniInputRow } from '@/features/omni-search/ui/components/omni-input-row'
import { OmniSearchResults } from '@/features/omni-search/ui/components/omni-search-results'
import { OmniStatusFooter } from '@/features/omni-search/ui/components/omni-status-footer'
import { CommandList } from '@/shared/components/ui/command'
import { OMNI_TERM_MAX, toOmniTerm } from '@/shared/domains/omni-search/schemas'
import { useMediaQuery } from '@/shared/hooks/use-media-query'

interface Props {
  onHighlight: (value: string) => void
  onDone: () => void
  onPickCustomer: (customer: OmniPickedCustomer) => void
}

// Lives inside the dialog content, which unmounts on close, so every open starts with an empty term at the root.
// Memoized with stable props, so a highlight move re-renders the dialog without re-rendering the panel.
function OmniSearchPanelImpl({ onHighlight, onDone, onPickCustomer }: Props) {
  const [search, setSearch] = useState('')
  const [mode, setMode] = useState<OmniMode>('root')
  const [inContact, setInContact] = useState(false)
  const [answeredTerm, setAnsweredTerm] = useState('')
  // One tree per layout, so cmdk never registers hidden duplicate rows.
  const isDesktop = useMediaQuery(OMNI_DESKTOP_QUERY)
  const query = useOmniSearchQuery(search)

  // The instant term, not the debounced one, decides visibility, so clearing the input hides stale records at once.
  const term = toOmniTerm(search)
  const data = term ? query.data : undefined
  // The query follows the debounced term, so until it catches up (or while it serves the previous term's placeholder) its rows describe an earlier term.
  const pending = !!term && (term !== query.term || query.isPlaceholderData)
  // Highlights follow the term the shown rows answer: placeholder rows still answer the one before.
  if (query.term && query.data && !query.isPlaceholderData && query.term !== answeredTerm) {
    setAnsweredTerm(query.term)
  }
  const view: OmniView = mode === 'schedule-meeting' ? 'pick' : isDesktop ? 'stacks' : 'list'
  const state: OmniQueryState = {
    search,
    term,
    data,
    pending,
    busy: !!term && (pending || query.isFetching),
    failed: !!term && query.isError && !data,
    answeredTerm,
    retry: () => void query.refetch(),
  }

  return (
    <div className="contents" onFocus={event => setInContact(isInContactGroup(event.target as Element))}>
      <OmniInputRow
        busy={state.busy}
        chip={mode === 'schedule-meeting' ? OMNI_COPY.scheduleMeetingChip : undefined}
        value={search}
        onValueChange={setSearch}
        maxLength={OMNI_TERM_MAX}
        placeholder={mode === 'schedule-meeting' ? OMNI_COPY.pickCustomerPlaceholder : OMNI_COPY.placeholder}
        onKeyDown={(event) => {
          if (mode !== 'root' && event.key === 'Backspace' && search === '') {
            event.preventDefault()
            setMode('root')
            return
          }
          if (event.key === 'ArrowRight' && mode === 'root' && focusHighlightedContact(event.currentTarget)) {
            event.preventDefault()
          }
        }}
      />
      <CommandList className={OMNI_LIST_CLASS}>
        <OmniSearchResults
          state={state}
          view={view}
          onHighlight={onHighlight}
          onDone={onDone}
          onEnterMode={(next) => {
            setMode(next)
            setSearch('')
          }}
          onPickCustomer={onPickCustomer}
        />
      </CommandList>
      <OmniStatusFooter state={state} view={view} inContact={inContact} />
    </div>
  )
}

export const OmniSearchPanel = memo(OmniSearchPanelImpl)
```

- [ ] **Step 4: Rewrite `omni-search-dialog.tsx`**

Only the imports, the three new hooks below `scheduleFor`, and the `<CommandDialog>` element change; the store selectors, the `wasOpen` reset, both effects and `CreateMeetingModal` stay exactly as they are:

```tsx
'use client'

import type { CSSProperties } from 'react'
import type { OmniPickedCustomer } from '@/features/omni-search/types'

import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'

import { useDashboardOverlays } from '@/features/agent-dashboard/hooks/use-dashboard-overlays'
import { OMNI_COPY } from '@/features/omni-search/constants/copy'
import { OMNI_PANEL_CLASS, OMNI_PANEL_STYLE } from '@/features/omni-search/constants/omni-search'
import { focusOmniInput, isInContactGroup } from '@/features/omni-search/lib/omni-focus'
import { OmniSearchPanel } from '@/features/omni-search/ui/components/omni-search-panel'
import { CommandDialog } from '@/shared/components/ui/command'
import { CreateMeetingModal } from '@/shared/entities/meetings/components/create-meeting-modal'
import { useVisualViewportHeight } from '@/shared/hooks/use-visual-viewport-height'

export function OmniSearchDialog() {
  const open = useDashboardOverlays(state => state.searchOpen)
  const setSearchOpen = useDashboardOverlays(state => state.setSearchOpen)
  const toggleSearch = useDashboardOverlays(state => state.toggleSearch)
  const pathname = usePathname()
  const [highlighted, setHighlighted] = useState('')
  const [wasOpen, setWasOpen] = useState(open)
  const [scheduleFor, setScheduleFor] = useState<OmniPickedCustomer | null>(null)
  // Listens only while open, so the closed palette costs the page nothing.
  const viewportHeight = useVisualViewportHeight(open)
  // Stable, so the memoized panel skips the dialog's re-render on every highlight move.
  const closeSearch = useCallback(() => setSearchOpen(false), [setSearchOpen])
  const pickCustomer = useCallback((customer: OmniPickedCustomer) => {
    setSearchOpen(false)
    setScheduleFor(customer)
  }, [setSearchOpen])

  // A stale value would stop cmdk auto-highlighting on the next open, so it is cleared the render the dialog closes.
  if (wasOpen !== open) {
    setWasOpen(open)
    if (!open) {
      setHighlighted('')
    }
  }

  useEffect(() => {
    function onKeydown(event: KeyboardEvent) {
      if (event.key === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        toggleSearch()
      }
    }
    // Capture phase: with focus in the cmdk input, Ctrl+K never bubbles up to document, so ⌘K could open the dialog but not close it.
    document.addEventListener('keydown', onKeydown, true)
    return () => document.removeEventListener('keydown', onKeydown, true)
  }, [toggleSearch])

  // The store outlives navigation, so Back with the dialog open would otherwise carry it to the next page.
  useEffect(() => {
    useDashboardOverlays.getState().setSearchOpen(false)
  }, [pathname])

  return (
    <>
      <CommandDialog
        open={open}
        onOpenChange={setSearchOpen}
        title={OMNI_COPY.title}
        description={OMNI_COPY.description}
        showCloseButton={false}
        className={OMNI_PANEL_CLASS}
        contentProps={{
          style: viewportHeight === null ? OMNI_PANEL_STYLE : { ...OMNI_PANEL_STYLE, '--omni-vvh': `${viewportHeight}px` } as CSSProperties,
          overlayClassName: 'bg-palette-scrim',
          // Radix moves focus to the container when a focused row unmounts (a stale answer replaced, a layout swap);
          // cmdk's keys live on the input, so focus goes back there.
          onFocus: (event) => {
            if (event.target === event.currentTarget) {
              event.currentTarget.querySelector<HTMLInputElement>('[cmdk-input]')?.focus()
            }
          },
          onEscapeKeyDown: (event) => {
            // The first Esc inside a contact group goes back to the input; the next one closes.
            if (isInContactGroup(document.activeElement)) {
              event.preventDefault()
              focusOmniInput(document.activeElement)
            }
          },
        }}
        commandProps={{
          className: 'min-h-0 bg-transparent [&_[cmdk-item]]:py-0 [&_[cmdk-item]>svg]:size-4',
          shouldFilter: false,
          loop: true,
          value: highlighted,
          onValueChange: setHighlighted,
        }}
      >
        <OmniSearchPanel onHighlight={setHighlighted} onDone={closeSearch} onPickCustomer={pickCustomer} />
      </CommandDialog>
      {scheduleFor && (
        <CreateMeetingModal
          isOpen
          onClose={() => setScheduleFor(null)}
          customerId={scheduleFor.id}
          customerName={scheduleFor.name}
        />
      )}
    </>
  )
}
```

- [ ] **Step 5: Type-check and lint**

Run: `pnpm lint:fix && pnpm tsc && pnpm lint && pnpm tsx scripts/tmp-omni-stacks.ts`
Expected: all clean, plus `✓ omni stacks cases`.

- [ ] **Step 6: First render check (smoke, not the full matrix)**

Ask the owner to restart the dev server with a clean `.next`; see Global Constraints. Then reuse Task 4's `hero.mjs` login sequence in a small script. Open the palette with `page.keyboard.press('Control+k')` at 1440×900 (the dock's Search button is `md:hidden`, so it does not exist there), and with the dock's `nav[aria-label=Main] button[aria-label=Search]` at 390×844. Type "smith" and screenshot.

Confirm that:
- desktop shows stacks and the panel's top sits near 12 vh; phone shows the flat list with the panel 8 px below the top;
- the footer reads "N customers · …" with entity nouns;
- → on the top customer focuses `[data-contact-actions] button[data-roving-stop]` when that customer has contact data;
- for a customer without any contact data, → leaves focus in the input.

Fix anything broken before Task 10.

- [ ] **Step 7: Commit**

Run `pnpm theme:check`. Then, as its own Bash call:

```bash
git add src/shared/hooks/use-visual-viewport-height.ts
```

Then one Bash call:

```bash
git commit -m "feat(search): top-anchored glass palette shell with typing state, status footer, layout-picked memoized results and contact keyboard path" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/hooks/use-visual-viewport-height.ts src/features/omni-search/ui/components/omni-search-dialog.tsx src/features/omni-search/ui/components/omni-search-panel.tsx src/features/omni-search/ui/components/omni-search-results.tsx
```

---

### Task 10: Verification matrix, profiling gate and one bounded polish pass

**Files:**
- Test: `<scratchpad>/omni-verify.mjs` and `<scratchpad>/omni-profile.mjs` (session scratchpad, never committed)
- Modify: only omni-search files (and the Task 4 capsule files), and only for defects this pass finds

**Interfaces:** none new.

- [ ] **Step 1: Write the verification script**

`<scratchpad>/omni-verify.mjs` reuses the login from Task 4's `hero.mjs`. It opens the palette with `Control+k` on viewports 640 px and wider, and with the dock's Search button on the phone. It removes `nextjs-portal` before screenshots. Every check writes its PNGs to `<scratchpad>/verify/` and pushes `{ check, ok, detail }` into a results array; a check whose dev data lacks the case it needs (for example no customer without contact fields) pushes `{ ok: true, skipped: '<why>' }` instead of failing. The script prints the array and exits non-zero if any `ok` is false.

The search query retries a failed request twice with backoff (`src/trpc/query-client.ts`), and the debounce plus the query take up to about 1 s on dev, so every "wait for results" below polls up to 6 s for `[cmdk-item][data-value^="customer:"][aria-disabled="false"]` rather than sleeping a fixed time.

For each viewport in `[[1440, 900, 'desk'], [390, 844, 'phone']]` × each scheme in `['light', 'dark']` (the phone context uses `hasTouch: true, isMobile: true`):

1. **Empty state and shell.** Open and screenshot `1-empty`. Measure:
   - the panel (`[data-slot=dialog-content]`) width: 720 on desk, 374 on phone (390 − 16);
   - the panel top: 108 ± 2 on desk (12 vh of 900); 8 ± 1 on phone;
   - the list (`[cmdk-list]`) height: at most `min(0.6 × 900, 480)` on desk;
   - `document.documentElement.scrollWidth <= innerWidth`;
   - the content's computed `backdrop-filter` contains `blur(24px)`; the overlay's (`[data-slot=dialog-overlay]`) is `none`;
   - the content's `--omni-vvh` custom property equals `${innerHeight}px`.
2. **Typing state.** Type `smi` with a 20 ms delay and screenshot within 80 ms as `2-typing`. Assert a spinning ring (`[cmdk-root] .animate-spin`), a footer line starting "Searching for", `[data-slot=skeleton]` when there was no prior data, and an empty `[aria-live=polite]` region. On desk the skeleton has no "Customers" heading; on phone it has one.
3. **Keyboard overlap (phone only).** In a separate 390×464 context, which stands in for the visual viewport left above a 380 px iOS keyboard (in Chromium `visualViewport.height` equals `innerHeight`), open, type `smith` and wait. Assert `--omni-vvh` is `464px`, and the panel's and the footer's bottoms are at most 464.
4. **Results tree and option semantics.** Wait for results and screenshot `3-results`. Assert:
   - desk: at least one `[cmdk-group].bg-band` (a stack well, the same element as the group) and no group headed "Meetings"; phone: a group headed "Customers" and zero `[cmdk-group].bg-band`;
   - every `[cmdk-item]` has a non-empty `aria-label`, and none contains a `button` (the capsule is the option's sibling);
   - each stack's `[cmdk-group-items]` has an `aria-labelledby` whose element's text is the customer's name;
   - each `[data-contact-actions]` has `role=toolbar`, an `aria-label` starting "Contact ", every button `tabindex="-1"`, and exactly one `[data-roving-stop]`;
   - capsule metrics: desk buttons 26 px tall and 28 wide with a `::after` (`getComputedStyle(btn, '::after').height`) of 40; phone (if `matchMedia('(pointer: coarse)').matches`, else record it and skip) buttons 28 tall and 40 wide with a `::after` of 44, and compact or nested record rows 44 tall.
5. **Typo, phone fragment, no match.** Fill `dextr`, wait, screenshot `4-typo`. Fill a 4-digit fragment of the first result's phone (read it from the first `button[aria-label^="Call or text"]`'s `aria-label`; skip if none) and screenshot `5-phone`, asserting a `mark` inside the row. Fill `qqzzxx`, assert the "No customers match" note and the footer's same phrase (screenshot `6-none`). Fill `proposals`: if a Go to row matches and no customer does, assert the note renders after the Go to group in DOM order.
6. **Footer counts what is shown.** With "smith" settled, count the visible rows by `data-value` prefix (`customer:`, `meeting:`, `proposal:`, `project:`) and assert the footer line names exactly those numbers (kinds with zero rows left out), and that the `[aria-live=polite]` region now holds the same text.

Desktop only, one scheme:

7. **No remount on a keystroke (Review Focus 8).** Fill `sm` and wait. Tag the first `[cmdk-item][data-value^="customer:"]` node (`window.__tagged`) and sample every animation frame: if the tagged node is disconnected while an element with the same `data-value` exists, that is a remount. Type `i` and keep sampling for 2.5 s. Assert no remount. Repeat for `smi`→`smit` and `dav`→`davi`.
8. **Active option (Review Focus 9).** After open, after "smith" settles, after ↓, and after check 10's resize, assert `input[cmdk-input]`'s `aria-activedescendant` equals the `id` of `[cmdk-item][data-selected=true]`.
9. **Keyboard (Review Focus 2 and 3).** Type `smith` and wait. Then:
   - Press →. Assert `document.activeElement` is the top stack's `[data-roving-stop]` button.
   - Press End, then Home: the last, then the first capsule button is focused. Press → → to reach the address button, if the customer has one.
   - Record the footer hints: they read "← → choose".
   - Press Enter. Assert `[role=menu]` is visible and the hints still read "← → choose".
   - Record `[cmdk-item][data-selected=true]`'s `data-value`, press ↓ ↓ and Control+n, and assert it is unchanged.
   - Press Esc. Assert the menu is closed and focus is on the same button. Wait 250 ms.
   - Press ↑. Assert focus is `[cmdk-input]`. Press → again.
   - Press Esc. Assert focus is `[cmdk-input]` and the dialog is still open. Wait 250 ms.
   - Press Esc. Assert the dialog is closed.
   - Find a customer row with no `[data-contact-actions]` beside it, highlight it with the arrow keys, press →, and assert focus stays in the input.
10. **Resize and focus recovery (Review Focus 5 and 6).** With results showing, press → to focus a capsule, then `page.setViewportSize({ width: 390, height: 844 })` and wait 500 ms. Assert zero `[cmdk-group].bg-band` (phone tree), a `[cmdk-item][data-selected=true]`, and `document.activeElement` matching `[cmdk-input]`. Resize back to 1440 and assert stacks plus a selected row. Then type one more letter and press → at once, while the rows are still stale: assert focus stays in the input.
11. **Tap containment and touch scroll (phone, `hasTouch`; Review Focus 1 and 11).** Starting on the first capsule button, dispatch a touch swipe through CDP `Input.dispatchTouchEvent` (`touchStart` at its centre, `touchMove` 120 px up in 6 steps, `touchEnd`) and assert no `[role=menu]` appears. Then for each capsule button in the first customer row: `tap()` it; assert `[role=menu]` is visible, `page.url()` is unchanged, and no `[data-slot=dialog-content]` other than the palette exists; tap the footer (inside the palette, outside the menu) to close the menu and assert focus is `[cmdk-input]` and the palette is still open. Then tap the row body outside the capsule and assert the customer profile opens; close it.
12. **Pointer-closed menu (desktop, mouse).** Click the top customer's phone button, assert the menu opens, press Esc, and assert focus is `[cmdk-input]` (a keyboard-opened menu returns to its button instead; check 9 covers that).
13. **Error.** `await page.route('**/api/trpc/searchRouter.omni**', r => r.abort())`, then type `zebra`. Poll up to 6 s for "Search is unavailable. Pages and actions still work." and a `[cmdk-item][data-value="search:retry"]`. Unroute, select "Try again", and poll up to 6 s for results.
14. **Pick mode.** Clear the input, type `schedule`, press Enter on "Schedule meeting…". Assert the chip "Schedule meeting", the pick prompt, and the footer's idle text "Customers by name, phone or address". Type `smith`, assert no `[data-contact-actions]` and a footer line naming customers only (screenshot `7-pick`). Press Enter: assert the meeting form dialog opens, then close it with Esc without filling or submitting anything. Reopen pick mode, press Backspace twice on the empty input and assert the chip is gone.
15. **Enter opens.** In root mode, type `smith`, wait, press Enter, assert the profile opens; close it. Run this at 1440 and at 390.
16. **Landscape phone.** A 844×390 context with `hasTouch, isMobile`: open, type `smith`, wait. Assert the phone list (a "Customers" heading, zero `[cmdk-group].bg-band`) and a panel top of 8 ± 1.
17. **Probe, no assertion: Esc during a menu's exit animation.** Open a capsule menu with Enter and press Esc twice within 50 ms. Record where focus ends up. The menu's exit animation may still hold the top dismiss layer and swallow the second Esc; report what happens, do not fix it here.

- [ ] **Step 2: Write and run the profiling gate**

`<scratchpad>/omni-profile.mjs` measures on the owner's dev server (never `pnpm build`). Add an init script that collects Event Timing entries (`new PerformanceObserver(…).observe({ type: 'event', durationThreshold: 16, buffered: true })`, keeping `name` and `duration`) and open a CDP session with `Performance.enable`. Then, at 1440×900 in dark:
- open with Control+k, wait 300 ms, type `smith` at 130 ms per key, and wait for results;
- **input event:** the largest `duration` among `keydown`, `keypress`, `input` and `keyup` entries while typing. Budget: ≤ 50 ms;
- **highlight move:** hover 12 rows in turn (`page.mouse.move` to each centre, 2 steps), reading CDP `Performance.getMetrics` `ScriptDuration` before and after; script time ÷ rows. Budget: ≤ 16 ms per move;
- also record the open time (Control+k to visible input) over 3 runs.

Then repeat at 390×844 with `hasTouch, isMobile` and `Emulation.setCPUThrottlingRate { rate: 4 }`, opening from the dock, and record the same numbers as information only.

The v1 baseline on the same dev setup (desk / phone at 4× CPU): input event 16–40 ms / 72–208 ms; highlight move about 7 ms / 70–105 ms; open 92–172 ms / 511–1034 ms. Report all numbers against it. If the desktop budget is missed, stop and report to the owner with the numbers; do not start lazy-mounting the capsule menus unasked.

- [ ] **Step 3: Run the matrix against a fresh `.next`**

Ask the owner to stop the dev server; run `rm -rf .next`; have them restart it. Then run `node <scratchpad>/omni-verify.mjs <scratchpad>`.
Expected: every check `ok: true`. Open all screenshots, desktop and phone, light and dark together, and judge them by eye against mock v4:
- the glass reads clear of a receding page in dark;
- band, border and capsule edges hold on the glass;
- badges keep their tones; count chips are absent until D0;
- nothing truncates a badge or the capsule;
- 56 px rows on phone, 44 px record rows on touch.

- [ ] **Step 4: Fix everything the round found, in one batch**

Fix defects in the omni files (or the Task 4 capsule files) only. A token value change goes back to the owner gate (Task 11), so do not re-tune tokens here.

- [ ] **Step 5: One confirmation round, then stop**

Re-run both scripts once. Expected: all `ok`, the desktop budget met. Do not open-endedly polish further.

- [ ] **Step 6: Gates**

Run: `pnpm theme:check && pnpm lint && pnpm tsc && pnpm tsx scripts/tmp-omni-stacks.ts`
Expected: all clean.

- [ ] **Step 7: Commit fixes (if any)**

One Bash call, naming each file Step 4 changed:

```bash
git commit -m "fix(search): verification-pass fixes for the omni palette" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- <each file changed in Step 4, by explicit path>
```

---

## USER GATE: tokens and visuals

### Task 11: Owner checkpoint (token and visual screenshots)

The owner already chose the data work on 2026-10-14 (D0, then D1 with D3 folded in; old D2 dropped), so this gate covers only the tokens and how the palette looks.

- [ ] **Step 1: Show the owner the palette in both schemes**

Theme conventions §11 require an owner screenshot gate for new tokens. Publish or attach the Task 10 screenshots: desktop and phone, light and dark, empty, typing, results, no match, pick. Then ask with `AskUserQuestion` (recommended option first):
- **Tokens:** "Approve `--palette-glass` / `--palette-scrim` as shown" (recommended) or "Adjust" (owner names what).

In the same message, list these as heads-up lines (no question each):
- After D0 the stack heads also carry count chips (meetings, proposals, projects the agent can read), as the overflow cue; the spec named chips only on "More customers" lines. Say this small extension out loud.
- The panel is top-anchored at every size now (12 vh from the top on desktop), and landscape phones get the phone list.
- Copy change: the footer's "N related records" became entity words for what is on screen, e.g. "2 customers · 3 meetings · 1 proposal".
- The palette shows a customer's full phone, email and address, as the profile already does under the same phone gate. ⚠️ Stale ref: `docs/superpowers/specs/2026-10-12-omni-search-design.md:81` says customers return "the gated match excerpt", but `search-customers-ranked.ts` returns full `address/zip/email/phone`; propose marking that line superseded.
- Code names say "stack" (`OmniStack`, `OmniCustomerStack`, `OMNI_STACK_CAPS`), from the approved spec title; confirm the word or name a better one.

- [ ] **Step 2: Apply the answer**

If the owner adjusts the tokens, change only the two values in `globals.css`, re-run `pnpm theme:check`, re-shoot, and commit with one Bash call: `git commit -m "fix(theme): palette tokens as adjusted at the owner gate" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- "src/app/(frontend)/globals.css"`.

---

### Task 12: D0: related records capped per customer, with per-customer totals (owner-approved)

Runs first of the two data tasks: it fixes a correctness bug. Today each related reader applies one `LIMIT 5` across all three top customers, newest first, so one customer's recent meetings can leave the top match's stack empty.

**Files:**
- Modify: `src/shared/entities/meetings/dal/server/queries.ts` (`MeetingSearchRow`, `listMeetingsForCustomers`, the `drizzle-orm` import)
- Modify: `src/shared/modules/proposals/core/dal/server/queries.ts` (`ProposalSearchRow`, `listProposalsForCustomers`)
- Modify: `src/shared/modules/projects/core/dal/server/queries.ts` (`ProjectSearchRow`, `listProjectsForCustomers`, the `drizzle-orm` import)
- Modify: `src/shared/services/search.service.ts`
- Modify: `src/shared/domains/omni-search/schemas.ts` (the `OMNI_LIMITS` doc comment)
- Modify: `src/features/omni-search/types.ts` (`OmniRecordCounts`)
- Modify: `src/features/omni-search/constants/omni-search.ts` (`OMNI_COUNT_KINDS`)
- Create: `src/features/omni-search/lib/record-counts-phrase.ts`
- Create: `src/features/omni-search/ui/components/omni-count-chips.tsx`
- Modify: `src/features/omni-search/ui/components/omni-customer-item.tsx` (chips on stack heads and compact lines; totals in the row's name)

**Interfaces:**
- The three readers keep their names, arguments and filters; `limit` now caps each customer. Each row gains `customerTotal: number`: that customer's in-scope total of the kind, counting rows past the cap.
- Produces `export interface OmniRecordCounts { meetings: number, proposals: number, projects: number }` in `search.service.ts`, and `OmniSearchResult.customers[number].counts?: OmniRecordCounts`. Optional in the contract, so a client that outlives a server rollback still renders.
- `searchService.omni` reads all matched customers in the same three queries, lists records only for the first `OMNI_LIMITS.relatedCustomers`, and gives every customer its `counts`.
- Client: `OmniRecordCounts` type alias in `types.ts`, `OMNI_COUNT_KINDS`, `recordCountsPhrase(counts): string`, `OmniCountChips({ counts })`.
- No new readers, no new service imports, no `src/trpc/**` change (`search.router.ts` has no `.output()` schema). Omni rows carry no column a field-level read rule restricts today; re-check if one is added.

- [ ] **Step 1: Meetings: a per-customer cap and a total**

In the meetings `queries.ts`, add `lte` to the `drizzle-orm` import and replace `MeetingSearchRow` and `listMeetingsForCustomers`:

```ts
export interface MeetingSearchRow {
  id: string
  customerId: string
  scheduledFor: string
  meetingOutcome: MeetingOutcome
  meetingType: MeetingType
  /** All of this customer's meetings the caller can read, including those past the cap. */
  customerTotal: number
}

/** The meetings omni search lists under the customers it matched: each customer's newest `limit`, newest first. */
export async function listMeetingsForCustomers(ctx: ScopedContext, customerIds: string[], limit: number): Promise<DalReturn<MeetingSearchRow[]>> {
  return dalDbOperation(async () => {
    if (customerIds.length === 0) {
      return []
    }
    // The cap is per customer, so one customer's many meetings can't crowd out another's.
    const ranked = db
      .select({
        id: meetings.id,
        customerId: sql<string>`${meetings.customerId}`.as('customer_id'),
        scheduledFor: meetings.scheduledFor,
        meetingOutcome: meetings.meetingOutcome,
        meetingType: meetings.meetingType,
        customerTotal: sql<number>`(count(*) over (partition by ${meetings.customerId}))::int`.as('customer_total'),
        perCustomerRank: sql<number>`row_number() over (partition by ${meetings.customerId} order by ${meetings.scheduledFor} desc)`.as('per_customer_rank'),
      })
      .from(meetings)
      .where(and(inArray(meetings.customerId, customerIds), permit(ctx, 'read', meetingServerSpec).sql))
      .as('ranked')
    return db
      .select({
        id: ranked.id,
        customerId: ranked.customerId,
        scheduledFor: ranked.scheduledFor,
        meetingOutcome: ranked.meetingOutcome,
        meetingType: ranked.meetingType,
        customerTotal: ranked.customerTotal,
      })
      .from(ranked)
      .where(lte(ranked.perCustomerRank, limit))
      .orderBy(desc(ranked.scheduledFor))
  })
}
```

- [ ] **Step 2: Proposals**

In the proposals `queries.ts` (`lte` is already imported), replace `ProposalSearchRow` and `listProposalsForCustomers`:

```ts
export interface ProposalSearchRow {
  id: string
  customerId: string
  label: string
  status: ProposalStatus
  finalTcpCents: number | null
  /** All of this customer's proposals the caller can read, including those past the cap. */
  customerTotal: number
}

/** The proposals omni search lists under the customers it matched: each customer's `limit` most recently sent, newest first. */
export async function listProposalsForCustomers(ctx: ScopedContext, customerIds: string[], limit: number): Promise<DalReturn<ProposalSearchRow[]>> {
  return dalDbOperation(async () => {
    if (customerIds.length === 0) {
      return []
    }
    const recency = sql`coalesce(${proposals.sentAt}, ${proposals.createdAt})`
    // The cap is per customer, so one customer's many proposals can't crowd out another's.
    const ranked = db
      .select({
        id: proposals.id,
        customerId: sql<string>`${meetings.customerId}`.as('customer_id'),
        label: proposals.label,
        status: proposals.status,
        finalTcpCents: proposals.finalTcpCents,
        recency: recency.as('recency'),
        customerTotal: sql<number>`(count(*) over (partition by ${meetings.customerId}))::int`.as('customer_total'),
        perCustomerRank: sql<number>`row_number() over (partition by ${meetings.customerId} order by ${recency} desc)`.as('per_customer_rank'),
      })
      .from(proposals)
      .innerJoin(meetings, eq(meetings.id, proposals.meetingId))
      .where(and(inArray(meetings.customerId, customerIds), permit(ctx, 'read', proposalServerSpec).sql))
      .as('ranked')
    return db
      .select({
        id: ranked.id,
        customerId: ranked.customerId,
        label: ranked.label,
        status: ranked.status,
        finalTcpCents: ranked.finalTcpCents,
        customerTotal: ranked.customerTotal,
      })
      .from(ranked)
      .where(lte(ranked.perCustomerRank, limit))
      .orderBy(desc(ranked.recency))
  })
}
```

- [ ] **Step 3: Projects**

In the projects `queries.ts`, add `lte` to the `drizzle-orm` import and replace `ProjectSearchRow` and `listProjectsForCustomers` (the scope logic is unchanged; only the select moves into a ranked subquery):

```ts
export interface ProjectSearchRow {
  id: string
  customerId: string
  title: string
  address: string | null
  city: string
  /** All of this customer's projects the caller can see, including those past the cap. */
  customerTotal: number
}

/** The projects omni search lists under the customers it matched: each customer's `limit` most recently updated. Portfolio-only projects (no meeting) are left out. */
export async function listProjectsForCustomers(ctx: ScopedContext, customerIds: string[], limit: number): Promise<DalReturn<ProjectSearchRow[]>> {
  return dalDbOperation(async () => {
    const { ability, userId } = ctx.actor
    if (customerIds.length === 0 || ability.cannot('read', 'Project')) {
      return []
    }
    const scope = ability.can('manage', 'all')
      ? undefined
      // Projects are not on compiled rules yet: a non-omni caller is scoped by meeting participation, as projectProcedure does.
      : userId ? projectParticipationScope(userId) : null
    if (scope === null) {
      return []
    }
    // The cap is per customer, so one customer's many projects can't crowd out another's.
    const ranked = db
      .select({
        id: projects.id,
        customerId: sql<string>`${projects.customerId}`.as('customer_id'),
        title: projects.title,
        address: projects.address,
        city: projects.city,
        updatedAt: projects.updatedAt,
        customerTotal: sql<number>`(count(*) over (partition by ${projects.customerId}))::int`.as('customer_total'),
        perCustomerRank: sql<number>`row_number() over (partition by ${projects.customerId} order by ${projects.updatedAt} desc)`.as('per_customer_rank'),
      })
      .from(projects)
      .where(and(
        inArray(projects.customerId, customerIds),
        hasAssociatedMeeting(),
        scope,
      ))
      .as('ranked')
    return db
      .select({
        id: ranked.id,
        customerId: ranked.customerId,
        title: ranked.title,
        address: ranked.address,
        city: ranked.city,
        customerTotal: ranked.customerTotal,
      })
      .from(ranked)
      .where(lte(ranked.perCustomerRank, limit))
      .orderBy(desc(ranked.updatedAt))
  })
}
```

Every raw `sql` field in a subquery carries `.as(...)`: Drizzle cannot reference an unaliased raw field from outside it.

- [ ] **Step 4: Compose the totals in `searchService.omni`**

In `schemas.ts`, put this doc comment above `OMNI_LIMITS` (the values stay):

```ts
/** `related` caps each kind of record per customer; records are listed under the first `relatedCustomers` matches only. */
```

In `search.service.ts`, add after `interface WithCustomer`:

```ts
/** How many of each kind the caller can read for a customer, past what the response lists. */
export interface OmniRecordCounts {
  meetings: number
  proposals: number
  projects: number
}
```

and change `customers` in `OmniSearchResult` to:

```ts
  /** `counts` is optional in the contract, so a client that outlives a rollback of this server still renders. */
  customers: (RankedCustomer & Targeted & { counts?: OmniRecordCounts })[]
```

In `omni`, replace the `relatedIds` line and the `Promise.all` with:

```ts
    // Every matched customer is read, so each gets its totals from the same three queries; only the top ones list records.
    const customerIds = ranked.data.map(customer => customer.id)
    const [meetingRows, proposalRows, projectRows] = await Promise.all([
      listMeetingsForCustomers(ctx, customerIds, OMNI_LIMITS.related),
      listProposalsForCustomers(ctx, customerIds, OMNI_LIMITS.related),
      listProjectsForCustomers(ctx, customerIds, OMNI_LIMITS.related),
    ])
```

After `customerName`, add:

```ts
    const relatedIds = new Set(customerIds.slice(0, OMNI_LIMITS.relatedCustomers))
    const isRelated = (row: { customerId: string }) => relatedIds.has(row.customerId)
    const totalsOf = (rows: { customerId: string, customerTotal: number }[]) => new Map(rows.map(row => [row.customerId, row.customerTotal]))
    const [meetingTotals, proposalTotals, projectTotals] = [totalsOf(meetingRows.data), totalsOf(proposalRows.data), totalsOf(projectRows.data)]
```

and in the `dalSuccess` object, give each customer its counts and keep only the top customers' records:

```ts
      customers: ranked.data.map(customer => ({
        ...customer,
        counts: { meetings: meetingTotals.get(customer.id) ?? 0, proposals: proposalTotals.get(customer.id) ?? 0, projects: projectTotals.get(customer.id) ?? 0 },
        target: { kind: 'profile', customerId: customer.id },
      })),
      meetings: meetingRows.data.filter(isRelated).map(meeting => ({
```

with `.filter(isRelated)` likewise before the `proposals` and `projects` maps.

- [ ] **Step 5: Count chips on stack heads and compact lines**

In `types.ts`, after `OmniProject`:

```ts
export type OmniRecordCounts = NonNullable<OmniCustomer['counts']>
```

In `constants/omni-search.ts`, before `OMNI_LIST_KIND_CAP`:

```ts
/** The record kinds a customer's count chips show, in this order. */
export const OMNI_COUNT_KINDS = ['meeting', 'proposal', 'project'] as const
```

Create `lib/record-counts-phrase.ts`:

```ts
import type { OmniRecordCounts } from '@/features/omni-search/types'

import { OMNI_COPY } from '@/features/omni-search/constants/copy'
import { OMNI_COUNT_KINDS } from '@/features/omni-search/constants/omni-search'
import { countPhrase } from '@/features/omni-search/lib/count-phrase'

/** "3 meetings, 1 proposal": the non-zero totals, for a row's accessible name. Empty without counts. */
export function recordCountsPhrase(counts: OmniRecordCounts | undefined): string {
  return OMNI_COUNT_KINDS
    .flatMap((kind) => {
      const total = counts?.[`${kind}s`] ?? 0
      return total > 0 ? [countPhrase(total, OMNI_COPY.nouns[kind])] : []
    })
    .join(', ')
}
```

Create `ui/components/omni-count-chips.tsx`:

```tsx
import type { OmniRecordCounts } from '@/features/omni-search/types'

import { OMNI_COUNT_KINDS, OMNI_RECORD_ICONS } from '@/features/omni-search/constants/omni-search'

interface Props {
  /** Absent from a server that predates the totals; then no chips. */
  counts: OmniRecordCounts | undefined
}

// The customer's totals, so a short stack or a single line never reads as everything there is. Hidden from
// assistive tech: the row's label carries the same totals.
export function OmniCountChips({ counts }: Props) {
  const chips = OMNI_COUNT_KINDS.map(kind => ({ kind, total: counts?.[`${kind}s`] ?? 0 })).filter(chip => chip.total > 0)
  if (chips.length === 0) {
    return null
  }
  return (
    <span aria-hidden className="flex shrink-0 items-center gap-1">
      {chips.map(({ kind, total }) => {
        const Icon = OMNI_RECORD_ICONS[kind]
        return (
          <span key={kind} className="inline-flex items-center gap-1 rounded-md border border-border px-1.5 text-xs text-muted-foreground tabular-nums">
            <Icon className="size-3" />
            {total}
          </span>
        )
      })}
    </span>
  )
}
```

In `omni-customer-item.tsx`, import `recordCountsPhrase` and `OmniCountChips`; render `<OmniCountChips counts={customer.counts} />` as the last child of the `nested` and the `compact` `CommandItem`; and add the totals to the row's name where chips show:

```tsx
    'aria-label': omniRowLabel(customer.name, customer.city, excerpt?.text, layout !== 'line' && recordCountsPhrase(customer.counts)),
```

- [ ] **Step 6: Verify**

Run: `pnpm lint:fix && pnpm tsc && pnpm lint && pnpm tsx scripts/tmp-omni-stacks.ts`
Expected: clean, plus `✓ omni stacks cases` (its fixtures cast through `unknown`, so the new fields don't break them).

Then, against the dev server (Review Focus 12):
- Re-run `omni-verify.mjs` checks 4 and 6 on desk and phone.
- Desk, a term with three or more matching customers: every record under a stack head has that head's customer (read `data-value`s against the network payload of `searchRouter.omni`). The phone list still shows at most 5 rows per kind.
- Chips show on stack heads and "More customers" lines, never a zero. Screenshot them for the Task 14 report.
- For two customers that show chips, open the Meetings, Proposals and Projects records pages as the same Playwright user, search each customer's name, and count that customer's rows. The chip totals must equal those counts. Do not compare against the customer profile: the profile lists meetings and projects without the records pages' read filters, so its numbers can legitimately be higher.

- [ ] **Step 7: Commit**

Run `pnpm theme:check`. Then, as its own Bash call:

```bash
git add src/features/omni-search/lib/record-counts-phrase.ts src/features/omni-search/ui/components/omni-count-chips.tsx
```

Then one Bash call:

```bash
git commit -m "fix(search): related records capped per customer with per-customer totals; count chips on stack heads and more-customer lines" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/entities/meetings/dal/server/queries.ts src/shared/modules/proposals/core/dal/server/queries.ts src/shared/modules/projects/core/dal/server/queries.ts src/shared/services/search.service.ts src/shared/domains/omni-search/schemas.ts src/features/omni-search/types.ts src/features/omni-search/constants/omni-search.ts src/features/omni-search/lib/record-counts-phrase.ts src/features/omni-search/ui/components/omni-count-chips.tsx src/features/omni-search/ui/components/omni-customer-item.tsx
```

---

### Task 13: D1: project stage for the project badge, customer state for the address line (owner-approved; D3 folded in)

**Files:**
- Modify: `src/shared/modules/projects/core/dal/server/queries.ts` (`ProjectSearchRow`; the inner and outer selects of `listProjectsForCustomers`)
- Modify: `src/shared/entities/customers/dal/server/search-customers-ranked.ts` (`RankedCustomer` and its select)
- Modify: `src/features/omni-search/lib/customer-contact.ts`
- Modify: `src/features/omni-search/ui/components/omni-project-item.tsx`

**Interfaces:**
- Produces `ProjectSearchRow.pipelineStage: Project['pipelineStage']`; it flows to `OmniProject.pipelineStage` through the existing service spread.
- Produces `RankedCustomer.state: string | null`; `customerContact` passes it to `formatCustomerAddress`.
- Removes `RankedCustomer.pipeline` (and `derivedPipelineSql` from this reader): the redesigned dialog no longer renders it, and that derivation is under separate rework.

- [ ] **Step 1: Confirm `pipeline` has no consumer left**

Run: `grep -rnE "customer\.pipeline\b|PIPELINE_LABELS|'pipeline'\]" src/features/omni-search src/shared/services scripts/tmp-omni-*.ts`
Expected: no output (Task 7 removed the dialog's pipeline label). If anything prints, keep `pipeline` and say so in the Task 14 report.

- [ ] **Step 2: Project stage**

In `ProjectSearchRow`, add `pipelineStage: Project['pipelineStage']` after `city` (`Project` is already imported). In `listProjectsForCustomers` add `pipelineStage: projects.pipelineStage,` to the inner select (after `city`) and `pipelineStage: ranked.pipelineStage,` to the outer select (after `city`).

- [ ] **Step 3: Customer state in, pipeline out**

In `search-customers-ranked.ts`: add `state: string | null` to `RankedCustomer` after `zip`, and `state: customers.state,` to the select after `zip`; delete `pipeline: Pipeline` from the interface, `pipeline: derivedPipelineSql(),` from the select, and the now-unused `Pipeline` and `derivedPipelineSql` imports.

In `lib/customer-contact.ts`, pass the state:

```ts
    ? formatCustomerAddress({ address: customer.address, city: customer.city, state: customer.state, zip: customer.zip }).singleLine
```

- [ ] **Step 4: Render the project badge in both layouts**

In `omni-project-item.tsx`, add these imports:
- `import { deriveProjectStatusBucket } from '@/shared/constants/enums'`
- `import { ProjectStatusBadge } from '@/shared/modules/projects/core/components/project-status-badge'`
- `import { PROJECT_STATUS_BUCKET_LABELS } from '@/shared/modules/projects/core/constants/status-labels'`

Replace the `place`/`label` lines with:

```tsx
  const place = project.address ?? project.city
  const bucket = deriveProjectStatusBucket(project.pipelineStage)
  const label = omniRowLabel(OMNI_COPY.kinds.project, project.title, project.customerName, place, PROJECT_STATUS_BUCKET_LABELS[bucket])
  const badge = <ProjectStatusBadge bucket={bucket} />
```

and render `{badge}` as the last child of both the `nested` and the `line` `CommandItem`.

- [ ] **Step 5: Verify**

Run: `pnpm lint:fix && pnpm tsc && pnpm lint && pnpm tsx scripts/tmp-omni-stacks.ts`
Expected: clean. Then, against the dev server:
- re-run `omni-verify.mjs` check 4 for a customer with projects (desk and phone): project rows show the Active, Completed, On Hold or Cancelled pill;
- open the top customer's address menu trigger and read its `aria-label`: it ends with `, CA 9xxxx` (or the zip alone when the state is null).

- [ ] **Step 6: Commit**

Run `pnpm theme:check`, then one Bash call:

```bash
git commit -m "feat(search): project search rows carry their stage and ranked customers their state; the unused pipeline leaves the omni contract" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/modules/projects/core/dal/server/queries.ts src/shared/entities/customers/dal/server/search-customers-ranked.ts src/features/omni-search/lib/customer-contact.ts src/features/omni-search/ui/components/omni-project-item.tsx
```

---

### Task 14: Close-out

**Files:**
- Delete: `scripts/tmp-omni-stacks.ts`, `scripts/tmp-omni-registry.ts`, `scripts/tmp-omni-search.ts`, `scripts/tmp-omni-tokens.ts`. All four are untracked throwaways. The last three are v1's checks; v1's own plan scheduled their deletion in its Task 7, which this plan supersedes.

- [ ] **Step 1: Last run of the throwaway checks, then delete them**

Run: `pnpm tsx scripts/tmp-omni-stacks.ts && pnpm tsx scripts/tmp-omni-registry.ts`
Expected: both `✓`. (`tmp-omni-search.ts` and `tmp-omni-tokens.ts` need a DB or a running server; skip them.)
Then: `rm scripts/tmp-omni-stacks.ts scripts/tmp-omni-registry.ts scripts/tmp-omni-search.ts scripts/tmp-omni-tokens.ts`

- [ ] **Step 2: Final gates**

Run: `pnpm theme:check && pnpm lint && pnpm tsc`
Expected: all clean.

- [ ] **Step 3: Report to the owner**

Give the owner:
- a table of clickable links to each changed file;
- the rulings above (planning, stress-test and reviser), and any new rulings made during execution;
- the Task 10 profiling numbers against the v1 baseline, and the Task 12 chip screenshots;
- the follow-ups:
  - Lazy loading for CustomerProfileModal and CreateMeetingModal belongs in the modal-layers seam (lazy descriptor Component + a typed openCreateMeeting opener); omni's use-open-omni-target.ts and omni-search-dialog.tsx are known overlap files with that work.
  - Opening and closing the palette costs 0.5–1 s on a 4×-throttled phone in v1 (23–41 style recalcs per open or close, from the Radix modal's body writes); worth measuring which recalcs come from the body writes before choosing a fix.
  - `search.service.ts` imports module-private DALs (`projects`, `proposals`) from outside `modules/`; it belongs on the seam-lint carry list (it will need `projectService.queries.*` and `proposalService.queries.*`).
  - No btree indexes on `meetings.customer_id`, `projects.customer_id`, `proposals.meeting_id`, `meetings.project_id`; fine at today's sizes, add them once meetings pass a few thousand rows.
  - The customer matcher always sequence-scans (the anagram `EXISTS` ORs away the trigram indexes) and `searchRouter.omni` has no rate limit; fine at about 800 customers.
  - Side finding for the prod stress audit, not this plan: the customer profile lists meetings an agent doesn't participate in, and project rows to dispatchers, without `permit`.
  - The dead `src/shared/entities/customers/components/lists/proposal-row.tsx`;
  - the hero address disc (spec §9);
  - `MeetingOutcomeBadge` vs. the table's editable badge (spec §9).

Ask the owner for the hands-on check: phone in the field (portrait and landscape, keyboard up), laptop at the desk.
