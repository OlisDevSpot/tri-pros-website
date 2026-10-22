# Modal Layers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `openModal` pushes onto a bounded stack of layers rendered by the one `GlobalDialogs`, so a store modal opened from inside a store modal (even the same component) opens on top, and closing it returns to what was under it.

**Architecture:** Pure stack functions in `src/shared/lib/modal-layers.ts` (push, cascading close, close-all, cap 3), wrapped by one zustand store `useModalLayers`. `GlobalDialogs` renders each layer through a memoized `ModalLayerView` that provides `ModalLayerContext`; a modal reads its own `{ isOpen, close }` with `useModalLayer()`. Auth becomes an ordinary layer (`openSignIn()`), and every customer-profile opener goes through `openCustomerProfile(props)`.

**Tech Stack:** Next.js 15 App Router, React 19 (`use`, context as provider), zustand 5, Radix Dialog via `radix-ui`, vaul 1.1.2, `tsx` verify scripts, Playwright (read-only).

**Spec:** `docs/superpowers/specs/2026-10-14-modal-layers-design.md` (D1–D12). Tracker row: `docs/plans/2026-10-13-home-visit-messages-epic.md` **HV6a**.

## Global Constraints

- Not to run until the owner pings (owner, 2026-10-14).
- `pnpm tsc` and `pnpm lint` only. Never `pnpm build`.
- No DB writes, dev included. Browser checks open and close things; they never save, pick, send or edit.
- Commit by explicit path (`git commit -m … -- <paths>`). No `git stash`, `checkout`, `reset` or `add -A`: other sessions share this tree.
- Before editing a file, run `git status --short <file>`. If it shows changes you didn't make, stop and report; don't edit it.
- After each edit, check `git diff --shortstat <file>`. A whole-file diff means line endings flipped (some files are CRLF); redo the edit with `Edit` or `sed -i`.
- Comments say why, never what. No banners, and no citations of this plan or the spec in code.
- One React component per file; file-level constants live in `constants/`; named exports.
- Cap is `MODAL_LAYER_CAP = 3`. Names: `useModalLayers` (store), `ModalLayerContext`, `useModalLayer()`, `ModalLayerView`, `openModal`, `openSignIn`, `openCustomerProfile`.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **A modal closes itself while a layer above it is open** (`TemplatesModal` closing before `onSelect`, a parent's own close button reached by keyboard). Expect every layer above it to close too, never an orphan floating over a closed parent. Pinned in Task 1 (cascade assertions).
2. **A stale `close`**: a closure kept after its layer was pruned, a double click on Close, or a route change followed by the modal's own close. Expect a no-op that returns the same state object, so nothing re-renders. Pinned in Task 1.
3. **The same component twice**: a profile over a profile must be two instances with separate tab state. Expect distinct `id`s, so distinct React keys. Pinned in Task 1 (ids increase) and Task 2 (`key={layer.id}`).
4. **Opening past the cap**: the opener may be the top layer itself. Expect the top layer replaced, with no throw and a dev warning. Pinned in Task 1.
5. **A route change with nothing open, or with only closed layers.** Expect no store notification (the effect also runs on mount). Pinned in Task 1.

## File map

| Task | Files |
|---|---|
| 1 | Create `src/shared/constants/modal-layers.ts`, `src/shared/lib/modal-layers.ts`, `src/shared/hooks/use-modal-layers.ts`, `scripts/verify-modal-layers.ts` |
| 2 | Create `src/shared/components/dialogs/modals/contexts/modal-layer-context.ts`, `src/shared/hooks/use-modal-layer.ts`, `src/shared/components/dialogs/modals/modal-layer-view.tsx`, `src/shared/lib/open-sign-in.ts`. Modify `src/shared/lib/open-modal.ts`, `src/shared/components/dialogs/modals/global-dialogs.tsx`, `src/shared/components/dialogs/modals/sign-in-modal.tsx`, `src/shared/components/dialogs/modals/templates-modal.tsx`, `src/shared/entities/customers/components/profile/customer-profile-modal.tsx`, `src/features/proposal-flow/ui/components/internal-financials-modal.tsx`, `src/features/proposal-flow/ui/components/form/sow-field.tsx`, `src/shared/components/navigation/site-navbar.tsx`. Delete `src/shared/lib/create-modal-store.ts`, `src/shared/hooks/use-modal-store.ts`, `src/shared/hooks/use-auth-modal-store.ts` |
| 3 | Create `src/shared/modules/customers/core/lib/open-customer-profile.ts`. Modify the 13 files `grep -rln "accessor: 'CustomerProfile'" src` lists. Delete `src/features/customer-pipelines/ui/components/index.ts` |
| 4 | Modify `src/shared/entities/customers/components/profile/customer-profile-tab-panels.tsx` |
| 5 | Create `.superpowers/sdd/2026-10-14-modal-layers/layers-probe.mjs` (gitignored). Modify the tracker row HV6a, the spec/plan status, memory `feedback-no-internal-anchor-links.md` |

---

### Task 1: The stack and its store

**Files:**
- Create: `src/shared/constants/modal-layers.ts`
- Create: `src/shared/lib/modal-layers.ts`
- Create: `src/shared/hooks/use-modal-layers.ts`
- Test: `scripts/verify-modal-layers.ts`

**Interfaces:**
- Produces:
  - `MODAL_LAYER_CAP: 3`
  - `interface ModalDescriptor<P = any> { accessor: string, Component: ComponentType<P>, props?: P }`
  - `interface ModalLayer extends ModalDescriptor { id: number, isOpen: boolean }`
  - `interface ModalLayersState { layers: ModalLayer[], nextId: number }`
  - `EMPTY_MODAL_LAYERS: ModalLayersState`
  - `pushModalLayer(state, descriptor): ModalLayersState`
  - `closeModalLayer(state, id: number): ModalLayersState`
  - `closeAllModalLayers(state): ModalLayersState`
  - `useModalLayers`: a zustand store, `ModalLayersState & { push: <P>(descriptor: ModalDescriptor<P>) => void, close: (id: number) => void, closeAll: () => void }`

- [ ] **Step 1: Write the failing verify script**

Create `scripts/verify-modal-layers.ts`:

```ts
import type { ModalDescriptor, ModalLayersState } from '@/shared/lib/modal-layers'
import assert from 'node:assert/strict'
import { MODAL_LAYER_CAP } from '@/shared/constants/modal-layers'
import { closeAllModalLayers, closeModalLayer, EMPTY_MODAL_LAYERS, pushModalLayer } from '@/shared/lib/modal-layers'

function descriptor(accessor: string): ModalDescriptor {
  return { accessor, Component: () => null, props: { accessor } }
}

function shape(state: ModalLayersState) {
  return state.layers.map(layer => `${layer.accessor}#${layer.id}${layer.isOpen ? '' : ' closed'}`)
}

