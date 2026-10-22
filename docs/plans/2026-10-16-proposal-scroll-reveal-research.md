# Proposal page: scroll reveals, sticky group chips, chapter progress (research)

Installed: `motion` 12.43.0 (→ `framer-motion` 12.43.0, `motion-dom` 12.43.0), React 19.2.4, Next 15.5.9.
Claims marked **[src]** were read in `node_modules/.pnpm/*/dist` for that exact version.

## Question

The homeowner proposal scrolls inside one element, `#proposal-container`
(`src/features/proposal-flow/ui/components/proposal/index.tsx`; its element is published as
state through `useScrollRoot()` in `contexts/scroll-context.tsx`). The top bar (`h-14`) sits
**outside** that scroller; the phone/tablet `ChapterNav variant="tabs"` is `sticky top-0 z-10`
**inside** it. For one chapter with 4 groups of 2–5 rows we want: (a) desktop stagger-in per
group via a generic `<RevealGroup>/<RevealItem>`; (b) phone/tablet sticky group chips that follow
the scroll, scroll to a group on tap, and show progress; (c) reduced motion and SSR/JS-failure
both leave every row visible with no transform.

## Recommendation

1. **Detect per group, animate per item.** `RevealGroup` runs one `useInView` on itself and passes
   a variant label down; `RevealItem`s only carry variants. Stagger with
   `delayChildren: stagger(s)` (`staggerChildren` is `@deprecated` in 12.43 types **[src]**).
2. **Visible unless armed.** Render `initial={false}` + `animate="visible"`, so SSR HTML and a
   JS failure show everything at rest. After mount, a layout effect "arms" the group (switches it
   to `hidden` instantly) only if it is below the fold and reduced motion is off. A reader never
   sees content disappear, and reduced motion never arms.
3. **`root` is a prop** (`RefObject<Element | null>`, default = viewport) so the component is
   generic. The proposal adapts its state element: `useMemo(() => ({ current: rootEl }), [rootEl])`.
4. **Progress** = `useScroll({ container, target: chapterRef, offset })` → `useSpring` → `scaleX`,
   mounted only once `rootEl` exists, with `relative` added to `#proposal-container`.
5. **Active chip** = the last group whose top has crossed a fixed line under the sticky bars,
   measured on rAF-throttled scroll (4 rects). Tap locks the active chip until `scrollend`, with a
   timeout fallback for iOS < 26.2.
6. **Chips stick at the tabs' height, not the top bar's.** The top bar is outside the scroller,
   so the offset is relative to the scroller's top edge, under the sticky tabs bar.

```tsx
// shared/components/reveal/reveal-group.tsx (sketch)
'use client'
import type { HTMLMotionProps, Variants } from 'motion/react'
import type { RefObject } from 'react'
import { motion, stagger, useInView, useIsomorphicLayoutEffect } from 'motion/react'
import { useRef, useState } from 'react'

interface RevealGroupProps extends HTMLMotionProps<'div'> {
  root?: RefObject<Element | null> // ancestor scroller; omit for window
  amount?: number | 'some' | 'all' // share of the group visible before it reveals (default 0.2)
  margin?: string // IntersectionObserver rootMargin, e.g. '0px 0px -10% 0px'
  staggerS?: number // seconds between items (default 0.06)
}

const ITEM: Variants = {
  hidden: { opacity: 0, y: 12, transition: { duration: 0 } }, // arming is instant
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } },
}

export function RevealGroup({ root, amount = 0.2, margin, staggerS = 0.06, ...props }: RevealGroupProps) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { root, amount, margin, once: true })
  const [armed, setArmed] = useState(false)
  const checked = useRef(false)
  useIsomorphicLayoutEffect(() => {
    const el = ref.current
    if (checked.current || !el) return
    checked.current = true
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const bottom = root?.current?.getBoundingClientRect().bottom ?? window.innerHeight
    if (el.getBoundingClientRect().top >= bottom) setArmed(true) // never hide what is on screen
  }, [root])
  const variants: Variants = { hidden: {}, visible: { transition: { delayChildren: stagger(staggerS) } } }
  return <motion.div ref={ref} initial={false} animate={armed && !inView ? 'hidden' : 'visible'} variants={variants} {...props} />
}

export function RevealItem(props: HTMLMotionProps<'div'>) {
  return <motion.div variants={ITEM} {...props} />
}
```

