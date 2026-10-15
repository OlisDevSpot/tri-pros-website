# 3D presentation scenes + the assembly cutaway

Status: design approved in conversation 2026-10-15, written spec awaiting owner review.
Replaces the 2026-10-11 scoping spec (`meeting-wow-cutaway-and-sun-energy`), which was never committed to main; its still-open ideas are in §11.
Prototype: branch `feat/meeting-cutaway-prototype` (`63ccc3f6a`), a roof + attic cutaway on a labs route. Phase 0 brings it into main; phase 3 rebuilds it on the layers below.

## 1. Intent

**What it is for.** In the living room, the agent opens a 3D cutaway of a trade's work and uses it to **justify the scope and the price**: every part we install is visible, named, and tied to the scope that installs it, and the heat (or water) it stops is visible too. The homeowner sees why our proposal includes what a cheaper bid skips.

**The broader goal.** This is the first **experience** on a shared **3D presentation layer**. The concept that layer serves: typed inputs drive the scene, and the scene and its UI morph smoothly whenever an input changes. Later 3D experiences (Sun & Energy, a configurator) reuse the layer, never fork it.

**Who drives it.** The agent, on an iPad Pro (M-series), in front of the homeowner. The homeowner watches; nothing here is homeowner-operated.

## 2. Decisions (owner, 2026-10-14 → 15)

| # | Decision |
|---|---|
| D1 | The cutaway's job is to justify scope and price. Parts map to the scopes that install them. |
| D2 | Five trades must be expressible by the model: `roof-and-gutters`, `attic-and-basement` (attic and crawl space), `exterior-paint-stucco-and-siding`, `dryscaping`, `hvac` (incl. ducts). Only roof + attic get a scene kit now. |
| D3 | Energy is the story: heat crossing the assembly, with a **Summer / Winter** toggle. Dryscaping tells a **water** story instead. |
| D4 | Savings are shown as **estimates in dollars**, anchored to a bill the agent **types in the cutaway** (not saved). |
| D5 | Figures come from the **Remodel ROI calculator's** single estimated %, moved to the construction module and imported by both. Where meeting copy disagrees, the copy changes. |
| D6 | A fourth cost, **upkeep** (sprinkler heads, touch-ups, handyman, refrigerant top-ups, leak repairs), joins electric / gas / water. |
| D7 | **Every number is overridable** with sensible defaults, the ROI calculator's way. |
| D8 | Disclaimers are small: an asterisk that opens a popover on tap. |
| D9 | Opened from the trade on step 2 Specialties; full screen; returns to the same spot. No new meeting step. |
| D10 | Scope chips in the cutaway are **preview only**; the meeting's trade selection changes only on Specialties. |
| D11 | Heat look = **thermal-camera paint + heat-flow narrowing**, the flow drawn as glowing 3D ribbons, never flat arrows. |
| D12 | Model look = **premium architectural model** (true materials, soft studio light, restrained colour, emphasized part in full colour). |
| D13 | Renderer = **WebGL**; the look-dev page carries one **WebGPU** variant for comparison. |
| D14 | Architecture = **registry + part kits** on a shared 3D layer (§4). |
| D15 | `TradeSlug` comes from construction P2 plan 1 Task 3, landed first (no interim string keys). |

## 3. Vocabulary

Added to `CONTEXT.md` under *Presentation terms* in phase 0:

- **Scene**: a 3D presentation surface driven by scene inputs. _Avoid_: canvas (that word means slide content), stage.
- **Scene inputs**: the typed values that controls change and the scene reads. One store per experience.
- **Scene targets**: what an experience's `resolveScene(inputs)` returns; objects ease toward them.
- **Experience**: one inputs schema + one `resolveScene` + one scene kit + its panel UI. The assembly cutaway is the first. _Avoid_: visualization (in code).

Construction terms (module code; the UI keeps plain words):

