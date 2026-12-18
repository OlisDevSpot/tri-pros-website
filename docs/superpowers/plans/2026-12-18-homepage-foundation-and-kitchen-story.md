# Homepage: foundation and the kitchen story — Plan Tracker

> **Status**
> - Stage: written and stress-tested 2026-12-18 (two reviewers; findings folded in, Task notes), not started · issue #440, plan 1 of 2 under the Homepage redesign epic (#431)
> - Built on: nothing yet; its lane opens from the epic's branch (`docs/agents/shipping.md`, Epic plans)
> - Done: —
> - Next: Oliver gives it a priority and says build
> - Open: the round-fifteen entrance pace waits on Oliver's read (HP-D2); the items under Open questions
> - Blocked: —

**Spec:** `docs/superpowers/specs/2026-12-18-homepage-redesign-design.md`: §2, §3 rows 1 and 2 and the phone bottom bar, §4 whole, §6, §7, and the plan-1 rows of §8.

**Tracker of the epic:** `docs/plans/2026-12-18-homepage-redesign-epic.md` (the decisions, by ID).

**Mock:** `tri-pros-homepage-mock.html` in Downloads `tri-pros-homepage-patterns/` (round fifteen); sources and measuring scripts in `~/claude-archive/2026-12-17-homepage-patterns/`. Read for look and timing; none of its code is ported.

**What ships when this plan is done:** on the epic's branch, the homepage is the tightened hero with its entrance, then the kitchen story, then today's sections unchanged (plan 2 replaces them). Wheel easing is on every public page. Nothing reaches `main` before the epic's checkpoint.

## Tasks

Every task ends with its own check on the lane's preview (`docs/agents/shipping.md`, Verify): no session starts a dev server, and `pnpm build` is never run. The draft PR opens with task 1 so the preview exists from the start.

- [ ] **1. Prove the scroll engine on the installed Motion** (§4.2, last bullet)
   - Read from the installed code, 2026-12-18: Motion 12.43 hands a scroll-driven value to the browser only for `opacity`, `clipPath`, `filter`, `transform` and `backgroundColor`, only on an HTML element (`motion-dom/.../render/VisualElement.mjs`, `bindToMotionValue`), and with a `target` only when the offset is one of its view-timeline presets (`framer-motion/.../value/use-scroll.mjs`, `canAccelerateScroll`). `x`, `y` and `scale` as separate values, a chained `useTransform`, a function transformer and an SVG element all fall back to the main thread.
   - So each moving element takes one `transform` string from one `useTransform`, and a label's line is an HTML element, not SVG. What the spike still has to settle is where progress comes from: `useScroll({ target })` with a preset offset, or the page's own scroll with each scene's start and end worked out from its position (what the mock did).
   - A throwaway route in the lane with one sticky stage under the nav bar, tried both ways at the real offsets: the desktop one (the story starts under the hero, task 8) and the phone one (moves as it enters). Pass: the browser's animation trace shows every animation on the compositor.
   - The result goes in Task notes and into the spec's §4.2; the route is deleted.
- [ ] **2. The measuring script** (§7)
   - `scripts/perf/homepage-motion-check.mjs --url <preview> [--viewport] [--bypass <secret>]`, shaped like `scripts/perf/layout-probe.mjs` (flags, no sign-in, no `.env.local`); the preview's bypass secret as `shipping.md` gives it.
   - Checks, each printing pass or fail with its numbers: the entrance filmstrip and its gaps, also at a CPU slowed four times; layout shift on load; the animation trace over a full scroll; the wheel step; the early scroll (wheel and swipe at 0.25, 0.5, 1 and 2s); the badge count per phone size; desktop label overlaps at the six sizes of §7; the timeline dot never ahead of the lit word (PS-D31); a fast scroll there and back; no sideways scroll; LCP. Traces and CPU slowing are Chromium only.
   - Starts from the mock's scripts (`film13`, `ent12`, `comp13`, `load9`, `lab11`, `pins10`, `early15`).
   - Check: run against today's homepage on the preview; the checks that can apply report numbers.