Proposal usage: `const rootRef = useScrollRootRef()` (a thin memo over `useScrollRoot()`), then
`<RevealGroup root={rootRef}>…<RevealItem/>…</RevealGroup>`. If the repo wants one reveal family,
fold this in beside `shared/components/presentation/reveal.tsx`, which is slide-bound. That
component also renders `hidden` at SSR whenever its slide is not yet in view. Reuse
`REVEAL_VARIANTS`/`BRAND_EASE` from `presentation/motion.ts` instead of the inline values above.

## Findings

### 1. In-view API for a custom scroll container

- `viewport.root` and `useInView`'s `root` are both **`RefObject`**, not elements:
  `ViewportOptions { root?: { current: Element | null }; once; margin; amount }` (motion-dom
  d.ts) and `UseInViewOptions { root?: RefObject<Element | null>; once; amount; initial }`
  **[src]**. Docs: "pass the `ref` of another scrollable element to the `root` option."
- `whileInView` (InViewFeature) re-creates its observer when the `root` **object identity**
  changes (`hasViewportOptionChanged` compares `root` with `!==`) **[src]**. A memoised
  `{ current: rootEl }` that changes when `rootEl` goes from null to the element therefore
  re-observes against the right root. `useInView` re-runs its effect on `[root, ref, margin, once, amount]` **[src]**.
- Before `rootEl` is set, the root is `undefined` (the document viewport). The scroller fills the
  viewport below the top bar, so the first check is close enough, and the next render corrects it.
- `amount` maps to the IO `threshold` (`some` = 0, `all` = 1, or a number). `margin` maps to
  `rootMargin` **[src]**. MDN: root must be "an ancestor of the intended target". A wrong root
  never intersects, so an armed group would stay hidden. Keep the root explicit.
- Choose between the APIs: `whileInView` suits a single element that has a real `initial`.
  `useInView` returns a boolean, which `RevealGroup` needs to combine with `armed`. `inView()` is
  the imperative DOM version (`inView(sel, cb, { root })`), not needed here.
- Performance: `whileInView` shares **one IntersectionObserver per (root, threshold+margin)** across
  all motion elements (`observers.mjs` WeakMap keyed by root, then `JSON.stringify(options)`)
  **[src]**. `useInView` calls `inView()` per hook. With 4 groups that is 4 cheap observers, and
  items run no observers at all. Animate only `opacity`/`transform`.
- Stagger: the parent's `visible` variant carries `transition: { delayChildren: stagger(0.06) }`.
  Children with only `variants` inherit the parent's label. `stagger(duration, { startDelay, from, ease })` **[src]**.

### 2. Chapter / group progress

```tsx
function ChapterProgress({ root, target }: { root: RefObject<HTMLElement | null>, target: RefObject<HTMLElement | null> }) {
  const { scrollYProgress } = useScroll({ container: root, target, offset: ['start start', 'end end'] })
  const scaleX = useSpring(scrollYProgress, { stiffness: 300, damping: 40, skipInitialAnimation: true })
  return <motion.div aria-hidden className="h-0.5 origin-left bg-foreground" style={{ scaleX }} />
}
// mount only when the scroller exists: {rootEl && <ChapterProgress root={rootRef} target={chapterRef} />}
```

- **Container must be positioned.** `scroll()` warns once: "Please ensure that the container has a
  non-static position, like 'relative'…" **[src]**. `#proposal-container` has no `relative` today,
  so add it. `scrollToChapter` uses `scrollIntoView`, which the offsetParent change does not affect.
- **Pending refs throw in dev.** `useScroll` starts in a layout effect. If `container.current` is
  still null it retries in an effect + microtask. Then `invariant(..., "Container ref is defined
  but not hydrated")` **throws** outside production (`motion-utils` errors.mjs) **[src]**. The
  proposal root is React state set by a callback ref, so gate the component on `rootEl`.
- `target` is measured by layout position, and transforms are ignored (docs). The offset syntax is
  `"<target point> <container point>"` with names, 0–1, px, %, or vh. Use a px container point (e.g.
  `'start 96px'`) to count from under the sticky bars.