- **Assembly**: a section of the house's construction that one or more trades build, e.g. `roof-attic`. Registry entry in the construction module.
- **Part**: a layer or component of an assembly (deck, brown coat, duct run, condenser). On screen it is a "layer".
- **Part material**: what a part is made of (`deck: spaced-boards | plywood`). The in-code twin of the catalog's **Material**; links to it once Materials are read at runtime (P5).
- **Part condition**: `retained | worn | absent | installed`, shown as Kept / Original / Missing / New.
- **Existing conditions**: the parts as they most likely stand in the house today, inferred from the property profile. The drawing-set term for the as-is sheet.
- **Proposed build**: the existing conditions with the previewed scopes installed. The drawing-set term for the proposed sheet; it is what the proposal sells.
- **Basis**: `recorded` when every input came from the customer's profile, `era-typical` when any fell back. Drives "your" vs "typical" wording.

"Variant" is not used for any of this (`CONTEXT.md`: a variant is a resized image).

## 4. Architecture: three layers

```
Controls (DOM) ──► Scene inputs (zustand store, one per experience)
                        │
                        ▼  pure, memoized
             resolveScene(inputs) → Scene targets
                ┌───────┴────────┐
                ▼                ▼
       3D objects ease      DOM panel animates
       toward targets       (motion, same SCENE_MOTION tokens)
```

Rules:

- **One direction.** Control → input → resolve → animate. No scene object owns state; no input lives in component state.
- **Layer 1 knows nothing about construction. Layer 2 imports no three.js.** Layer 3 composes them.
- **Every experience ships a DOM twin** (list or text) of what its scene shows; it is the accessible path and the no-WebGL path.
- **Code placement follows the repo's rules**: one component per file, file-level constants in `constants/`, hooks in `hooks/`, contexts in `contexts/`, named exports (the canvas module's default export for `next/dynamic` is the one exception, as today).

### 4.1 Layer 1: shared scene primitives

`src/shared/components/presentation/scene/`, beside the existing Presentation primitives. App-wide; no construction imports.

| Primitive | Job |
|---|---|
| `createSceneInputs<T>(defaults)` | Typed zustand store factory. Every overridable value is stored as entered-or-null and read through a resolver that returns `{ value, source: 'default' \| 'edited' }`. Controls and scene subscribe through selectors. |
| `SceneCanvas` | Canvas shell: `frameloop="demand"`, `dpr={[1, 2]}`, ACES tone mapping, an environment built from light panels in code (no HDR download), `renderer: 'webgl' \| 'webgpu'` (webgpu for look-dev only), a `fallback` slot, reduced-motion wiring. |
| `useEased(target)` / `<Eased>` | Damped values (scalar, vector, colour) that call `invalidate()` until settled and stop asking once settled. Reduced motion snaps. Generalizes the prototype's `damp` + invalidate pattern. |
| `<Enter>` / `<Presence>` | Build-in on mount with a delay; exit-before-unmount so a part swapping material or condition morphs out and in instead of popping. |
| `EmphasisProvider` | One emphasized object id; everything else fades to a ghost opacity without hiding what is behind it (depth-write rule from the prototype); a tap on a ghost falls through. |
| `CameraRig` | Framing that adapts to the canvas aspect, bounded orbit, eased focus targets per emphasized object. |
| `SceneAnchor` + `ScenePins` | 3D anchors projected to DOM pins every rendered frame by writing a transform; no React re-render on pan. |
| `ThermalMaterial` | Wraps a standard material; a `temperature` (0..1) uniform maps to an infrared palette with a gradient through the part's thickness; a `palette` prop flips for winter. |
| `FlowRibbon` | Instanced tapered tube along a path, scrolling emissive texture, additive blending, selective bloom. Width follows a profile along the path; a branch can peel off at a given point. Used for heat (warm palette) and water (blue). |
| `SCENE_MOTION` | Timing and damping tokens consumed by `useEased` **and** by the DOM's `motion` transitions, so a figure counting down and a ribbon narrowing read as one gesture. |

### 4.2 Layer 2: construction domain

`src/shared/modules/construction/core/`. Facts about the work, true however they are drawn.

