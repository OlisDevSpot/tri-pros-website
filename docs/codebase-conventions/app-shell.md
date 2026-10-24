# App Shell — PWA, Safe Area, Layout, Scroll Ownership

The Tri Pros app runs as a Next.js App Router web app **and** a PWA (installed on iOS / Android home screens). The shell rules below keep the install experience working — they cover viewport configuration, iOS safe-area handling, the full-height layout chain, and where scroll is allowed to live.

When in doubt: **container extends edge-to-edge (background fills); content is padded.** Safe-area padding goes on the inner content wrapper, never on the container that paints the background.

## Rules

### viewport-fit-cover-plus-black-translucent

`src/app/(frontend)/layout.tsx` exports a `viewport` config with:

```ts
export const viewport: Viewport = {
  themeColor: '#03AFED',
  viewportFit: 'cover',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
}
```

`viewportFit: 'cover'` lets the document paint behind the notch + home indicator. Combined with `black-translucent` status-bar style in the PWA manifest, iOS pushes the document up under the status bar.

**Why**: PWAs need the canvas to bleed under the status bar so brand backgrounds extend edge-to-edge.
**Reference impl**: `src/app/(frontend)/layout.tsx`
**Enforced by**: convention (Next.js merges this with the manifest)

### html-height-fix-for-webkit-191872