{
  const one = pushModalLayer(EMPTY_MODAL_LAYERS, descriptor('Profile'))
  const two = pushModalLayer(one, descriptor('Profile'))
  assert.deepEqual(shape(two), ['Profile#1', 'Profile#2'], 'the same component pushes a second, distinct layer')
  assert.equal(two.layers[0], one.layers[0], 'a push keeps the layers below as the same objects')
}

{
  let s = pushModalLayer(EMPTY_MODAL_LAYERS, descriptor('A'))
  s = pushModalLayer(s, descriptor('B'))
  s = pushModalLayer(s, descriptor('C'))
  const closed = closeModalLayer(s, 2)
  assert.deepEqual(shape(closed), ['A#1', 'B#2 closed', 'C#3 closed'], 'closing a layer closes every layer above it')
  assert.equal(closed.layers[0], s.layers[0], 'layers below a close keep their objects')
}

{
  let s = pushModalLayer(EMPTY_MODAL_LAYERS, descriptor('A'))
  s = pushModalLayer(s, descriptor('B'))
  s = closeModalLayer(s, 2)
  assert.deepEqual(shape(s), ['A#1', 'B#2 closed'], 'a closed layer stays mounted for its exit animation')
  s = pushModalLayer(s, descriptor('C'))
  assert.deepEqual(shape(s), ['A#1', 'C#3'], 'the next push prunes closed layers; ids keep increasing')
}

{
  const s = pushModalLayer(EMPTY_MODAL_LAYERS, descriptor('A'))
  const once = closeModalLayer(s, 1)
  assert.equal(closeModalLayer(once, 1), once, 'closing a closed layer returns the same state')
  assert.equal(closeModalLayer(s, 99), s, 'closing an unknown id returns the same state')
  const pruned = pushModalLayer(once, descriptor('B'))
  assert.equal(closeModalLayer(pruned, 1), pruned, 'closing a pruned layer returns the same state')
}

{
  assert.equal(closeAllModalLayers(EMPTY_MODAL_LAYERS), EMPTY_MODAL_LAYERS, 'close-all with nothing open returns the same state')
  let s = pushModalLayer(EMPTY_MODAL_LAYERS, descriptor('A'))
  s = pushModalLayer(s, descriptor('B'))
  const all = closeAllModalLayers(s)
  assert.deepEqual(shape(all), ['A#1 closed', 'B#2 closed'])
  assert.equal(closeAllModalLayers(all), all, 'close-all with only closed layers returns the same state')
}

{
  const warnings: unknown[] = []
  const warn = console.warn
  console.warn = (...args: unknown[]) => warnings.push(args)
  try {
    let s = EMPTY_MODAL_LAYERS
    for (const accessor of ['A', 'B', 'C']) {
      s = pushModalLayer(s, descriptor(accessor))
    }
    assert.equal(MODAL_LAYER_CAP, 3)
    s = pushModalLayer(s, descriptor('D'))
    assert.deepEqual(shape(s), ['A#1', 'B#2', 'D#4'], 'past the cap, the new layer replaces the top one')
    assert.equal(warnings.length, 1, 'past the cap warns once in development')
  }
  finally {
    console.warn = warn
  }
}

