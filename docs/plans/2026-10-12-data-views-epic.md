# Data views — Epic Tracker

> **Status**
> - Stage: spec · DV0–DV4 shipped; DV5 and DV6 are one plan (D72), planned beside DV8 (D75); DV9–DV11 unplanned; their issues all `needs-info`
> - Built on: `OlisDevSpot/Epic-Data-views` (epic home `.worktrees/Epic-Data-views` since 2026-12-06; `feat/data-views` merged in PR #297 and retired) · Verified at: `origin/main@bfccba5fa` (2026-12-07) · issue #354 · page: https://claude.ai/artifact/7D8kgccA7iy6f8ATWzLdqS#lane-data-views
> - Done: DV0, DV1 (prod) · DV2 spec · issue #308 (DV3 compound and tables), issue #356 (DV3a folders), issue #357 (DV4 customers table), with R10, D70, D71: PR #297 (DV3–DV4 data views) merged `ad317ddf9` 2026-12-02 UTC; their three plans deleted 2026-12-07 · A3 glossary · A5 re-points · owner rulings of 2026-12-07 (D72–D77)
> - Next: owner confirms on two plans written 2026-12-07, then `/stress-test-plan`: `docs/superpowers/plans/2026-12-07-data-view-calendars-and-kanban.md` (issue #358 DV5 + issue #359 DV6, D72; Confidence 8/10, 6 confirms) and `docs/superpowers/plans/2026-12-07-proposals-entity-table.md` (issue #360 DV8, D75; Confidence 7/10, 12 confirms); no `src/` overlap between them
> - Open: A1 prod check on the routes other than customers (owner) · issue #425 (table skeleton rows don't match real rows, H7): fix option to pick
> - Blocked: issue #361 (DV9 bulk actions) on issue #360 (DV8), and its bulk delete on issue #424 (the delete guards, D76) · issue #362 (DV10 loading screens) on DV6 and its deferred spec's grill · issue #363 (DV11 card lists) unscheduled

Epic: [#354](https://github.com/OlisDevSpot/tri-pros-website/issues/354). Its body is the contract; everything that changes lives here.

> **Started:** 2026-10-12, when the owner re-anchored the dashboard work on one structure: an entity rendered in a data view.
> **This file is the live index of the order.** Update it as each step lands, and cite its IDs (DV1…) in specs, plans and commits. It holds no design. The design lives in the specs below, and the entity-table work keeps its own tracker.
> **Baseline:** `origin/main` at `eff6ff23f` (2026-10-13).

**Goal in one line:** any data view of any entity, in any feature or component, shows that entity's records the same way and opens instantly, because the business runs on these views all day.

**Owner's principle (2026-10-12):** the unit is *an entity displayed in a data view* (for example, a meeting shown in a table, or customers shown in a kanban). It is not a page-specific composition. Every table, calendar, kanban or card list is built from the same parts, so a new view of any entity is configuration, not new UI. Reading the data quickly is part of the structure, not an afterthought for each route.

**The premise of the whole system (owner, 2026-12-07, D77):** every entity's records render as a table by default, with optional additional views of the same records. A viewer swaps the data-view type (table, calendar, kanban, cards) while keeping the entity's records, as in Notion. DV11 builds toward it.

Legend: `[ ]` open · `[~]` in progress · `[x]` done · ⏸ waiting on another step.

---

## 1. The model

Each layer is defined in exactly one place:

| Layer | What it is | Defined in |
|---|---|---|
| **Entity data** | One field list per entity (filters, sort, the server's SQL), read through `useDataViewQuery` with a static config, fixed filters and windows | `docs/plans/2026-09-26-records-management-epic.md` D29, D60, D62; code `src/shared/dal/` |
| **Entity table** (L1) and **table view** (L2) | How one entity is shown, fetched and acted on in a table (`use<Entity>Table`), and one feature's configuration of it | records tracker §1, D45, D65 |
| **Data view** | One surface showing one entity's records: a query inside a `DataView` root, composed from `Bar`, `Title`, `Count`, `Toolbar`, `Body` and `Empty`. The body (`DataTable`, `ScheduleCalendar`, `KanbanBoard`) is the presentation. | `docs/superpowers/specs/2026-10-07-data-view-surface-design.md` §2–§4 |
| **Orchestrator** | The page or component that mounts data views and writes the wrapper around their parts | data-view spec §2 |
| **Action host** | One host per entity per view, so cards and rows mount no dialogs of their own | `docs/superpowers/specs/2026-10-05-pipeline-schedule-speed-design.md` §3.2 (shipped) |
| **Loading screen** | The page's own component under `DataViewPending`, so each data view shows its cached rows on the first frame | data-view spec §3.0, §3.7–§3.8; instant tab return (below) |

Vocabulary is in data-view spec §2. Any new name goes to the owner first.

**Where the code lives (owner, 2026-10-16).** Every data view's UI sits under one folder, so "an entity in a data view" has one stable path:

```
src/shared/components/data-view/
  core/       data-view.tsx (the compound), lib/, ui/ (root, bar, title, count, toolbar, body, empty, boundary, pending, page-bar, records-page-frame)
  table/      the table body (DataTable, useEntityTable) and EntityRecordsTable
  calendar/   the calendar body
  kanban/     the kanban body
  query-toolbar/  the toolbar the Toolbar part renders
  …           one folder per new body
```

DV3 built `data-view/` flat; DV3a moved everything into this shape on 2026-10-16. `constants/` folders stay as they are until the larger constants migration (owner, 2026-10-16).

---

## 2. Order

One step at a time, in this order (D67), unless the step itself says otherwise.

| ID | Step | Source of truth | Status |
|---|---|---|---|
| **DV0** | **Instant tab return.** A return shows cached rows at once, refreshes silently, and keeps rows that failed to render inside their own view. The client cache lasts 30 min. Home has a loading screen, and the week view opens on today. | shipped; spec and plan deleted (git history: `8a2eb20f8`); the rulings are §3 below | [x] on prod (`0a7b6814d..77febe8dd`). Owner's production check (A1) is still open. |
| **DV1** | **Edge-to-edge layout.** On a phone, page scrollers run to the screen edge, pages scroll behind the dock, and the table card rides along. It goes first because it rewrites the frames the data-view parts wrap. | shipped; spec and plan deleted (git history: `690c63408`, `eff6ff23f`); the rule lives in `docs/codebase-conventions/app-shell.md#page-insets-and-bleed` | [x] on prod 2026-10-13 (`25e677167..eff6ff23f`) |
| **DV2** | **Data-view spec approved.** This is the 2026-10-07 design as amended on 2026-10-12 to match DV0 (§11 #13–#16). Its facts were re-checked on 2026-10-13 against the shipped DV1 and #285 code (the line references, `Body`'s no-horizontal-clip rule, and the cache that clears on a user change), and the line references again at `2ef151415`. | data-view spec | [x] approved by the owner 2026-10-14, #16 included |
| **DV3** | **Data-view phase 1: the compound and the tables.** This covers `DataView` and its parts, with `EntityRecordsTable` rebuilt on them. Meetings and projects move through it. Proposals is composed by hand, and its route moves onto the loading-screen rule. The table's own dim and empty row go. | data-view spec §6; its plan (approved 2026-10-14, with campaign leads' root + `Body` wrap, spec §11 #17) was deleted after ship (git history) | [x] on prod: issue #308, PR #297 (DV3–DV4 data views), merge `ad317ddf9`, 2026-12-02 UTC, with DV3a and DV4 (spec §11 #18). Boundary and pending live in `data-view/core/ui/`. |
| **DV3a** | **One folder for every data view.** DV3's flat `data-view/` moved into `data-view/core/` (with `page-bar.tsx` and `records-page-frame.tsx`), and `data-table/`, `calendar/`, `kanban/` and `query-toolbar/` moved under `data-view/` (with `entity-records-table.tsx` in `table/ui/`); §1 "Where the code lives". Path moves only: 120 importers re-pointed, plus the docs that cite the paths. | owner rulings 2026-10-16: (a) and (b) move, (c) wait; its plan was deleted after ship (git history) | [x] on prod: issue #356, PR #297 (DV3–DV4 data views), merge `ad317ddf9`, 2026-12-02 UTC, with DV3 and DV4. |
| **DV4** | **R2 Part 2: the customers entity table.** This adds `useCustomersTable`, the records page and the two lead-sources panes as table views composed from the parts, and `leadSourcesRouter.getCustomers` goes. The customers route moves onto the loading-screen rule. | records tracker R2 and D64–D66, D68, D69; its plan (re-checked against DV3's code and the customer files #285 units 1–3 changed, DV7) was deleted after ship (git history) | [x] on prod: issue #357, PR #297 (DV3–DV4 data views), merge `ad317ddf9`, 2026-12-02 UTC, with DV3 and DV3a; the customers route on the loading-screen rule; RecordsPageShell and RecordsPageHeader deleted |
| **DV5** | **Data-view phase 2: the calendars.** Schedule meetings, schedule activities and the dashboard meetings hub, built on the shipped action hosts. One plan and one lane with DV6 (D72). `Body` gets an opt-out of its stale dim here, because these bodies already swap stale rows for skeleton cards and the dim would cover the date controls (D73; the prop name goes under the plan's "Owner confirms"). | data-view spec §3.5, §4, §6; D72, D73; plan to write (with DV6) | [ ] plan to write. Issue #309 (FR4 · FR5 filter rules) is no blocker in either order (H6). |
| **DV6** | **Data-view phase 3: the kanban.** The pipeline view. Its boundary moves inside the view, onto the loading-screen rule, and its move settle passes through `Body`'s `className`. Its empty state is `DataView.Empty` as on the records tables ("No customers"), with no `bg-card` fill (D74). | data-view spec §3.5, §4, §6; D72, D74; in DV5's plan | [ ] in DV5's plan (D72) |
| **DV7** | ~~**#285 permissions rebases onto R2.**~~ **Overtaken:** #285 units 1–3 (the Customer, Meeting and Proposal families on compiled rules) shipped before R2, on 2026-10-12 (`b17417fd0`). The dependency now runs the other way: DV4 re-checks against them. Part 4 (the Project family, 5 commits at `bc8149a87` on its branch) ships on its own schedule. It touches only `projects-records-table.tsx`'s `headerActions` among DV3's files. | records tracker H3; the #285 worktree | [x] n/a (overtaken) |

**Owned by other trackers.** Listed here so the sequence is visible end to end. DV8 no longer waits for DV6 (D75):

| ID | Step | Owner | Status |
|---|---|---|---|
| **DV8** | **R3: proposals entity table.** Moves proposals onto `PROPOSAL_FIELDS` and off `fromPaginatedQuery` (campaign leads keeps it, D57), and gives proposals an entity table and table view. | records tracker R3 (D46, D50: builds before the approval-route session); planned now, in parallel with DV5 and DV6, and the two plans cite each other (D75) | [ ] plan to write |
| **DV9** | **Bulk selection and actions on all four tables, then the legacy query path goes.** Bulk delete waits for the delete guards; the table half of issue #43 (multi-select with bulk actions) folds in here (D76). | records tracker B2–B4 (D49, D57, D76); records §3.2; issue #424 (the delete guards) | [ ] after DV8 |
| **DV10** | **Loading screens for the routes that have none.** These are the meeting, proposal and project detail pages, analytics, lead sources and campaigns. The remaining query-pattern questions (freshness per entity family, polling, the server prefetch on soft navigations) are part of this step too. | `docs/superpowers/specs/2026-10-09-dashboard-navigation-cache-design.md` (its §2, §3 and §5 shipped with DV0, §1 and §4 were overruled; the open part is grilled before a plan) | [ ] after DV6 |
| **DV11** | **Dashboard card lists and customer-profile lists as data views.** Today the three dashboard home sections (snapshot strip, proposal section, project section) are custom reads through `useLoadingScreenRead`, and the profile's `CustomerMeetingsList` and `CustomerProjectsList` draw slices of one `getCustomerProfile` read. Direction (D77): every entity's records are a table by default, with optional additional views of the same records. | data-view spec non-goals, D62, D77 | [ ] not scheduled |

---

## 3. Rulings this epic follows

**D-rulings** live in the records tracker; the newest wins:
- **D29:** filtering is a data-access concept.
- **D45:** an entity table is the headless hook.
- **D64:** R2's order.
- **D65:** one `DataView` compound.
- **D66:** R2's Schedule Meeting.
- **D67:** the data-view spec follows instant tab return; edge-to-edge goes first.
- **D72:** DV5 and DV6 are one plan and one lane.
- **D73:** `Body` gets an opt-out of its stale dim for bodies that hide stale rows themselves.
- **D74:** the kanban's empty state is `DataView.Empty`, with no `bg-card` fill.
- **D75:** DV8 is planned now, in parallel with DV5 and DV6.
- **D76:** DV9's bulk delete waits for the delete guards; the table half of issue #43 folds into DV9.
- **D77:** every entity's records are a table by default, with optional additional views of the same records.

The data-view spec's decisions are in its §11, #1–#16.

**Instant tab return, R1–R9** (owner, 2026-10-09 → 2026-10-12). They are kept here so the DV0 spec and plan can be deleted now that they have shipped:

| # | Ruling |
|---|---|
| R1 | Every return refetches, and the cached rows show while it does. A return within 30 s refetching is fine. |
| R2 | On an in-app navigation, the server's streamed copy is the refresh (one read per navigation). Back/Forward replays Next's cached page and refetches only once the rows are past `staleTime`. |
| R3 | `staleTime` stays 30 s. Client `gcTime` is 30 min (the server's is unchanged) until Ably realtime takes over freshness. |
| R4 | The refresh hairline shows only while refetching rows older than `staleTime`, or invalidated by a save or the refresh button. A return within 30 s refreshes silently. **Nothing dims on a refresh** (re-affirmed 2026-10-12, D67). |
| R5 | Scope: the six routes with a loading screen plus dashboard home. Detail pages, analytics and lead sources wait for DV10. |
| R6 | Names: `useLoadingScreenRead`, the route group `(home)`, and the term "loading screen" (a `GLOSSARY.md` entry is owed, A3). |
| R7 | A data view's error fallback stays row-less (`DataViewPendingContext` is `'error'`), so rows that failed to render never escape their boundary. |
| R8 | Home's loading screen greets by name from the client session. |
| R9 | The R4 rule lives in the two shared read hooks, so every data view inherits it. |
| R10 | When a table fails to load, the grey placeholder rows under "This section failed to load." go too, in PR #297. Owner, 2026-11-26: "Hide them on error, in this PR". Built in `41b7a938b` and checked on the preview 2026-12-01 (customers table, desktop light and phone dark): header only, no placeholder rows, no count, and Try again brings the rows back. |

---

## 4. Owner actions

| ID | Action | Status |
|---|---|---|
| **A1** | Production check for DV0: no skeleton flash on any return to pipeline, schedule, meetings, projects, proposals, customers or home. Dev can't show it, because dev doesn't prefetch `loading.tsx`. | [ ] Customers checked 2026-12-07 (owner): the records table "looks and feels great"; the one problem is the loading skeleton, whose rows are not the right height (H7). Still open for pipeline, schedule, meetings, projects, proposals and home. |
| **A2** | Review the amended data-view spec (DV2), including Claude's call in §11 #16 (`Count` renders nothing on the error screen). Then commit it with the D67 row in the records tracker and this file. | [x] 2026-10-14 |
| **A3** | Glossary in `GLOSSARY.md`, once the session holding it releases the file: *data view*, *body*, *orchestrator*, *loading screen*, *pending view*. | [x] in `GLOSSARY.md` "Data view terms" |
| **A4** | Delete the shipped DV0 spec and plan. This tracker's §3 keeps the rulings. First, re-point the data-view spec's citations of the DV0 spec (header, §3.0, §9) to this file. | [x] 2026-10-14 |
| **A5** | Re-point three plans that still cite the old `dashboard/page.tsx` path, which is now `dashboard/(home)/page.tsx`: the customers entity table plan, the data-view date windows plan, and the PWA cold start plan's build-manifest key `'/(frontend)/dashboard/(home)/page'`. | [x] all three point at `dashboard/(home)` |

---

## 5. Hazards

- **H1 · Shared files across DV1, DV3, DV5 and DV6.** Edge-to-edge edits `data-table.tsx`, `RecordsPageFrame`, the schedule calendar and `customer-pipeline-view.tsx`, and each data-view phase edits the same files after it. DV1 has landed, and the spec's references were re-checked at `eff6ff23f` and again at `2ef151415`. DV1 also leaves a rule the parts must keep: nothing between `<main>` and a bleeding body clips the x axis, so `DataView.Body` never clips horizontally (`app-shell.md#page-insets-and-bleed`; spec §3.5). Each task runs `git status --short <file>` first and stops on another session's changes.
- **H2 · Dev hides the loading screen.** Dev doesn't prefetch `loading.tsx`, and the server's copy arrives already resolved. Instant-return checks therefore run under CDP throttling (latency 300 ms, 60 000 B/s).
- **H3 · Hydration (records tracker H2, H6).** A table view's key-relevant config is one static constant shared by the server loader and the client hook. A provider above the dashboard pages changes after hydration only inside a transition.
- **H4 · A route composing its boundary twice.** Until DV6 lands, only pipeline composes `DataViewBoundary` in `page.tsx` and again in its loading screen (data-view spec §3.8). A new route must not copy that shape. It follows meetings and projects instead.
- **H5 · Double read past 30 s.** The page's observer refetches before the boundary adopts the server's copy (TanStack #9610; fix PR #9968 unreleased). Rows still refresh in place. Re-check when TanStack ships the fix.
- **H6 · DV5 and DV6 beside issue #309 (FR4 · FR5 filter rules).** Checked 2026-12-07: no blocker in either order. Issue #309's plan edits the `DataView` root's generics, the query configs and the toolbar's internals; DV5 and DV6 only compose the parts. Whichever lands second re-runs `pnpm tsc`.
- **H7 · The table skeleton's rows are the wrong height.** Seen by the owner on the prod customers table, 2026-12-07 (A1). The bug is in the shared table data view, not in customers, and every records table inherits the fix. Root cause 2026-12-07, issue #425: each table passes a hand-measured skeleton row height and the skeleton always draws 5 rows, while a real row's height depends on the viewer's edit rights; recommended fix is one declared row height for real and skeleton rows, and skeleton rows equal to the page size.

---

## 6. Verification carried between steps

Every step that touches a data view re-runs these, read-only, on the dev server:

- **Instant-return checks**, throttled: a return shows cached rows, nothing dims, the hairline shows only past 30 s, and a bad cached row stays inside its view. The scripts live in the git-ignored `.superpowers/sdd/2026-10-12-instant-tab-return/` (`check-return.mjs`, `check-error-return.mjs`, `check-home.mjs`, `check-week-entry.mjs`, shared `check-lib.mjs`). Copy them into the next plan's workspace before that directory is cleaned.
- **Render probes:** `node scripts/perf/records-probe.mjs /dashboard/meetings`, plus `node scripts/perf/page-probe.mjs schedule` and `… pipeline-fresh` for DV5 and DV6. Compare before and after.
- **Edge-to-edge's layout probe:** `scripts/perf/layout-probe.mjs`.
- **Type check and lint:** `pnpm tsc` and `pnpm lint`. Never `pnpm build`. No database writes, dev included.

---

## 7. Deferred minors (from DV0's final review)

- The schedule highlight's pending gate reads the context above `ScheduleView`'s boundary, so it doesn't see a boundary's own fallback. This is harmless today. Revisit in DV5.
- [x] The `isPending` doc in `src/shared/dal/client/lib/types.ts` now names the error fallback (`types.ts:132`).
- The custom-read options type (`UnusedSkipTokenOptions<…>`) is written out in three home files. Give it one shared name (owner approves the name) when DV11 or another custom read needs it.

**From DV3's final review (2026-10-15):**
- [x] Three comments said the table dims stale rows; the `Body` part does: `src/shared/dal/client/lib/types.ts` and the table types. Fixed in DV4 (`3feec026f`).
- [x] Under a data view's error fallback, the table footer still says "Updating…" over skeleton rows (from `90b7beefc`, `to-data-table-pagination.ts:15`). Same contradiction spec §11 #16 fixed for `Count`. Owner call: fix in DV4 or its own step. Fixed (records-management D70, `ebeac5f66`).
- [x] While a view draws its first-load skeleton, nothing carries `aria-busy` (the spec is silent). Owner call. Fixed (records-management D71, `4e0218cd5`): one `aria-busy` on the shared table body.
- The records-page header row (`Title` + `Count` + actions) is written out in `entity-records-table.tsx` and `proposal-flow/ui/components/table/index.tsx`, as spec §11 #3 wants (fine parts, free wrapper). It becomes one copy when proposals moves onto `EntityRecordsTable` (DV8).
