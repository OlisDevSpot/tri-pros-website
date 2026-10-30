# Trade scenes (3D): Epic Tracker

> **Status:** 🔄 **Home scene v2 (TS3b) in progress: TS3b.1 and TS3b.2 built, TS3b.3 next.** The foundation and the Home scene (TS1–TS3) are built on branch `feat/trade-scenes-foundation` (worktree `.worktrees/trade-scenes`), not merged. The lab page is `/dashboard/labs/trade-scene`. The owner reviewed it on 2026-10-17 and logged a large list of corrections and new requirements (§3b, R34–R59). The open items in §2a still stand unless §3b supersedes them. Next: TS3b in six projects, one at a time (§2), TS3b.1 (layout and inputs) is built, unmerged, and awaiting the owner's review. Two issues are still open: at 1024 with the app nav and the panel open, the dock covers the end of the roof pin, and Thermal in Rain paints the home with no readings. TS3b.2 (heat through the whole home) is built on the branch, unmerged: the screenshot pass and by-eye tuning are still owed, and the owner's review comes after. Next is TS3b.3, then TS4.
> **Started:** 2026-10-14.
> **This file is the live requirements list and the improvements tally for every 3D scene.** Requirements change here first (with a change-log line), then flow into the spec. Specs, plans and commits cite the IDs (R1…, T1…, TS1…).

**Goal in one line:** in the living room, the homeowner sees their own home, feels the heat (or the leak), watches the Tri Pros build fix it, and sees what it saves.

Legend: `[ ]` open · `[~]` in progress · `[x]` done · ⏸ waiting · ✗ declined.

---

## 1. Sources of truth

| What | Where |
|---|---|
| Foundation spec (architecture tiers, construction model, savings, D1–D21, §12 amendments) | `docs/superpowers/specs/2026-10-15-3d-presentation-scenes-and-assembly-cutaway-design.md` |
| Foundation plan (phases 0–2, built) | `docs/superpowers/plans/2026-10-15-trade-scenes-foundation.md` |
| Home scene spec (approved 2026-10-16) | `docs/superpowers/specs/2026-10-16-home-scene-design.md` |
| Stable reference: the original roof cutaway | `/dashboard/labs/roof-cutaway` (`src/features/meeting-visualizations/`), kept frozen (R21) |
| Look-dev page (superseded by the Home scene page once it stands) | `/dashboard/labs/cutaway-look` |
| Living roadmap row | Tri Pros Roadmap artifact, node `trade-scenes` (points here) |

## 2. Order

| ID | Step | Source of truth | Status |
|---|---|---|---|
| **TS1** | **Foundation.** Scene primitives, look-dev page, construction model (5 assemblies as data), ROI savings move, savings copy rewrite. | foundation plan | [x] built 2026-10-16, branch unmerged |
| **TS2** | **Home scene design.** Brainstorm → spec. | §3 requirements, §4 | [x] spec approved 2026-10-16; plan next |
| **TS3** | **Home scene build.** The lab page, home kit, `roof-attic` assembly kit, weather, thermal camera. | plan `docs/superpowers/plans/2026-10-16-home-scene.md` (18 tasks) | [~] built 2026-10-17 (unmerged), awaiting owner look pick (§2a) |
| **TS3b** | **Home scene v2.** The owner's review of the TS3 build (§3b, R34–R59): brainstorm → spec → plan, possibly split into several plans. | §3b | [~] requirements logged 2026-10-17; split into six projects, designed one at a time in this order (owner, 2026-10-20) |
| TS3b.1 | **Layout and inputs.** Smaller collapsible left panel that still works collapsed, right dock for scene actions, the home's facts split from the presentation, only relevant inputs shown, Normal weather, savings as their own group; folds in the black artifact and the lower camera. Laid out with `/impeccable`. | R39, R48, R49, R53, R54, R56, R57, R58, R59, R62 | [x] built 2026-10-20 (unmerged), `a0bcae179..` to the branch head, from spec `docs/superpowers/specs/2026-10-20-home-scene-layout-and-inputs-design.md` and plan `docs/superpowers/plans/2026-10-20-home-scene-layout-and-inputs.md`; awaiting the owner's review |
| TS3b.2 | **Heat through the whole home.** Hand-tuned example figures (5 °F winter gap, attic not warming with insulation), heat visibly moving through the house in the thermal view as comet arrows, temperature pins on the walls and windows too, and a meter that reads a mild month in Normal. The AC or furnace switch (R41) is deferred. | R42–R45, R68 | [x] built 2026-10-21 (unmerged), `f99763676..3a9f6a40d`; spec `docs/superpowers/specs/2026-10-21-heat-through-the-whole-home-design.md`; plan `docs/superpowers/plans/2026-10-21-heat-through-the-whole-home.md` |
| TS3b.3 | **The home, its views and lenses.** A complete house; home view Complete or Partly open, with a Thermal lens (X-ray deferred); raised foundation with steps vs slab, with a smooth switch; rafters no longer clip the roof. | R38, R40, R69, R72–R76, R34 (rafters) | [~] brainstorm under way 2026-10-22 |
| iPad | **The iPad pass.** The owner's iPad review of the lab page (landscape, installed app, app nav folded is the bar; portrait works; the dock's design stays). Ran alongside TS3b.4a, split by file: the dock, the build switch, the Look drawer, the visible area and the dashboard shell. | owner, 2026-10-28 | [x] done 2026-10-30 (owner): fixes built 2026-10-28 (`91db47c59`, `0de1b737d`): the dock's Safari growth on Summer / Thermal taps (fixed height), keys button hidden on touch until a key, keys sheet close button, Look drawer clear of the dock, build switch compact when it can't fit beside the card, portrait keeps the dock out of the visible area, the push banner no longer pushes the page off-screen. The dock growth fix is unconfirmed in Safari (none here, and no iPad to hand); reopen this row if the dock still grows. The card's touch targets (D6) need no fix: hit-tested 2026-10-30 after TS3b.4a, every control on all four tabs and the build switch reaches 44 px through its existing invisible hit area; the 28–34 px figures were drawn sizes. Nothing of this pass waits on `home-camera-rig.tsx`. |
| TS3b.4 | **Upgrades that follow the home.** Single → double pane windows, cool paint, R-6 silver flex ducts, shingle colour, 3/4/5 ton condensers; worn existing parts so the upgrade reads as one; the build era pre-fills the upgrades' current state, kept apart from the home's characteristics, with an optional "done in the last…". | R35, R36, R37, R46, R47, R50, R51, R60, R61, R63–R67 | [ ] |
| TS3b.5 | **Tap and jump.** Tap a part to pick its upgrade; jump into any section of the house. | R52, R55 | [ ] |
| TS3b.6 | **Better people and props.** Sourcing can run alongside the others; some downloads are the owner's by hand. Owner 2026-10-25: also better models, aesthetics and realism, so the scene feels lifelike; the brainstorm settles whether R69's richer SoCal home, lot and surroundings joins this row or gets its own, and reopens R9 (warm stylized) first. Its design runs now, alongside TS3b.4a; its build follows TS3b.4a (they share the house, condenser, duct and palette files), or splits by file (residents, furniture, yard, sky and lighting first). | R34 (rest), R69 (home, lot, surroundings), R9 | [~] brainstorm handed off 2026-10-25 (`docs/superpowers/handoff/2026-10-25-ts3b6-models-and-realism-handoff.md`) |
| TS3b.7 | **The home over time (proposed, place in the order with the owner).** A storm weather that stresses old roofs, and the wear a home takes over the years given its condition (leaks and mold, earthquake strain on raised foundations, cracking walls), so the upgrades show long-term home health and a better financial position, not only energy. Big enough that it may become its own epic stage after TS4. | R70, R71 | [ ] context logged 2026-10-22 |
| **TS4** | **Meeting integration.** "See inside", full-screen overlay, prefetch, no-WebGL path (foundation spec §5.1, §5.5). | foundation spec | [ ] |
| **TS5+** | Section kits from the tally (§5), one at a time. | per kit | [ ] |