console.log('verify-modal-layers: all checks passed')
```

- [ ] **Step 2: Run it to verify it fails**

Run: `pnpm tsx scripts/verify-modal-layers.ts`
Expected: FAIL with `Cannot find module '@/shared/constants/modal-layers'` (or `ERR_MODULE_NOT_FOUND`).

- [ ] **Step 3: Write the constant**

Create `src/shared/constants/modal-layers.ts`:

```ts
// The deepest real chain is profile → visit sheet (host state, not a layer) → profile → one dialog.
export const MODAL_LAYER_CAP = 3
```

- [ ] **Step 4: Write the pure stack**

Create `src/shared/lib/modal-layers.ts`:

```ts
import type { ComponentType } from 'react'
import { MODAL_LAYER_CAP } from '@/shared/constants/modal-layers'

export interface ModalDescriptor<P = any> {
  accessor: string
  Component: ComponentType<P>
  props?: P
}

export interface ModalLayer extends ModalDescriptor {
  id: number
  isOpen: boolean
}

/** Open layers always form a prefix of `layers`: a close also closes everything above it. */
export interface ModalLayersState {
  layers: ModalLayer[]
  nextId: number
}

export const EMPTY_MODAL_LAYERS: ModalLayersState = { layers: [], nextId: 1 }

// A closed layer stays mounted until the next push so its exit animation can play.
export function pushModalLayer(state: ModalLayersState, descriptor: ModalDescriptor): ModalLayersState {
  const open = state.layers.filter(layer => layer.isOpen)
  const layer: ModalLayer = { ...descriptor, id: state.nextId, isOpen: true }
  if (open.length < MODAL_LAYER_CAP) {
    return { layers: [...open, layer], nextId: state.nextId + 1 }
  }
  if (process.env.NODE_ENV !== 'production') {
    console.warn(`openModal: ${MODAL_LAYER_CAP} layers are open; "${descriptor.accessor}" replaces the top one`)
  }
  return { layers: [...open.slice(0, -1), layer], nextId: state.nextId + 1 }
}

// Returning the same object when nothing changes keeps zustand from notifying, so a stale close re-renders nothing.
export function closeModalLayer(state: ModalLayersState, id: number): ModalLayersState {
  const index = state.layers.findIndex(layer => layer.id === id)
  if (index === -1 || !state.layers[index].isOpen) {
    return state
  }
  return {
    ...state,
    layers: state.layers.map((layer, i) => (i >= index && layer.isOpen ? { ...layer, isOpen: false } : layer)),
  }
}

export function closeAllModalLayers(state: ModalLayersState): ModalLayersState {
  if (!state.layers.some(layer => layer.isOpen)) {
    return state
  }
  return { ...state, layers: state.layers.map(layer => (layer.isOpen ? { ...layer, isOpen: false } : layer)) }
}
```

This file is bundled for the client, so it reads the global `process.env.NODE_ENV` (Next inlines it), as `src/trpc/components/hydrate-client.tsx` does. Do not import `node:process` here.

- [ ] **Step 5: Write the store**

Create `src/shared/hooks/use-modal-layers.ts`:

```ts
import type { ModalDescriptor, ModalLayersState } from '@/shared/lib/modal-layers'
import { create } from 'zustand'
import { closeAllModalLayers, closeModalLayer, EMPTY_MODAL_LAYERS, pushModalLayer } from '@/shared/lib/modal-layers'

interface ModalLayersActions {
  push: <P>(descriptor: ModalDescriptor<P>) => void
  close: (id: number) => void
  closeAll: () => void
}

