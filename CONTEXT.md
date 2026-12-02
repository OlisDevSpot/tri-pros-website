# Tri Pros — Context

Domain glossary. Terms here are the canonical names used in code, schema, and docs.
When a term in code drifts from the definition below, fix one of them (and ping the user).

## Lifecycle

A **customer** moves through two distinct phases. Different systems own each phase.

### Phase 1 — Lead-to-meeting (conversion)

From "we got a phone number from a marketing campaign" to "this person has a meeting booked." Owned by a **lead-conversion provider** (currently JustCall; pluggable). Our app does NOT place these calls or send these texts — the provider does. Our app's role is:

- Push: enroll / unenroll a customer in a campaign, configure which `lead_source` routes to which provider campaign.
- Pull: parse the provider's webhooks for 2-way sync (status changes, DNC events, graduation when a meeting is booked).
- **Not** mirrored in our DB: per-contact call recordings, SMS thread history, AI agent transcripts. Those live in the provider's system. Our DB carries the configuration + the lifecycle status only.

### Phase 2 — Agent comms (post-conversion)

From "meeting booked" forward — proposal sent, project scheduled, ongoing customer relationship. Owned by **voip-in-house** (Twilio-backed). Every agent and every office worker gets a clean company-branded DID. All calls, SMS, and voicemails between Tri Pros staff and a known customer go through it. Provides the in-app communication surface: dialer, SMS thread, voicemail inbox.

The boundary is sharp. voip-in-house does **not** handle lead-conversion outreach. The lead-conversion provider does **not** handle post-conversion comms.

## VoIP terms

- **voip-in-house** — Twilio-backed in-app communication layer for Phase 2. Owns `voip_*` tables. Clean DIDs assigned 1:1 to humans.
- **voip-campaigns** — Integration surface to whichever lead-conversion provider is wired in (currently JustCall). Owns the config + webhook parsing, NOT the call/SMS data.
- **DID** — A phone number provisioned on Twilio. A DID is assigned to a user (sticky to that person), or is the one **main line** (`voip_dids.is_main_line`).
- **Lead-conversion provider** — The external system that handles Phase 1. Today: JustCall. Pluggable.
- **Conversation** — One of our lines talking to one outside number (`voip_conversations`, unique per DID and number). It owns its texts and is archived as one. A customer has a conversation per line: the main line's before the visit, the owner rep's line after it (**Meeting reps**; the code says `specialist`). Who sees a conversation follows its line. _Avoid_: thread.

## Visit messages

- **Main line** — The one company DID that sends visit messages and receives their replies. Never "company line".
- **Visit message** — A text Tri Pros sends about a meeting, or chose not to send (`meeting_messages`, one row per recipient). The kinds: **visit summary** (sent by a person), **day-before reminder** and **rep confirmation** (automatic), **confirmation reply** (the thank-you after a YES). A homeowner's reply is a text in the conversation, not a visit message; Google's calendar emails are not visit messages either.
- **Meeting conversation** — A meeting using a conversation (`meeting_conversations`): the main line's with each recipient from the moment the dispatcher creates the meeting, and later the owner rep's line. A customer's meetings share a conversation; a reschedule carries them to the new meeting. Each visit message is recorded against one meeting conversation. _Avoid_: visit link (that is the home-visit page's URL).
- **Visit message sequence** — the meeting's **Sequence** (Automation terms): visit summary → day-before reminder → rep confirmation. The confirmation reply is a reaction, recorded beside the steps but not one of them.
- **Visit message plan** — Each sequence step's state for one meeting, computed from its visit messages, the rules, pauses and the current time (`planVisitMessages`). The scheduled runs send exactly the steps it marks due.
- **Visit message template** — The wording of one visit text, with `{{tokens}}`. **Default** is the wording in code; **edited** is a super-admin's saved wording.
- **Skip** — A person stops one automatic text for one meeting time. **Unskip** undoes it before the text's time.
- **Paused** — A super-admin stopped one automatic kind for every meeting until it is resumed.
- **Confirmation track** — The three confirmations of one visit: the office's (a visit message went out), the homeowner's, and the rep's (a rep confirmation went out for this time). Never "stage", which is a pipeline word.
- **Homeowner confirmed** — The homeowner said they will be there for this time, by replying YES or on their home visit page (`meetings.homeownerConfirmedAt`, `homeownerConfirmedVia`). Shown to the office; never moves the pipeline. The office still sets **Confirmed**.
- **Reschedule chain** — A meeting and the meetings it replaced, linked by `meetings.rescheduledFromId` (`getRescheduleChain`). Visit messages are read across it.

## Automation terms