- `trackContentSize` defaults to `false`: progress does not update for content height changes
  (images, collapsibles) "until the next scroll event" (docs; option present in d.ts **[src]**).
- With `target` + a mappable offset, 12.43 may hand the value to a `ViewTimeline`
  (`canAccelerateScroll`) **[src]**. Feed `useTransform`/`useSpring` outputs to `scaleX`/`opacity`.
- `skipInitialAnimation` on `useSpring` exists in 12.43 **[src]** and avoids a spring-in from 0 on mount.
- Per-group progress inside the chips uses the same hook with `target = groupRef`, one per chip.
- Hydration: the motion values start at 0 on both server and client, so the render matches.

### 3. Sticky chips inside an overflow container

- MDN: sticky offsets are "relative to its nearest scrolling ancestor". An ancestor with `overflow`
  `hidden | scroll | auto | overlay` counts even if it does not actually scroll. **Every ancestor
  between the chips and `#proposal-container` must keep `overflow: visible`.** If you need to clip,
  use `overflow: clip`, which per MDN "is not a scroll container" and is skipped.
- The chips stay stuck "until meeting the opposite edge of [their] containing block". Make the
  chips a direct child of the **chapter wrapper** that spans all 4 groups, not of a group.
- `top` must be non-auto. **Correction to the brief:** because the top bar is *outside* the
  scroller, `top` is measured from the scroller's own top edge, so do **not** add the top-bar
  height. Under 1100px the tabs bar is already stuck at `top-0` inside the scroller (`min-h-11` +
  1px border ≈ 45px; measure it). The chips need `top: <tabs height>`, best as one CSS variable
  on `#proposal-container` (≈45px under the `@min-[1100px]/proposal` breakpoint, 0 at the rail).
  Stack the chips below the tabs (`z-[9]` vs `z-10`).
- Tap-to-scroll: give each group `scroll-margin-top: tabs + chips` (sections already use
  `scroll-mt-12` for the tabs alone) and reuse `scrollIntoView({ block: 'start', behavior })`
  as `lib/scroll-to-chapter.ts` does.
- Active tracking ("the group crossing a fixed line wins"):
  ```ts
  // line = tabs + chips height (px below the scroller's top)
  const onScroll = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0
    if (lock.current) return
    const top = root.getBoundingClientRect().top + line
    let id = ids[0]
    for (const g of groups) if (g.getBoundingClientRect().top <= top) id = g.id
    if (root.scrollTop + root.clientHeight >= root.scrollHeight - 2) id = ids.at(-1)! // short last group
    setActive(id) }) }
  root.addEventListener('scroll', onScroll, { passive: true })
  ```
  A 1px IntersectionObserver band built from rootMargin also works. Its px margins depend on root
  height, so you would need a ResizeObserver; 4 rect reads per frame are simpler.
  The existing `shared/hooks/use-active-section.ts` uses a "highest ratio wins" heuristic, and its
  effect depends on `activeId`, so it rebuilds the observer on every change. It is not a
  fixed-line tracker, so don't reuse it for chips without changing it.
- Programmatic scroll: on tap set `lock.current = id`, `setActive(id)`, then scroll. Release the
  lock on the root's `scrollend` (MDN: fires "when the scroll position has no more pending
  updates"; **no event if the position did not change**). Browser compatibility data: Chrome 114,
  Firefox 109, **Safari / iOS 26.2**. Fallbacks: a scroll-idle debounce (~150ms) when
  `!('onscrollend' in root)`, a ~1s safety timeout (covers the no-scroll case), and release on
  `pointerdown`/`wheel`/`touchstart` so a user grab wins.
- Keep the chip strip itself horizontally centred with `strip.scrollTo({ left })`, as
  `ChapterNav` does. `scrollIntoView` would also move the vertical scroller.

### 4. Reduced motion and SSR-safe initial state

- `MotionConfig reducedMotion="user"` "disable[s] transform and layout animations, while preserving
  … `opacity`" (docs), so fades and their stagger delays still play. That alone does not meet (c),
  which `splash-screen.tsx` already notes. Use it as a page-level safety net and also never arm.