```ts
// core/constants/assemblies/<assembly-id>.ts, one file per assembly
interface Assembly {
  id: AssemblyId                      // 'roof-attic' | 'crawl-space' | 'exterior-wall' | 'yard-ground' | 'hvac-attic'
  trades: readonly TradeSlug[]
  energyMode: 'thermal' | 'water'
  parts: readonly PartDefinition[]    // inside → out; drives list order, pins, explode order, build-in
}

interface PartDefinition {
  id: PartId
  group: string                       // 'roof' | 'attic' | 'wall' | 'ground' | 'ducts' | 'equipment'…
  role: 'structure' | 'shed-water' | 'reflect' | 'insulate' | 'seal' | 'ventilate' | 'surface' | 'irrigate' | 'equipment'
  materials: Record<PartMaterialId, {
    thermal?: { rValue?: number, reflectance?: number }      // inputs to the heat drawing only
    copy: { label: string, detail: string }                  // presentationCopy register (P2 D4)
  }>
  absentCopy?: { label: string, detail: string }             // when the part's absence is the point
}
```

```ts
// core/constants/scope-installs.ts
// Keyed by Notion scope id, scope name in a trailing comment (the P2 SCOPE_PHOTOS pattern).
SCOPE_INSTALLS: Partial<Record<ScopeId, { assembly: AssemblyId, installs: { part: PartId, material: PartMaterialId }[] }>>
```

```ts
// core/lib/assemblies/<assembly-id>/infer-existing-conditions.ts, one per assembly
inferExistingConditions(property: PropertyProfile): ExistingConditions
// → { parts: Record<PartId, { material: PartMaterialId, condition: PartCondition }>, basis: 'recorded' | 'era-typical' }

// core/lib/resolve-assembly.ts, one for every assembly
resolveAssembly(assembly, { existing, proposedScopeIds, view: 'existing' | 'proposed' }): ResolvedPart[]
// ResolvedPart = { id, group, role, material, condition, label, detail, thermal }

// core/lib/relative-heat-flow.ts
relativeHeatFlow(parts: ResolvedPart[], season: 'summer' | 'winter'): HeatFlowProfile
// Series resistance: reflectance removes the radiant share, then R-values divide what remains.
// Returns relative flow at each part boundary and a 0..1 temperature per part. Drives the drawing only; never displayed as a number.
```

```ts
// core/constants/bill-savings.ts   (moved from the ROI calculator's config-defaults, with BILL_CATEGORIES)
BILL_SAVINGS: Partial<Record<TradeSlug, Partial<Record<'electric' | 'gas' | 'water' | 'gardening', number>>>>
// core/constants/upkeep.ts          (moved from the ROI calculator's `current.repairsPerYear`, extended)
UPKEEP_PER_YEAR: Partial<Record<TradeSlug, number>>
// core/lib/combine-savings.ts       (moved from the ROI calculator's combine-cuts.ts; same multiplicative rule)
// core/lib/resolve-overridable.ts   (the ROI calculator's entered-else-default resolve, with source tag)
```

- `PropertyProfile` is the property section of `customer_profiles` (`yearBuilt`, `roofType`, `foundationType`, `hvacType`, `windowsType`, `insulationLevel`, …), the type the existing `property-profile-fields.ts` already names.
- `ScopeId` is the normalized Notion scope id the meeting already stores in `tradeSelections[].selectedScopes[].id`.
- The keys check for `SCOPE_INSTALLS` joins P2's `scripts/verify-catalog-keys.ts`: every key must be a live scope of a trade in its assembly.
- The ROI calculator maps its own trade keys to `TradeSlug` and imports `BILL_SAVINGS`, `UPKEEP_PER_YEAR`, `combineSavings` and `resolveOverridable`. Its own copies are deleted in the same change (non-defensive migration). Its `misc` bill category stays for typed misc spend.

### 4.3 Layer 3: experiences

`src/features/meeting-visualizations/`.

The assembly cutaway experience:

- **Inputs** (`createSceneInputs`): `assemblyId`, `property` (from the meeting), `proposedScopeIds` (starts from `tradeSelections`), `view`, `peel` (0..1), `emphasizedPart`, `season`, `flowView` (heat or water on/off), `bills` (typed amounts), `overrides` (savings %, $ amounts, upkeep per trade).
- **`resolveScene(inputs)`** composes Layer 2: existing conditions → resolved parts → heat-flow profile → savings estimate, and returns the scene targets (per part: material, condition, offset along its peel axis, opacity, temperature; ribbon width profile; camera focus; panel figures).
- **Scene kits**: `scene-kits/<assembly-id>/`, one renderer component per part, each taking `{ material, condition, thickness }`. Procedural by default (dimensions bind to data, e.g. insulation depth is a height); a renderer may load a GLB instead (HVAC condenser and air handler later).
- **Panel UI**: view toggle, scope chips, peel control, layer list (the DOM twin), flow view + season toggle, bill fields, assumptions panel, savings figures with asterisk popovers.

## 5. The experience (assembly cutaway, v1 = roof + attic)

### 5.1 Opening and closing

- Specialties showcase shows **"See inside"** for a trade whose slug belongs to an assembly that has a scene kit (v1: `roof-and-gutters`, `attic-and-basement`; both open `roof-attic`).
- A trade in more than one assembly with a kit (later: `attic-and-basement` in `roof-attic` and `crawl-space`) shows one "See inside" per assembly, labeled by assembly ("Attic", "Crawl space"), ordered by which assembly its selected scopes install into (`SCOPE_INSTALLS`), then registry order.
- Opening sets a nuqs param `?assembly=roof-attic` (parser in `meeting-flow/constants/query-parsers.ts`). The iPad back gesture and Escape clear it. `step` and `trade` are untouched, so closing lands on the same trade.
- The cutaway is a **fixed full-screen layer in the meeting view, not a Radix dialog** (a Radix modal open restyles the whole document, ~180 ms here). The meeting beneath is `inert`; focus moves into the layer and returns to the trigger on close. Full height uses `inset-0`, never a height (iOS PWA viewport rule).
- Inputs come from what the meeting already holds: the customer's property profile (`MeetingFlowContext`), the trade's scopes (`catalog.scopesByTrade`), the selected scopes (`tradeSelections`).

### 5.2 What the homeowner sees

1. **Existing conditions build in**, ceiling first then the roof from the rafters out, the order a crew builds it. The heading says "What is above your ceiling" (basis `recorded`) or "What homes built 1950–1978 usually hide" (basis `era-typical`). Nothing says "your" when it is a guess.
2. **Peel apart**: a slider for the slow reveal and one tap to fully open or close. Parts separate along their own axes; the roof lifts so the attic shows.
3. **Emphasize a part**: tap it in 3D, its numbered pin, or its row in the layer list. Other parts fade, the camera eases toward it, and a callout shows what it is and why it matters, with lifespan and warranty once the field team supplies them.
4. **The Tri Pros build**: the view toggle rebuilds the assembly part by part into the proposed build; worn parts morph out, installed parts drop in.
5. **Scope chips** (preview only, D10): start from the meeting's selection for this trade. Tapping one adds or removes it from the preview; the parts it installs light up and drop in; heat and savings update. The meeting's selection is untouched.
6. **Heat view**: thermal paint on every part plus heat ribbons. Summer pours in from the sun-baked roof; the cool roof peels part of the flow back to the sky; insulation narrows the rest to a trickle with a soft glow where it is absorbed. Winter flips palette and direction: heat leaks up and out of the living space.
7. **Savings** (proposed view only, once a bill is typed): "about $X a month less*" per cost, plus the combined total.

Dryscaping (later kit) swaps the heat view for a **water view**: irrigation flow into lawn soil that turf and pavers remove.

### 5.3 Savings (D4–D8)

