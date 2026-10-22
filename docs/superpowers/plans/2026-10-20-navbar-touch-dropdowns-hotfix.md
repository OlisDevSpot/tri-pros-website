# Navbar dropdowns open on touch — hotfix plan

**Goal:** On a touch device at `xl`+ width (13" iPad landscape, ~1366px), tapping Community / Services / Portfolio in the public site navbar opens its dropdown. Mouse behaviour is unchanged; keyboard users can open and Escape-close it.

**Ships via:** `pnpm hotfix` (prod checkout `.worktrees/prod`, dev on port 3010). `.worktrees/prod` is currently behind `origin/main`; `pnpm hotfix start` is required (it switches to `origin/main`). The navigation files are identical on `origin/main` and the workbench (`git diff origin/main main -- src/shared/components/navigation/` empty), so the same diff applies to both.

**No spec.** Decisions come from the root-cause analysis and the stress test on 2026-10-20, with owner rulings.

## Root cause (verified)

`SiteNavbar` wires each `NavItem` with `onMouseEnter → setSelectedItemIndex(index)` (opens) and `onClick → setSelectedItemIndex(null)` (closes). A tap fires `pointerover → pointerdown → touchend → mouseover → mousedown → mouseup → click`. React batches the continuous-priority `mouseover` update with the discrete `click` update; `null` lands last and the dropdown never commits. Playwright (Chromium, 1366×1024, `hasTouch`) — tap: dropdown never rendered; hover: rendered and open.

## Decisions

- **D1** — Hover opens a dropdown only for a mouse pointer (`pointerType === 'mouse'`).
- **D2** — Pressing a dropdown trigger (`action: 'readonly'`) with touch, pen or keyboard toggles it: closed → open, same item open → closed, another item open → this one.
- **D3** — Pressing a dropdown trigger with a mouse keeps it open (hover already opened it).
- **D4** — Pressing a plain link item (`action: 'navigate'`) closes any open dropdown.
- **D5** — The press's pointer type is recorded on `pointerdown` in a ref and read on `click` (same shape as the `lastInput` ref in `customer-contact-buttons.tsx`). A click with `e.detail === 0` is a keyboard press whatever the ref holds (guards a stale `'mouse'` left by a press dragged off the trigger).
- **D6** — The dropdown panel renders on `selectedItemIndex !== null` (index 0 is falsy; latent today).
- **D7** — Dropdown triggers expose `aria-expanded` from an explicit `expanded` prop, in both the desktop navbar and the popover. *(Owner ruling: also fix popover.)*
- **D8** — Every close goes through `closeNavigation()`, so the underline animates back to width 0. Only open/switch calls `setSelectedItemIndex(index)` directly.
- **D9** — Escape inside the desktop nav closes an open dropdown. *(Owner ruling: toggle + Escape.)*

Out of scope (follow-ups): `aria-controls` / `aria-haspopup`; focus-out close; popover chevron never rotating (`index={0}` there — predates this fix); a shared input-modality hook (extract when a third site needs it); Apple Pencil hover firing compat `mouseleave` on the container (UNVERIFIED, accepted).

Closing on touch already works outside the triggers: the full-screen overlay closes on tap outside; tapping a sub-item runs `closeNavigation()` from the panel's content `onClick` and the link navigates.

## Global constraints

- Edit only `nav-item.tsx`, `site-navbar.tsx`, `popover-nav.tsx`. No new hooks, components or constants.
- `popover-nav.tsx` is CRLF: edit with the Edit tool, then `git -C .worktrees/prod diff --shortstat` must show only the intended lines.
- Edits happen in `.worktrees/prod` after `pnpm hotfix start`; the workbench gets the change through `pnpm hotfix sync`. Never stash/reset/checkout on the workbench.
- `pnpm hotfix commit` stages with `git add -A`. Gate: `git -C .worktrees/prod status --porcelain` lists exactly the three files. Playwright scripts, screenshots and traces live only in the session scratchpad.
- Anchor every edit on the code snippet quoted below, not on line numbers.
- Verification = `pnpm hotfix check` (tsc + lint) + Task 3's Playwright script. No `pnpm build`, no DB writes. `theme:check` not needed (no colour changes).
- `pnpm hotfix ship` is outward-facing: owner confirms before it runs.

## Task 0 — Baseline

1. `pnpm hotfix start`. In another shell, `ss -ltnp | grep 3010` (must be free), then `pnpm hotfix dev`.
2. Run the Task 3 Playwright script against `http://localhost:3010` on the unfixed code and record the result. Expected FAIL: every touch check, "mouse click while hovered stays open", keyboard Enter → open, Escape. Expected PASS: mouse hover open / leave close.

## Task 1 — `NavItem` forwards pointer events and takes `expanded`

**Modify** `src/shared/components/navigation/nav-item.tsx`

- `Props`: replace `onMouseEnter?: () => void` with
  ```ts
  onPointerEnter?: (e: React.PointerEvent) => void
  onPointerDown?: (e: React.PointerEvent) => void
  expanded?: boolean
  ```
- Root `motion.div`: `onMouseEnter={onMouseEnter}` → `onPointerEnter={onPointerEnter}` and add `onPointerDown={onPointerDown}`.
- `onClick` signature stays `(e: React.MouseEvent) => void` (callers read `e.detail`).
- The `readonly` `<button>` gets `aria-expanded={item.subItems.length > 0 ? expanded : undefined}`. Chevron logic unchanged.

## Task 2 — `SiteNavbar` opens by pointer type, closes through `closeNavigation`

**Modify** `src/shared/components/navigation/site-navbar.tsx`

- Beside `pendingNavRef`: `const pressPointerRef = useRef<string>('')`.
- Desktop nav container (`<div onMouseLeave={() => { closeNavigation() }} className="relative hidden xl:block">`): add
  ```tsx
  onKeyDown={(e) => {
    if (e.key === 'Escape')
      closeNavigation()
  }}
  ```
- Replace the `NavItem` handlers inside `marketingNavItems.map(...)` — today:
  ```tsx
  onClick={() => {
    setSelectedItemIndex(null)
  }}
  onMouseEnter={() => {
    setSelectedItemIndex(index)
  }}
  ```
  with:
  ```tsx
  expanded={selectedItemIndex === index}
  onPointerDown={(e) => {
    pressPointerRef.current = e.pointerType
  }}
  onPointerEnter={(e) => {
    if (e.pointerType === 'mouse')
      setSelectedItemIndex(index)
  }}
  onClick={(e) => {
    const pointer = e.detail === 0 ? '' : pressPointerRef.current
    pressPointerRef.current = ''
    if (item.action === 'readonly' && (pointer === 'mouse' || selectedItemIndex !== index))
      setSelectedItemIndex(index)
    else
      closeNavigation()
  }}
  ```
  with a one-line why-comment above `onPointerEnter`/`onClick`: a tap also fires compat mouse events and a click, so hover-open is mouse-only and a press toggles. No citations in the comment.
- Panel guard: `{selectedItemIndex && marketingNavItems[selectedItemIndex].action === 'readonly' && (` → `{selectedItemIndex !== null && marketingNavItems[selectedItemIndex].action === 'readonly' && (`.

## Task 2b — Popover passes its real expanded state

**Modify** `src/shared/components/navigation/popover-nav.tsx` (CRLF)

- tpr-internal `NavItem` (the one with `setSelectedAgentItemIndex(prev => prev === index ? null : index)`): add `expanded={selectedAgentItemIndex === index}`.
- marketing-links `NavItem` (the one with `setSelectedMarketingItemIndex(prev => prev === index ? null : index)`): add `expanded={selectedMarketingItemIndex === index}`.
- Leave `index={0}` alone (it drives the stagger delay).

## Task 3 — Verify

1. `pnpm hotfix check`.
2. Playwright script (scratchpad, Chromium, 1366×1024, `http://localhost:3010`). Touch, mouse and keyboard run in **separate contexts — never mix** (a `hasTouch` context's resting mouse re-fires `mouseover` after each tap). Each check asserts visible panel links and, where noted, the underline bar's `style.width`:
   - **touch** (`hasTouch`, `isMobile`): tap Services → open, `aria-expanded="true"` · tap Services again → closed, underline `0px`, `aria-expanded="false"` · tap Services, tap Portfolio → Portfolio open, Services links gone · tap overlay → closed · tap Services, tap "Luxury Renovations" → URL changes, panel closed · tap Services, tap "About" → closed, underline `0px`.
   - **mouse**: hover Services → open · click Services while hovered → still open · move off the nav → closed · hover Portfolio → Portfolio open.
   - **keyboard**: focus Services, Enter → open · Enter → closed · Enter → open, Escape → closed, underline `0px`.
   - **popover** (390×844, touch): open the menu, tap Services → its trigger has `aria-expanded="true"`.
   - Every Task 0 FAIL now passes; Task 0 PASSes still pass.
3. Screenshots of the touch-open state, light and dark (scratchpad).
4. `git -C .worktrees/prod status --porcelain` → exactly the three files; `git -C .worktrees/prod diff --shortstat` sane.

## Task 4 — Ship

1. `pnpm hotfix commit $'fix(navbar): dropdown items open on tap — hover-open is mouse-only, a press toggles, Escape closes\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>'`
2. Owner confirms → `pnpm hotfix ship`.
3. Before sync: `git diff --cached --name-only` on the workbench (note staged entries; they must survive). `pnpm hotfix sync`.
4. Owner checks on the real 13" iPad on prod. *(Owner ruling: after ship.)* If Safari diverges from Chromium, a second hotfix follows.
5. Delete this plan once the iPad check passes.