- `useReducedMotion()` in 12.43 returns `prefersReducedMotion.current`, which is **`null` on the
  server** (`initPrefersReducedMotion` returns early when there is no window) and a boolean on the
  client **[src]**. Branching render output on it can cause a hydration mismatch. The source keeps
  the first value in `useState` with a `TODO` about live updates, so it does **not** re-render on
  a setting change, although the docs say it "will actively respond to changes" **[src]**. Read
  `matchMedia` inside the effect, as the sketch does.
- `initial={false}` makes the first render use the `animate` target ("Server will output …" docs),
  so `initial={false}` + `animate="visible"` puts `opacity:1`/no transform into the SSR HTML.
  Children inherit the parent's `initial`/`animate` through variants. Only the post-mount arm
  hides anything, and only below the fold.
- The alternative from React docs is two-pass rendering (`isClient` set in an Effect). It costs
  "an additional pass … right after hydration" and React warns it "makes hydration slower".
  Arming one boolean per group is the same idea scoped to 4 components.
  `useIsomorphicLayoutEffect` is exported by `motion/react` **[src]**.

### 5. CSS scroll-driven animations (`animation-timeline: view()`)

MDN marks `view()` "Limited availability" (not Baseline). Browser compatibility data:
Chrome 115, **Safari / iOS 26** (Sept 2025), Firefox 159 (beta, release 2026-10-27). `view()`
binds to the *nearest scroll container* automatically, so no root plumbing is needed, and an
unsupported browser simply shows content at rest. That makes it a good no-JS enhancement inside
`@supports (animation-timeline: view())` + `@media (prefers-reduced-motion: no-preference)`.
It is not a drop-in for (a): it is **scroll-scrubbed**, not triggered. Rows fade back out when
scrolled up, there is no `once`, and a stagger must be faked with per-item `animation-range`
offsets. iPads on iOS < 26 get no motion. Keep motion for the reveal, and consider `view()`/
`scroll()` timelines for the progress bar if you want zero JS there.

## Unverified

- That flipping `animate` from `visible` to `hidden` in a layout effect never paints one visible
  frame. It would only affect below-the-fold content, so it is harmless if it does; check in a
  Playwright trace.
- Whether `scrollIntoView({ behavior: 'smooth' })` on `#proposal-container` fires `scrollend` on
  iOS 26.2 Safari; MDN only says "other APIs" count.
- The exact tabs-bar height (≈45px). Measure it rather than hard-coding it.
- Whether the Why Tri Pros chapter has an `overflow-*` ancestor today (only `index.tsx` was read);
  grep the chapter component before building.
- React docs mention `use(browser())` as an alternative to the `isClient` Effect. It is not checked
  against React 19.2.4, so don't rely on it.
- The ViewTimeline acceleration path inside a custom container was read in source, not tested.

## Sources

- https://motion.dev/docs/react-scroll-animations (whileInView, `viewport.root`, `useInView`, progress bar)
- https://motion.dev/docs/react-use-scroll (container, target/offset, trackContentSize, useSpring)
- https://motion.dev/docs/react-use-spring (`skipInitialAnimation`)
- https://motion.dev/docs/inview (`root` option)
- https://motion.dev/docs/react-accessibility · https://motion.dev/docs/react-use-reduced-motion
- https://motion.dev/docs/vue-transitions (`delayChildren: stagger()`, shared transition model)
- Installed source: `node_modules/.pnpm/framer-motion@12.43.0…/dist/es/{value/use-scroll.mjs,utils/use-in-view.mjs,motion/features/viewport/*.mjs,utils/reduced-motion/use-reduced-motion.mjs,render/dom/scroll/on-scroll-handler.mjs}`, `motion-dom@12.43.0/dist/index.d.ts`, `motion-utils@12.39.0/dist/es/errors.mjs`
- https://developer.mozilla.org/en-US/docs/Web/CSS/position (sticky)
- https://developer.mozilla.org/en-US/docs/Web/CSS/overflow (`clip` is not a scroll container)
- https://developer.mozilla.org/en-US/docs/Web/API/IntersectionObserver/IntersectionObserver
- https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollend_event
- https://developer.mozilla.org/en-US/docs/Web/CSS/animation-timeline/view
- https://bcd.developer.mozilla.org/bcd/api/v0/current/css.properties.animation-timeline.view.json · …/api.Element.scrollend_event.json
- https://react.dev/reference/react-dom/client/hydrateRoot (two-pass rendering)