In `globals.css`, the document root must compensate for [WebKit bug #191872](https://bugs.webkit.org/show_bug.cgi?id=191872): with `viewport-fit=cover` + `black-translucent`, iOS pushes the document UP behind the status bar but does **not** increase document height, creating a bottom gap on initial load equal to `safe-area-inset-top`.

```css
html {
  height: 100%;
  min-height: calc(100% + env(safe-area-inset-top));
}
body {
  height: 100%;
}
```

`body { height: 100% }` (not `min-height`) is critical — children using `h-full` can only resolve against an explicit `height`, not `min-height`.

**Why**: unresolved WebKit bug from 2018; CSS-only workaround required for initial paint on iOS PWA.
**Reference impl**: `src/app/(frontend)/globals.css`
**Enforced by**: convention

### safe-area-padding-on-content-not-container

The "sidebar golden rule" — and the same rule every dialog, sheet, navbar, and layout shell follows:

> Container extends edge-to-edge (background fills). Content is padded.

Padding goes on the **inner content wrapper**, NOT on the container that paints the background. This way:
- Gradient/background continues behind the notch (no gap, no clipping)
- Interactive content starts below the notch
- On devices without a notch, `env(safe-area-inset-top)` resolves to `0px` — zero impact

| Surface | Element | Padding |
|---|---|---|
| Dashboard layout | Content wrapper div | `pt-[env(safe-area-inset-top)]` |
| Proposal flow | Content column inside `ScrollRootProvider` | `pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]` |
| Sidebar (desktop) | `SidebarHeader` / `SidebarFooter` | CSS on data-slot selectors in `globals.css` |
| Sidebar (mobile sheet) | Sheet inner div | CSS in `globals.css` |
| Site navbar | Inner content wrapper | `pt-[env(safe-area-inset-top)]` |
| Popover nav | Content wrapper | `pt-[calc(env(safe-area-inset-top)+1rem)]` |
| Base modal (mobile) | `DialogContent` | `pt-[max(env(safe-area-inset-top),1rem)]` + `pb-[max(env(safe-area-inset-bottom),1rem)]` |
| Sheets | `SheetContent` | CSS on `[data-slot='sheet-content']` in `globals.css` |

All CSS-based safe-area rules live in `globals.css` under the "PWA safe-area insets" section.

**Why**: backgrounds must paint edge-to-edge for the install experience to feel native; interactive content must clear the notch / home indicator.
**Reference impl**: `src/app/(frontend)/globals.css`, `src/app/(frontend)/dashboard/layout.tsx`, `src/shared/components/dialogs/modals/base-modal.tsx`
**Enforced by**: convention (CSS lives in `globals.css`; component-level wrappers apply Tailwind utilities directly)

### dashboard-layout-shape-fixed

The dashboard layout has one canonical shape. Do not refactor without reading the Anti-patterns list below.

```jsx
<PwaLaunchReady />                                       {/* the launch cover lifts when this layout commits */}
<ServiceWorkerRegistrar />                               {/* one registration owner; the push hook shares it */}
<SidebarProvider>                                        {/* height: 100% via CSS */}
  {hasSessionCookie && (
    <SidebarSessionBoundary fallback={<AppSidebarSkeleton />}>  {/* Suspense that re-renders on sidebar context changes */}
      <DashboardSessionSidebar />                        {/* → AppSidebar: fixed inset-y-0; owns its safe areas */}
    </SidebarSessionBoundary>
  )}
  <SidebarInset className="h-full min-w-0 overflow-hidden">
    <div className="flex-1 min-h-0 pt-[env(safe-area-inset-top)]">
      {hasSessionCookie
        ? (
            <Suspense fallback={<DashboardContentSkeleton />}>
              <DashboardSessionContent>{children}</DashboardSessionContent>
            </Suspense>
          )
        : <DashboardSignIn />}
    </div>
    {hasSessionCookie && (
      <Suspense><DashboardSessionMobileNav /></Suspense> {/* → DashboardMobileNav: floating dock, bottom max(1rem, safe area) */}
    )}
  </SidebarInset>
</SidebarProvider>
```

**Critical rules**:
- The content wrapper div has **NO** `overflow-y-auto` — pages own their own scrolling. Layout-level overflow causes scrollbar flashes during loading-skeleton transitions.
- The `flex-1` div MUST be outside `<Suspense>` — Suspense doesn't create a DOM node in the flex layout.
- `min-h-0` on the flex child allows it to shrink below content size.
- `overflow-hidden` on `SidebarInset` prevents double scrollbars.

**Why**: every deviation tried (layout-level scroll, lifting Suspense up, removing `min-h-0`) has caused a visible regression. Lessons paid for in PR pain.
**Reference impl**: `src/app/(frontend)/dashboard/layout.tsx`
**Enforced by**: convention (no enforcement mechanism — guard via review)

### stage-routes-opt-out-with-data-stage

A route that must render edge to edge inside the dashboard (today: the meeting flow, `/dashboard/meetings/[meetingId]`) marks its root element with `data-stage`. Two selectors react to it; `layout.tsx` does not change:

- `src/app/(frontend)/globals.css` — `page-insets` (the template `<main>`'s class) sets every inset to 0 while a stage is inside it, so the page padding and every bleed disappear.
- `src/app/(frontend)/globals.css` — `[data-slot='sidebar-inset']:has([data-stage]) [data-slot='dashboard-mobile-nav'] { display: none }` hides the mobile bottom nav for that route.

The stage route then supplies its own gutters where it wants them (the meeting flow's page steps do; its presentation does not) and its own safe-area bottom padding.

**Why**: the dashboard layout shape is fixed (rule above). A route group or a nested layout would fork the shell or remount the sidebar; a pathname-aware template couples the template to routes. One attribute plus two `:has()` selectors keeps one layout and one template.
**Reference impl**: `src/features/meeting-flow/ui/components/shell/stage-frame.tsx` (root `data-stage`)
**Enforced by**: convention

### proposal-flow-layout-shape-fixed

The proposal flow has its own canonical shape — a full-height `bg-background` shell, scroll root context, one padded column:

```jsx
<AbilityProvider user={…} rules={…}>
  <ProposalSplashScreen isAuthenticated={…} />
  <GlobalDialogs />
  <ProposalFlowShell> {/* relative h-full flex flex-col overflow-hidden bg-background */}
    <ScrollRootProvider>
      <div className="flex min-h-0 grow flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
        <Suspense fallback={<ProposalFlowLoadingState />}>{children}</Suspense>
      </div>
    </ScrollRootProvider>
  </ProposalFlowShell>
</AbilityProvider>
```

The layout renders no navbar and no container: the proposal page brings its own top bar (`ProposalTopBar`) and its own gutters. Same safe-area discipline: the shell paints the background behind the notch; the inner column carries the insets.

**Why**: same as `dashboard-layout-shape-fixed` — every reshape has produced a regression.
**Reference impl**: `src/app/(frontend)/proposal-flow/layout.tsx`
**Enforced by**: convention

### pages-own-their-scroll

The shell layouts above NEVER set `overflow-y-auto`. Individual pages own their scrolling — most commonly via an inner `<div className="h-full overflow-y-auto">` wrapping the page body.

**Why**: layout-level scroll containers cause scrollbar flashes during page transitions when loading skeletons briefly overflow. Page-owned scroll has stable scrollbar behavior.

A shell that sets `data-no-gutter-stable` must make the document unable to scroll (`relative h-full overflow-hidden`), and own exactly one scroller; otherwise an absolutely placed element (an `sr-only` span) escapes it and the body grows a second scrollbar.
**Reference impl**: any agent-dashboard view in `src/features/agent-dashboard/ui/views/`
**Enforced by**: convention

### page-insets-and-bleed

The template `<main>` pads by `page-insets`: 16px sides and the dock's clearance (`--dock-clear`) on phones, the rail's gaps from `md`. It publishes those insets as a bleed allowance (`--bleed-l|r|b`). Two utilities spend it:

- **`page-scroll`** — put it on the scroller of a page that scrolls as a whole. It reaches into the side and bottom insets and pads its content back, so the page runs behind the phone dock and its last item still clears it. It sets its own height and reaches past its own box; never pair it with `h-*` or `w-*` (a fixed width defeats the side bleed).
- **`bleed-x`** — on a horizontal scroller that sits on the page. The gap shows at rest and at the scroll end; content runs to the screen edge while more waits that way. `KanbanBoard`, `DataTable` and the schedule grids apply it themselves, so a page that uses them gets it free.

Rules:
- Every surface (`.surface`, `.bg-card`, popovers, overlays) resets the allowance to 0, so nothing inside a card bleeds.
- A non-surface ancestor between `<main>` and a bleeding element must not clip that axis. Use `overflow-y-clip` where a page root needs vertical containment. A padded non-surface wrapper (e.g. the lead-sources detail panes, `all-detail.tsx`/`source-detail.tsx`) resets `--bleed-l/r` to 0 itself, so a table inside it stays inside the padding.
- A `bleed-x` scroller must be a flex row, or end its content in a spacer of width `--bled-r`. WebKit drops a block scroller's inline-end padding.
- Sticky pieces inside a bleeding scroller pin at `-left-(--bled-l)`, the screen edge. Sticky offsets resolve against the scroller's content box.
- A riding card must still fill its area when the content is short: DataTable's sizer is `min-h-full`; the Radix ScrollArea in the schedule's today view needs its inner `display: table` wrapper made a flex box with a minimum height.
- A page that uses neither utility renders as before.

**Why**: the phone dashboard wasted the screen's sides and everything behind the dock. Bleeding is local, so `<main>` never learns what its page is, and the layout shape stays fixed.
**Reference impl**: `src/app/(frontend)/globals.css` (`page-insets`, `bleed-x`, `page-scroll`), `src/shared/components/data-view/table/ui/data-table.tsx`, `src/features/agent-dashboard/ui/views/dashboard-view.tsx`
**Verified by**: `node scripts/perf/layout-probe.mjs` (Chromium; WebKit via the Playwright Docker image, see the script's header)

### html-theme-boot

The `<html>` element (`src/app/(frontend)/layout.tsx`) does **not** hardcode a theme class or an inline background — it only carries `suppressHydrationWarning`. Baking in `className="dark"` + `style={{ backgroundColor: '#09090b' }}` was tried and reverted (commit `b3099fdc`): it fought `next-themes` and left `<html>` near-black behind a light `<body>` on system-light devices, causing a light-mode FOUC.

Theme resolution now happens in two layers:
- **Before first paint**: `next-themes` (`attribute="class"`, `defaultTheme="system"`, `enableSystem` — see `ThemeProvider` in `src/shared/components/providers/index.tsx`) injects a blocking script that sets the `class` and inline `color-scheme` on `<html>` before the browser paints, so the correct theme is live immediately — no client-side flash.
- **Static/no-JS fallback**: `globals.css` declares `color-scheme: light` on `:root` and `color-scheme: dark` on `.dark`, so the UA-painted canvas (and overscroll gutters) matches the resolved theme even on the very first frame, before the blocking script or React runs.

The installed app's launch field is the native stage plus one overlay, never the page canvas: iOS paints a startup image from the matrix in `src/shared/domains/pwa/constants/startup-images.ts`, Android paints the manifest `background_color`, and `PwaLaunchCover` (root layout, from `src/shared/domains/pwa/ui/`) is open only in the `/launch` shell document and fades once the dashboard layout has committed. The app follows light/dark from its first paint.

**Why**: hardcoding a dark `<html>` fights `next-themes` and breaks light-mode cold-launch; `color-scheme` + the next-themes blocking script gives correct-theme-on-first-paint without a FOUC in either direction.
**Reference impl**: `src/app/(frontend)/layout.tsx`, `src/app/(frontend)/globals.css`, `src/shared/components/providers/theme-provider.tsx`, `src/shared/components/providers/index.tsx`, `src/shared/domains/pwa/ui/pwa-launch-cover.tsx`, `src/shared/domains/pwa/constants/startup-images.ts`, `src/app/manifest.ts`
**Enforced by**: convention

### h-dvh-svh-not-needed

You don't need `h-dvh` or `h-svh` for the app shell. The bottom-gap problem these would solve is already solved by `html { min-height: calc(100% + env(safe-area-inset-top)) }` (see `html-height-fix-for-webkit-191872`). Use `h-full` against the height chain.

**Why**: `h-dvh` / `h-svh` have subtle iOS quirks (recalc-on-scroll) and aren't required given the CSS fix above. Avoid the complexity.
**Reference impl**: any layout shell in `src/app/(frontend)/`
**Enforced by**: convention

### fixed-positioning-uses-real-viewport

`fixed inset-0` and `fixed inset-y-0` always fill the real visual viewport — they don't depend on viewport units. The sidebar (`AppSidebar`) uses this and works correctly across all iOS / Android states. Prefer fixed-with-inset when you need a full-height side element.

**Reference impl**: `src/features/agent-dashboard/ui/components/app-sidebar.tsx`

## Web Push (PWA Notifications)

### vapid-keys-never-rotate

See `environment.md#vapid-keys-never-rotate`. Generated once; every existing subscription is bound to the public key. Rotating invalidates all subscriptions silently.

### manifest-scope-stays-slash

`scope: '/'` in `src/app/manifest.ts` is required for deep-link push notifications (the `navigate` field on Declarative Web Push). Narrowing scope breaks deep links on iOS.

**Reference impl**: `src/app/manifest.ts`
**Related**: `memory/pattern-push-notifications.md` — how to add a new push type

## Anti-patterns

- **Adding `overflow-y-auto` to a layout shell.** Pages own scrolling. Layout-level overflow flashes scrollbars during transitions.
- **Putting safe-area padding on the *container* instead of the inner content wrapper.** Background gets cut off behind the notch.
- **Using `h-dvh` / `h-svh` on the app shell.** The html-min-height fix already solves the bottom-gap; the dynamic-viewport units add complexity for no gain.
- **`body { min-height: 100% }` instead of `height: 100%`.** Children using `h-full` can't resolve against `min-height`.
- **Wrapping `<Suspense>` around the flex-grow div.** Suspense doesn't create a DOM node — the flex layout collapses.
- **Hand-rolling a new layout shell instead of reusing the dashboard / proposal-flow patterns.** Every regression has been caused by departing from these shapes.

## See also

- [`environment.md`](./environment.md) — viewport URLs, VAPID keys, integrations inventory
- [`frontend-stack.md`](./frontend-stack.md) — `'use client'` and view/component boundaries above the shell
- [`docs/ui-design-playbook.md`](../ui-design-playbook.md) — visual design tokens that the shell renders
- `memory/pattern-push-notifications.md` — Web Push pipeline + iOS deep-link invariants
- `memory/feedback-pwa-safe-area.md` — historical reflection on the WebKit #191872 discovery