export const useModalLayers = create<ModalLayersState & ModalLayersActions>()(set => ({
  ...EMPTY_MODAL_LAYERS,
  push: descriptor => set(state => pushModalLayer(state, descriptor)),
  close: id => set(state => closeModalLayer(state, id)),
  closeAll: () => set(state => closeAllModalLayers(state)),
}))
```

- [ ] **Step 6: Run the verify script to see it pass**

Run: `pnpm tsx scripts/verify-modal-layers.ts`
Expected: `verify-modal-layers: all checks passed`

- [ ] **Step 7: Type-check and lint**

```bash
pnpm tsc
pnpm exec eslint src/shared/constants/modal-layers.ts src/shared/lib/modal-layers.ts src/shared/hooks/use-modal-layers.ts scripts/verify-modal-layers.ts
```

Expected: no errors. Nothing imports the new store yet; the old store stays until Task 2.

- [ ] **Step 8: Commit**

```bash
git commit -m "feat(modals): a bounded stack of modal layers, with its verify script

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/constants/modal-layers.ts src/shared/lib/modal-layers.ts src/shared/hooks/use-modal-layers.ts scripts/verify-modal-layers.ts
git show --stat HEAD
```

---

### Task 2: `GlobalDialogs` renders layers; every modal reads its own layer; auth folds in

**Files:**
- Create: `src/shared/components/dialogs/modals/contexts/modal-layer-context.ts`
- Create: `src/shared/hooks/use-modal-layer.ts`
- Create: `src/shared/components/dialogs/modals/modal-layer-view.tsx`
- Create: `src/shared/lib/open-sign-in.ts`
- Modify: `src/shared/lib/open-modal.ts`
- Modify: `src/shared/components/dialogs/modals/global-dialogs.tsx`
- Modify: `src/shared/components/dialogs/modals/sign-in-modal.tsx`
- Modify: `src/shared/components/dialogs/modals/templates-modal.tsx`
- Modify: `src/shared/entities/customers/components/profile/customer-profile-modal.tsx:11,24-25`
- Modify: `src/features/proposal-flow/ui/components/internal-financials-modal.tsx:7,23-24`
- Modify: `src/features/proposal-flow/ui/components/form/sow-field.tsx:17,239`
- Modify: `src/shared/components/navigation/site-navbar.tsx:25,31,52,87-92,121-124`
- Delete: `src/shared/lib/create-modal-store.ts`, `src/shared/hooks/use-modal-store.ts`, `src/shared/hooks/use-auth-modal-store.ts`

**Interfaces:**
- Consumes: `useModalLayers`, `ModalDescriptor`, `ModalLayer` (Task 1).
- Produces:
  - `openModal<P>(modal: ModalDescriptor<P>): void` (same signature as today; it now pushes)
  - `interface ModalLayerValue { isOpen: boolean, close: () => void }`, `ModalLayerContext`
  - `useModalLayer(): ModalLayerValue`, which throws outside a layer
  - `ModalLayerView({ layer }: { layer: ModalLayer })`, memoized
  - `openSignIn(): void`

- [ ] **Step 1: Who holds these files**

```bash
git status --short src/shared/lib/open-modal.ts src/shared/components/dialogs/modals/ src/shared/entities/customers/components/profile/customer-profile-modal.tsx src/features/proposal-flow/ui/components/internal-financials-modal.tsx src/features/proposal-flow/ui/components/form/sow-field.tsx src/shared/components/navigation/site-navbar.tsx src/shared/lib/create-modal-store.ts src/shared/hooks/use-modal-store.ts src/shared/hooks/use-auth-modal-store.ts
```

Expected: no output. If anything is listed, stop and report. This task has to move every store reader in one change.

- [ ] **Step 2: `openModal` pushes**

Replace the whole of `src/shared/lib/open-modal.ts` with:

```ts
import type { ModalDescriptor } from '@/shared/lib/modal-layers'

import { useModalLayers } from '@/shared/hooks/use-modal-layers'

// A plain function, not a hook: an opener that subscribed to the store re-rendered on every modal open and close.
export function openModal<P>(modal: ModalDescriptor<P>) {
  useModalLayers.getState().push(modal)
}
```

- [ ] **Step 3: The layer context and its hook**

Create `src/shared/components/dialogs/modals/contexts/modal-layer-context.ts`:

```ts
import { createContext } from 'react'

export interface ModalLayerValue {
  isOpen: boolean
  close: () => void
}

export const ModalLayerContext = createContext<ModalLayerValue | null>(null)
```

Create `src/shared/hooks/use-modal-layer.ts`:

```ts
import type { ModalLayerValue } from '@/shared/components/dialogs/modals/contexts/modal-layer-context'
import { use } from 'react'
import { ModalLayerContext } from '@/shared/components/dialogs/modals/contexts/modal-layer-context'

/** The open state and close of the layer this modal was opened in, so a modal open twice closes the right copy. */
export function useModalLayer(): ModalLayerValue {
  const value = use(ModalLayerContext)
  if (!value) {
    throw new Error('useModalLayer: this modal must be opened through openModal')
  }
  return value
}
```

- [ ] **Step 4: One layer's view**

Create `src/shared/components/dialogs/modals/modal-layer-view.tsx`:

```tsx
'use client'

import type { ModalLayer } from '@/shared/lib/modal-layers'
import { memo, useMemo } from 'react'
import { ModalLayerContext } from '@/shared/components/dialogs/modals/contexts/modal-layer-context'
import { useModalLayers } from '@/shared/hooks/use-modal-layers'

interface Props {
  layer: ModalLayer
}

function ModalLayerViewImpl({ layer }: Props) {
  const { id, isOpen, Component, props } = layer
  const value = useMemo(() => ({ isOpen, close: () => useModalLayers.getState().close(id) }), [id, isOpen])

  return (
    <ModalLayerContext value={value}>
      <Component {...props} />
    </ModalLayerContext>
  )
}