### 2a. Owner items from the TS3 build

Collected from the build's review ledger. Each needs the owner's eye on the iPad or the owner's words; none blocks the lab page.

**Look pick**
- The near roof slope is kept over the kitchen (cut at the kitchen wall) so a covering reads from the low camera; the spec said to remove the near half.
- The ceiling and attic floor stop halfway (front half open) so back-wall units, bed and sofa read; insulation shows in section at the cut.
- On tall (portrait) screens the home still sits in the middle third of the scene.
- Seated residents read as standing from frontal views (set them back or recline them).
- The close-up roof is pitched 6:12; the house is 4:12.
- Heat ribbons have a minimum width that hides real differences (a flat roof with and without the barrier draw the same), and the winter barrier's bounce looks about 30% too strong.
- Thermal camera tuning: equipment temperatures (condenser, heating and cooling sides) are working numbers, and a soaked ceiling reads only about 3% of the scale apart from a dry one.
- Asset pick sheet (scratchpad `assets/asset-pick-sheet.png`): child, wall unit, window unit, bucket, blanket and hand fan are code-built stand-ins; Quaternius packs could replace them if downloaded by hand from itch.io.

**Copy**
- The Tri Pros build without cool roof reads a hotter roof surface than Today (148 → 151 °F coastal, 166 → 169 °F inland), because the barrier holds heat in the deck; only cool roof lowers it. The roof label must not imply the work cools the shingles.
- A flat roof with insulation unknown always reads strained in summer (ceiling 94–100 °F).
- The savings basis shows "Roof & Gutters cuts — no bill cut" next to "Cool roof cut — Electric −8%".
- Savings panel: switching the cut mode clears the typed value (the ROI calculator keeps it); the $0 placeholder looks typed; the asterisk sits loose; the savings sit below the chips and need a scroll.
- The FTC R-value savings wording (16 CFR 460.19) is quoted from memory and needs checking and sign-off, with an R-value fact sheet.

**Product**
- In the Tri Pros build with nothing previewed, a typed cut is ignored, while the ROI calculator applies it.

**From the final review**
- Not built: pinch-out to go back (§6.7) and the era trim cues (§6.2).
- Owner ruling: a tile home with a tear-off draws cool white shingles and enables the Cool roof chip, because the tear-off installs a shingle roof.
- Owner ruling: the ROI calculator credits the 8% cool-roof cut on any roof, tile included, while the scene credits it only when a cool covering is drawn, so tile re-roofs disagree.
- Owner ruling, claim risk: every existing home leaks in Rain, because the covering is inferred worn at every era (`infer-existing-conditions.ts:34`), so a recorded post-2014 home shows "What is above your ceiling" with a stain and a bucket.
- Owner: the coastal winter story is invisible; at the comfort gap, coastal winter Today reads comfortable for any home built after 1978.
- Owner: typing a bill moves Today's meter from the heat share (about 0.55) to 1.0, as the spec mandates, so the meter jumps.
- Owner: should `eslint.config.js` bar `features/trade-scenes/{lib,constants,types}` from importing three? `scripts/verify-trade-scene.ts` guards it today.
- Matrix findings from the final screenshot sweep: an empty "Preview the work" section on a kit with no scopes; pins crowding; the peeled ridge vent floating; the home reading as a flat purple box under the thermal camera.

## 3. Requirements register

Every owner answer, with the options not taken, so a requirement can be revisited knowingly. Status: **agreed** · **changed** (see §6) · **open**.

