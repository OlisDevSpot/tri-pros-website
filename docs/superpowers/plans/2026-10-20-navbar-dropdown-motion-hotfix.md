# Navbar motion — hotfix plan (round 2)

**Goal:** The public navbar moves calmly on a real iPad and with a mouse.
- Dropdowns (Community / Services / Portfolio) open at their final height and resize smoothly when you switch between them, with no stepping, no links outside the panel and no bounce.
- The nav row, nav items and CTA cluster enter on load without overshoot.
- The menu-button panel (below `xl`) expands its sections smoothly, with one fade per section.
- All of it honours the OS "reduce motion" setting.
- The tap/hover/keyboard logic shipped in `293de020e` stays exactly as it is.

**Ships via:** `pnpm hotfix` (prod checkout `.worktrees/prod`, dev on port 3010), like round 1.

**No spec.** Decisions come from the frame-by-frame debug on 2026-10-20, the stress test the same day (four lenses), and owner rulings.

**Scripts** live in `/tmp/claude-1000/-home-olis-solutions-olis-v3-nextjs-tri-pros-website/55d9ae03-6dd8-4ef9-9d65-e5b577cad9d7/scratchpad/` (called `$S` below):
- `raf-probe.mjs <base> <touch|mouse>` defaults to production.
- `verify-nav.mjs <base>` defaults to `http://localhost:3010` (20 functional checks from round 1).
- Production traces: `raf-touch.log`, `raf-mouse.log`.

## Root cause (verified on production)

All of these predate `293de020e`; round 1 only made the dropdown reachable on touch. Touch and mouse traces are identical frame for frame. No nav item replays its entrance, and the panel mounts once per open.

1. **CSS and motion fight over the panel.** The panel `motion.div` carries Tailwind `transition-all` while motion writes its `height` (a MotionValue) and its transform/opacity every frame. Each write restarts a 150ms CSS transition:
   - y steps −18.1 → −17.8 → −15.5 → −15.1, and height 166 → 169 → 188 → 192;
   - the rendered height lands about 130ms after motion's value;
   - Safari re-rasterises the panel's `backdrop-blur-sm` on every step.
2. **Stale-height catch-up.** Panel height is measured in a `useEffect` (after paint) and animated from a stale start: `useMotionValue(150)` on the first open, the previous item's height afterwards.
   - First Services open: the box is 150px around 320px of links.
   - Services → Portfolio: an empty 320px box collapses to 160px.
   - Close → Community: it reopens at a stale 320px.