// The stack keeps unchanged layers as the same objects, so a push or a close above re-renders only the layers it touched.
export const ModalLayerView = memo(ModalLayerViewImpl)
```

- [ ] **Step 5: `GlobalDialogs`**

Replace the whole of `src/shared/components/dialogs/modals/global-dialogs.tsx` with:

```tsx
'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { ModalLayerView } from '@/shared/components/dialogs/modals/modal-layer-view'
import { useModalLayers } from '@/shared/hooks/use-modal-layers'

export function GlobalDialogs() {
  const layers = useModalLayers(state => state.layers)
  const pathname = usePathname()

  // The store outlives client navigation, so a modal opened on one page would otherwise stay open over the next.
  useEffect(() => {
    useModalLayers.getState().closeAll()
  }, [pathname])

  return (
    <>
      {layers.map(layer => <ModalLayerView key={layer.id} layer={layer} />)}
    </>
  )
}
```

- [ ] **Step 6: The four modals read their layer**

`src/shared/entities/customers/components/profile/customer-profile-modal.tsx`: replace the import `import { useModalStore } from '@/shared/hooks/use-modal-store'` with `import { useModalLayer } from '@/shared/hooks/use-modal-layer'`, and replace the two lines

```tsx
  const isOpen = useModalStore(state => state.isOpen)
  const close = useModalStore(state => state.close)
```

with

```tsx
  const { isOpen, close } = useModalLayer()
```

Make the same two replacements in `src/features/proposal-flow/ui/components/internal-financials-modal.tsx`. In its JSDoc, "Opened via the global modal store" becomes "Opened through `openModal`".

`src/shared/components/dialogs/modals/sign-in-modal.tsx`: replace the import with `import { useModalLayer } from '@/shared/hooks/use-modal-layer'` and `const { isOpen, close } = useAuthModalStore()` with `const { isOpen, close } = useModalLayer()`.

`src/shared/components/dialogs/modals/templates-modal.tsx`: make the same two-line replacement as in the profile, then make the pick close the modal itself. Replace

```tsx
                    onClick={() => {
                      onSelect(sow.id)
                    }}
```

with

```tsx
                    onClick={() => {
                      close()
                      onSelect(sow.id)
                    }}
```

- [ ] **Step 7: `sow-field.tsx` stops touching the store**

In `src/features/proposal-flow/ui/components/form/sow-field.tsx`, delete the line `useModalStore.getState().close()` inside `onSelect` (about line 239), and delete the import `import { useModalStore } from '@/shared/hooks/use-modal-store'` (line 17). Leave the rest of `onSelect` as it is.

- [ ] **Step 8: `openSignIn` and the navbar**

Create `src/shared/lib/open-sign-in.ts`:

```ts
import { SignInModal } from '@/shared/components/dialogs/modals/sign-in-modal'
import { openModal } from '@/shared/lib/open-modal'