- [ ] **3. Wheel easing on every public page** (PS-D35, HP-D4, §4.3)
   - `package.json`: `lenis` pinned at `1.3.30`, the version amended-path runs.
   - `src/shared/components/navigation/page-glide.tsx`, ported whole from amended-path's `src/shared/components/shell/page-glide.tsx`: `lerp`, `smoothWheel`, `syncTouch: false`, `anchors`, `stopInertiaOnNavigate`, `autoToggle`, `autoRaf`, `allowNestedScroll`, the reset on a new page (its `use-new-page` hook comes too, into `src/shared/hooks/`), dynamic import, fine pointer and no reduced motion only.
   - `src/app/(frontend)/globals.css`: the `html.lenis` and `html.lenis-autoToggle` rules. amended-path's `height: auto` lines are checked against this app's `html` and `body`, which both set `height: 100%` and a WebKit safe-area `min-height`: the page must not change height when Lenis loads.
   - `src/app/(frontend)/(site)/layout.tsx`: mounted once. It is installed before any scene binds (HP-D7).
   - Check: every public page scrolled once on the preview, the contact hero's inner scroller, the experience page's `#inquiry` link and a dialog from `GlobalDialogs` with a Select open included; an inner scroller that misbehaves gets `data-lenis-prevent`. A route change mid-glide lands at the top. The pages checked are listed in Task notes.
- [ ] **4. The homepage's photos for this plan** (HP-D1, HP-D3)
   - `public/home/wall/`: the twelve sized before-kitchens from `~/claude-archive/2026-12-18-homepage-epic/staged/home/wall/`. The two funnel photos are read where they are.
   - `public/home/hero-*.webp`: today's hero photo at the widths it is shown at. `next.config.ts` sets `images.unoptimized`, so `next/image` would emit one file and no `srcset`: the hero is an `<img srcSet sizes fetchPriority="high">` in the server's HTML, with today's scrim as an overlay.
   - Check: each file's size and dimensions listed in Task notes; LCP from the script.
- [ ] **5. Constants and the pure functions**
   - `src/features/landing/constants/home-entrance.ts`: the named pieces in order, each with its start and the gap between repeats (the round-fifteen times, §4.4).
   - `src/features/landing/constants/home-kitchen-story.ts`: the lines, the two photos, the wall's fourteen photos in their phone and desktop columns, each badge's label and spot as a fraction of the photo, the timeline's numbers (§4.2), and the sampled stops of each growing window (a frame's scale and its child's inverse are not linear in between, so both are sampled, never interpolated from two ends).
   - `src/features/landing/lib/entrance-delay.ts` and `src/features/landing/lib/place-photo-labels.ts`: pure functions, no React.
   - The proof row's one-decimal ratings: `REPUTATION` in `src/features/meeting-flow/constants/who-we-are-slides.ts` already derives them; it moves to `src/shared/constants/company/` and both read it.
   - Check: `pnpm tsc`; the label placer run by the script at the six desktop sizes and five phone sizes with no overlap.
- [ ] **6. Scroll building blocks, and the page mounted** (§4.2, §4.6, HP-D7)
   - `src/features/landing/ui/components/home/scroll/`: the pinned stage, the growing window, the circle, the wipe, the scroll-lit sentence. One component per file.
   - The stage sticks under the nav bar with `--navbar-bottom` and sizes with `svh`. Only `opacity`, `transform` and `filter` move. No `clip-path`.
   - Each block's state before any script runs, and under reduced motion, is CSS: the layout switch at `lg` and the reduced-motion page are media queries, never a hook's first render (`useIsBelowLg` and `useMediaQuery` return false on the server). Where a timeline differs by layout, `useIsBelowLg` is reused; reduced motion in script is `useReducedMotion()`.
   - `src/app/(frontend)/(site)/page.tsx`: the hero, an empty kitchen-story section on the blocks, then today's sections. From here every task is seen on the preview.
   - Check: the animation trace on the preview; with scripts blocked the section shows its opening state.