| ID | Requirement | Decided | Options not taken | Status |
|---|---|---|---|---|
| R1 | The two lab pages become **one live scene page** that is interactive and feels alive while it still makes the point: energy improvements, utility conservation, lower bills. | owner, 2026-10-16 | — | agreed |
| R2 | **Thermal story in common thermal-camera colours.** Summer: the sun bombards the roof, the attic bakes, heat enters the rooms. Winter, flipped: heat escapes the rooms to the cold outside; the upgrade keeps it in and reflects some back (R16). | owner, 2026-10-16 | — | agreed |
| R3 | The scene is an **actual home with people living in it**, so the homeowner relates to it. | owner, 2026-10-16 | — | agreed |
| R4 | **Wood shakes are modeled as their own covering**, like shingles and tile, on spaced boards. Overrides foundation D18 for wood shake. | owner, 2026-10-16 | draw as nearest covering (D18) | agreed |
| R5 | **Flat roof** (low-slope, usually no attic to get into). Its story: a reflective cap sheet / reflective torch-down that turns back the sun, and leak repair where old waterproofing failed and the decking rotted. | owner, 2026-10-16 | rigid board over the deck; dense-pack into closed joist bays; waterproofing only | agreed |
| R6 | **Stay generalized**: the same scene system must later carry roof + insulation + HVAC/ducts, dryscaping (artificial turf), pavers and their layers, and other combinations. | owner, 2026-10-16 | — | agreed |
| R7 | **Keep a running tally of improvements** across every scene: this tracker (source) plus one row on the roadmap artifact pointing here. | owner, 2026-10-16 | tracker only; web page only | agreed |
| R8 | **Scene shape: house, then zoom.** Open on the whole home cut open like a dollhouse (residents, sun, rooms, attic); tap the roof and the camera glides into the section where the layers peel and the heat ribbons narrow; back out to the home. | owner, 2026-10-16 | dressed section only (a room slice under the cutaway); whole house only (layers lift off in place) | changed (R40, R43, R52; §6 2026-10-17) |
| R9 | **Style: warm stylized.** Soft, rounded, matte, game-like home and residents; faceless or simple faces. Replaces the look-dev material options (clay / true materials / studio). | owner, 2026-10-16 | architectural model (white maquette, mannequins); near-realistic | agreed |
| R10 | **Residents and the home react to comfort.** Today, summer: residents fan themselves, the AC outside strains (shakes, hot exhaust), the thermostat climbs, the meter spins fast. Tri Pros build: they relax, the AC cycles calmly, the meter slows, the monthly figure drops. Winter: blankets and a roaring heater → cozy. | owner, 2026-10-16 | ambient life only; mostly still | agreed |
| R11 | **Thermal camera = a whole-scene toggle**: ironbow palette (black → purple → red → orange → yellow → white), a °F scale bar, spot readings (roof, attic, rooms), like an inspector's FLIR screen. | owner, 2026-10-16 | draggable lens (→ T2); both now | changed (R40, R43, R52; §6 2026-10-17) |
| R12 | **Temperatures come from the construction model's heat walk under a "typical day" preset** (e.g. inland SoCal July afternoon, January night); the agent picks **Coastal / Inland**; every reading carries the asterisk popover ("typical day, estimate"). Readings move honestly with insulation, barrier and cool roof. | owner, 2026-10-16 | hand-set per scene; colours only | changed (R40, R43, R52; §6 2026-10-17) |
| R13 | **Rain is a third condition** (Summer / Winter / Rain) **on every roof type.** Today: water finds worn spots, tracks through to rotted decking, a ceiling stain spreads, a drip lands in a bucket. Tri Pros build: water sheds to the gutters; the home stays dry. The water-flow primitive is shared with dryscaping later. | owner, 2026-10-16 | flat roofs only; not now | agreed |
| R14 | **Metal roofs are not modeled now**; they still draw as the nearest covering and never say "your" (D18 stands for metal). | owner, 2026-10-16 | model standing seam now | agreed (→ T1) |
| R15 | **Residents are cast from the profile**: household type (single man, single woman, couple, family, relatives) and age group; stylized and faceless so it never reads as a portrait; unknown → a neutral couple; the agent recasts in one tap. | owner, 2026-10-16 | one fixed family; agent picks each time | agreed |
| R16 | **Winter shows heat held in and reflected back.** Insulation and air sealing hold the heat in; the radiant barrier visibly bounces some back down. The model gets a winter effect for the radiant barrier, and its number needs a cited source before release (same gate as the savings figures). | owner, 2026-10-16 | heat held in only; summer only for now | agreed |
| R17 | **Free controls only.** No scripted story beats, no autoplay; the agent drives in any order (orbit, tap-to-zoom, condition, thermal camera, Today / Tri Pros build, scope chips, profile). | owner, 2026-10-16 | story beats + free; autoplay film | agreed |
| R18 | **Assets: free CC0 packs** (stylized, rigged, animated characters and furniture, recoloured to our palette); gaps built in code. **The house itself is built in code** (we cut it, paint it thermally, swap its parts). | owner, 2026-10-16 | AI-generated GLBs; commissioned artist (→ T16) | agreed |
| R19 | **Architecture: one canvas, a home kit + section kits.** The home kit draws the house from the profile; each assembly has a section kit placed at an anchor on the home (`roof-attic` → roof; later `hvac-attic` → attic, `exterior-wall` → wall, `yard-ground` → yard, `crawl-space` → under the floor). Zoom = camera glide + crossfade. Both kits read the same resolved assembly and heat walk, so colours, readings, ribbons and savings never disagree. | owner, 2026-10-16 | one continuous geometry; two screens | agreed |
| R20 | **Scope of the Home scene build (TS3):** one new lab page `/dashboard/labs/trade-scene` (super-admin); home kit; `roof-attic` section kit with shingle, tile, wood shake, flat; Summer / Winter / Rain + thermal camera; residents; savings panel as already specced; free controls. **Ironbow is the palette.** Ribbon style (stream / dashes / glow) stays a super-admin "Look" option until picked on the iPad. **WebGPU option dropped** (thermal paint cannot draw under it; port → T11). **One-story home by default** (two-story → T15). Meeting integration is TS4. | owner, 2026-10-16 | — | agreed |
| R21 | **Keep the original roof cutaway** (`/dashboard/labs/roof-cutaway`) frozen as a stable reference, and build on what works there. Reverses foundation D19 ("phase 3 deletes every prototype file"). What to carry over is §3a. | owner, 2026-10-16 | delete in TS3 (D19) | agreed |
| R22 | **Requirements stay editable.** Every owner question and answer lands in this register; a change gets a §6 line and flows into the spec before the next plan. | owner, 2026-10-16 | — | agreed |
| R23 | **Bursts of life, then rest.** After any change (toggle, tap, zoom) the home comes alive for about 2 minutes (residents react, AC strains, meter spins, rain falls), then eases to a calm still frame; any touch wakes it. Keeps the iPad cool through a 1–2 h meeting and keeps the foundation's "no frames while idle" rule. *Lengthened 2026-10-25 from about 10 s, which stopped too soon and made the scene feel broken.* | owner, 2026-10-16; 2 minutes 2026-10-25 | always alive at 30 fps; always alive at 60 fps; 10 s bursts (until 2026-10-25) | agreed |
| R24 | **A reflective torch-down is an option, not the default.** Standard torch-down is a dark granulated cap sheet; the reflective cap sheet is a choice per job. | owner, 2026-10-16 | always reflective; agent toggles per job | agreed |
| R25 | **"Cool roof" becomes an add-on on Roof & gutters** (the way Ducts is on HVAC), for **shingles and flat roofs**: on, it installs cool shingles or the reflective cap sheet; off, the standard covering still fixes leaks and rot but earns **no cool-roof energy cut**. The same rule applies in the ROI calculator and the scene, so their figures agree. (Today the ROI's roof cut assumes a cool roof for every roof job while the model installs standard coverings.) | owner, 2026-10-16 | flat roofs only; leave the ROI as is | agreed |
| R26 | **Day presets drive the readings**: Coastal / Inland × summer afternoon / winter night (starting values 82 / 100 °F and 45 / 38 °F outside; setpoint 76 °F summer, 70 °F winter; to be sourced before release). Readings are roof surface, attic air and **ceiling surface**; room air is not shown (with the AC on it sits near the setpoint). Comfort and the residents' reactions come from the ceiling surface; the AC's strain comes from heat flowing in. | owner, 2026-10-16 (design §4) | — | changed (R40, R43, R52; §6 2026-10-17) |
| R27 | **The radiant barrier gets a winter reflectance** (placeholder until sourced) and **cools the thermal paint too**, not only the ribbon, so paint and ribbon agree. | owner, 2026-10-16 (design §4) | — | agreed |
| R28 | **Assemblies carry a mode per condition**: `roof-attic` = heat for Summer / Winter, water for Rain. The water walk goes outside → in and stops at the first intact water-shedding part; if every one is worn, the deck shows rot and the ceiling a stain (the section's drip, the home's bucket). The yard reuses it later. | owner, 2026-10-16 (design §4) | — | agreed |
| R29 | **The ROI calculator's new "Cool roof" checkbox defaults on**, so every existing ROI figure stays byte-identical (`verify-remodel-roi` proves it). Tile has no cool version. | owner, 2026-10-16 (design §4) | — | agreed |
| R30 | **Wood shake becomes a material** (own copy and thermal data, on spaced boards). The repair-only flat-roof patch stays not drawn (→ T18). | owner, 2026-10-16 (design §4) | — | agreed |
| R31 | **The household lives outside the construction model**: residents come from the customer's household type and age group as scene inputs. The property profile gains only what the house draws: windows and HVAC components. | owner, 2026-10-16 (design §4) | — | agreed |
| R32 | **A new covering over spaced boards brings a plywood deck** in the drawing ("New solid decking, needed for the new roof"), whether or not redeck is previewed; shingles and tile cannot be fastened to spaced boards. Whether pricing pairs a redeck is a separate owner input. | Claude ruling in the spec self-review; owner approved with the spec, 2026-10-16 | name it "not drawn" instead | agreed |
| R33 | **Comfort is the gap between the ceiling surface and the thermostat setting**: a gap of 1.5 °F or more is strained, 1.0 °F or less is comfortable, in either season. It replaces the spec's absolute ceiling cutoffs (86 / 80 °F summer, 62 / 66 °F winter). The model's ceiling estimate for a 1950–1978 R-11 home on an inland summer afternoon is about 80 °F, so the absolute cutoffs would never show a strained home. Checked against the model: R-11 inland summer ≈ 3.6 °F (strained), R-38 + barrier + cool roof ≈ 0.8 °F (comfortable), R-11 inland winter ≈ 1.8 °F (strained). Tuned at the look pick. | Claude ruling while writing the Home scene plan, 2026-10-16 | absolute ceiling cutoffs | open: owner confirms at plan review |

### 3b. Home scene v2: the owner's review of the TS3 build (2026-10-17)

The owner's first look at the built lab page: "looks great as a demo, but needs a lot of work". The list is not exhaustive. Wording below is the owner's; anything marked *(Claude's reading)* is an interpretation for the owner to confirm.

**Models**

| ID | Requirement | Decided | Status |
|---|---|---|---|
| R34 | **Better models.** The people don't look good; the house rafters clip through the roof; the HVAC condenser should look like a real condenser. | owner, 2026-10-17 | open |
| R35 | **Condenser size swaps between 3, 4 and 5 ton systems.** *(Claude's reading: a visible size difference; no tonnage exists in the profile or the model today, so where the size comes from is an owner question.)* | owner, 2026-10-17 | open |
| R36 | **An upgrade must truly feel like an upgrade: existing parts show wear and tear on the model**, the way the shingles already do. First case: old gutters look the same as new ones today. *(Claude's reading: applies to every part with a worn state, not just gutters.)* | owner, 2026-10-17 | open |
| R37 | **Ducts: original ducts vs new R-6 flex ducts (reflective, silver).** The `hvac-attic` data today names the new ducts "sealed, insulated" at R-8 (`assemblies/hvac-attic.ts:15`); the owner's figure is R-6. | owner, 2026-10-17 | open |

**Scene corrections**

| ID | Requirement | Decided | Status |
|---|---|---|---|
| R38 | **The foundation is drawn the way it is built.** A raised foundation physically lifts the house, with steps up to the front door; a slab sits level on the ground. Switching between them transitions smoothly. | owner, 2026-10-17 | open |
| R39 | **The camera allows lower angles** (more freedom in the vertical; the orbit stops at `maxPolarAngle` 1.45 today, `home-geometry.ts:175`). | owner, 2026-10-17 | open |
| R40 | **The main home feels much more complete**, with a **view mode** input: **Normal** (the complete home, the default), **Partial open** (today's half-exposed home that shows the layers), **X-ray**, **Thermal**. Changes R11: the thermal camera becomes one of the view modes, no longer a separate toggle. | owner, 2026-10-17 | open |
| R41 | **The HVAC can be switched on**: AC in summer, furnace in winter, when the home has them. It shows as an active cooling source in summer and an active heat source in winter. | owner, 2026-10-17 | deferred (owner 2026-10-21): not drawn or switchable in TS3b.2; the AC and furnace count only in the savings figures. Belongs to a later project that shows a typical day per season, not yet in §2. |
| R42 | **Heat flows through the whole home, and it moves.** Today the heat transfer only shows in the small roof cutout, and the thermal image looks static. The idea was for the entire scene to show heat flowing through the home. If that is too complicated, rethink the approach. | owner, 2026-10-17 | agreed (TS3b.2 spec) |

**Copy and figures**

| ID | Requirement | Decided | Status |
|---|---|---|---|
| R43 | **The figures are an example, not science.** Don't chase scientific resolution (too many variables to ever be accurate). Use the current numbers as the baseline and adjust them by hand. Changes R12 and R26: readings no longer have to come out of the heat walk. | owner, 2026-10-17 | agreed |
| R44 | **Winter: the house is the heat source.** It radiates heat into the attic; without insulation that heat passes into the attic easily and warms the roof from the inside. Show about **5 °F** of difference where the build shows about 1 °F today (e.g. coastal winter attic 44 → 43 °F). *(Claude's reading: the attic and the roof underside read about 5 °F warmer Today than after the build.)* | owner, 2026-10-17 | agreed (owner 2026-10-21: attic about 5 °F, roof about 2 °F; TS3b.2 spec) |
| R45 | **Summer: adding insulation never shows the attic heating up** (today R-19 reads 142 °F against R-11's 140 °F, inland). Too specific to show. | owner, 2026-10-17 | agreed |

**Trades data**

| ID | Requirement | Decided | Status |
|---|---|---|---|
| R46 | **Windows are an upgrade like the others**: single pane → double pane raises efficiency and cuts heat into the home. The profile already records `windowsType` single / double, and `windows-and-doors` already carries a bill cut. | owner, 2026-10-17 | open |
| R47 | **Exterior paint: Cool Life reflective paint vs regular water-based paint.** The `exterior-wall` data already has standard and cool paint (`assemblies/exterior-wall.ts:21-23`). | owner, 2026-10-17 | open |

**Inputs**

| ID | Requirement | Decided | Status |
|---|---|---|---|
| R48 | **Only relevant inputs show.** Any input that does nothing in the current situation is hidden or disabled. Example: on Today, the "Preview the work" inputs change nothing. | owner, 2026-10-17 | open |
| R49 | **A Normal weather** joins Summer / Winter / Rain and is the default. Owner 2026-10-20: a real, mild average day with gentle heat (Thermal, readings and Today vs build all work, with a smaller difference). | owner, 2026-10-17 | agreed (TS3b.1 spec §6) |
| R50 | **The upgrades offered follow the home's current state.** A home recorded with single-pane windows can be upgraded to double pane (and a double-pane home is not offered it). | owner, 2026-10-17 | open |
| R51 | **The shingle colour can be picked.** | owner, 2026-10-17 | open |

**Navigation**

| ID | Requirement | Decided | Status |
|---|---|---|---|
| R52 | **Clickable sections around the house**: zoom in and out of different sections and "jump into" them, so the explanation flows. Extends R8 (today only the roof zooms). | owner, 2026-10-17 | open |
| R53 | **A right dock for common scene actions** (weather, view mode, and the like). | owner, 2026-10-17 | open |
| R54 | **Two kinds of input, kept apart.** *The home's truth*: set once for the situation (Coastal / Inland, the home profile). *The presentation*: what is shown right now (view mode, weather, the upgrades Tri Pros will do). | owner, 2026-10-17 | open |
| R55 | **Tap a part to choose its upgrade.** Tapping the roof (or another part) offers the upgrades for it, such as a roof overlay or insulation; picking one does the same as picking it in the inputs. | owner, 2026-10-17 | open |
| R56 | **Bills and savings move into their own group**, like the home profile: inputs that belong together and relate to the same area of the scene. Probably on the right dock. Owner 2026-10-20: a **Savings** tab in the left panel (layout C), asking for **both bills always**, whatever the weather. | owner, 2026-10-17 | agreed (TS3b.1 spec §4) |

**Bugs**

| ID | Requirement | Decided | Status |
|---|---|---|---|
| R57 | **Zoomed out, a black artifact shows behind the home.** | owner, 2026-10-17 | open |

**Layout**

| ID | Requirement | Decided | Status |
|---|---|---|---|
| R58 | **The left input panel is smaller**, at least collapsible, and still works collapsed (the scene can still be controlled). | owner, 2026-10-17 | open |
| R59 | **Inputs are grouped to keep the mental load low** (e.g. Savings, Home profile, Scene), laid out with `/impeccable`, so the scene is easy to explain, navigate and understand. | owner, 2026-10-17 | open |
| R60 | **Insulation: replace vs top off** are two different upgrades the rep can show and compare up close. | owner, 2026-10-20 | open |
| R61 | **Paint copy, the owner's words:** regular water-based paint "is inefficient, cracks and fades within 8 years"; Cool Life is "reflective, great energy reduction, lifetime warranty". Claims to check against the Cool Life product terms before release. | owner, 2026-10-20 | open |
| R62 | **Up close is a screen built from content blocks** (named layers, selling points, charts, tables, paragraphs), so each section's screen can be customized. | owner, 2026-10-20 | agreed (TS3b.1 spec §3.2) |
| R63 | **New home facts for the mapping:** roof age ("your roof is 25 years old") and paint condition ("your paint needs work"), entered live with the homeowner. | owner, 2026-10-20 (meeting walkthrough) | open (TS3b.4) |
| R64 | **The build era pre-fills the current state of the upgradeable parts**, as a starting template the rep then corrects. A home built before 1950 starts with the worst of each: low insulation, single-pane windows, water-based paint, regular asphalt shingles. The era sets the upgrades only and never assumes a home characteristic (R65). Today only insulation follows the era (`INSULATION_BY_ERA`, `construction/core/constants/era-defaults.ts`). *(Claude's reading: picking an era again re-fills the template; whether it overwrites what the rep already set is an owner question.)* | owner, 2026-10-20 | open (TS3b.4) |
| R65 | **Energy-efficient upgrades are kept apart from home characteristics.** *Upgrades*, each with a worse and a better state: single / double pane windows, water-based / cool paint, regular asphalt / cool roof, low / high insulation. *Characteristics*, which no upgrade changes: foundation (slab / raised), roof type, exterior (wood siding, stucco, both, unknown), and others that make sense. Refines R54: the home's truth splits into these two groups. | owner, 2026-10-20 | open (TS3b.4) |
| R66 | **An optional "done in the last…" on an upgrade**, shown once the upgrade is selected: Original (the default), or within the last year, 5, 10, 15, 20 or 25 years. *(Claude's reading: it dates a part the home already has in its better state, such as double-pane windows put in 10 years ago, and it may absorb R63's roof age; both for the owner to confirm.)* | owner, 2026-10-20 | open (TS3b.4) |
| R67 | **R64–R66 must not make the inputs clunky.** The UI needs fleshing out (mockups, owner pick) before anything is built. | owner, 2026-10-20 | open (TS3b.4) |
| R68 | **Temperature gauges on the rest of the home's shell, walls and windows**, not only the roof, attic and ceiling. | owner, 2026-10-21 | agreed (TS3b.2 spec) |
| R69 | **The view modes, refined.** Normal is the complete home as it looks from the street: every wall closed, a front door, windows on every side, and a roof covering the whole structure. X-ray was to be that same complete home with only its shell see-through (deferred by R72). Partial open (today's cut-open house that shows the layers) stays as its own view. A richer, more detailed Southern California home, lot and surroundings is wanted too, but in its own modeling plan later. Refines R40. | owner, 2026-10-22 | agreed (TS3b.3) |
| R72 | **Home view and lens, two controls.** The *home view* is how much of the house is drawn: Complete (the default, R69's Normal) or Partly open. A *lens* goes on top of either: Thermal (the thermal camera); an X-ray lens (shell see-through) was named but is **deferred** (owner, 2026-10-23: keep it simple; Partly open is how we glance inside). Thermal is no longer a view mode. Terms in `CONTEXT.md`: "Complete" avoids clashing with the Normal weather, and "mode" is already taken (the proposal pages' view mode, an assembly's heat or water mode). Refines R40 and R69. | owner, 2026-10-23 | agreed (TS3b.3) |
| R73 | **The meeting arc for the views, and smooth changes.** The scene opens plain: Normal weather, the Complete home, no lens. The homeowner gets their bearings while the rep introduces the program Tri Pros built. Then the reveals come one at a time: Partly open, then the upgrades (Today / Tri Pros build), then the Thermal lens as the conversation gets there. Every switch should be a smooth transition (the house opening up, the shell fading to see-through), never a jitter. A plain cut is acceptable only where a transition is too complex to build. The rep drives it all from the dock. | owner, 2026-10-23 | agreed (TS3b.3) |
| R74 | **Thermal on the Complete home still shows what is inside.** The closed shell takes the thermal colours from today's figures, as an inspector's camera sees it from the yard: the sun on the roof and sunny walls, and on a winter night the windows glowing. Insulation does not change the closed shell's colours (amended 2026-10-23: keep it honest); on the closed house its story is told by the attic and ceiling numbers. All five readings stay: roof, exterior wall and window glass on their surfaces with a solid dot; attic and ceiling as callouts with a hollow ring on the shell over the spot inside where they are read ("inside, behind this"). The arrows show only outside, up to the surfaces they strike; the closed shell hides their path inside, which Partly open then reveals. Proposed by Claude, approved by the owner. | owner, 2026-10-23 | agreed (TS3b.3) |
| R75 | **The foundation in each home view.** Complete: a raised home shows its foundation walls around the crawl space, with steps up to the front door; a slab home has its front door nearly at ground level, on the slab. Partly open: the cut also opens the crawl space, so the floor joists under the house show (crawl space insulation between them is a future upgrade). Partly open otherwise stays today's cut-open house. Refines R38. | owner, 2026-10-23 | agreed (TS3b.3) |
| R76 | **Opening and closing the house, and up close.** Complete → Partly open keeps the camera still: the pieces Partly open cuts away (the front wall, the open part of the near roof slope, the ceiling's front, the foundation wall's front) lift a little and fade out over about a second; closing plays it backwards. Readings and arrows fade with their surfaces, and the attic and ceiling rings turn into solid dots as their spots come into view. Tapping "Inside the roof" from Complete opens the house as the camera glides in; backing out returns to the home view you were in. Proposed by Claude, approved by the owner. | owner, 2026-10-23 | agreed (TS3b.3) |
| R70 | **A heavy rain / storm weather**, harder than Rain, so an old roof visibly takes more stress. Ties to R63's roof age. | owner, 2026-10-22 | open (TS3b.7, proposed) |
| R71 | **Home stress: the stress a home takes over time, given its condition** (term agreed by the owner 2026-10-23, in `CONTEXT.md`; the good side is home health). Examples: mold growing where a roof leaks; strain on a raised foundation from small earthquakes; cracks opening in the exterior walls over time from earthquakes (built when cool reflective paint joins the upgrades). The point: upgrading the home also buys better long-term home health and so a better financial position, not only lower bills. Important context for every later project: a part's condition and age should be able to feed this. | owner, 2026-10-22 | open (TS3b.7, proposed) |

### 3a. What the original roof cutaway does well (carry-over candidates, owner to confirm)

- [ ] The split layout: story panel on the left (stacked below on a phone), scene on the right.
- [ ] The "x-rayed" header and era-aware lead line ("Built between 1950 and 1978. This is what is above your ceiling.").
- [ ] The peel slider (explode) and the numbered pins tied to the layer list, tap either to emphasize.
- [ ] Today / Tri Pros build toggle with "Your roof today" vs "A typical roof today".
- [ ] The roof slope with instanced shingles and tile, drip edge and ridge vent.
- [ ] The layer copy's tone (plain, consequence-first: "Water curls under the roof edge and rots the fascia from behind.").

## 4. Home scene design (TS2), in progress

Sections presented one at a time; each is approved before the spec is written.

| # | Section | Status |
|---|---|---|
| 1 | Scope, decomposition, the unified page | approved 2026-10-16 (R20, R21) |
| 2 | The home kit: house, residents, comfort reactions, conditions, thermal camera | approved 2026-10-16 (R23) |
| 3 | The `roof-attic` section kit: coverings (wood shake, flat), rain and leaks, winter reflection | approved 2026-10-16 (R24, R25) |
| 4 | Construction model changes: day presets and readings, barrier winter reflectance, water paths through worn parts, flat-roof scopes | approved 2026-10-16 (R26–R31) |
| 5 | The generalization contract (anchors, kit registry), testing, graceful paths | approved 2026-10-16 |
| — | Spec written: `docs/superpowers/specs/2026-10-16-home-scene-design.md` | approved 2026-10-16 |

## 5. Improvements tally (later)

| ID | Improvement | Scene | From | Status |
|---|---|---|---|---|
| T1 | Metal roof as its own covering (standing seam) | roof-attic | R14 | [ ] |
| T2 | Draggable thermal lens (viewfinder over the house) | all | R11 | [ ] |
| T3 | HVAC + ducts section kit (`hvac-attic`): leaky flex vs sealed insulated runs, air handler, condenser | home | R6 | [ ] |
| T4 | Dryscaping section kit (`yard-ground`): lawn + irrigation → artificial turf + infill, water view | yard | R6 | [ ] |
| T5 | Pavers section kit: compacted base, sand bed, pavers | yard | R6 | [ ] |
| T6 | Exterior wall section kit (`exterior-wall`): stucco layers, cool paint | wall | R6 | [ ] |
| T7 | Crawl space section kit (`crawl-space`), raised foundations; needs its own end temperatures (foundation spec §12.2) | under floor | R6 | [ ] |
| T8 | Attic fan drawn (today a not-drawn scope) | roof-attic | brainstorm | [ ] |
| T9 | Form conversions drawn (flat → pitched re-roof, torch-down on a pitched home) | roof-attic | foundation spec §12.2 | [ ] |
| T10 | Live scope check in `/pre-ship` | all | foundation spec §12.2 | [ ] |
| T11 | WebGPU port (thermal paint and ribbons in TSL) | all | R20 | [ ] |
| T12 | Second-screen mirror over Ably | all | foundation spec §11 | [ ] |
| T13 | Sun & Energy on their lot (sun arc, roof segments, climate zone) | new scene | foundation spec §11 | [ ] |
| T14 | Saving bills and overrides to the meeting | all | foundation spec §11 | [ ] |
| T15 | Two-story homes | home | R20 | [ ] |
| T16 | Commissioned asset set replacing the CC0 packs (brand-ownable family and props) | home | R18 | [ ] |
| T17 | Engineering carry-overs from the foundation: thermal instanced normals, settled-ribbon writes, `useOwnedGeometry`, ghost-fade snap, `SceneShell` fallback reset | primitives | foundation spec §12.2 | [ ] |
| T18 | Draw the flat-roof patch repair ("Roof torch down (repair)") in the rain view | roof-attic | R30 | [ ] |
| — | Story beats and autoplay film | all | R17 | ✗ declined 2026-10-16 |

Owner calls still open from the foundation build (wording of "your", "low" insulation as R-11, savings wording, old figures in landing copy) are listed in the foundation spec §12.2.

## 6. Change log

| Date | Change |
|---|---|
| 2026-10-16 | Tracker created from the owner's Home scene brainstorm (R1–R22, T1–T17). R4 overrides foundation D18 for wood shake; R21 reverses foundation D19; R20 drops the WebGPU option (foundation D13). |
| 2026-10-16 | Design sections 2–5 approved: R23–R31 and T18 added. Home scene spec written. R32 (a deck under a new covering on spaced boards) added as a Claude ruling for the owner to confirm. |
| 2026-10-16 | Spec approved; R32 agreed. Home scene plan written (`docs/superpowers/plans/2026-10-16-home-scene.md`). R33 (comfort from the ceiling-to-setpoint gap) replaces the spec §6.4 cutoffs; spec amended to match. |
| 2026-10-17 | TS3 built on `feat/trade-scenes-foundation` (18 tasks, `5e0a53411..e662633b1`), unmerged; awaiting the owner's look pick and the items in §2a. R33 built as ruled: comfort from the ceiling-to-thermostat gap (strained at 1.5 °F or more, comfortable at 1.0 °F or less, working numbers). What the build changed against the spec: the readings are general (outer surface, cavity air, inner surface) and absent in rain; the kit registry is a three-free list plus a lazy component map, with framing from the home's anchors; GLBs load meshopt-only and never throw (a failed file draws its stand-in); the near roof slope and half the ceiling stay (§2a); the scene credits cool roof only when a cool covering is drawn; without 3D the readings are listed over the weather's still. The kit contract held: a throwaway `hvac-attic` kit at `attic` drew with no home-kit edit (a new kit also needs heading copy, or it borrows the roof's). Not built: pinch-out to go back (§6.7) and the era trim cues (§6.2). Owner ruling: a tile home with a tear-off draws cool white shingles and enables the Cool roof chip, because the tear-off installs a shingle roof. Owner ruling: the ROI calculator credits the 8% cool-roof cut on any roof, the scene only when a cool covering is drawn, so tile re-roofs disagree. Owner ruling, claim risk: every existing home leaks in Rain (covering inferred worn at every era, `infer-existing-conditions.ts:34`), so a recorded post-2014 home shows "What is above your ceiling" with a stain and a bucket. Owner: coastal winter Today reads comfortable for any home built after 1978, so the coastal winter story is invisible. Owner: typing a bill moves Today's meter from the heat share (about 0.55) to 1.0, as the spec mandates. Owner: a tier rule in `eslint.config.js` barring three from `features/trade-scenes/{lib,constants,types}`; a script check guards it today. Matrix findings: an empty "Preview the work" on a kit with no scopes, pins crowding, the peeled ridge vent floating, the home a flat purple box under the thermal camera. |
| 2026-10-17 | Owner reviewed the TS3 lab page: R34–R59 added (§3b) and TS3b (Home scene v2) added to §2. Changes: R11, since the thermal camera becomes one of four view modes (R40); R12 and R26, since the figures are an example tuned by hand, no longer read off the heat walk (R43); R8, since several sections can be jumped into, not just the roof (R52). R37 changes the new-duct R-value in `hvac-attic` data from R-8 to the owner's R-6. |
| 2026-10-20 | Owner agreed the TS3b order: six projects (TS3b.1–TS3b.6 in §2), each designed, specced and planned one at a time. TS3b.1 (layout and inputs) first. |
| 2026-10-20 | TS3b.1 brainstorm (with `/impeccable shape`): controls grouped by topic, not stages; left panel with Home / Upgrades / Savings tabs that collapses to a working rail; right dock for view, weather and (from TS3b.2) AC/heat; up close takes over the left panel as a screen of content blocks. R49 ruled (Normal = a mild day with gentle heat), R56 ruled (Savings tab, both bills always). R60–R63 added from the meeting walkthrough. Spec written. |
| 2026-10-20 | TS3b.1 built on `feat/trade-scenes-foundation` (`a0bcae179..` to the branch head), unmerged. What the build decided: the meter follows the electric bill once one is typed (the meter is electric), the heat the equipment fights until then, and stands still in rain. The black shape behind a zoomed-out home was the camera's far plane (120) clipping the 95-radius sky dome at the 36 max orbit distance; the far plane is now derived from the dome radius plus the orbit distance plus a margin (151). The cool roof's "seeded once" flag lives in the scene store (`coolRoofSettled`), because the tabs unmount and a ref would re-seed it. Panel widths: open 22rem (the four-option fields need it); up close 26rem only from a 64rem stage, so at 1024 with the app nav open the scene keeps 416 px instead of 352; rail 72 px; dock buttons 56 px; pop-outs paint the overlay rung solid. The fold has no motion (the canvas would redraw at every width). Open for the owner: at 1024 with the app nav and the panel both open, the dock covers the end of the "Inside the roof" pin (the scene needs about 31rem for them to clear); Thermal in Rain paints the home with no readings. The final review's fixes: Normal's heat ribbon now arrives at its flow share (the reflected share carries the flow share too) instead of full width collapsing at the roof, and the active tab now survives up close. Logged for TS3b.2 (R41, R43): the meter in Normal reads the electric bill the same as Summer once a bill is typed, so it runs flat out on a mild day while the AC shows idle. |
| 2026-10-21 | Owner note: R64–R67 added (§3b) and linked to TS3b.4. The build era pre-fills the upgrades' current state (pre-1950 = the worst of each) and never the home's characteristics; upgrades and characteristics are kept apart (refines R54); an optional "done in the last…" dates an upgrade; the UI is fleshed out before any build. R60, R61 and R63 also linked to TS3b.4 in §2. |
| 2026-10-21 | TS3b.2 brainstorm. Heat shows as moving comet arrows through the roof, walls and windows, in the Thermal view only and up close too; the roof ribbon goes. The build sends fewer, slower arrows, the cool roof and cool paint bounce some back, winter runs the other way, rain has none. Every figure comes from one hand-tuned table, no longer the heat walk (R43). Normal's meter reads a mild month (about 40% of the summer bill). R41 (AC or furnace switch) deferred to a later typical-day-per-season project. R68 added: temperature gauges on the walls and windows. Spec written. After the builder check the owner ruled: the arrows never stop while Thermal or up close is open, the one exception to R23 (accepting that the tablet keeps drawing); up close shows the arrows in every view; R44's reading settled, the winter roof shows about a 2 °F gap and the attic about 5 °F (coastal 44 → 39 °F). |
| 2026-10-21 | TS3b.2 built on `feat/trade-scenes-foundation` (`f99763676..3a9f6a40d`, eight commits), unmerged. Built, but the screenshot pass and by-eye tuning are still owed (the dev server was down for the whole build), so the pins, lanes and comet look are untuned by eye. What the build decided beyond the spec: no figure in the table changed, it hits every target as written; the three new pins sit at their starting points on the sunny left wall and its window; the whole home's roof arrows cross the back slope (on the near slope they landed on the roof pins) and the low-slope roof's lanes sit at z −1.9 to keep their spacing; a bounce draws only where a whole arrow's worth of heat turns back, so the default home shows none on a Normal day and its build never shows more arrows than Today, while Summer shows it (a low-slope home's cool membrane still bounces inland on a Normal day); the main lanes keep at least one arrow so heat visibly reaches the room; every lane keeps its arrows at least half an arrow's length apart; up close, the roof lane splits at the radiant barrier so the arrows thin at the covering and again at the barrier, and the barrier's bounce stays under the deck toward the eave; the flat roof's heat crosses its thin layers on a slant (x −1.65 to −1.35, then −0.9 in the joist bay); the arrows cap a frame's time and stop requesting frames when faded out; up close, the section's parts take their colours from the home's roof, attic and ceiling zones (the heat walk's per-part gradient is gone). Backing out of up close, the arrows and the section's colours now fade out with the section (final fix wave). |
| 2026-10-22 | TS3b.2 screenshot pass and tuning round. Owner rulings: the arrows come through every wall and window, the back ones too, and each reading pin sits on the surface it measures (the pins stacked in a column beside the wall and the dropped back-window lanes were reverted); the walls read only the exterior wall ("Exterior wall"), with no inside-wall reading. Pin crowding and the back-window arrows drawn over the roof move to TS3b.3's view modes (an X-ray view that ghosts the roof, pins tied to their surface by a line). |
| 2026-10-22 | Owner rulings on the heat: wherever a material stops heat, the arrows past it are smaller and duller as well as fewer and slower, so the step-down shows at each layer (each lane's flow sets count, speed, size and colour together; at almost no flow an arrow is 0.6 of full length, half as bright, 0.4 as saturated). Insulation leaves the attic as hot as it was on a mild or hot day (it only cools the winter attic, R44 unchanged). The ceiling reads much hotter: at least 86 °F under a 140 °F attic. Every ceiling figure's gap to the thermostat was scaled by 10/3.6, so inland summer today reads 86 °F and the full build 78 °F; the comfort gaps scaled the same (strained 4.2 °F, comfortable 2.8 °F), so every comfort result is unchanged. The window glass pin marks its spot with a dot on the upper glass and holds its label clear on a short line, so the window's arrows show. |
| 2026-10-22 | Owner ruling: the callout pin is the standard for readings. A dot marks the spot the reading is taken, and a line leads from it to a "_" shelf the label sits on, outside the home, so the house, the arrows and the pins all stay in sight. The roof, exterior wall and window readings use it first (whole home). Owner correction the same day: labels placed at world points stood far off the house (long lines, the roof's off screen, the wall's and window's under the house), so the label now sits a short fixed pixel offset from its dot. The roof is read at the left end of its ridge with its label just above it, and the wall's and window's labels go to the house's left. Attic, ceiling and the up-close readings keep plain pins for now; carrying the callout to them belongs to TS3b.3's view-mode pins. |
| 2026-10-22 | TS3b.3 brainstorm, owner rulings: R69 (Normal = the complete closed home; X-ray = that home with only the shell see-through; Partial open stays its own view; a richer SoCal home, lot and surroundings gets its own modeling plan later). New context R70 (a storm weather that stresses old roofs) and R71 (*home stress*, the owner's term, for the stress a home takes over time given its condition: leaks and mold, earthquake strain, cracking walls), grouped as proposed project TS3b.7 so the upgrades can show long-term home health and a better financial position. |
| 2026-10-23 | TS3b.3 brainstorm: R72, Thermal is a lens, not a view mode. The home view (Complete / Partly open) says how much of the house is drawn, and the X-ray and Thermal lenses go on top. The terms *home view*, *lens* and *home stress* are recorded in `CONTEXT.md`. |
| 2026-10-23 | Owner: drop the X-ray lens for now and keep it simple; Partly open is how the scene glances inside. R69, R72 and R73 amended; the lens term stays, with Thermal its only lens. The pin crowding and back-window arrows that X-ray was to solve (§6 2026-10-22) go back to TS3b.3's open questions. |
| 2026-10-23 | TS3b.3 builder check, owner rulings: keep the Complete home's thermal shell honest (insulation moves only the attic and ceiling numbers, the winter roof stays colder than the air, so the closed shell shows the sun and the glowing windows; no heat figure changes); R74 amended. Arrows hide behind surfaces on the Complete home only; Partly open keeps today's arrows, so the back windows' arrows drawn over the roof stay open. Claude's call in the spec: the Complete home gets its own roof lanes on the near slope, since today's strike the back slope out of sight. |
| 2026-10-25 | Owner: the TS3b.6 design (better models, aesthetics and realism) starts now, out of the one-at-a-time order of 2026-10-20, in parallel with TS3b.4a; its build waits for TS3b.4a or splits by file. Scope widens beyond R34 to a lifelike scene, so R9 (warm stylized; near-realistic not taken) is reopened as the brainstorm's first question, and R69's home, lot and surroundings may join it. Handoff written. |
| 2026-10-25 | Owner: the home's bursts of life last about 2 minutes, not 10 s (10 s stopped too soon and the scene felt broken). R23 amended; `SCENE_BURST` runs 120 s, swelling in over 0.5 s and winding down over the last 3 s. Built. |
| 2026-10-28 | iPad pass (grilled with the owner): the bar is landscape in the installed app with the app nav folded; portrait must work; the dock's design stays, its bugs get fixed. It runs alongside TS3b.4a, split by file; the card's touch targets and camera-rig work wait for TS3b.4a. The dock's growing height on Summer / Thermal taps was traced to Safari growing an out-of-flow `h-fit` grid on each relayout (it never reproduced in Chromium); the strip now takes its known height. Also fixed: keys button on touch, keys sheet close, Look drawer over the dock, build switch over the card on a 10.2" iPad with the nav open, the house under the dock in portrait, the push banner pushing the page off-screen. The html safe-area `min-height` rule stays (WebKit #191872); a simulated 24 px extra was a Chromium artifact. Sidebar entry "Trade scene" (dev, super-admin) added for the installed app. |
| 2026-10-30 | iPad pass closed by the owner. The card's touch targets (D6) needed no fix: hit-tested after TS3b.4a, every control on all four tabs and the build switch reaches 44 px through its invisible hit area (the 28–34 px figures were drawn sizes, not tap areas), and nothing in `home-camera-rig.tsx` was waiting on this pass. The dock growth fix stays unconfirmed in Safari until the owner has an iPad to hand. |
| 2026-10-30 | TS3b.4b brainstorm handed off to a fresh session: `docs/superpowers/handoff/2026-10-30-ts3b4b-up-close-screens-handoff.md`. It designs on the attic spec (which lands first and already puts the fan in today's slice) and builds after the attic and camera work. |