export function openSignIn() {
  openModal({ accessor: 'SignIn', Component: SignInModal })
}
```

In `src/shared/components/navigation/site-navbar.tsx`:
- delete `import { useAuthModalStore } from '@/shared/hooks/use-auth-modal-store'` and `import { SignInModal } from '../dialogs/modals/sign-in-modal'`;
- add `import { openSignIn } from '@/shared/lib/open-sign-in'` in import order;
- delete the line `const { setModal, open: openAuthModal } = useAuthModalStore()`;
- delete the whole effect that calls `setModal({ accessor: 'login-modal', Component: SignInModal })`;
- in `openLoginModal`, replace `openAuthModal()` with `openSignIn()`.

If removing the effect leaves `useEffect` unused, `pnpm lint` will say so; this file has another `useEffect` (the `authError` alert), so it should stay imported.

- [ ] **Step 9: Delete the old stores**

```bash
git rm src/shared/lib/create-modal-store.ts src/shared/hooks/use-modal-store.ts src/shared/hooks/use-auth-modal-store.ts
grep -rn "use-modal-store\|use-auth-modal-store\|create-modal-store\|useModalStore\|useAuthModalStore" src
```

Expected: the grep prints nothing.

- [ ] **Step 10: Type-check, lint, verify**

```bash
pnpm tsc
pnpm lint
pnpm tsx scripts/verify-modal-layers.ts
```

Expected: no type or lint errors; `verify-modal-layers: all checks passed`.

- [ ] **Step 11: Commit**

```bash
git commit -m "refactor(modals): GlobalDialogs renders the layer stack; each modal reads its own layer; sign-in is a layer

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/lib/open-modal.ts src/shared/lib/open-sign-in.ts src/shared/hooks/use-modal-layer.ts src/shared/components/dialogs/modals/contexts/modal-layer-context.ts src/shared/components/dialogs/modals/modal-layer-view.tsx src/shared/components/dialogs/modals/global-dialogs.tsx src/shared/components/dialogs/modals/sign-in-modal.tsx src/shared/components/dialogs/modals/templates-modal.tsx src/shared/entities/customers/components/profile/customer-profile-modal.tsx src/features/proposal-flow/ui/components/internal-financials-modal.tsx src/features/proposal-flow/ui/components/form/sow-field.tsx src/shared/components/navigation/site-navbar.tsx src/shared/lib/create-modal-store.ts src/shared/hooks/use-modal-store.ts src/shared/hooks/use-auth-modal-store.ts
git show --stat HEAD
```

---

### Task 3: `openCustomerProfile` opens the profile everywhere

This is the R2 part 2 plan's Task 0, moved here (owner, 2026-10-14). Same path and signature.

**Files:**
- Create: `src/shared/modules/customers/core/lib/open-customer-profile.ts`
- Modify: every file `grep -rln "accessor: 'CustomerProfile'" src` lists. On 2026-10-14 that is 14 calls in 13 files:
  - `src/features/agent-dashboard/ui/components/dashboard-proposal-customer-link.tsx`
  - `src/features/campaigns-admin/ui/views/campaigns-leads-view.tsx`
  - `src/features/customer-pipelines/ui/views/customer-pipeline-view.tsx`
  - `src/features/lead-sources-admin/ui/components/all-customers-section.tsx`
  - `src/features/lead-sources-admin/ui/components/lead-source-customers-section.tsx`
  - `src/features/meeting-flow/ui/components/shell/customer-chip.tsx`
  - `src/features/omni-search/hooks/use-open-omni-target.ts`
  - `src/features/proposal-flow/ui/components/proposal/heading.tsx`
  - `src/features/proposal-flow/ui/components/table/index.tsx`
  - `src/shared/entities/customers/components/customers-table.tsx`
  - `src/shared/entities/meetings/components/meetings-table/use-meetings-table.tsx` (two calls)
  - `src/shared/modules/meetings/core/components/meeting-actions-host.tsx`
  - `src/shared/modules/projects/core/components/projects-table/use-projects-table.tsx`
- Delete: `src/features/customer-pipelines/ui/components/index.ts` (the barrel whose only export is the profile modal)

**Interfaces:**
- Consumes: `openModal` (Task 2).
- Produces: `openCustomerProfile(props: ComponentProps<typeof CustomerProfileModal>): void`. Its props are `{ customerId: string, defaultTab?: CustomerProfileTab, highlightMeetingId?: string }`, which is omni-search's `OmniTarget` `profile` variant without `kind`.

- [ ] **Step 1: Who holds these files**

```bash
grep -rln "accessor: 'CustomerProfile'" src
git status --short $(grep -rln "accessor: 'CustomerProfile'" src) src/features/customer-pipelines/ui/components/index.ts
```

A file with changes you didn't make stays on `openModal` this round. List it in the Task 5 report and don't edit it. The barrel then stays too, if that file imports through it.

- [ ] **Step 2: The helper**

Create `src/shared/modules/customers/core/lib/open-customer-profile.ts`:

```ts
import type { ComponentProps } from 'react'

import { CustomerProfileModal } from '@/shared/entities/customers/components/profile/customer-profile-modal'
import { openModal } from '@/shared/lib/open-modal'