- [ ] **7. The hero, tightened, with its entrance** (PS-D9, PS-D17, PS-D21, HP-D2, HP-D5, §4.4)
   - `home-hero.tsx` becomes a server component: `'use client'` and its `motion` wrappers go; the file-level constants go; the proof row (Google, Yelp, BBB; the GoGreen mark is not drawn until the trust proof plan, #432, ships its constant) sits above the buttons on a phone; "In-home · no obligation"; the heading split into words.
   - `globals.css`: `entrance-piece` as a utility, its keyframes declared beside the theme's other keyframes (`@theme inline`), its easing a variable every page can read (`--ease-brand` exists only inside `.funnel-light` today), its reduced-motion rule inside. The keyframes animate `transform`; a piece centred with Tailwind's `translate` keeps its place.
   - Each piece is `className="entrance-piece"` and `style={entranceDelay(piece, i)}`, on a wrapper: never on an element that Motion also moves (hover, a looping hint).
   - The social icons: `src/shared/components/company-social-buttons.tsx` fades in by Motion after one second today and is also used by the proposal page (`trusted-contractor.tsx`). Its own fade becomes optional, off in the hero, unchanged for the proposal page.
   - The nav bar: `src/shared/components/navigation/site-navbar.tsx` drops its three pieces in by Motion today, on every public page. See Open questions.
   - A page that opens part-way down (a `#` link, a restored scroll) plays no entrance (§6): one inline check before first paint sets a class that switches the utility off.
   - The heading's and paragraph's words and the button's words are the facts plan's (#427); this task does not edit them.
   - Check: the entrance filmstrip, layout shift and early scroll from the script, phone and desktop, dark and light.
- [ ] **8. The kitchen story, desktop** (PS-D14, PS-D20, PS-D31, PS-D33, HP-D1)
   - `src/features/landing/ui/components/home/kitchen-story/`: the section, the wall, the photo, the captions, the badges, the timeline.
   - **Under the drape.** On a desktop the hero is out of the flow (`lg:absolute lg:inset-0 z-50`) and lifts away as the page scrolls; the section after it starts at the top of the page, behind it. The story therefore spends its first tenth as a lead-in: its timeline's zero is where the hero has cleared, and the stage is not shown at the very top of the page, where it would show through the hero's frame. This is what the mock does. On a phone the hero is in the flow and there is no lead-in.
   - The wall: three columns of five, five and four; the story's photo is one of its tiles and grows out of it.
   - The timeline's four stops are buttons that scroll to their part, through Lenis when it is on.
   - A photo that fails to load leaves the stage dark with its captions readable; a wall list under twelve photos shows the still fallback of §6.
   - Check: desktop label overlaps at six sizes, the timeline dot, the fast scroll, the trace; a resize mid-story lands on the same fraction.
- [ ] **9. The kitchen story, phone** (PS-D24–PS-D26, PS-D37, §4.5)
   - One container that stays full screen; two columns of seven; the after photo pans while each badge shows at its dot; the re-timed scroll (1120vh). Starts moving as it scrolls into view.
   - Check: the badge count at the five phone sizes; a rotation mid-story.
- [ ] **10. Phone bottom bar** (PS-D11)
   - `phone-action-bar.tsx`: Call and Free Consultation, shown once the hero's buttons have scrolled away. The link is `ROOTS.landing.contact()` until plan 2 builds the closing section (a typed path fails the `project/no-raw-nav-paths` lint rule); the number comes from `contactInfo` through `toDialString`, as `funnel-sticky-header.tsx` does.
   - Check: at 390×780 and 390×640, with the safe area; never over the hero's own buttons.
- [ ] **11. Checks, whole** (§7)
   - `pnpm tsc`, `pnpm lint`, `pnpm theme:check`.
   - The script on the preview at the five sizes, dark and light: every §7 row that names the hero, the entrance, the wheel or the kitchen story. Reduced motion at 390×780 passes when nothing is pinned, nothing moves by itself and every line of the story is on the page in order.
   - `docs/codebase-conventions/frontend-stack.md` says hero animations run on mount and everything else uses `useInView`; it is brought in line with the spec.
   - Oliver scrolls the story on his iPhone and an Android.

## Task notes

- **Stress test, 2026-12-18.** Checked against the code and folded into the tasks: the story's place under the desktop hero (task 8); what Motion 12.43 hands to the browser (task 1); the non-linear growing window (task 5); the nav bar and the social icons as shared components (task 7, Open questions); the full Lenis set-up of the reference (task 3); a check per task and the page mounted early (task 6); the missing §7 and §6 rows (tasks 2, 7, 8); the lint rule on typed paths (task 10).
- **Other work in the same files:** the proposal page lane (issue #433) adds tokens to `globals.css`; plan 2 edits `page.tsx`, `phone-action-bar.tsx` and the measuring script; the facts plan (#427) will edit `home-hero.tsx` and has no plan file yet.

**Not in this plan:** every section below the kitchen story, the hammer cursor, the closing form, deleting the old sections (plan 2); the hero's wording and the true numbers (the facts plan, #427); reviews from Google and the GoGreen constant (the trust proof plan, #432).

## Open questions

- **The nav bar's entrance.** The approved sequence opens with the nav's three pieces arriving by CSS. The nav bar is shared: changing its entrance changes it on every public page, where today it drops in by Motion (0.4s apart). Proposed: change it for every public page, since it is one bar. The other way is to leave the bar as it is and start the hero's sequence under it.
- The round-fifteen entrance pace: Oliver has not read it yet. A change is an edit to `home-entrance.ts`.
- Smoothness on a real phone is unknown until task 13; if Safari on an iPhone falls back to Motion's own scroll listener and stutters, the fix is shaped then.

## Rulings

| # | Ruling | Owner's words | Date |
|---|---|---|---|