| Cost | Default | Agent may override |
|---|---|---|
| Electric (summer), gas (winter), water (water view) | typed bill × `combineSavings(trades with ≥1 scope in the proposed build, category)` | the bill; the reduction as From trades / % / $ (the ROI calculator's `CUT_MODES`) |
| Upkeep | Σ `UPKEEP_PER_YEAR[trade]` ÷ 12 for trades in the proposed build | each trade's $/yr |

- Whole dollars. A trade with no % for that category contributes nothing (roof in winter shows no gas figure, not $0).
- The **assumptions panel** lists every number with a small `default` / `edited` tag and edits it in place. Nothing is persisted.
- **Disclaimers**: an asterisk on each figure opens a small popover: the estimate basis ("Tri Pros customer bills"), "Savings vary", and for insulation the FTC R-value Rule wording (16 CFR 460.19, wording quoted from memory, so verified before release, §9).
- **R-values on insulation parts** are product facts and show as labels. The R-38 proposed value is a placeholder until the field team confirms it.
- The meeting outcome lines that disagree with the ROI figures (`attic-and-basement` "20–40%", `hvac` "nearly in half") are rewritten to agree in phase 2. The landing line (`trade-outcome-statements.ts`, attic "20–40%") is logged for the copy owner, not changed here.

### 5.4 Look (D11–D13)

- **Premium architectural model**: real material detail at small cost (shingle grit, OSB grain, fluffy fill, stucco aggregate) from procedural or 1K textures, soft studio light, contact shadows and ambient occlusion, gentle depth of field, restrained colour on `--presentation-ground`, the emphasized part in full colour.
- **Thermal paint** via `ThermalMaterial`; **heat flow** via `FlowRibbon`. No flat arrows, chevrons or clip-art.
- The look is **decided on live 3D**, not mockups: phase 1's look-dev page shows two or three variants each of material treatment, thermal paint and ribbon style, plus one WebGPU renderer variant. The owner picks on the iPad Pro; later phases build to the pick.

### 5.5 Graceful paths

- **No WebGL** (context fails or is lost): the panel, layer list, callouts and savings still work; a pre-rendered still per view replaces the canvas.
- **Reduced motion**: state changes apply instantly; ribbons hold still and show the flow by width alone.
- **Offline**: when a meeting opens, the cutaway chunk and its textures are prefetched; a service-worker runtime cache rule covers them. Read the PWA startup notes before touching providers or the service worker.

## 6. All five assemblies as data (the generalization test)

Phase 2 writes all five registry entries, even though only `roof-attic` gets a kit. The model passes if each is expressible with no special case in the resolver. Part lists below are the starting draft; the field team's list replaces them (§9).

| Assembly | Trades | Mode | Parts (inside → out) |
|---|---|---|---|
| `roof-attic` | `roof-and-gutters`, `attic-and-basement` | thermal | ceiling, air-sealing, attic insulation (batts · blown-fiberglass · cellulose), rafters, radiant-barrier, deck (spaced-boards · plywood), ice-and-water, underlayment (felt · synthetic), drip-edge, covering (shingle · cool-shingle · tile), ridge-vent, gutter |
| `crawl-space` | `attic-and-basement` (when `foundationType` is `raised`) | thermal | soil, vapor-barrier, foundation vents, floor joists, floor insulation, subfloor |
| `exterior-wall` | `exterior-paint-stucco-and-siding` | thermal | drywall, studs, cavity insulation, sheathing, weather-resistive barrier, lath, scratch coat, brown coat, finish coat or siding, paint (standard · cool, reflectance) |
| `yard-ground` | `dryscaping` | water | native soil, irrigation line + heads, lawn (existing) → compacted base, sand bed or weed barrier, surface (pavers · artificial turf + infill · concrete) |
| `hvac-attic` | `hvac` | thermal | supply and return duct runs (leaky flex · sealed insulated), air handler or furnace (equipment), refrigerant lines, condenser (equipment), set in the `roof-attic` attic shell |

`hvac-attic` is the stress case: components, not layers. If the resolver needs a branch for it, the model is wrong and gets fixed in phase 2, before any kit is built on it.

## 7. Success criteria

1. First open on an iPad Pro shows the scene in **under 1.5 s** after the meeting has loaded, and works with Wi-Fi off once loaded.
2. **60 fps** orbit, peel, rebuild and season change on an iPad Pro; **zero frames rendered while idle**.
3. Every dollar figure **equals the ROI calculator's** for the same bill, trades and overrides; the ROI calculator's numbers are identical before and after the phase 2 move.
4. Every part has homeowner wording; no "your" on an era-typical guess.
5. No-WebGL and reduced-motion paths tell the full story.
6. All five assemblies exist as registry data with no resolver special case (§6).
7. Changing any input (scope chip, view, season, bill, override) moves the scene and the panel together, eased with shared `SCENE_MOTION` timing; nothing pops.
8. Layer 1 has no construction import; Layer 2 has no three.js import (checked by grep in the plan's verification).

## 8. Phases and gates

| # | Phase | Gate |
|---|---|---|
| 0 | Bring the prototype into main with `three`, `@react-three/fiber`, `@react-three/drei`, `@types/three` (after the unrelated uncommitted Tailwind bump in `package.json` is resolved by its owner). Land P2 plan 1 Task 3 (`TradeSlug` snapshot + `verify-catalog-keys.ts`). Add the §3 terms to `CONTEXT.md`. | Both committed; `pnpm tsc` + `pnpm lint` clean |
| 1 | **Layer 1 skeleton + look-dev** at `/dashboard/labs/cutaway-look`: `SceneCanvas`, `useEased`, `ThermalMaterial`, `FlowRibbon` in variants on the roof + attic, plus one WebGPU variant. | **Owner picks the look on the iPad Pro** |
| 2 | **Layer 2**: all five assemblies as data; `roof-attic` existing conditions; `SCOPE_INSTALLS` for the live roof and attic scopes (ids read from the live catalog); resolver; heat flow; `BILL_SAVINGS`, `UPKEEP_PER_YEAR`, `combineSavings`, `resolveOverridable` moved; ROI calculator migrated; two meeting outcome lines rewritten. | `tsx` assertion script passes; ROI calculator figures identical before/after; keys check passes |
| 3 | **Layer 1 complete + the cutaway experience + `roof-attic` kit**, rebuilt from the prototype to the repo's file rules, at `/dashboard/labs/cutaway` (with prototype-style "Home profile" controls). | Lab review (screenshots, both orientations, every view and season) |
| 4 | **Meeting integration**: "See inside", `?assembly`, the full-screen layer, prefetch + offline, no-WebGL still. | Field test in a real meeting |
| – | **Release gates** (not build blockers): field team's part list and copy, the R-38 target, business sign-off on disclosure wording and the savings basis. | Before prod |

Verification on every task: `pnpm tsc`, `pnpm lint`. Pure logic: a throwaway `tsx` assertion script (the repo has no test runner; adding one is out of scope). UI: Playwright screenshots in our own browser; a frame-count check that the canvas is idle at rest.

## 9. Owner and field-team inputs

1. The real part list and products per assembly (brand names, R-values, warranty terms), starting with roof + attic.
2. The proposed attic R-value (placeholder R-38) per climate zone, if it varies.
3. Upkeep defaults for `dryscaping` and `attic-and-basement` (today none exist; default $0).
4. Who signs off the savings basis and the disclosure wording, including the exact FTC R-value Rule text.
5. Confirmation that the live Notion roof scopes include tear-off and redeck (seed data has both; the live catalog is unverified).

## 10. Risks

- **Savings are claims.** Mitigated by one source of truth, visible overrides, the disclosure popover, and the sign-off gate.
- **Scope ids are Notion ids.** A renamed or recreated scope silently drops out of `SCOPE_INSTALLS`; the keys check catches it.
- **drei / postprocessing on WebGPU** may lack parity; that is why WebGPU is a look-dev variant, not the base.
- **iPad memory**: instancing, demand rendering, 1K textures, and disposal of owned geometry (prototype's `useOwnedGeometry`) keep it bounded.

## 11. Out of scope (backlog kept in view)

- Scene kits for `crawl-space`, `exterior-wall`, `yard-ground`, `hvac-attic` (their data ships in phase 2).
- **Sun & Energy on their lot** (old spec idea 4): sun arc for their latitude/longitude, Google Solar API roof segments and flux layer, climate-zone lookup. A future experience on Layer 1.
- **Your home, reimagined** (idea 1) and the **3D upgrade configurator** (idea 2).
- Second-screen mirror over Ably `meeting:{id}`.
- Saving bills or overrides to the meeting or the customer.
- "During" project photos in part callouts.
- Changing the meeting's trade selection from inside the cutaway.