/** Opens the customer profile modal from anywhere; the one place that names its modal accessor. */
export function openCustomerProfile(props: ComponentProps<typeof CustomerProfileModal>) {
  openModal({ accessor: 'CustomerProfile', Component: CustomerProfileModal, props })
}
```

- [ ] **Step 3: The callers**

In each listed file:
- Replace each `openModal({ accessor: 'CustomerProfile', Component: CustomerProfileModal, props: X })` call (one line or several) with `openCustomerProfile(X)`, keeping `X` as written.
- Drop the `openModal` and `CustomerProfileModal` imports wherever nothing else in the file uses them.
- Add `import { openCustomerProfile } from '@/shared/modules/customers/core/lib/open-customer-profile'` in import order.

Two files are special:
- `src/features/proposal-flow/ui/components/proposal/heading.tsx` keeps its `openModal` import, because its InternalFinancials call stays.
- `src/shared/modules/meetings/core/components/meeting-actions-host.tsx` keeps `openMeetingProfile` and its early return; only the `openModal(...)` call inside it changes.

`proposal/heading.tsx` and `table/index.tsx` import `CustomerProfileModal` through the barrel `src/features/customer-pipelines/ui/components/index.ts`. Once neither does, `git rm` the barrel. `grep -rn "customer-pipelines/ui/components'" src` should then print nothing.

Change nothing else: the surrounding `useCallback`s, memo dependency lists and meta entries stay as they are (`openCustomerProfile` is a module function).

- [ ] **Step 4: Type-check, lint, greps**

```bash
pnpm tsc
pnpm lint
grep -rn "accessor: 'CustomerProfile'" src
grep -rn "openCustomerProfile(" src | wc -l
```

Expected:
- The first grep lists only `open-customer-profile.ts`, plus any file Step 1 left alone.
- The count is 15: the 14 calls plus the helper's own definition line, which matches the pattern too. If the count is off, find the call that was missed or doubled.

- [ ] **Step 5: Commit**

```bash
git commit -m "refactor(customers): one openCustomerProfile helper opens the profile modal everywhere

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/modules/customers/core/lib/open-customer-profile.ts <each edited file> src/features/customer-pipelines/ui/components/index.ts
git show --stat HEAD
```

---

### Task 4: View on a meeting inside the profile navigates that profile

**Files:**
- Modify: `src/shared/entities/customers/components/profile/customer-profile-tab-panels.tsx:24`

**Interfaces:**
- Consumes: the `onOpenMeeting(meetingId: string)` prop the panels already receive. It is `CustomerProfileModalContent`'s `handleOpenMeeting`: it sets the highlighted meeting, switches to the Meetings tab and scrolls to the top.
- Produces: nothing new. HV7 adds `onViewConversation` to the same `overrides` object.

- [ ] **Step 1: Confirm the gap**

```bash
grep -n "MeetingActionsHost" src/shared/entities/customers/components/profile/customer-profile-tab-panels.tsx
```

Expected: `<MeetingActionsHost>` with no `overrides`. With no override, View falls back to `openMeetingProfile` and pushes a second copy of this same profile.

- [ ] **Step 2: Override `onView`**

Replace

```tsx
  return (
    <MeetingActionsHost>
```

with

```tsx
  // A meeting's View, inside its own customer's profile, moves this profile to the meeting instead of stacking a second copy.
  return (
    <MeetingActionsHost overrides={{ onView: meeting => onOpenMeeting(meeting.id) }}>
```

`MeetingActionsHost` passes its value through `useStableCallbacks`, so an inline `overrides` object doesn't re-render the cards below.

- [ ] **Step 3: Type-check and lint**

```bash
pnpm tsc
pnpm exec eslint src/shared/entities/customers/components/profile/customer-profile-tab-panels.tsx
```

- [ ] **Step 4: Commit**

```bash
git commit -m "fix(customers): View on a meeting inside its customer's profile moves the profile to that meeting

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/entities/customers/components/profile/customer-profile-tab-panels.tsx
```

---

### Task 5: Browser pass, probe numbers, hand-off

**Files:**
- Create: `.superpowers/sdd/2026-10-14-modal-layers/layers-probe.mjs` (`.superpowers/` is gitignored)
- Modify: `docs/plans/2026-10-13-home-visit-messages-epic.md` (row **HV6a** only)
- Modify: `docs/superpowers/specs/2026-10-14-modal-layers-design.md` (status line)
- Modify: memory `/home/olis-solutions/.claude/projects/-home-olis-solutions-olis-v3-nextjs-tri-pros-website/memory/feedback-no-internal-anchor-links.md`

The dev server must be running (`pnpm dev`; port from `.env.local` `PORT`, default 3000). Check with `ss -ltnp | grep -E ':(3000|3001)'`. Don't start a second one, and don't `rm -rf .next` while one runs. Never print `.env.local`, `DEV_LOGIN_SECRET` or a URL containing `secret=`.

- [ ] **Step 1: Write the probe**

Create `.superpowers/sdd/2026-10-14-modal-layers/layers-probe.mjs`. It is a tool: if one of its selectors misses, fix the script, never the app, and say so in the report.

```js
// Read-only: opens and closes modals; never saves, picks or sends.
import { mkdirSync } from 'node:fs'
import process from 'node:process'
import { chromium } from 'playwright'

process.loadEnvFile('.env.local')
const secret = process.env.DEV_LOGIN_SECRET
const base = `http://localhost:${process.env.PORT ?? 3000}`
const out = '.superpowers/sdd/2026-10-14-modal-layers'
mkdirSync(out, { recursive: true })

const results = []
function check(name, ok, detail = '') {
  results.push({ name, ok, detail })
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` · ${detail}` : ''}`)
}
const dialogs = page => page.locator('[role=dialog]:visible')

async function openProfileFromRecords(page, path) {
  await page.goto(`${base}${path}`)
  const row = page.locator('tbody tr').nth(1)
  await row.waitFor({ timeout: 60000 })
  await row.locator('td').nth(1).click({ position: { x: 3, y: 3 } })
  if (await dialogs(page).count() === 0) {
    await row.locator('button.underline').first().click({ timeout: 4000 }).catch(() => {})
  }
  await dialogs(page).first().waitFor({ timeout: 30000 })
}

for (const viewport of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'phone', width: 390, height: 844 }]) {
  for (const scheme of ['light', 'dark']) {
    const tag = `${viewport.name}-${scheme}`
    const browser = await chromium.launch()
    const page = await browser.newPage({ viewport, colorScheme: scheme })
    const warnings = []
    page.on('console', msg => msg.type() === 'error' && warnings.push(msg.text()))
    try {
      await page.goto(`${base}/api/dev/playwright-session?secret=${encodeURIComponent(secret)}&redirect=${encodeURIComponent('/dashboard')}`)
      await page.waitForLoadState('networkidle')

      for (const path of ['/dashboard/customers', '/dashboard/meetings', '/dashboard/projects', '/dashboard/proposals']) {
        await openProfileFromRecords(page, path)
        check(`${tag} ${path}: one dialog opens`, await dialogs(page).count() === 1)
        await page.screenshot({ path: `${out}/${tag}${path.replaceAll('/', '-')}-open.png` })
        await page.keyboard.press('Escape')
        await page.waitForTimeout(400)
        check(`${tag} ${path}: Escape closes it`, await dialogs(page).count() === 0)
      }

      await openProfileFromRecords(page, '/dashboard/customers')
      await page.getByRole('tab', { name: /^Meetings/ }).first().click()
      const view = dialogs(page).getByRole('button', { name: 'View Meeting' }).first()
      if (await view.count() > 0) {
        await view.click()
        await page.waitForTimeout(400)
        check(`${tag} View inside the profile stays one dialog`, await dialogs(page).count() === 1)
        check(`${tag} View inside the profile highlights a meeting`, await dialogs(page).locator('.outline-primary').count() === 1)
        await page.screenshot({ path: `${out}/${tag}-profile-view-meeting.png` })
      }
      else {
        check(`${tag} View inside the profile`, false, 'no "View Meeting" button on the first customer: pick a customer with meetings in the script')
      }

      await page.goto(`${base}/dashboard/pipelines`)
      await page.waitForTimeout(1500)
      check(`${tag} a route change closes every layer`, await dialogs(page).count() === 0)

      await page.goto(`${base}/`)
      const signIn = page.getByRole('button', { name: /sign in/i }).first()
      if (await signIn.count() > 0) {
        await signIn.click()
        await dialogs(page).first().waitFor({ timeout: 10000 })
        check(`${tag} sign-in opens on (site)`, await dialogs(page).count() === 1)
        await page.screenshot({ path: `${out}/${tag}-sign-in.png` })
        await page.keyboard.press('Escape')
        await page.waitForTimeout(400)
        check(`${tag} sign-in closes`, await dialogs(page).count() === 0)
      }
      else {
        check(`${tag} sign-in`, false, 'signed-in session hides the button: re-run this block in a fresh context with no session')
      }
      check(`${tag} no console errors`, warnings.length === 0, warnings.slice(0, 3).join(' | '))
    }
    catch (error) {
      check(`${tag} run`, false, String(error.message).replaceAll(encodeURIComponent(secret), '***').replaceAll(secret, '***'))
    }
    await browser.close()
  }
}
process.exit(results.every(r => r.ok) ? 0 : 1)
```

- [ ] **Step 2: Run it**

Run: `node .superpowers/sdd/2026-10-14-modal-layers/layers-probe.mjs < /dev/null`
Expected: every line `PASS`. The sign-in block needs a signed-out context. If the session hides the button, open `/` in a fresh `browser.newContext()` without the session route for that block, and note it in the report.

Then check by hand in the running app (desktop, then the 390 px viewport):
- On a proposal page, **Internal Financials** opens and closes.
- In the proposal form, the SOW **Templates** opens and its close button closes it. Don't pick a template.

Open each screenshot and look at it; a script pass alone isn't enough.

- [ ] **Step 3: Probe numbers**

Run `node scripts/perf/records-probe.mjs /dashboard/customers < /dev/null` and the same for `/dashboard/meetings`.
Expected: the modal open and close scenarios still report 0 row renders, as on prod since 2026-10-01. Paste the lines into the report.

- [ ] **Step 4: Hand-off docs**

- In `docs/plans/2026-10-13-home-visit-messages-epic.md`, set row **HV6a**'s status to `[x] built <first>..<last commit>; HV7 Task 14's probe still owes the sheet → profile checks`. Touch no other row.
- In the spec, set the status line to `built <commit range>, <date>`.
- In memory `feedback-no-internal-anchor-links.md`, replace "`GlobalDialogs` closes the base modal on pathname change" with "`GlobalDialogs` closes every modal layer on pathname change".

- [ ] **Step 5: Commit the docs**

```bash
git commit -m "docs(modals): modal layers built; HV6a done, HV7 keeps the sheet checks

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- docs/plans/2026-10-13-home-visit-messages-epic.md docs/superpowers/specs/2026-10-14-modal-layers-design.md
```

The tracker file may hold another session's uncommitted hunks. If `git diff docs/plans/2026-10-13-home-visit-messages-epic.md` shows lines you didn't write, don't commit it: stop and report.

- [ ] **Step 6: Report**

The report lists:
- the commit range;
- each probe line;
- the screenshots by path;
- the records-probe numbers;
- any file Task 3 left on `openModal` because another session held it;
- the HV7 checks still owed: sheet → Edit phone → profile → close → sheet open; the same from inside a profile; Escape closes only the top layer; the vaul drawer under `lg`.