3. **Too much motion per tap.** Each tap stacks four motions over about 750ms: panel fade + slide, height catch-up, four links staggered 100ms on a spring that overshoots +2.4px, and the underline (motion's default 0.3s ease, `motion-dom` `default-transitions.mjs`).
4. **Blink on switch.** The links swap in one frame and the new ones start from opacity 0.
5. **Underline sweep.** On the first open, and on a reopen while it is still shrinking, the underline sweeps in from wherever `left` was.
6. **Load-time spring.** Default transform springs (stiffness 500, damping 25) on the nav row (`navContainerVariants`, y −100), the nav items, and the nested CTA slides (pill, capsule, link: up to −60px compounded).
7. **Menu-button panel.** The expanding sections (`popover-nav.tsx`) spring in with no height animation, so everything below them jumps. Their items fade on top of the section's own fade, and the sheet's items fade on top of the sheet's fade.

`AnimatePresence` (framer-motion 12.43, `AnimatePresence/index.mjs:100-127`) adds an entering child with a render-phase `setRenderedChildren`, so the panel is in the same commit as the `selectedItemIndex` change and a `useLayoutEffect` in `SiteNavbar` can read the content ref before the first paint. An exiting child is reused on re-entry (same key `""`), so the same DOM node means the panel was still showing.

## Decisions

Motion tokens are `BRAND_EASE` from `src/shared/constants/motion.ts:28` (DESIGN.md: the single approved curve) and the DESIGN.md durations `--dur-fast` 0.18s / `--dur-base` 0.4s, written as literals. Below, **"fast"** means `{ duration: 0.18, ease: BRAND_EASE }` and **"base"** means `{ duration: 0.4, ease: BRAND_EASE }` (`type: 'tween'` wherever a transform is animated). The only new import is `BRAND_EASE`; there are no new constants.

- **M1 — One animator.** The panel loses `transition-all`; motion is the only thing animating it.
- **M2 — Measured before paint.** Panel height is measured in a `useLayoutEffect` on `selectedItemIndex` from the content's `offsetHeight`.
  - **"The panel was showing"** means the content node is the same node seen last time (`shownPanelRef`). A node AnimatePresence reuses mid-exit counts as showing.
  - **Not showing:** `subitemsContainerHeight.jump(h)`. The panel opens at its final height.
  - **Showing:** animate from the current height with "fast". *(Owner ruling: smooth resize.)* Under reduced motion, `jump`.
  - **Nothing selected, or a `navigate` item:** no measurement.
  - `useMotionValue(150)` becomes `useMotionValue(0)`.
- **M3 — The clip sits on an inner wrapper.** Height and `overflow-hidden` move to a new inner `motion.div` around the content. The outer panel keeps the bridge, background, blur, shadow and rounded corners. Reason: `overflow-hidden` on the outer panel would clip the `-top-6` bridge and break the mouse path. One "why" comment on the wrapper. The sub-link Button gets `focus-visible:ring-inset` so the wrapper does not clip its focus ring.
- **M4 — Panel entrance and exit.** `opacity 0 ↔ 1` and `y -8 ↔ 0`, "fast". Under reduced motion, y stays 0.
- **M5 — One fade per surface.**
  - The sub-links lose their own animation: `MotionLink` becomes `Link` inside `Button asChild`.
  - On open, the panel's fade is the only fade.
  - On a switch, the layout effect sets `content.style.opacity = '0'`, then runs `animate(content, { opacity: [0, 1] }, fast)`. It skips that fade if the panel opened less than 150ms ago (a fast mouse sweep), so two fades never stack. *(Owner ruling: new links fade in.)*
- **M6 — Underline.**
  - The underline animations use "fast", in `NavItem` and in `closeNavigation()`.
  - When the previous index was `null`, `SiteNavbar`'s layout effect calls `width.jump(0)` before its early return. Layout effects run before `NavItem`'s passive effect, so a reopen while the underline is still shrinking starts from nothing.
  - In `NavItem`, if `width.get() === 0` or reduced motion is on, `left.jump(x)`; then animate.
- **M7 — Load entrances without bounce.** *(Owner rulings: no bounce; CTA cluster too.)*
  - The nav row, nav items, the 2xl login button and the CTA pill each animate with "base" plus `type: 'tween'`.
  - The CTA's inner capsule, Schedule link, phone link and menu button drop their `initial`/`animate` and ride the pill's entrance. They stay motion components, so the replay-trap structure from `reference-motion-aschild-replay` is untouched.
  - Under reduced motion, every y offset is 0 (the nav row `initial={false}`); the fades stay.
- **M8 — Menu-button panel.** *(Owner ruling: include now.)*
  - Each expanding section uses `AnimatedCollapsibleContent` (`src/shared/components/ui/collapsible.tsx`, the canonical collapse: height 0 ↔ auto, `overflow-hidden`, reduced-motion gate built in) in place of `AnimatePresence` + `motion.div`.
  - Sections render from `item.subItems`, not by re-indexing the selected index.
  - `NavItem` gets `animateEntrance?: boolean` (default `true`). `PopoverNav` passes `false` for every item, so the sheet's fade and each section's reveal are the only fades.
  - The sheet slides with "base" plus `type: 'tween'`. Under reduced motion, x stays 0.
- **M9 — Reduced motion.** *(Owner ruling: in this hotfix.)* `useReducedMotion()` from `motion/react` in `NavItem`, `SiteNavbar` and `PopoverNav`, per DESIGN.md §Motion: with reduced motion on there is no movement (no y/x offsets, height and underline jump) and fades stay.

Unchanged on purpose:
- the trigger handlers and refs from round 1, the overlay and `closeNavigation()`'s logic;
- sub-link sizing (`h-12` on Button, `h-20` on the child; 80px rows), colours and copy;
- `navContainerVariants`' `staggerChildren`.

Out of scope: the round-1 follow-ups (aria-controls/haspopup, focus-out close, popover chevron), a Radix NavigationMenu rebuild, and `eslint.config.mjs` (tracked but unused) cleanup.

## Global constraints

- **Files:** edit only `nav-item.tsx`, `site-navbar.tsx` and `popover-nav.tsx` under `src/shared/components/navigation/`. No new files, hooks, components or constants.
- **Line endings:** `nav-item.tsx` and `site-navbar.tsx` are LF. `popover-nav.tsx` is CRLF: edit it with the Edit tool only, then check `git -C .worktrees/prod diff --shortstat` shows only the intended lines.
- **Where edits happen:** in `.worktrees/prod`, after `pnpm hotfix start`. The workbench gets them through `pnpm hotfix sync`. Never stash, reset or checkout on the workbench.
- **Staging gate:** `pnpm hotfix commit` stages with `git add -A`, so `git -C .worktrees/prod status --porcelain` must list exactly the three files. Scripts, logs and screenshots stay in `$S`.
- **Edits:** anchor on code snippets, not line numbers.
- **Imports:**
  - `site-navbar.tsx`: `Link` from `next/link` goes between `motion/react` and `next/navigation`; `useLayoutEffect` goes after `useEffect` inside the React import; `useReducedMotion` joins the `motion/react` import; `BRAND_EASE` comes from `@/shared/constants/motion`, sorted with the `@/shared/constants/*` imports.
  - `nav-item.tsx` and `popover-nav.tsx`: the same rules for their imports.
  - `pnpm lint` does not auto-fix, so place them right.
- **Verification:** `pnpm hotfix check` (tsc + lint) plus the Task 0 scripts. No `pnpm build`, no DB writes, and no colour changes (so no `theme:check`).
- **Shipping:** `pnpm hotfix ship` is outward-facing, so the owner confirms first. Then run it as `HOTFIX_YES=1 pnpm hotfix ship`, because its confirmation prompt cancels without a terminal.

## Task 0 — Checks with assertions, and a baseline

1. `pnpm hotfix start`. `ss -ltnp | grep 3010` must be empty. Start `pnpm hotfix dev` in the background and note its PID.
2. Write `$S/motion-check.mjs` from `raf-probe.mjs`: the same per-frame sampler, but each sample is taken in a `setTimeout(0)` scheduled from inside the rAF, so it reads what was painted.
   - **Modes:** `touch` and `mouse` at 1366×1024; `popover` at 1024×1366 with touch; and `reduced` (any of these with `reducedMotion: 'reduce'`).
   - **Finding elements:** the panel is the element after `#nav-items-container`, and the height wrapper is whichever element carries an inline `height`. That works on both the old and the new DOM.
   - **Timing:** measured from the first changed frame after an action.
   - **Flows:**
     - touch: tap Services, tap Portfolio, tap Services, tap Services (close), tap Community within 100ms of that close, tap overlay;
     - mouse: hover Services, hover Portfolio, hover About, hover Services, leave, then hover Community within 100ms;
     - popover: open the menu, tap Services, tap Portfolio, tap Portfolio (close).
   - Each assertion prints PASS/FAIL with the offending frame.

   | # | Name | What must hold |
   |---|---|---|
   | A1 | Open at final height | On the first painted frame of an open from closed, the panel's height equals `content.offsetHeight` in that frame (±1px). |
   | A2 | No CSS lag | On every frame, the rendered height of the element with an inline `height` equals that value (±1px). |
   | A3 | Nothing outside the box | On every frame, every link with effective opacity > 0 has a visible bottom (`min(link bottom, wrapper bottom)`) ≤ the panel's bottom + 1px. |
   | A4 | No overshoot | On every frame, page load included: the panel's y ∈ [−8, 0]; the y of every nav item, panel link, CTA element and the nav row ≤ 0; the popover sheet's x ≥ 0. |
   | A5 | Calm | From the first changed frame to the last changed frame ≤ 250ms for open, switch, close and the underline. |
   | A6 | One fade per surface | On open, the content's own opacity is 1 on every frame. Panel links always have their own opacity 1 and transform `none`. In popover mode, the section items' own opacity is 1 on every frame. |
   | A7 | Underline lands under the item | The first frame where the underline width > 0 after an open from closed (the fast reopen included) has `left` equal to the item's offset (±1px). |
   | A8 | Smooth popover sections | In popover mode, the section wrapper's height changes monotonically, and the element below it (the next item) moves monotonically. |
   | A9 | Reduced motion | In reduced mode, every sampled y/x transform is 0 on every frame (opacity may change). |
3. Run all modes against `http://localhost:3010` on the unfixed code and record the output. Expected: A1–A9 mostly FAIL (A2 and A6 must FAIL in touch mode, and A8 in popover mode). Any assertion that passes on the unfixed code is reported as "regression guard only".
4. Run `node $S/verify-nav.mjs http://localhost:3010` and expect 20/20.

## Task 1 — `NavItem`

**Modify** `src/shared/components/navigation/nav-item.tsx` (LF).

- Imports: `useReducedMotion` from `motion/react`; `BRAND_EASE` from `@/shared/constants/motion`.
- Props: add `animateEntrance?: boolean` (default `true` in the destructure).
- `const reduceMotion = useReducedMotion()`.
- Effect (M6, M9); add `reduceMotion` to the dependencies:
  ```ts
  const x = clientRect.x - containerLeft
  if (width.get() === 0 || reduceMotion)
    left.jump(x)
  animate(width, clientRect.width, { duration: 0.18, ease: BRAND_EASE })
  animate(left, x, { duration: 0.18, ease: BRAND_EASE })
  ```
- Root `motion.div` (M7, M8, M9):
  ```tsx
  initial={animateEntrance ? { opacity: 0, y: reduceMotion ? 0 : -20 } : false}
  animate={{ opacity: 1, y: 0 }}
  transition={{ type: 'tween', ease: BRAND_EASE, duration: 0.4, delay: index * 0.1 }}
  ```

## Task 2 — `SiteNavbar`

**Modify** `src/shared/components/navigation/site-navbar.tsx` (LF).

- **Imports** as in Global constraints. `MotionLink` stays (the Schedule Consultation link uses it).
- **Variants:** `navContainerVariants.animate.transition`: add `type: 'tween', ease: BRAND_EASE`, and `duration: 0.5` becomes `0.4`.
- **State:**
  - `const reduceMotion = useReducedMotion()`;
  - `useMotionValue(150)` becomes `useMotionValue(0)`;
  - add `const prevSelectedItemIndexRef = useRef<number | null>(null)`;
  - add `const shownPanelRef = useRef<{ node: HTMLDivElement | null, openedAt: number }>({ node: null, openedAt: 0 })`.
- **Height effect** (M2, M5, M6, M9) replaces the existing `useEffect`:
  ```ts
  // Measured before paint, so the panel opens at its final height instead of growing into it.
  useLayoutEffect(() => {
    const prevIndex = prevSelectedItemIndexRef.current
    prevSelectedItemIndexRef.current = selectedItemIndex
    if (prevIndex === null)
      width.jump(0)

    const content = subitemsContainerRef.current
    if (!content || selectedItemIndex === null || marketingNavItems[selectedItemIndex].action !== 'readonly')
      return

    const height = content.offsetHeight
    const panelWasShowing = content === shownPanelRef.current.node
    if (!panelWasShowing || reduceMotion) {
      if (!panelWasShowing)
        shownPanelRef.current = { node: content, openedAt: performance.now() }
      subitemsContainerHeight.jump(height)
      if (!panelWasShowing)
        return
    }
    else {
      animate(subitemsContainerHeight, height, { duration: 0.18, ease: BRAND_EASE })
    }
    if (performance.now() - shownPanelRef.current.openedAt > 150) {
      content.style.opacity = '0'
      animate(content, { opacity: [0, 1] }, { duration: 0.18, ease: BRAND_EASE })
    }
  }, [selectedItemIndex, subitemsContainerHeight, width, reduceMotion])
  ```
- **`closeNavigation()`:** `animate(width, 0)` becomes `animate(width, 0, { duration: 0.18, ease: BRAND_EASE })`.
- **Nav row:** the `motion.div` with `variants={navContainerVariants}` gets `initial={reduceMotion ? false : 'initial'}`.
- **Panel** (M1, M3, M4):
  ```tsx
  <motion.div
    initial={{ opacity: 0, y: reduceMotion ? 0 : -8 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: reduceMotion ? 0 : -8 }}
    transition={{ type: 'tween', ease: BRAND_EASE, duration: 0.18 }}
    className="absolute top-[calc(100%+24px)] left-0 right-0 bg-background/80 backdrop-blur-sm border-foreground/30 shadow-2xl rounded-lg"
  >
    {/* Bridge */}
    <div className="absolute -top-6 h-6 left-0 w-full" />
    {/* The clip lives here, not on the panel, or it would clip the bridge above and break the hover path into the panel. */}
    <motion.div style={{ height: subitemsContainerHeight }} className="overflow-hidden rounded-lg">
      <div ref={subitemsContainerRef} onClick={() => { closeNavigation() }} className="flex flex-col">
        …links…
      </div>
    </motion.div>
  </motion.div>
  ```
- **Links** (M3, M5): `<Button key variant="link" className="h-12 focus-visible:ring-inset" asChild><Link href={subItem.href} className="flex items-center justify-start h-20">{subItem.name}</Link></Button>`. Drop the unused `index` map argument.
- **CTA cluster** (M7, M9):
  - Login `MotionButton` (2xl): `initial={{ opacity: 0, y: reduceMotion ? 0 : -20 }}`, `transition={{ type: 'tween', ease: BRAND_EASE, duration: 0.4 }}`.
  - The pill `motion.div` (the direct child of the outer `Button asChild`): the same `initial` and `transition`.
  - The inner capsule `motion.div`, the Schedule `MotionLink`, the phone `motion.a` and the menu `MotionButton`: remove `initial` and `animate`. Keep their `style` and the rest.
  - The comment at the pill stays as written.

## Task 3 — `PopoverNav`

**Modify** `src/shared/components/navigation/popover-nav.tsx` (CRLF: Edit tool only).

- **Imports:** `useReducedMotion` from `motion/react`; `BRAND_EASE` from `@/shared/constants/motion`; `AnimatedCollapsibleContent` from `../ui/collapsible`, placed beside the other `../ui/*` import. `AnimatePresence` stays (the sheet uses it).
- **Reduced motion:** `const reduceMotion = useReducedMotion()`.
- **Sheet:**
  ```tsx
  initial={{ opacity: 0, x: reduceMotion ? 0 : 100 }}
  exit={{ opacity: 0, x: reduceMotion ? 0 : 100 }}
  transition={{ type: 'tween', ease: BRAND_EASE, duration: 0.4 }}
  ```
- **Sections** (both groups, tpr-internal and marketing-links): replace each `<AnimatePresence>{selected === index && … && (<motion.div …>…</motion.div>)}</AnimatePresence>` with
  ```tsx
  <AnimatedCollapsibleContent open={selectedXItemIndex === index} className="space-y-2">
    {'subItems' in item && item.subItems.map(subItem => (<NavItem … animateEntrance={false} />))}
  </AnimatedCollapsibleContent>
  ```
  - Keep each group's existing sub-item `key` and `onClick`.
  - `index={subItemIndex}` becomes `index={0}`; the index now only feeds a delay that `animateEntrance={false}` never uses.
- **Top-level items:** every top-level `NavItem` also gets `animateEntrance={false}`.

## Task 4 — Verify on dev

1. `pnpm hotfix check` passes.
2. `motion-check.mjs` against localhost:3010 in every mode (`touch`, `mouse`, `popover`, `reduced`): A1–A9 PASS.
3. `verify-nav.mjs`: 20/20.
4. Screenshots in light and dark, each looked at before going on:
   - touch at 1366×1024: Services open, mid-switch to Portfolio (about 90ms after the tap), settled;
   - popover at 1024×1366: Services expanded mid-reveal and settled.
5. `git -C .worktrees/prod status --porcelain` lists exactly the three files; `git -C .worktrees/prod diff --stat` and `--shortstat` (CRLF check).

## Task 5 — Ship (the owner confirms first)

1. Commit with the trailer in the message itself:
   ```bash
   pnpm hotfix commit $'fix(navbar): calm motion — dropdown opens at its final height and resizes once, no CSS transition fight, no bounce, one fade per surface, honours reduce motion\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>'
   ```
2. Run `HOTFIX_YES=1 pnpm hotfix ship`, then wait for Vercel success on the commit (`gh api repos/OlisDevSpot/tri-pros-website/commits/<sha>/status`).
3. Run `pnpm hotfix sync`, then stop the 3010 dev server by its PID.
4. Run `motion-check.mjs` (every mode) and `verify-nav.mjs` against production.
5. The owner checks on the real iPad in both landscape (desktop nav) and portrait (menu-button panel). Once that passes, delete this plan and `2026-10-20-navbar-touch-dropdowns-hotfix.md` (both untracked).
