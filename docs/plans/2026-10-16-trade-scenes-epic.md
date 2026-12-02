# Trade scenes (3D): Epic Tracker

Tracker for issue #302, the 3D trade scenes epic (ADR-0007). The issue body is the contract; this file is the epic's north star: what binds its plans, and what has happened.

> **Status**
> - Stage: building · release 3 merged to `main` (PR #291, merge commit `632a7e97b`, 2026-12-01); the next checkpoint is draft PR #417; page `/dashboard/trade-scene`
> - Built on: `feat/302-trade-scenes` (the epic branch; this tracker lives on `main`) · Verified at: `feat/302-trade-scenes@b5ee9d8d8` (2026-11-25) · issue #302, its plans are its sub-issues
> - Done: releases 1 and 2 on prod; release 3 merged (#303 closed, PR #291, 2026-12-01); heating & cooling merged into the epic branch (#304, PR #368) and waiting in checkpoint PR #417; tracker reshaped to the standard (#375, 2026-12-01)
> - Next: the owner's prod redeploy with the build cache off (release 3) · the owner's look at heating & cooling on checkpoint PR #417's preview · `/to-tickets` on heating & cooling equipment realism, phase 1 (#370) · shaping the lot on the prod page (#380) and the home on file (#366)
> - Open: claims to check before release (R61, R336)
> - Blocked: the garage joins the house (#367) on the layout swap (R211) · realistic windows (#346) on R132's path

## Context

In the living room, the homeowner sees their own home, feels the heat (or the leak), watches the Tri Pros build fix it, and sees what it saves. The scene is an actual home with people living in it, so the homeowner relates to it; it is interactive and feels alive while it still makes the point: energy improvements, utility conservation, lower bills.

- **Contract:** issue #302 holds the goal, Done when and out of scope. Its plans are its sub-issues, ordered by blocked-by links.
- **Design:** the foundation spec `docs/superpowers/specs/2026-10-15-3d-presentation-scenes-and-assembly-cutaway-design.md` and the home scene spec `docs/superpowers/specs/2026-10-16-home-scene-design.md`; each plan's issue links its own spec and tracker.
- **Retired register:** the requirements, tally rows and log entries retired in the 2026-12-01 reshape (#375) are in the full register at `9fe2d1e32`: `git show 9fe2d1e32:docs/plans/2026-10-16-trade-scenes-epic.md`. IDs are never reused; new requirements start at R337.
- **Ideas not yet plans:** `Feature Request` issues that ref #302, one per theme: #383 (the home over time), #384 (Product proof), #385 (realism, next round), #387 (meeting extras), #390 (the house, still to draw), #392 (light and the thermal lens), #401 (the yard and new trades).

## Requirements

### Scope

| ID | Requirement | Status | Decided |
|---|---|---|---|
| R6 | Stay generalized: the same scene system must later carry roof + insulation + HVAC/ducts, dryscaping (artificial turf), pavers and their layers, and other combinations. | agreed | owner, 2026-10-16 |
| R14 | Metal roofs are not modeled now; they still draw as the nearest covering and never say "your". | agreed | owner, 2026-10-16 |
| R118 | The trade scene is the meeting's product-benefits presentation, beside the company presentation the meeting flow already has: it is where the rep sells each upgrade, wins Tri Pros more of the build, and leaves the homeowner with a picture that sticks. | agreed | owner, 2026-10-30 |

### Rules

| ID | Requirement | Status | Decided |
|---|---|---|---|
| R25 | "Cool roof" becomes an add-on on Roof & gutters (the way Ducts is on HVAC), for shingles and flat roofs: on, it installs cool shingles or the reflective cap sheet; off, the standard covering still fixes leaks and rot but earns no cool-roof energy cut. The same rule applies in the ROI calculator and the scene, so their figures agree. | agreed | owner, 2026-10-16 |
| R43 | The figures are an example, not science. Don't chase scientific resolution (too many variables to ever be accurate). Use the current numbers as the baseline and adjust them by hand. | agreed | owner, 2026-10-17 |
| R61 | Claims to check against the Cool Life product terms before release. | open | owner, 2026-10-20 |
| R101 | Count what's installed: one bill-cut rule for the scene and the proposal; a system alone 25/20, ducts alone +5/+5, radiant barrier alone its add-on, a redeck alone nothing. | agreed | owner, 2026-10-25 |
| R117 | A colour never shows savings it can't deliver, for paint and roofing alike (owner, 2026-10-30). | agreed | owner, 2026-10-30 · amended 2026-11-06 |
| R215 | Every benefit statement is a claim: Claude drafts, the owner approves each one. | agreed | owner, 2026-11-02 (Benefits exploration, scope question 1) |
| R313 | A bill is never shown going up. Where the honest change is a rise (cooling a home never had; a heat pump's heating moving to electric), the scene shows no saving, not a negative one. | agreed | owner, 2026-11-11 |
| R336 | The FTC R-value savings wording (16 CFR 460.19) is quoted from memory and needs checking and sign-off, with an R-value fact sheet. | open | owner item, 2026-10-17 |

### Constraints

| ID | Requirement | Status | Decided |
|---|---|---|---|
| R20 | WebGPU option dropped (thermal paint cannot draw under it). | agreed | owner, 2026-10-16 |
| R23 | Bursts of life, then rest. After any change (toggle, tap, zoom) the home comes alive for about 2 minutes (residents react, AC strains, meter spins, rain falls), then eases to a calm still frame; any touch wakes it. Keeps the iPad cool through a 1–2 h meeting and keeps the foundation's "no frames while idle" rule. | agreed | owner, 2026-10-16; 2 minutes 2026-10-25 |
| R241 | Budget: $1 per address for now, every source added together; raised when a reason shows. | agreed | owner, 2026-11-05 |
| R332 | The bar is landscape in the installed app with the app nav folded; portrait must work. | agreed | owner, 2026-10-28 |
| R333 | The scene stays within its iPad budget on the default view: at most 177 draw calls, 91.1k triangles and 8 MB of textures; a plan that adds geometry measures against it. | agreed | Claude, from TS3b.6-A; owner agreed 2026-12-01 |

### Decisions

| ID | Requirement | Status | Decided |
|---|---|---|---|
| R15 | Residents are cast from the profile: household type (single man, single woman, couple, family, relatives) and age group; stylized and faceless so it never reads as a portrait. | agreed | owner, 2026-10-16 |
| R17 | Free controls only. No scripted story beats, no autoplay; the agent drives in any order (orbit, tap-to-zoom, condition, thermal camera, Today / Tri Pros build, scope chips, profile). | agreed | owner, 2026-10-16 |
| R19 | Architecture: one canvas, a home kit + section kits. The home kit draws the house from the profile; each assembly has a section kit placed at an anchor on the home (`roof-attic` → roof; later `hvac-attic` → attic, `exterior-wall` → wall, `yard-ground` → yard, `crawl-space` → under the floor). Zoom = camera glide + crossfade. Both kits read the same resolved assembly and heat walk, so colours, readings, ribbons and savings never disagree. | agreed | owner, 2026-10-16 |
| R31 | The household lives outside the construction model: residents come from the customer's household type and age group as scene inputs. The property profile gains only what the house draws: windows and HVAC components. | agreed | owner, 2026-10-16 (design §4) |
| R120 | Up close draws the home's own state, never a copy. Every system view reads the same picks the home does: material, condition and age, every upgrade and its options (the Owens Corning colour, the duct R-value, the insulation pick, and the rest), so going up close shows exactly the configuration the rep set. | agreed | owner, 2026-10-30 |
| R128 | One upgrade registry: each upgrade's manufacturer documents, links, warranty, benefits and product constants in one central place, keyed on the classifiers the codebase already has, so a new upgrade or a new trade (landscaping, say) is added by filling in one entry. Ruled 2026-10-30: construction data is one truth, so it lives with the construction data (`src/shared/modules/construction/`) and absorbs the scene's product data rather than copying it. One entry per upgrade holds the job's own benefits. | agreed | owner, 2026-10-30 |
| R132 | The house stays built in code, for now; models dress it and its lot (plants, neighbours' houses, car, garage door, people, furniture, equipment). The bar is a good middle ground toward the reference render. Licences that ask for credit are fine: CC-BY and the like are allowed beside CC0, each credited in `public/scenes/LICENSES.md`. | agreed | owner, 2026-10-30 (TS3b.6 brainstorm) |
| R206 | The lot and the home are a layout, drawn on tiles. The rep draws lines and rectangles with a finger, snapped to a 2 ft tile grid (1 ft later if needed; `LAYOUT_TILE`, never a literal); tiles group into regions affected together; a region shows a perimeter and an area that are never used for pricing or scope; no preset named regions. | agreed | owner, 2026-11-02 (layout brainstorm) |
| R207 | Rooms stay plausible stand-ins; the outline, stories and garage must be right. No data source has floor plans. | agreed | owner, 2026-11-02 (layout brainstorm) |
| R212 | Ground materials come from the Notion catalog (the Dryscaping & Hardscaping trade's scopes and materials) for the proposed set; today's set is what SoCal yards are (sod, dirt, concrete, asphalt, pavers, gravel, mulch, artificial turf, pool). Pool is a today-only ground material (recessed, with coping), never proposed except as keep (Claude's call, owner delegated). | agreed | owner, 2026-11-02 |
| R216 | Seven kinds of benefit, the matrix's columns (R157): Savings (bills cut and upkeep ended, as figures), Easier on HVAC (passive heating and cooling: the HVAC runs less and lasts longer), Protection (problems gone and the structure protected, one kind), Lasts longer (longer material life, statements only), Warranty, Looks & use, Planet (coming soon until its figures exist). Settles R127's kinds; "Comfort" was not used, the glossary already holds it. | agreed | owner, 2026-11-02 (Benefits exploration) |
| R245 | The lookup provider is swappable; the stored fields are ours and never change. "We may switch multiple data-enrichment providers over time … our fields that we store should never change, just the provider and what is available may change." RentCast is the first provider (the one paid source whose terms clearly allow storing the data and showing it to a homeowner, about $0.13–0.20 a lookup; `docs/plans/2026-11-05-property-data-sources-research.md` §C.2). | agreed | owner, 2026-11-05 |
| R264 | What sits on the customer and what sits in a build. On the customer, never changing: year built, number of stories, foundation type, roof type, roof form, lot size, garage, pool, the electric utility, the climate zone, coastal or inland, the map point. In the build, the rep's inputs: the wear of each material and the paint wear; insulation, windows, heating and cooling as they are today; gutters, exterior paint, ducts, crawl space insulation, AC size; the layout of the lot; what Tri Pros would build (scopes, efficiency upgrades, install styles, shingle color); typed repair figures. The insulation, windows and HVAC values on the customer profile only seed the original. The rep's layout is part of the build (refines R210: no longer one layout per customer); a layout drafted from the address is never put in by itself. Household and age group stay on the profile; bills are a separate question; the scene does not draw stories yet. | agreed | owner, 2026-11-05 (TS4 brainstorm, "agreed so far … go with rec") |
| R265 | The storage shape: three tables. (1) The home's never-changing facts: one row per customer, typed columns (the rule's case: a fixed, dense set of single choices), its own table because the lookup job writes it when the address lands while a rep writes the profile in discovery; the eight property fields on `customer_profiles` move into it; the exact year built is kept when a lookup gives one and the range is worked out from it. (2) Lookup runs: many rows per customer, never edited; columns for the customer, free or paid, the provider, the cost and the date, JSONB for the provider's raw answer and our own fixed fields (precedent `customer_lead_attribution.capture_json`). (3) Builds: many rows per customer; columns for the customer, the meeting, the rep, what it was started from; JSONB for the home as it stands and for what Tri Pros would build, each saved whole, versioned and validated on write from the scene's own types; the layout joins as a third field when the layout work merges. Not stored: which facts a lookup set (worked out against the latest lookup) and the override warning's list (every non-empty value the fetch would change). The scene's controls for the never-changing facts save to the customer. Closes R246. | agreed | owner, 2026-11-05 (TS4 brainstorm, "agreed on everything") |
| R270 | Bills, one truth. Today's bill amounts are one record per customer, the `customer_utility_bills` record the energy-impact plan defines (EI-D19); the scene and the proposals read and write that one record. The rep's typed cut overrides are saved in the Build. The electric utility lives in Property facts only (R264); the energy-impact plan drops its copy (plan unbuilt; the change is still to be made in that plan). Consequence accepted: a bill corrected in a later meeting changes the savings figures of earlier Builds when reopened, as Property facts do. Closes T14's "saved with the meeting" for bills. | agreed | owner, 2026-11-06 (TS4 brainstorm: "I agree with your rec") |
| R271 | A Build belongs to its meeting and is stable for it. Editable inside its own meeting; view-only from another meeting, with the prompt "To edit, start a new build for this meeting", which duplicates the row for the changes. Each Build links to its meeting, not to its customer (owner: "the customer is already 'one customer per meeting'"); the customer is read through the meeting. Also agreed: several Builds in one meeting; numbered automatically with an optional short name; the scene opens on the latest; the homeowner sees Builds on the rep's screen only, no homeowner link. Refines R261 (a customer's Builds are those of their meetings) and R265 (the builds table hangs off the meeting). | agreed | owner, 2026-11-06 (TS4 brainstorm) |
| R286 | The materials come to life. Realism in the scene is mostly the texture of what we sell: shingles, stucco, sod, turf, gravel, mulch, concrete, asphalt, pavers, fiberglass. Supersedes R9 (warm stylized) for surfaces; the residents stay simple. | agreed | owner, 2026-11-10 |

### How the work runs

| ID | Requirement | Status | Decided |
|---|---|---|---|
| R21 | Keep the original roof cutaway (`/dashboard/labs/roof-cutaway`) frozen as a stable reference. | agreed | owner, 2026-10-16 |
| R211 | The layout object comes before 6-B: the working scene is untouched until the layout kit reaches parity, then one change swaps it in and 6-B is re-planned as an attached garage mass. | agreed | owner, 2026-11-02 |
| R242 | TS4 is two designs, in this order. (1) The home on file: what is kept about a customer's home (the rep's entries and what the address told us, which one wins, when the lookup runs, the $1 cap); the scene opens for a customer and saves; ships with ladder rungs 0–2 (the map point, the utility, coastal or inland, the climate numbers); covers R153, R210, R237–R241. (2) The scene in the meeting: where it sits, the Build side against the selected proposal, holding up in a living room, who can open it; designed with the multi-proposal meeting flow epic. Rungs 3–5 follow as their own plans and write into the first design's record. Saving the rep's own facts belongs to the first design, not the meeting one. | agreed | owner, 2026-11-05 (TS4 brainstorm, call 1) |
| R334 | Never sweep the scene in a software-rendered browser; screenshots and visual checks run in a GPU-backed browser. | agreed | Claude, from the release ships; owner agreed 2026-12-01 |
| R335 | Each plan builds to match its approved studies page as closely as possible, with no defensive code. | agreed | Claude, from the Controls plan rules (owner, 2026-11-01); owner agreed 2026-12-01 |

## Log

- **2026-10-16** Home scene spec approved; the tracker started (R1–R33)
- **2026-10-17** Home scene (TS3) built; the owner's review opens Home scene v2 (TS3b)
- **2026-10-20** Home scene v2 split into six projects, designed one at a time
- **2026-10-30** iPad pass closed: the bar is landscape in the installed app (R332)
- **2026-10-30** The reference render set as the realism target; the house stays built in code (R132)
- **2026-11-01** TS3b.6 spec approved (the lot, the light, the garage)
- **2026-11-02** Controls built and accepted by the owner
- **2026-11-02** Layout spec approved: the lot and home as data
- **2026-11-03** TS3b.4a, the Attic, paint wear, the blueprint load and TS3b.6-A done (owner)
- **2026-11-04** Release 1 on prod (PR #287)
- **2026-11-06** Up close on a system (TS3b.4b) built, round 2 included
- **2026-11-06** TS4 design 1, the home on file, approved (R280)
- **2026-11-08** Release 2 on prod (PR #288)
- **2026-11-15** Release 3 cut: the layout lab merged
- **2026-11-15** Heating & cooling built
- **2026-11-16** The lot stays off the prod page in release 3 (owner)
- **2026-11-25** Moved onto GitHub issues: #302 is the epic, its plans are sub-issues; epic branch `feat/302-trade-scenes` cut from release 3
- **2026-11-25** Heating & cooling merged into the epic branch (PR #368); HVAC equipment realism sliced into #370 and #371
- **2026-12-01** Reshaped to the epic tracker standard (#375); R7 and R22 retired with the old register
