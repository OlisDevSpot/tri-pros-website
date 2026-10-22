# Modal layers: a bounded stack behind `openModal`

**Status:** **Built** `b6c689489..86a90067f`, 2026-10-14. approved in a grilling session with the owner, 2026-10-14 (rounds 1–2, every recommendation taken). Plan: `docs/superpowers/plans/2026-10-14-modal-layers.md`. Tracker: `docs/plans/2026-10-13-home-visit-messages-epic.md`, row **HV6a** (a prerequisite of HV7).

## 1. Problem

`openModal` writes one global slot (`useModalStore`: `{ isOpen, modal }`), and `GlobalDialogs` renders that slot without a key. A modal opened from **inside** a store modal therefore replaces the modal it was opened from.

What actually fails. The owner's first framing was "the store closes the visit sheet". That is not the case: plan 3a hosts the visit sheet in `MeetingActionsHost` state, not in the store, so on the schedule, pipeline and dashboard, sheet → profile → close → sheet already works with one slot.

- The customer profile mounts its own `MeetingActionsHost` (`customer-profile-tab-panels.tsx`). Profile → Meetings → Open visit → **Edit phone** / **Edit email** (plan 3a Task 12) call `openModal(CustomerProfile)` against the profile that is already open. Same component, no key: React updates its props in place, the tab is initial-only state, and nothing visible happens.
- The same happens today with ⋯ → **View** on a meeting card inside the profile: the profile's host has no `onView` override, so it "reopens" itself.
- HV7's **View conversation** will open the profile from places where a store modal may already be open.

The ruling (owner, 2026-10-14): no feature-specific host or override seam; generalize the global seam, keeping one place that renders modals.

## 2. Decisions

| # | Decision |
|---|---|
| D1 | The driving case is **a store modal opened from inside a store modal, including the same component**. Closing it returns to whatever was under it. |
| D2 | **A bounded stack of layers** in one store, rendered by the one `GlobalDialogs`. Not named slots: a `customer` slot cannot hold a profile over a profile. |
| D3 | **`openModal` always pushes.** The store cannot see host-local sheets, so it never updates an open layer in place. An opener that lives inside its target navigates it through the host overrides that already exist (D9). |
| D4 | **A modal reads its own layer.** `GlobalDialogs` wraps each layer in `ModalLayerContext`; `useModalLayer()` returns `{ isOpen, close }` for that layer. Features stop importing the store. `TemplatesModal` closes itself before `onSelect`, so `sow-field.tsx` no longer touches the store. |
| D5 | **A route change closes every layer**, auth included. |
| D6 | **Cap 8** (owner, 2026-10-15; was 3). Well above the deepest real chain (profile → visit sheet → profile → one dialog, now that plan 3a makes the sheet a layer), so it guards against a runaway, not a real flow. At the cap, an open **replaces the top layer** (today's behaviour) and dev builds `console.warn`. |
| D7 | **Lifecycle.** `close()` marks its layer closed **and every layer above it**. Closed layers stay mounted (their exit animation plays) until the next push prunes them. Each layer renders with `key={layer.id}`, an id that increases per push, so two profiles are two instances. Open layers always form a prefix of the stack. |
| D8 | **Auth is an ordinary layer**, opened by `openSignIn()`. `useAuthModalStore` and the `createModalStore` factory go. |
| D9 | **Typed opener `openCustomerProfile(props)`**, at the path and signature the R2 part 2 plan ruled (owner, 2026-10-07): `src/shared/modules/customers/core/lib/open-customer-profile.ts`. This spec builds it and moves all 14 calls in 13 files to it. R2 part 2's Task 0 becomes "built by the modal-layers spec". InternalFinancials and Templates keep calling `openModal` directly. |
| D10 | **The profile's own host overrides `onView`**: it switches the open profile to the Meetings tab and highlights that meeting, through the profile's existing `handleOpenMeeting`. HV7 adds `onViewConversation` the same way. |
| D11 | **Out of scope:** the profile's `conversation` tab and the **View conversation** meeting action (HV7, as a plan 3a amendment); URL-addressable modals. `OmniTarget` stays omni-search's own type; its `profile` variant minus `kind` is already `openCustomerProfile`'s argument. |
| D12 | **Name: modal layers.** Store `useModalLayers`, `ModalLayerContext`, `useModalLayer()`; `openModal` keeps its name. "Layer" is Radix's own word for this stacking. |

## 3. Facts the design rests on (verified 2026-10-14)

- One copy each of `@radix-ui/react-dialog` 1.1.15, `react-dismissable-layer` 1.1.11 and `react-focus-scope` 1.1.7; vaul 1.1.2 uses that same dialog. Sheet, vaul Drawer and Dialog share one module-level layer set and one focus-scope stack: Escape closes only the highest layer, a pointer-down inside a higher layer never dismisses a lower one, and the lower focus trap pauses.
- Only the first layer with outside pointer events disabled writes `pointer-events:none` to `<body>`, so a second layer avoids most of the ~180 ms first-open body-write cost (memory `reference-modal-sheet-body-writes`).
- Radix portals append to `<body>` when they mount, so a layer opened later paints above earlier ones at the same `z-50`.
- `close()` today only flips `isOpen` and keeps the descriptor mounted; `GlobalDialogs` closes the base modal on every pathname change but leaves auth alone.

## 4. Shape

```
src/shared/constants/modal-layers.ts            MODAL_LAYER_CAP = 3
src/shared/lib/modal-layers.ts                  ModalDescriptor, ModalLayer, ModalLayersState; pure push / close / closeAll
src/shared/hooks/use-modal-layers.ts            the zustand store (replaces use-modal-store.ts, use-auth-modal-store.ts)
src/shared/lib/open-modal.ts                    openModal(descriptor) → push
src/shared/components/dialogs/modals/contexts/modal-layer-context.ts
src/shared/hooks/use-modal-layer.ts             useModalLayer(): { isOpen, close }
src/shared/components/dialogs/modals/modal-layer-view.tsx   one layer: context + Component (memo)
src/shared/components/dialogs/modals/global-dialogs.tsx     layers.map → ModalLayerView; closeAll on pathname
src/shared/lib/open-sign-in.ts                  openSignIn()
src/shared/modules/customers/core/lib/open-customer-profile.ts   openCustomerProfile(props)
```

Deleted: `src/shared/lib/create-modal-store.ts`, `src/shared/hooks/use-modal-store.ts`, `src/shared/hooks/use-auth-modal-store.ts`, and the `src/features/customer-pipelines/ui/components/index.ts` barrel once nothing imports it.

## 5. Verification

- **Store:** `pnpm tsx scripts/verify-modal-layers.ts`: push, a cascading close, pruning, the cap, closing everything, no-op closes keep the same state object.
- **Browser (read-only, nothing is written):** desktop and 390 px, light and dark:
  - the profile from the customers, meetings, projects and proposals records pages and the pipeline;
  - ⋯ → View on a meeting inside the profile (Meetings tab, highlighted, still one dialog);
  - InternalFinancials on a proposal;
  - sign-in on `(site)`;
  - a route change closes everything.
  `scripts/perf/records-probe.mjs` row-render numbers on modal open and close stay at 0.
- **Deferred to HV7 Task 14's probe** (the visit sheet doesn't exist before HV5): sheet → Edit phone → profile → close → sheet still open; the same from inside a profile; Escape closes only the top; the vaul drawer under `lg`.