What the app does at a time it chose, not when a person acts. Owner ruling 2026-10-08: the Phase 1 campaign cadence (the lead-conversion provider's texts) and background jobs with no customer-facing effect (calendar sync, QuickBooks sync, media optimisation) are not automations, whatever mechanism runs them.

- **Automation** — a send or action the app performs on a schedule or at a chosen time: a **sequence** or a **broadcast**. _Avoid_: job, cron, workflow, zap (mechanisms, not the thing).
- **Sequence** — the ordered automatic steps one record can get, re-planned as the record changes. Visit messages is one sequence (`VISIT_MESSAGE_SEQUENCE`); post-signing and pre-signing follow-up would be others. _Avoid_: drip, cadence (the Phase 1 word, `sms_cadence`), workflow, flow.
- **Step** — one automatic send in a sequence, with a planned time and a state (`VisitMessageStep`). _Avoid_: task, touch.
- **Plan** — one record's steps and their states at a moment, computed by a pure function from the record, its message rows, the settings and the clock (`planVisitMessages`). Every screen and every run read the same plan. _Avoid_: schedule (that is the settings), timeline.
- **Run** — one scheduled execution that acts on every step the plan marks due (`runAutomaticKind`). _Avoid_: tick, job, cron.
- **Broadcast** — one message to a chosen audience at a chosen time, sent once and never re-planned. The audience can be five hand-picked customers; the word means "once, to a set", not "to everyone". _Avoid_: blast, bulk message, campaign, scheduled send.

## DNC (Do-Not-Call)

A **shared canonical registry** of phone numbers that must NOT be contacted. TCPA-load-bearing. Lives outside both voip-in-house and voip-campaigns. Both systems INSERT into it, both systems gate against it on outbound. No `source` field on the row — the registry is reason-tagged (`customer_request | ftc | admin | ...`), not origin-tagged.

## Funnel terms

- **Funnel** — a marketing landing-page + multi-step lead-capture flow for one remodeling vertical (kitchens, bathrooms, complete-interior, …). Identified by a `FunnelSlug` that doubles as subdomain label, route segment, and registry key. Authored as a `FunnelSpec` (hero + landing marketing blocks + ordered steps).
- **Trade** — the construction vertical a funnel sells (the Notion "All Construction Trades" entity). **1:1 with a funnel** (a funnel's slug is its trade key); A/B variation happens *within* a funnel via `spec.variants`, not by mapping two funnels to one trade. The component-free **trade-facts** module is the single source of a trade's facts: display name, Notion trade UUID, and SEO/OG meta. (⚠️ The hardcoded display names have drifted from Notion — `"Kitchen Renovation"` here vs `"Kitchen Remodel"` there; P2 of the construction epic resolves names from the catalog.) (`pixel.contentCategory` is measurement config and stays on the `FunnelSpec`, not a trade fact.)
- **Step / Dimension** — one screen of a funnel flow. A `card-select` step is a **dimension** (layout, age, scope, timeline, …); its **options** are the tappable answers. A step's answer can **enrich** the lead (a self-describing label/value captured into `leadMetaJSON`).
- **Marketing block** — a composable trust section on the funnel landing (reviews, portfolio, guarantee, process, faq, …), rendered via the `MarketingRegistry`.

## Analytics terms

Each business rule behind an analytics number is one named export; change the rule there, then run `pnpm tsx scripts/verify-analytics-rules.ts`. "Meeting" stays the row; "appointment" stays avoided.

| Term | Rule | Defined in |
|---|---|---|
| **Lead** | One person, for life. Dated by, and credited to the source of, the person's earliest record | `pickLeadAnchor` · `src/features/analytics/lib/analytics-rules.ts` |
| **Same person** | Same normalized phone OR email, matches chained | `groupDuplicatePeople` · `src/shared/entities/customers/lib/group-duplicate-people.ts` |
| **Total leads / valid leads** | All leads / leads minus junk. Test leads are in neither | `aggregateLeadRecords` · `src/features/analytics/lib/aggregate-lead-records.ts` |
| **Junk lead / test lead** | Lead quality flags (not built yet) | `LeadRecord.quality` |
| **Sit** | The rep physically met the homeowner | `MEETING_OUTCOME_SIT`, `isSit` · `src/shared/constants/enums/meetings.ts` |
| **Project meeting** | The stored `Project` meeting type: serves an existing project (visits, upsells). Every other meeting works a lead toward its sale | `isProjectMeeting` · `src/shared/constants/enums/meetings.ts` |
| **Booked lead** | A lead with at least one non-project meeting, counted once; dated at the first sit, else the first non-project meeting | `pickBookedLead` · `src/features/analytics/lib/analytics-rules.ts` |
| **Meeting order** | `first` = first sat non-project meeting · `repeat` = after it · `not_sat` = before it, or never sat · `project` = a project meeting | `deriveMeetingOrder` · `src/features/analytics/lib/analytics-rules.ts` |
| **Unresolved meeting** | A past meeting with no outcome recorded (`not_set`) — unknown, never a sit, surfaced for fixing | `isUnresolvedMeeting` · `src/features/analytics/lib/analytics-rules.ts` |
| **New sale / total closes / revenue** | An approved proposal, dated at `approvedAt` (no fallback); initial sale = new, additional work = upsell | `classifySale`, `SALE_STATUS` · `src/shared/modules/proposals/core/lib/sale.ts` |
| **Rates** | Booking, sit and close rate over the same period; a total is Σ÷Σ | `ANALYTICS_RATES` · `src/features/analytics/lib/analytics-rules.ts` |
| **Not applicable** | Filtering or grouping by closer, outcome or meeting order makes leads not applicable; by outcome or meeting order, sales too — shown as such, never as an unfiltered number | `inapplicableStages` · `src/features/analytics/lib/analytics-rules.ts` |
| **Unknown city / zip** | Website-intake placeholders count as unknown | `UNKNOWN_PLACE_VALUES` · `src/features/analytics/lib/analytics-rules.ts` |
| **Bankable** | A project's money is net, at risk (on hold) or cancelled | `projectBankability` · `src/shared/modules/projects/core/lib/bankability.ts` |
| **Setter** | The appointment setter: the user, often a dispatcher, who booked the meeting. One per meeting; a super-admin can change it. The one term in code, schema, docs and UI; never "closed by", "closer" or "created by" | `meetings.setBy` · picked on the add-meeting form, else the meeting's creator; a meeting the system books gets the office account; never empty for new rows (nullable only for rows that predate it); kept by a duplicate and a reschedule; only super-admins change it |
| **Closer** | The **meeting reps** of a meeting with an approved proposal: they sold, or closed, it (owner ruling 2026-10-16); never the setter; per-closer totals overlap by design; a sale with no closer groups under an unassigned row. ⚠️ The code still counts every participant of every meeting, helpers included, until the proposal page rework's follow-up F9 | `MeetingFact.closerIds` · `src/shared/entities/meetings/dal/server/analytics-facts.ts` |
| **Business month** | Calendar month in Pacific time, never UTC | `businessMonthKey`, `businessMonthWindow` · `src/shared/lib/business-time.ts` |
| **Spend** | Dollars a lead source cost in one business month, typed in on the Analytics Spend tab; a blank month is "not entered", never $0 | `leadSourceMonthlySpendTable` · `src/shared/db/schema/lead-source-monthly-spend.ts` |
| **Spend mode** | `manual` (spend is typed in) or `none` (a free source, never "missing") | `leadSourceSpendModes` · `src/shared/constants/enums/lead-sources.ts` |
| **Spend missing** | A manual source brought a lead in a month with no spend entered, so every cost over that month is unknown | `findMissingSpend` · `src/features/analytics/lib/analytics-rules.ts` |
| **Cost per stage** | Spend ÷ leads, booked leads, sits or new sales; revenue ÷ spend is "revenue per $1". Shown for the total, per source or per month, when nothing but source narrows the view; n/a when the source filter includes leads with no source, and on the no-source row. The unfiltered total divides by every lead, no-source leads included | `ANALYTICS_COSTS`, `notApplicableReasons` · `src/features/analytics/lib/analytics-rules.ts` |
| **Merged duplicates** | Extra customer records folded into one person's lead | `mergedRecordCount` · `src/features/analytics/lib/analytics-rules.ts` |
| **Funnel** | The marketing funnels only (see Funnel terms) — the analytics chain is the lead chain | — |

## Presentation terms

Meeting-flow step 1 (Who We Are) is a presentation, and Program will be too. Portfolio (step 3) shares the presentation layout and ground but shows one project at a time through its story phases, not slides. The engine is a shared primitive; each feature authors its own slides.

- **Presentation** — a full-height scroll surface that shows one slide per screen, built from an ordered list of slides. _Avoid_: deck, snap presentation.
- **Slide** — one screen of a presentation: a heading, an optional background photo, and feature-specific content. Typed `PresentationSlide`. _Avoid_: beat (the story word in `docs/sales/`, never in code), section.
- **Frame** — where a slide's heading sits. `column`: in a heading column beside the slide (the default). `full`: centred over the whole slide. _Avoid_: layout (that word belongs to the meeting *step*), split.
- **Run** — consecutive `column` slides that share one heading column. Derived from the slides' frames, never declared. _Avoid_: group, section, chapter.
- **Heading column** — the sticky column that names a run's active slide and fades between headings. _Avoid_: pinned column, sidebar.
- **Content** — what a feature puts on a slide, shown beside the heading column (`column`) or under the centred heading (`full`). _Avoid_: body, stage, canvas.
- **Subheading** — the second line under a title, on a slide heading or a splash caption. On a slide it may end in an accent-coloured tail. _Avoid_: line, subtitle.
- **Splash screen** — the branded full-window mark shown at an entrance. It dismisses either **timed** (fades on its own) or **on press** (held until the viewer presses). Whether to show it at all (once per session, once per meeting) is the caller's policy, never the primitive's. _Avoid_: splash overlay.

## Trade scene terms

3D scenes that model the house's construction for a meeting (spec `docs/superpowers/specs/2026-10-15-3d-presentation-scenes-and-assembly-cutaway-design.md`). Scene primitives live in `src/shared/components/scene/`, the construction model in `src/shared/modules/construction/core/`, trade scenes in `src/features/trade-scenes/`.

- **Scene** — a 3D presentation surface driven by scene inputs. _Avoid_: canvas (slide content), stage, visualization.
- **Scene inputs** — the typed values controls change and the scene reads; one store per open scene, discarded on close.
- **Scene targets** — what `resolveScene(inputs)` returns; 3D objects and panel figures ease toward them.
- **Trade scene** — one inputs schema + one `resolveScene` + one scene kit + its panel, modeling an assembly for the trades that build it. The assembly cutaway is the first. _Avoid_: experience (the public `/experience` page), visualization.
- **Cutaway overlay** — the fixed full-screen surface a trade scene opens in during a meeting (`?assembly=`). _Avoid_: modal, dialog, layer (Modal layers).
- **Assembly** — a section of the house's construction that one or more trades build (`roof-attic`, `crawl-space`, `exterior-wall`, `windows`, `yard-ground`, `hvac-attic`). _Avoid_: system (a group of parts the rep shows together, see System), section.
- **Part** — a layer or component of an assembly (deck, brown coat, duct run, condenser). On screen it is a "layer"; in code always a part. _Avoid_: layer (in code), piece, component.
- **Part material** — what a part is made of (`deck: spaced-boards | plywood`); the in-code twin of the catalog **Material** (`docs/ubiquitous-language.md`) until Materials are read at runtime.
- **Part condition** — `retained | worn | absent | installed`, shown as Kept / Original / Missing / New. An installed part where the home had none reads **Added** instead of New, on every system (`ResolvedPart.added`; owner, 2026-11-13). _Avoid_: status, state.
- **Wood replacement** — the rotted or water-damaged sections of an old deck that Tri Pros replaces, up to the allowable limit (the roof SOW's "up to 15% wood replacement at no additional charges"), whenever a scope takes the old roof off to the deck (tear-off, torch down, tile reset). In code: `ScopeInstall.replacesWood`, `ResolvedPart.woodReplaced`, a material's `woodReplacementCopy`. It is not a Part condition: the deck stays `worn`, and no heat, water or savings figure moves. Customer copy may say "repair" (owner, 2026-11-05). _Avoid_: repair, repairs in code (Upkeep's yearly repairs own them), redeck (all new wood).
- **Home material** — a material the home has today that the rep can rate and the Tri Pros build can replace (roof & gutters, attic insulation, windows, exterior paint, heating & cooling, ducts, crawl space insulation); one entry each in `HOME_MATERIALS`. _Avoid_: system (see System), part (one layer of an assembly).
- **System** — the owner's word for a group of the home's parts the rep shows and upgrades together: the roof system, the attic system, the window system, the walls, heating & cooling (the HVAC system) and the foundation system (owner, 2026-10-25). The Upgrades tab groups its rows by system (`HOME_SYSTEMS`), and TS3b.4b gives systems their up-close screens. A system can span assemblies, and an assembly can feed more than one system. The foundation system holds crawl space insulation on a raised home (trade `foundation-and-crawl-space`). _Avoid_: group, section, assembly (the construction model's unit).
- **System part** — everything a system view shows of one system: a whole part (the deck), a piece of one (a window's Low-E coating, a duct's silver mylar jacket) or a shared system part. A **shared system part** belongs to several systems and is lit in each only for the story it tells there: the ceiling (joists and drywall, one grouped component) in the roof system when a leak reaches it, in the attic system wherever the attic can be sealed, leaking or sealed, mold later (owner, 2026-10-30). A piece of a part never changes a heat, water or savings figure; the part it belongs to carries those. _Avoid_: layer (for a piece of a part), ply, sub-part.
- **Wear** — how worn a home material is: `new | good | fair | worn | failing`. On screen it is "Condition"; in code always wear. Wear `new` makes its parts `retained`, any other wear `worn`. It never changes a heat figure. _Avoid_: condition (in code; Part condition owns it), age, home stress.
- **Paint wear** — the four kinds of wear exterior paint shows besides its fade: `cracks | stains | peeling | fascia-rot`; on screen Cracks, Stains, Peeling, Fascia rot. Each takes a starting level from the paint's wear, and the rep can set each on its own; a wear change never resets what the rep set. _Avoid_: damage, defects, condition (Part condition owns it), wear alone (Wear is the five-step Condition).
- **Covering wear** — the kinds of wear an old roof covering shows besides its colour, written like Paint wear: tile `cracked | misaligned | broken`, shingle `missing | curling`, wood shake `split | curling`; a flat or metal roof has none (roof dirt was dropped, owner 2026-11-13). Each takes a starting level from the roof's wear, the rep can set each on its own, a wear change keeps what the rep set, and back to the era guess clears it. A new covering shows none; drawing only, it never changes a heat, water or savings figure. _Avoid_: damage, defects, condition.
- **Paint wear level** — how much of one paint wear kind, covering wear kind or fascia rot a home shows: `none | light | moderate | heavy`. _Avoid_: amount in code (`WEAR_AMOUNT` is Wear's numeric amount; a level's number is a share of the Worn look), severity.
- **Tile reset** — the home's own tiles lifted, sorted and laid back over new waterproofing: the same tiles in the same places, cleaned and straightened, the cracked and broken ones replaced. The covering counts as installed but keeps its wear (`reused` in code). _Avoid_: reset in code; not the "Tile roof reset (repair)" scope, which leaves the covering in place.
- **Gutter condition** — (`gutterWear` in code) the gutters' own Condition on the five steps. It follows the roof's Condition until the rep sets it, and from then on the roof no longer moves it. A Good gutter draws clean, so at Good its part is `retained`, not `worn` (owner, 2026-11-10).
- **Age bands** — the years each wear step covers for one home material; the age follows from the wear the rep picks.
- **Era guess** — what the build era assumes for a home material the rep has not set (Basis `era-typical`); picking another era changes only era guesses. _Avoid_: default, template.
- **Efficiency upgrade option** — a more efficient material the rep can switch on or off on a Tri Pros build pick: the cool roof on a shingle or torch down pick (on by default), the R-8 step up on new ducts, and Cool Life paint on a repaint (on by default). Switched off, the pick installs the regular material, Like for like. Where the catalog files the two materials as two scopes, the option picks the scope instead (an **upgrade scope pair**): Cool Life paint on is the Cool Life repaint scope, off is the water-based repaint scope, and a home that already has Cool Life always takes the Cool Life one (owner, 2026-11-02). Code: `efficiencyUpgrades`, `EfficiencyUpgradeId`, `UPGRADE_SCOPES` (owner, 2026-10-25). _Avoid_: add-on (the catalog's kind only, EI-D25), swap, toggle.
- **Body / trim** — the two paint colours of a house: body is the walls, gables, parapets, crawl skirt and garage walls; trim is the fascia and rake, low-slope coping, the door frame and the garage door trim. Window frames are never trim: vinyl frames take their own **frame colour** (white, black, or black outside with white inside). Code: `existingPaintColors`, `proposedPaintColors`, `windowFrameColor` (owner, 2026-11-06). _Avoid_: parts (a part is an assembly layer), accent.
- **Combo** — a popular body-and-trim pair that sets both colours in one tap. Not a third colour; the scene remembers which combo the colours came from, so a changed colour reads "Custom, from <combo>" (owner, 2026-11-06). Code: `PAINT_COMBOS`. _Avoid_: scheme, palette, preset.
- **Standard shingles** — the distributor's generic asphalt shingles Tri Pros installs when the cool roof is off: Dark brown, Grey brown, Light brown, each matched to an Owens Corning cool colour (its twin), with no brand name on screen (owner, 2026-11-06). Code: `STANDARD_SHINGLES`. _Avoid_: regular shingles, Owens Corning names.
- **Saves energy / Like for like** — the two kinds of offer: an inefficient material becoming an efficient one, or the same material new, which ends upkeep only. Only Saves energy moves a bill.
- **Existing conditions** — the parts as they most likely stand today, inferred from the property profile (the as-is sheet) and the home materials with their wear. _Avoid_: today, current state.
- **Proposed build** — the existing conditions with the previewed scopes installed (the proposed sheet). _Avoid_: after, Tri Pros build (in code).
- **Build** — one saved version of the rep's inputs for a customer's home: both sides (existing conditions and the proposed build) and the layout. It belongs to one meeting: editable there, view-only from any other meeting, where "To edit, start a new build for this meeting" copies it (R271). Any rep who sits in a meeting with the customer sees all of that customer's builds (R274). HVAC, windows and insulation as they are today live only here (R275). A customer has many through their meetings, in a timeline; a new one starts from the original (the property facts as they stand) or from an earlier build. On screen "Build 2"; the Today ⇄ Build toggle's "Build" is the proposed side of the open build (owner-agreed 2026-11-06, R261, R262, R269). _Avoid_: version, scenario; "both builds" for the two sides (say both sides).
- **Property facts** — the facts about a customer's home that never change, one set per customer: year built, stories, foundation type, roof type, lot size, garage, pool, HOA, electric utility, gas utility, climate zone, coastal or inland. Roof form is not one (it follows from the roof type) and the map point stays on the customer record. The starting point of every build, and the name the scene's Home facts section takes (R236, not yet built) (owner-agreed 2026-11-06, R263, R264, R269). _Avoid_: property profile for this record (`PropertyProfile` stays the name of the scene's input type), ground truths, enrichment.
- **Area climate numbers** — the 30-year averages for the home's ZIP code (summer high, winter low, yearly average, yearly rain), shown to the homeowner in a readout on the scene and changed in the Area tab; one generated file by ZIP, with only a rep's override for one home saved on its property facts; the scene's weather does not read them (owner-agreed 2026-11-06, R276, R277, R279). _Avoid_: weather (the scene's Normal, Summer, Winter, Rain).
- **Property lookup** — a fetch of property facts from the address. Two kinds, fetched apart: the **free lookup** (map point, electric utility, gas utility, climate zone, coastal or inland; runs by itself when a street address lands on a customer) and the **paid lookup** (parcel facts; only on a tap in the scene). Each run is kept and never edited (owner-agreed 2026-11-06, R254–R258, R265, R269). _Avoid_: enrichment (`customer_enrichment` is a lead's funnel answers), scrape.
- **Basis** — `recorded` (every input from the profile, drawn exactly), `era-typical` (fell back to the home's era or a nearest drawing), `typical` (no year built). Drives "your" / "homes built …" / "a typical home" wording. Disclaimer copy says **estimate source**, never basis.
- **Home kit** — the scene kit that draws the whole house from the property profile, with the residents, sky and lot; exposes anchors. One per app (spec `docs/superpowers/specs/2026-10-16-home-scene-design.md`).
- **Scene attribute** — one value describing the home's setting that the scene derives everything else from; the first is the house's bearing (`SCENE_ATTRIBUTES.frontBearing`), which turns the sun, the light and the sunny wall (owner, R142). A later input or an agent may set them to match a customer's home. _Avoid_: setting, config, option.
- **Assembly kit** — the scene kit for one assembly (`roof-attic` first), drawn at its anchor when zoomed; folder `assembly-kits/<assembly-id>/`. _Avoid_: section kit.
- **Anchor** — a named place on the home where an assembly kit sits, plus its camera framing (`roof`, `attic`, `exterior-wall`, `yard`, `under-floor`).
- **Weather** — `normal | summer | winter | rain`; picks an assembly's mode (heat or water) and the sky. Normal is a mild average afternoon, the default. _Avoid_: condition (part condition owns it), season (only inside the heat walk).
- **Home stress** — the stress a home takes over time given its condition: a leaking roof turning into mold, small earthquakes straining a raised foundation, cracks opening in the exterior walls. Upgrading lowers it; the payoff is better long-term home health and a better financial position, not only lower bills. _Avoid_: wear, wear and tear, condition (part condition owns it), strain (the AC's).
- **Heat weather** — a weather whose assembly mode can be heat (every weather but rain); carries the season, sun share and flow share the heat walk reads.
- **Climate** — `coastal | inland`, the preset behind the °F readings.
- **Readings** — the °F estimates pinned on the thermal camera: roof surface, attic air, ceiling surface, exterior wall, window glass and, for an attached garage, the garage's air. Room air is never shown.
- **Comfort** — `strained | fair | comfortable`, from the ceiling surface reading; drives the residents and the equipment.
- **Residents** — the people in the home, cast from household type and age group. _Avoid_: family, avatars.
- **Burst** — the two minutes of life after an input changes, before the scene rests (`SCENE_BURST.seconds`).
- **Thermal camera** — the whole-scene ironbow look with readings; from TS3b.3 it is the Thermal lens. Replaces "heat view".
- **Dock** — the strip at the scene's right edge for the switches flipped all the time, every choice one tap: the home views (Complete, Partly open), Thermal, the four weathers as thumbnails, then the shortcut-keys button and the look drawer. Where the stage is too short it folds the weather, then the home views, into one button each with its choices in a tray beside the strip (`SceneDock`). _Avoid_: toolbar, controls (the bottom group), lens strip (Lens is Thermal only).
- **Scene visible area** — the part of the scene the dock, the close-up card, the band above the Controls and a system card leave uncovered (`left`, `right`, `bottom`, `top`); the camera frames and centres the house, or the system in focus, in it (owner-agreed 2026-10-23, `SceneVisibleArea`; `top` added 2026-11-01). _Avoid_: inset, viewport, safe area.
- **Controls** — the one group at the bottom of the scene: Home facts, Systems, Modify, the Today ⇄ Build toggle, Benefits, and Recenter at the right end, which comes and goes. Icons at rest; only the open section's name slides open (owner-agreed 2026-11-01, `SceneControls`). Each item is a **section** (`ControlsSection`). _Avoid_: toolbar, bottom bar, dock (the right-edge strip).
- **Controls window** — the one non-modal shell Home facts, Modify and Benefits open above the Controls; switching sections keeps the shell and swaps the body; no Done, the x or a tap outside closes it (owner-agreed 2026-11-01, `ControlsModal`). _Avoid_: sheet, drawer, dialog (in copy).
- **Today ⇄ Build toggle** — the Controls' one button that flips the `view` input between existing conditions and the proposed build; on screen "Today" / "Build", one size on both sides, opens nothing (owner-agreed 2026-11-01, `BuildToggle`). _Avoid_: build switch (the old bar), story.
- **Home facts** — the facts that hold for both builds: foundation, roof form, household, age group, coastal or inland, in the tabs Main home, Household, Area, Lot (owner-agreed 2026-11-01). _Avoid_: profile, living situation (the old tab).
- **Missing fact** — a home fact still `null`; "Not sure" keeps a fact missing, only a real value fills it (R191). Counted on each Home facts tab and dotted on the Home facts button; Modify lists them as chips (`missingFacts`, `HOME_FACTS`). _Avoid_: unknown (a choice), absent (a part condition), required.
- **Systems rail** — the strip Systems opens above the Controls: Year built, then one chip per home system, a dot on each system the build changes; not a window (owner-agreed 2026-11-01, `SystemsRail`). _Avoid_: menu, tabs, Materials (the old sub-tab).
- **System in focus** — the home system the camera has gone to from the Systems rail (the store's `cameraFocus`, a `HomeSystemId`); the camera frames it beside its system card. Year built in the rail is a focus with no camera move (owner-agreed 2026-11-01, `SystemsFocus`). _Avoid_: selected system, zoom (the close-up), keyboard focus.
- **System card** — the card beside the system in focus with only that system's inputs: a row for existing conditions ("Today") and one for the proposed build ("Tri Pros build"), the side the scene is not showing dimmed. At the right on wide stages, dropping from the top on a portrait stage (owner-agreed 2026-11-01, `SystemCard`). _Avoid_: popover, panel, tooltip.
- **Look inside** — the system card's step from a system in focus to up close: the rest of the house fades, the system steps open, and the peel and the system's parts list join the same card. Only the roof, attic, windows and heating & cooling offer it for now. One system, one card, one camera (owner, 2026-11-03). _Avoid_: zoom, close-up mode, system view.
- **Modify** — the Controls' search for one change: autofocused, chips for missing facts when empty, one result row per matching change slot, Enter applies the top hit (owner-agreed 2026-11-01). A **change slot** is one change Modify can make, grouped as Home facts, Area, Systems, Today, Build or Bills on screen (`SceneChangeSlot`, `SlotGroup`). _Avoid_: omni modify (the epic's working name), filter, command palette.
- **Scene change** — the one write vocabulary every control uses (`SceneChange`, through `useApplySceneChange`); saving to the meeting attaches there (R153). _Avoid_: action, mutation, patch (the functions it calls).
- **Benefits** — the Controls' section that only ever shows the proposed build; tapping it on Today flips to the build first. Today's costs and the two futures sit above the matrix of kinds of benefit by home systems; picking a dot, a system or a kind opens the rail beside it (owner-agreed 2026-11-01; design approved 2026-11-03, R224, R226). _Avoid_: savings (the old tab), results.
- **Kind of benefit** — one of seven: Savings, Easier on HVAC, Protection, Lasts longer, Warranty, Looks & use, Planet; the Benefits matrix's columns. Savings and Planet are worked out from the build's figures; the other five are written per upgrade (`BenefitKind`; owner-agreed 2026-11-03, R216). _Avoid_: category, bucket.
- **Benefit statement** — one written claim an upgrade makes: a title and a detail under one kind of benefit, shown only when that upgrade is picked, and optionally only with or without an efficiency upgrade. The owner approves each one word for word (`UpgradeBenefit`; R215, R226). _Avoid_: perk, feature.
- **Benefit line** — one line the Benefits window shows: a benefit statement of a picked upgrade, or a line worked out from the build's figures (Savings, Upkeep ends, Planet), under one system and one kind of benefit (`BenefitLine`; owner-agreed 2026-11-03, R227). _Avoid_: Benefit (the catalog's `benefits` table, marketing lines per trade and material).
- **Upgrade registry** — the benefit statements keyed by scope, in construction core (`UPGRADE_REGISTRY`), one source for the scene now and the proposal and service pages later (owner-agreed 2026-11-03, R215). _Avoid_: benefits catalog.
- **Upkeep** — the yearly repairs a material needs to keep up, set by its wear (`REPAIRS_PER_YEAR` × the share by wear) unless a figure is typed. It ends only when the build replaces the material itself; for the roof, the covering (owner-agreed 2026-11-03, R225). _Avoid_: maintenance.
- **Today's costs** — what running the home costs a month before the build: the electric and gas bills plus upkeep ÷ 12, edited in Benefits' costs editor (owner-agreed 2026-11-03, R220). _Avoid_: bills, alone, once repairs are in.
- **Two futures** — Without the build and With the build, each grown year by year from Now to ten years out: the bills at the bill rate rises, upkeep at the construction price rise. The gap in a year is that year's **future saving** (owner-agreed 2026-11-03, R218, R221). _Avoid_: projection, ROI (the calculator's word).
- **Close-up card** — the card that keeps the assembly screen while the scene is up close, until Look inside on the system card replaces it (TS3b.4b) (`CloseUpCard`). _Avoid_: scene panel.
- **Layout** — the data that places a home on its lot: the lot's tile grid and ground materials, the house's masses, the garage, the fences. One per customer address. In code `PropertyLayout` (`SCENE_LAYOUT` is the controls' pixel chrome and keeps its name). (owner-agreed 2026-11-02, R214) _Avoid_: floor plan, site plan, map, scene layout.
- **Tile** — the grid unit of a layout, 2 ft square today (`LAYOUT_TILE` metres; never a literal). _Avoid_: cell, pixel, square.
- **Region** — a connected group of tiles sharing one ground material today and one proposed. Derived from the tile map, never stored; it has a perimeter and an area that are shown, never priced (R206). _Avoid_: zone, area (Home facts' Area tab), section.
- **Ground material** — what a tile is covered with: existing (sod, dirt, concrete, asphalt, pavers, gravel, mulch, artificial turf, pool) or proposed (the catalog's dryscaping materials, or keep). The two layers are `existing` and `proposed` in code, the scene's `view` axis; "Today" and "Tri Pros build" in copy. Pool is existing-only (R212). _Avoid_: surface, finish, landscaping, today (in code).
- **Mass** — one rectangle of the house footprint on the grid, with its own stories; an L is two masses, the garage is a mass; the roof shape (gable, hip, flat) is the house's, not the mass's. _Avoid_: wing (a role of a mass), block, volume, module.
- **Face** — one exterior wall of the footprint as the scene draws and reasons about it (the `HouseWall` contract plus its id, whether the summer sun hits it, and whether it is an eave side, a gable end or shared with the garage). _Avoid_: wall (the construction part), side, elevation.
- **Draft** — a layout produced from property data and imagery before the rep touches it; a layout carries its provenance (`default | drafted | edited`). _Avoid_: auto-layout, AI layout, generated.
- **Lot edge** — one side of the lot's boundary in tile spans, each span with a kind: block wall, low wall, wood fence or none; the front edge never stands taller than 42 in (R130). _Avoid_: fence line, border.
- **Gate** — the wood fence that closes a side yard between the house's face and the lot wall, at a row of the lot; one per side (`LotGate`, `LOT.gateZ`). _Avoid_: return, side fence.
- **Scopes and addons** (the Upgrades tab's list) — one row per part, grouped by System: what the part is today and the Notion scopes and addons that install it, one pick per part, each marked Saves energy or Like for like (owner-agreed 2026-10-23, `ScopesAndAddons`, `ScopeOrAddonRow`). The scene input beside the picks is `efficiencyUpgrades`, the Efficiency upgrade options switched on. _Avoid_: receipt, catalog (the construction catalog), layer list.
- **Home view** — how much of the house is drawn: `complete` (the whole closed house as it looks from the street, the default) or `partly-open` (the cutaway that shows the layers). Picked in the dock. Replaces "view mode" from TS3b.3 (the code's `ViewMode` until then). Not Today / Tri Pros build, which is the `view` input (`existing | proposed`). _Avoid_: view (that input), view mode (the proposal pages' customer / agent), Normal (the weather), layer.
- **Lens** — what the home is looked at through, on top of either home view. Today there is one, Thermal (the thermal camera), switched on and off; an X-ray lens is deferred, since Partly open is how the scene glances inside. _Avoid_: mode, filter, overlay.
- **Assembly screen** — what the close-up card shows up close: a column of blocks defined per assembly, today `parts` (the numbered list of parts matching the pins) and `peel` (the peel slider) (`AssemblyScreen`, `ASSEMBLY_SCREENS`). _Avoid_: section screen, zoomed panel.
- **Gable vent** — the louvred vent high in a gable end of a pitched home; part of the house, never a part or an upgrade. A flat roof has none (owner agreed 2026-10-30, attic design). The gable an attached garage's roof covers has none, so the scene's house vents through the left gable only (owner, 2026-11-01, R198). _Avoid_: attic vent (the ridge vent is one too), louver.
- **Roof vent** — a low-profile static vent near the ridge of a pitched roof, the part `roof-vent` (material `static`). Code requires them on a re-roof, so every pitched tear-off installs them, two per roof face on the scene's house; a tile reset and a flat roof add none (owner, 2026-11-01, R198, R199). _Avoid_: attic vent, whirlybird (a different, later product), ridge vent (its own add-on, R200).
- **House door to the garage** — the door from the rooms into an attached garage, in the wall they share (code `HOUSE_GARAGE_DOOR`); it does not open (owner, 2026-11-01, R202). _Avoid_: garage door (the car's roll-up door), interior door (the room-to-room door is one too).
- **Attic fan** — the upgrade part (`attic-fan`, material `thermostat-fan`) mounted behind one gable vent. Its **fan thermostat** switches it on while the attic reads over 100 °F before the fan's own effect: **Running** (blades spin in a burst, status light lit, attic cooler, heat lane out the vent) or **Idle** (drawn still). Pitched homes only (owner agreed 2026-10-30, attic design). _Avoid_: thermostat alone (the room thermostat), whole-house fan (a different product), on/off.
- **Ceiling opening** — a hole through the ceiling into the attic: a register boot, a recessed light can or a plumbing vent pipe. Air sealing closes each one with a foam collar; unsealed ones leak (owner agreed 2026-10-30, attic design). _Avoid_: penetration (in copy), gap, hole.
- **Foam collar** — the ring of expanding foam air sealing leaves round a ceiling opening; seen where the blanket is cut back (`CEILING_OPENING_LOOK.collar`, owner agreed 2026-10-30). _Avoid_: foam ring, gasket.
- **Hung ducts** — ducts strapped up from the rafters, clear of the insulation, per today's code; how R-6 and R-8 ducts are drawn, whether new or already in the home (owner agreed 2026-10-30, attic design). _Avoid_: suspended, elevated, raised (the foundation's).
- **Blueprint load** — how the trade scene opens: a blueprint of this home, drawn from the scene's own geometry, that turns into the live home once the scene is ready (owner, 2026-11-01). _Avoid_: skeleton, splash, loading screen (the dashboard's pending views), still.
- **Blueprint paper** — the navy drafting sheet the blueprint is drawn on: two grids and a double-rule border, plus the loading line (`BlueprintPaper`, `--blueprint-paper`, phase `paper`; owner, 2026-11-01). _Avoid_: ground (the lot's), background, backdrop.
- **Load phase** — where the blueprint load stands: `paper | drawing | waiting | handover | live`. It only moves forward; the stage takes no input until `live` (owner, 2026-11-01). _Avoid_: state, status, mode.
- **Colour-in** — the handover's first move: the live scene fades in from desaturated and bright to full colour under the lines (`SceneColourIn`; owner, 2026-11-01). "Ink" is only the lines' colour (`--blueprint-ink`). _Avoid_: ink-in, reveal, fade-in.
- **Indoor unit** — a central system's indoor components: the blower, the furnace, the evaporator coil and the plenum above them. It lies flat in the attic or stands upright in an HVAC closet or the garage; a heat pump's has no furnace (owner agreed 2026-11-13, heating & cooling design). _Avoid_: air handler, furnace (for the whole unit), cabinet.
- **HVAC closet** — the closet inside the home where an upright indoor unit stands (owner agreed 2026-11-13). _Avoid_: utility closet, cabinet.
- **Wall furnace** — a heat-only unit on an interior wall, found in older homes. On today's home a leftover one beside a newer system is not shown; one that was the home's system stays on its wall, idle, after a new central system goes in (owner agreed 2026-11-13). _Avoid_: wall heater (in copy).
- **Wall unit** — a heating-and-cooling unit on an exterior wall (owner agreed 2026-11-13). _Avoid_: through-the-wall, PTAC.
- **Mini-split head** — the indoor part of a mini-split, high on a room's exterior wall; one outdoor unit serves all the heads (owner agreed 2026-11-13). _Avoid_: cassette, indoor unit (the central system's).
- **New-cut** — a first central system in a home that never had one: indoor unit, plenum, new ducts, registers, thermostat, line set and outdoor unit, as the catalog's new-cut scopes name it (owner agreed 2026-11-13). _Avoid_: new construction, from scratch (in code).
- **Heat pump** — a central system whose one outdoor unit heats and cools by running the refrigerant loop either way: no furnace, no flame in the house. Sold on what it is, never on savings (owner agreed 2026-11-13). _Avoid_: electric furnace.

## Project story terms

How a project is told, on every surface (portfolio page, meeting-flow Portfolio step).

- **Project story** — challenge → solution → result (`challengeDescription`, `solutionDescription`, `resultDescription`). The one standard for telling a project. _Avoid_: phase text, caption, timeline description; also not the landing page's homeowner-quote carousel (`features/landing/lib/experience-project-stories.ts`, `ProjectStorySlide`), which is a different thing despite its name.
- **Media phase** — before · during · after · uncategorized (labelled "Gallery"), on each project photo (`MediaPhase`, `PHASE_LABELS`).
- **Story phase** — a media phase that has photos, with the story told against it: challenge → Before, solution → During, result → After. A part whose phase has no photos joins the next story phase, else the last. With no media loaded, the hero stands in (`ProjectStoryPhase`, `buildProjectStoryPhases`). _Avoid_: chapter, step.
- **Story strength** — how fully a project's photos tell its story: how many of Before · During · After have photos, then how many photos those phases hold, then title (`compareStoryStrength`).
- **Portfolio match** — why a portfolio project is shown in a meeting: `scope` (shares a selected scope), `trade` (in a selected trade), `fallback` (the strongest few when nothing matches), `none` (`PortfolioMatch`, `matchPortfolioProjects`). _Avoid_: tier, rank, featured.
- **Match labels** — the pills naming a match: scope names, or the trade name.

## Media display terms

How media is fetched and shown on every surface. "Image" names generic shared UI (`OptimizedImage`, `CrossfadeImage`); "photo" stays the word in project-domain feature UI and copy (`ProjectPhoto`, "Next photo").

- **Media file** — one uploaded photo or video (`media_files`, `ProjectMediaFile`).
- **Hero image** — a project's cover photo (`heroImage`, `isHeroImage`). _Avoid_: cover, thumbnail.
- **Variant** — a resized WebP copy of a media file: `xs` · `sm` · `md` · `lg` (`optimizationVariants`, `VARIANT_OPTIONS`). _Avoid_: size, rendition.
- **Blur placeholder** — the tiny blurred copy shown until an image loads (`blurDataUrl`).
- **Crossfade** — one image fading out while the next fades in, once per change (`CrossfadeImage`).
- **Preload** — fetch and decode an image before it is shown, so showing it never waits (`usePreloadImages`).

## Data view terms

How a list of one entity's records is read and shown, on any surface. The `DataView` compound that gives every data view the same parts is planned, not built: today each view composes `DataViewBoundary` and `QueryToolbar` itself.

- **Data view** — one surface showing a list of one entity's records through the data layer: a `useDataViewQuery` read set up by a `DataViewQueryConfig`, inside a `DataViewBoundary` (the proposals table and campaign leads still read through `fromPaginatedQuery`). It is the same whether it is a page or sits in a tab, a card or a modal. Implements an **Entity View Context** (`docs/ubiquitous-language.md`). _Avoid_: list view, data page.
- **Body** — the view-specific presentation inside a data view: `DataTable`, `ScheduleCalendar`, `KanbanBoard`, a card list. The heading, count, toolbar, empty and stale states around it are the same for every data view. _Avoid_: renderer, widget.
- **Orchestrator** — the page or component that mounts a data view and writes the wrapper around it; it may drop the bar, swap the heading or pick toolbar pieces. No per-callsite layout component does this for it. _Avoid_: container (a records-management term).
- **Loading screen** — a route's `loading.tsx`: the page's own component under `DataViewPending`, its data views showing their cached rows or none (`useLoadingScreenRead`). It starts no fetch; the page that replaces it refreshes the rows. _Avoid_: skeleton page.
- **Pending view** — any render where `DataViewPendingContext` is not `false`. `'loading'`: a loading screen, a `DataViewBoundary`'s suspense fallback, the layout's document-load skeleton, the PWA launch shell. `'error'`: a boundary's error fallback. Reads never suspend inside one, and only `'loading'` shows cached rows (`useIsDataViewPending`).
- **Filter rule** — one condition a viewer sets on a data view: a field, **is** or **is not**, and values (`FilterRule`). Planned (filter rules epic FR4). _Avoid_: rule alone in code (CASL rules live in the same server layer), condition, criterion.
- **Filter group** — filter rules joined by AND or OR, one level deep inside a filter rule tree (`FilterGroup`). _Avoid_: group alone in code (analytics "group by" is a different thing), clause.
- **Filter rule tree** — everything a viewer filters a data view by: an AND / OR root holding filter rules and filter groups, in one URL key `${prefix}_f` (`FilterRuleTree`). Fixed filters and the date window stay outside it. _Avoid_: query, filter state.
- **Filter grouping field** — a multi-select field whose values are a classifier's groups (Sit: Sat · Didn't Sit · Not Set) and whose SQL expands them through the classifier's inverse (`valuesInGroups`); a new value classified in the map reaches every filter. Projects' `statusBucket` is the first. _Avoid_: derived filter, virtual field.
- **Outcome type** — the UI name for a meeting outcome's group under `MEETING_OUTCOME_SENTIMENT`: Positive · Neutral · Negative · Not Set (field `outcomeSentiment`). _Avoid_: sentiment in UI copy (it is the code name only).
- **Quick filter** — named filter rules declared once per entity and shown as a one-tap toggle on every view of it (meetings "Sits": Sit is Sat AND Meeting type is not Project). Code, not the database. _Avoid_: preset, saved view, smart filter.

## Records terms

- **Scope coverage** — for one proposal of a meeting: which of the scopes captured in the meeting it includes, which it leaves out (struck through), and which it adds that the meeting didn't capture (dashed "+"). Matched by scope id (`computeScopeCoverage`, `ProposalOverviewCard.ScopeCoverage`). _Avoid_: scope match, scope diff.
- **Fixed filter** — a filter value a data view always applies, set by its callsite: in the data-view config (`fixed`) or at the callsite for a value only it knows (the `fixed` argument of `useDataViewQuery` and `loadDataViewQueryInput`). Never read from the URL, never shown in the toolbar. A field declared `fixedOnly` can only be set this way. Narrows what a view asks for; it is not access control. _Avoid_: scope, preset filter.
- **First-rows window** — a data view window that returns the first N rows of the view's order with no paging (`{ kind: 'first', count }`). A view with no user state builds its input with `staticDataViewInput`. _Avoid_: limit window, top-N.

## Pipeline terms

- **Stage** — one step of a pipeline; a customer sits in exactly one stage per pipeline. On the kanban board each stage shows as a lane, but the domain word is always stage (`PipelineStageConfig`, `KanbanStageFilter`). _Avoid_: column, lane, status.
- **Confirmed** — a meeting whose homeowner, reached on the day of the meeting, said they will be home (`meetings.confirmedAt`). A soft confirmation: a confirmed meeting can still be rescheduled or cancelled before the rep arrives. It holds for one appointment time — moving `scheduledFor` clears it, and a reschedule books a new, unconfirmed meeting. Fresh pipeline: every booked meeting starts in **Needs Confirmation** and moves to **Confirmed** once confirmed.

## People terms

- **Agent** — a user with the `agent` role (`userRoles`): our salespeople, and only them. "Agent" in copy and docs means these users. _Avoid_: rep for a user who is not on a meeting (rep always means a meeting rep).
- **Meeting reps** — the owner and co-owner of a meeting, owner first; never helpers, never the system user (`SYSTEM_OWNER_EMAIL`). No entity of their own: they are `meeting_participants` rows with role `owner` or `co_owner`, normally agents. A meeting's proposals belong to them, not to `proposals.ownerId` (the proposal's author). Code: `meetingReps`, `getMeetingReps`. UI copy says "Your team" (two) or "Your consultant" (one). _Avoid_: proposal owner, specialist (the VoIP code's word for the owner rep), closer (a meeting rep only once the meeting has an approved proposal, see Closer).

## Proposal page terms

The customer-facing proposal page (`/proposal-flow/proposal/[proposalId]`).

- **Cockpit** — the agent's sheet on the proposal page: numbered steps (Share, the homeowner's choice, Agreement), then reference rows for the customer and the meeting; opened from the top bar when the viewer can act on the proposal (`Cockpit`). _Avoid_: agent panel, sidebar, agent view.
- **Contract fields** — the values the app fills into a contract's Zoho fields, owned by the codebase rather than by Zoho formulas or defaults: per proposal, grouped by field group (the payment schedule first), each group's defaults and Zoho mapping declared in the Zoho registry (`contractFields`, `proposals.contract_fields`; neither is built yet, PE1 of the proposal editor epic). _Avoid_: contract terms (the printed clauses), contract config.
- **Payment schedule** — the deposit followed by progress payments that split (contract price − deposit). For now the fixed standard template (`STANDARD_PAYMENT_SCHEDULE`, computed by `computePaymentSchedule`): Measurements/Site inspection 20%, Material order/Delivery 35%, Installation commencement 35%, Completion the remainder; per-proposal edits (2–5 payments) arrive with contract fields, as their first group. The same for every deal structure. _Avoid_: scheduled payments (the retired payment mode), payment plan.
- **All cash** — a proposal whose cash down equals the contract price; derived from `cashInDeal`, never stored. _Avoid_: all-cash mode, payment mode.
- **Proposal chapter** — one of the six sections of the proposal page, Overview → Trusted contractor → Past results → Scope of work → Funding → Next steps (`proposalSteps`). Scoped to the proposal page: in a presentation the grouping is a **Run** and in a project story a **Story phase**, and their _Avoid_ lists still bar "chapter" there. _Avoid_: step (the code's `proposalSteps` predates the term), section.

## Energy impact terms

The proposal's bill-savings projection and the Remodel ROI calculator share these (logic in `src/shared/modules/construction/core`). Ruled 2026-10-21 (energy impact tracker EI-D19–D22); the chapter's own label is decided at its UI exploration.

- **Bill cut** — the share of a bill a trade or an add-on takes off, in percent: the team's working numbers, assuming old inefficient material is replaced with efficient material (`TRADE_BILL_CUTS`). Cuts stack multiplicatively. _Avoid_: savings rate, reduction.
- **Bill-cutting scope** ("bill-cut scope" for short) — a scope that, on a proposal, makes its trade's bill cut count, for the bills named; only complete replacements are (all windows, full Cool Life repaint, roof tear-off/torch down/redeck/overlay, split or package HVAC, attic insulation, radiant barrier, attic fan, every dryscaping scope but sod). An A/C replacement cuts only electric and a furnace replacement only gas (`BILL_CUTTING_SCOPES`, still to be built in the energy-impact foundation). _Avoid_: qualifying scope (qualify is program eligibility), energy scope, earning scope.
- **Electric utility** — the customer's power company, a value from the one `electricProviders` list: LADWP, Edison (SCE) and the city utilities (Glendale, Burbank, Riverside today; the list grows to every utility the state's service-area map returns in the service area, such as Pasadena and Anaheim). A property fact, set by the free lookup, priced at its average $/kWh. Code: `electricProvider`. The **gas utility** is a property fact too: SoCalGas nearly everywhere, not in Long Beach or Vernon (R272). _Avoid_: "provider" alone (service providers, finance providers and the lead-conversion provider already use it).
- **Utility bills** — the customer's monthly electric, gas and water bills, one row per customer, shared by all their proposals and by the trade scene, and settable by the homeowner through the share link (`customer_utility_bills`, stored in cents). The electric utility is a property fact, not part of this record (R270). _Avoid_: energy bills.

## Flagged ambiguities

- "run" means two things: a presentation **Run** (consecutive column slides, Presentation terms) and a scheduled execution of an automation (`runAutomaticKind`, `VisitMessageRunReport`, `resolveRunInstant`). Both stay, each scoped to its section; in automation copy "run" is always the scheduled execution.
- "sequence" was defined for visit messages only — resolved 2026-10-08: **Sequence** is the general automation kind (Automation terms); the visit-message sequence is one instance.
- "body" is a data view's **Body** (Data view terms); on a presentation slide the word is **Content**, never body.
- "rep" alone means a **meeting rep** (People terms). Older docs and code say "the reps who sit it" for every participant, helpers included (the analytics closer), and "specialist" for the owner rep (VoIP); both are being moved to the People terms (2026-10-16).
- "qualify" means program eligibility (Energy Saver+ through `qualifyEnergySaver`, decided by a trade's category); whether a scope lowers a bill is a **Bill-cutting scope**, decided per scope. The two can differ: an A/C replacement qualifies for Energy Saver+ but cuts only the electric bill.
- "sits" means two counts: the **Sit** filter grouping field and the "Sits" quick filter count meetings (every sat non-project meeting), while analytics "Sits" counts booked leads (first sit per lead, `pickBookedLead`). Both stay; the two numbers differ by design.
- "campaign" means a lead-conversion provider campaign (`voip_campaigns`) and a Meta ad campaign; never a scheduled send to customers.
