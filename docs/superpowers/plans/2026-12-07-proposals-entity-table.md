# Proposals Entity Table Implementation Plan (DV8 · records R3)

> **For agentic workers:** build task by task with `/implement #360` (or superpowers:subagent-driven-development). Steps use checkbox (`- [ ]`) syntax for tracking.

**Issue:** #360 (DV8: proposals on a field list with an entity table, records R3), a plan of the Data views epic, issue #354.

**Goal:** Proposals get a field list (`PROPOSAL_FIELDS`), a field-list read, an entity table hook (`useProposalsTable`) and a records table view with a contract column and an expanded row, composed through `EntityRecordsTable` like customers, meetings and projects. `PastProposalsTable`, its two legacy configs and the last callers of `buildFilterWhere` / `buildOrderBy` go. `fromPaginatedQuery` **stays**: campaign leads keeps the old read (records ruling D57).

**Architecture:** One field list per entity is the data layer; every view of the entity is configuration on top of it (owner, 2026-12-07: every entity's records render as a table by default, with other views of the same records swapped in Notion-style). Concretely:

| Layer | Proposals piece | Reused by a later kanban, calendar or card view? |
|---|---|---|
| Field list + SQL | `PROPOSAL_FIELDS` (`core/dal/proposal-fields.ts`), `PROPOSAL_FIELD_SQL` (`core/dal/server/proposal-field-sql.ts`) | Yes, unchanged: `status` is a multi-select over `proposalStatuses` (kanban columns), `createdAt` / `sentAt` are date ranges (a calendar's `{ kind: 'date', field }`), the dashboard already uses `{ kind: 'first' }` |
| Read | `listProposals` on `fieldListInput(PROPOSAL_FIELDS, { pagination: true })` | Yes for page, date and first windows. A whole-list kanban adds one procedure on `fieldListInput(PROPOSAL_FIELDS, { pagination: false })` over the same SQL, as the pipeline board does |
| Status change | `useProposalStatusChange()` (module hook): today's approve-then-create-project behaviour, in one place | Yes: a kanban drop calls the same `changeStatus`; the approval-route work replaces this one hook |
| Actions | `useProposalActionConfigs` (table rows), `ProposalActionsHost` (card bodies) | Both exist today |
| Row → card | `mapProposalRowToCardData` moves into the module | Yes, a card list renders `ProposalOverviewCard` from it |
| Table | `useProposalsTable(tableView, { renderExpandedRow })` on `useEntityTable` | Table only, by design (D45: the hook is the table's wiring) |
| Table view | `PROPOSALS_RECORDS_TABLE_VIEW` (static constant, prefix `pp`, tableId `proposals`) | n/a |
| Orchestration | `ProposalsRecordsTable`, `ProposalsRecordsView`, `proposal-row-panel/` in `features/records-management` | n/a |

**Tech Stack:** Next.js 15 App Router, tRPC v11, TanStack Query and Table, nuqs, Zod 4, Drizzle, CASL, shadcn/ui, pnpm, `tsx` (throwaway `node:test` files), Playwright (read-only checks).

**Sources and which one wins.** Records tracker `docs/plans/2026-09-26-records-management-epic.md`: R3 and rulings D2, D3, D4, D29, D36, D44, D45, D46, D49, D50, D51, D57, D59, D62, D64–D66; data-views tracker `docs/plans/2026-10-12-data-views-epic.md` (DV8 row, §1, §5 hazards, §6 carried checks); bulk spec `docs/superpowers/specs/2026-09-28-records-bulk-actions-and-entity-tables-design.md` §6; data-view spec `docs/superpowers/specs/2026-10-07-data-view-surface-design.md` §2–§4 (the sister plan's last task deletes it and re-points citations to the data-views tracker §3; if it is gone, read the tracker and `src/shared/components/data-view/core/ui/`). The two plans cite each other (records ruling D75). The code read at `origin/main@bfccba5fa` (2026-12-07) is the source of truth. Where the docs disagree with the rulings or the code, this plan follows the rulings and the code:

- ⚠️ Stale ref: bulk spec §6 promotes **Approve** in the expanded row; **D50** forbids an Approve action until the approval-route work. Not built.
- ⚠️ Stale ref: bulk spec §6 composes `RecordsPageShell`, deleted in DV4; this plan composes `EntityRecordsTable` (D65, data-view spec §4).
- ⚠️ Stale ref: bulk spec §6 has a **Customer pane** (`RecordCustomerPane`); **D51** puts the customer in the first column and builds no customer pane. The proposals Proposal cell already shows the customer under the label.
- ⚠️ Stale ref: the DV8 row of the data-views tracker and issue #360's body say DV8 "ends `fromPaginatedQuery`"; **D57** keeps it for campaign leads. The tracker row also says "after the approval-route session"; **D50** builds DV8 before it.
- ⚠️ Stale ref: bulk spec §6 includes bulk delete (D33). Bulk selection is DV9 (issue #361), last, after the lifecycle delete guards (records §3.2). Not here.
- Another agent is correcting the tracker and the specs on `main` today; re-read them before Task 0 and stop if a ruling below changed.

**Order.** The tracker lists DV8 after DV6 and leaves "DV8 before DV6?" open. Nothing in this plan depends on DV5 or DV6 (§ Shared parts and sister plans). DV8 depends only on DV3, DV3a, DV4 (all on `main`).

---

## Owner confirms

New names and behaviours, each with a recommendation. `GLOSSARY.md` was checked first: none of these collide with an entry.

1. **`CreateProjectModal` and `CreateProjectForm` move to `src/shared/modules/projects/core/components/`** (from `features/customer-pipelines/ui/components/`), path-only plus one type import. Reason: the status change moves into a module hook (item 2), and shared code never imports `features/` (D9). Projects own project creation (D25). The approval-route work later deletes them (D35, D38) from the new path. **Recommend: yes.** If declined, the status change stays in `features/records-management/hooks/` and is passed into `useProposalsTable` as an option, and a later kanban in another feature cannot reuse it.
2. **`useProposalStatusChange()` holds today's approve-then-create-project behaviour**, and `useProposalsTable` calls it. D50 says "moved into the entity table hook as the one place the approval session later replaces"; this keeps it one place but lets a later kanban or card view call it too (owner direction 2026-12-07). Behaviour unchanged. **Recommend: yes.**
3. **Assign Rep leaves the proposals table** (row menu and expanded row), per D44 ("Assign rep dropped: it only navigates to the editor", which Edit already does). Other surfaces (kanban cards, the cockpit) keep it until the owner says otherwise. **Recommend: table only.**
4. **The Scope and price pane is a `ProposalOverviewCard`, so clicking it opens the proposal** (the root owns its click and takes no override, by design). Bulk spec §6 asked for the pane "without the card root's open-on-click"; the click does what the View button above it does. **Recommend: accept.** The alternative is a separate scope list component outside the compound.
5. **Two sort-only fields appear in the phone Sort sheet**, because the toolbar lists every sortable field: `contractSentAt` as **"Contract sent"** (the Contract column's header sort) and `sentRecency` as **"Last sent"** (sent date, or created date when never sent; the dashboard's Sent section uses it). **Recommend: these labels.**
6. **Contract states and copy** (D36, D44): `none` · `draft` (envelope made, not sent) · `sent` · `viewed` · `signed` · `declined`, precedence signed > declined > viewed > sent > draft. A stamp older than `contractSentAt` belongs to a recalled or discarded envelope and is ignored (recall and discard clear only `contractEnvelopeId` and `contractSentAt`, `contracts.service.ts:99-104,131-136`). Labels: Draft, Sent, Viewed, Signed, Declined; the cell shows "—" for none, the pane "No contract sent". **Recommend: yes.**
7. **`buildFilterWhere` and `buildOrderBy` are deleted with their last caller** (`src/shared/dal/server/lib/query/filters.ts`, `sort.ts`; `listProposals` is the only importer on 2026-12-07). `loadPaginatedQueryInput`, `paginatedQueryInput`, `usePaginatedQuery` and `fromPaginatedQuery` stay for campaign leads (D57). Non-defensive migration: the old path goes with its last consumer. **Recommend: yes.** If declined, DV9's last step deletes them.
8. **New names:** `PROPOSAL_FIELDS`, `PROPOSAL_FIELD_SQL`, `useProposalsTable`, `UseProposalsTableOptions`, `PROPOSALS_RECORDS_TABLE_VIEW`, `ProposalColumnKey`, `getContractState`, `ProposalOverviewCard.Scopes` (all proposed in bulk spec §2, which the owner approved "with all recommendations" 2026-09-29); and, new here: `useProposalStatusChange`, `ContractState`, `ContractStateBadge`, `CONTRACT_STATE_BADGES`, `PROPOSAL_KIND_LABELS`, `toSowSummary`, `ProposalsRecordsTable`, `ProposalRowPanel` and its parts (`ProposalRowActionBar`, `ProposalRowDetails`, `ProposalContractPane`, `ProposalScopePane`), `DASHBOARD_AWAITING_PROPOSALS_QUERY` and `DASHBOARD_SENT_PROPOSALS_QUERY` (replace the builder functions `awaitingProposalsInput` / `sentProposalsInput`, as `DASHBOARD_ACTIVE_PROJECTS_QUERY` does for projects). **Recommend: yes.**
9. **`PROPOSALS_RECORDS_TABLE_VIEW` lives in the proposals module** (`src/shared/modules/proposals/core/constants/`), as customers' does, not beside projects' in `features/records-management/constants/`. Reason: the analytics hygiene links build `pp_` deep links into this page, and once filter rules (issue #309, FR4) ship they build them from the config (`dataViewHref`), which a feature may not import from another feature. **Recommend: yes.**
10. **The expanded row reads two new things in the list read**: the rep (owner name and image, a join on `user`) and the source meeting's date, type and outcome (the `meetings` join already exists). Bulk spec §6 asked for both; no schema change. **Recommend: yes.**
11. **Behaviour changes a user can see** (all improvements; each is a review flow):
    - a row click expands the row (D2); today it does nothing;
    - the **Seen** column really sorts by views (today `viewCount` is not in the server's sort map and silently falls back to Created);
    - search escapes `%` and `_` (`buildSearchWhere`), so `?pp_q=%` no longer matches every row;
    - a bad `pp_status` or `pp_kind` member in a URL drops alone (static options validate per member) instead of reaching the server.
    **Recommend: accept.**
12. **Without an expanded row, a row click opens the proposal's edit page** (`ROOTS.dashboard.proposals.byId`), as `useProposalsTable`'s fallback, like projects opens the project. Only a future table view without an expanded row sees it. **Recommend: yes.**

---

## Shared parts and sister plans

- **Sister plan, written in parallel:** DV5 and DV6, calendars and pipeline kanban (issues #358, #359), `docs/superpowers/plans/2026-12-07-data-view-calendars-and-kanban.md`. It owns every change to the shared parts (a `Body` opt-out of the stale dim; the kanban's empty state onto `DataView.Empty`). **DV8 changes no file under `src/shared/components/data-view/`** and needs no shared-part change: the records page uses `DataView.Body empty` through `EntityRecordsTable` exactly as customers does. If the sister plan changes `Body`'s defaults (not its opt-out), re-run Task 4's states check.
- **Files both plans edit:** none in `src/` (the sister plan says the same). Its dashboard work is `dashboard-meetings-hub.tsx` only; this plan's dashboard edits are the proposals configs and their callers. Its `body.tsx` change adds an opt-out prop the records tables do not pass, so their class string is unchanged. `scripts/perf/page-probe.mjs` is edited only here (the sister plan runs existing keys). Both plans write their own tracker rows on `main`: re-read live before each write.
- **Root cause found 2026-12-07, issue #425 (table skeleton rows don't match real rows):** each table passes a hand-measured `skeletonRowClassName` and the skeleton always draws 5 rows, while a real row's height depends on the viewer's edit rights (a date-picker cell is taller than plain text). The recommended fix is one declared row height in the shared table, applied to real and skeleton rows alike, and skeleton rows equal to the page size. If issue #425 lands first, Task 3 Step 9 is dropped.
- **The table skeleton investigation** (data-views tracker hazard H7): it was open on the shared table data view's loading skeleton (rows the wrong height on the customers records page on prod). Proposals inherits that skeleton (`data-table-body.tsx`). This plan keeps `skeletonRowClassName` as a measured per-entity height (Task 3 Step 9) and **does not fix the shared skeleton**. If that investigation changes how the height is set (for example, measured rows instead of a class), Task 3 Step 9 follows its outcome instead.
- **Filter rules, issue #309 (FR4 · FR5),** lane `.worktrees/filter-rules`, branch `feat/filter-rules`, plan `docs/superpowers/plans/2026-10-23-filter-rules-core-and-builder.md` on that branch. Its built code so far is FR0 only (`valuesInGroups`, `meetingSits`, `meetingOutcomeSentiments`; `stagesForBuckets` removed); FR4 and FR5 are planned, not built. How `PROPOSAL_FIELDS` fits its shape:
  - `PROPOSAL_FIELDS` uses only the helpers FR keeps (`multiSelect`, `select`, `dateRange`, `numberRange`, `boolean`, `fixedOnly`) and no runtime option source, so FR's role gate (`filterableIds`) leaves every proposals field open to whoever may read proposals; no `canFilter` is needed. A number-range rule reads "is between" (FR R12).
  - FR4 changes `FIELD_SQL.where(input.filters)` to `FIELD_SQL.where(input, ctx.actor.ability)` and `orderBy(sort)` to `orderBy(sort, ctx.actor.ability)`. Whichever of FR4 and DV8 lands second updates `listProposals`' two lines; FR's Task 0 inventory gains one read site.
  - FR4 moves every field-list view's filters into one URL key (`pp_f`) and drops the old flat keys with no compatibility layer (its O9). Its plan says "Proposals and campaign leads stay on `mode: 'flat'` until DV8 / DV9" and "the `pp_*` hygiene links stay until DV8". After DV8, proposals is a field-list view, so it is **not** flat any more: FR4 covers it like customers. If DV8 lands first, tell the FR lane that its proposals exemption and its hygiene-links carve-out are gone (the two proposals links in `features/analytics/lib/hygiene-links.ts` then move to `dataViewHref` in FR's own task). If FR4 lands first, Task 2 Step 11 moves them.
  - FR's R10 keeps `FilterControlField` for the flat bodies; after DV8 the only flat body is campaign leads.
- **PR #298 (homeowner proposal page and reps' edit page)**, branch `feat/proposal-page`, draft into `main`; `feat/edit-proposal-layout-2` carries the same changes to these files and has no PR. It changes `PROPOSAL_ACTIONS` (Copy Link (Email) and (SMS) become items of a `copyLink` group; labels change), `useProposalActionConfigs` (the group, two new optional overrides), and `ProposalOverviewCard` (the root ignores clicks from portals; `Actions` gains `roles` / `show` / `hide`; a `SentAt` part). Effects here: Task 3's action bar promotes `shareByEmail` today, or `copyLink` if #298 merged first (Task 3 Step 6 says how to tell); Task 1's new `Scopes` part merges beside its `SentAt`. Neither touches the list read.
- **The #285 permissions lane, part 4**, `refactor/285-refactor-permissions-casl-scope-compiler` (locked worktree `.worktrees/issue-285`, base `eff6ff23f`, 2026-10-13), not on `main`. It edits `PastProposalsTable` (the created-date picker only for a viewer who may change `createdAt`), the registry's Created cell (date without picker when no handler), `useProposalActionConfigs` (Delete hidden by status), `getFullView`, the business router and `create-project-form.tsx`. DV8 deletes `table/index.tsx` and moves `create-project-form.tsx` (item 1). When #285 part 4 rebases, its created-date gate goes into `useProposalsTable`'s meta (the customers hook's pattern: `ability.can('update', 'Proposal', 'createdAt')`) and its form edit applies at the new path. On `main` today agents hold `update Proposal` with no field limit (`rules/agent.ts:25`), so DV8 needs no gate.

---

## Global Constraints

- **Lane:** one worktree off the epic branch `OlisDevSpot/Epic-Data-views`, opened from the epic home as an Orca child (`docs/agents/shipping.md`, Open the lane): worktree `.worktrees/360-proposals-entity-table`, branch `feat/360-proposals-entity-table`, PR into `OlisDevSpot/Epic-Data-views` with `Refs #360`, `Merge with: Squash`, `Schema change: no`. Never commit on `main` or in the epic home.
- **Verification per task:** `pnpm tsc`, `pnpm lint`, `pnpm theme:check` (the commit gate runs all three). **Never `pnpm build`.** There is no test suite: pure functions get throwaway `node:test` files under `.superpowers/sdd/2026-12-07-proposals-entity-table/tests/` (git-ignored), run from the worktree root with `pnpm exec tsx --test <file>`; a file that imports a `server-only` module runs with `NODE_OPTIONS=--conditions=react-server`. Each test file carries `// eslint-disable-next-line test/no-import-node-test -- tests run on node:test via tsx; vitest is not installed` above `import { describe, it } from 'node:test'`. Never commit them.
- **No schema change.** Nothing here needs one. If a step seems to, stop and report it: schema is a hard gate.
- **No database writes for testing, dev included.** Browser checks never confirm a delete, duplicate, status change or created-date pick. A write is checked only on a row the owner names, or by code read.
- **Dev server:** only Oliver starts one. Agents run `ss -ltnp` and use the review slot (`pnpm review feat/360-proposals-entity-table` from the main checkout points `.worktrees/review` at the lane, served on :3001) or the lane's Vercel preview. If nothing answers, stop and ask Oliver.
- **Shared tree:** never `git stash`, `checkout`, `restore`, `reset`, `clean`, `commit --amend`, rebase or force-push. Before editing a file, `git status --short <file>`: changes you did not make → stop and ask. Add new files with `git add -- <path>`, then commit as a separate Bash call with an explicit pathspec (`git commit -m "…" -- <paths>`), message `type(scope): subject` ending `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Before each commit, `git fetch` and merge `origin/feat/360-proposals-entity-table` if it exists. After any scripted edit, `git diff --shortstat -- <file>`.
- **Edits are exact.** Each "replace" names text that is in the file at `bfccba5fa`. If it is not there, re-read the file: another lane changed it. Do not guess.
- **Code rules** (memory `coding-conventions.md`, verified against the files named): one component per file, named exports, `@/` imports, constants in `constants/`, pure helpers in `lib/`, only DAL files import `db`. Comments say why, never what, and never cite a plan, spec, task, ruling or issue (strip any such note from a snippet before pasting it). Entity UI is composed from existing compounds and action configs (D4, memory `feedback-reuse-entity-compound-components.md`); reads go through the existing procedures (memory `feedback-reuse-existing-api-surface.md`).
- **Render rules** (`data-table.tsx` meta doc, records-isolation): meta function entries are event callbacks that take the row, never close over `query.rows`; action arrays come from `useStableCallbacks` (inside `useProposalActionConfigs`) or a `useMemo` over that stable array.
- **URL and saved state stay:** prefix `pp`, tableId `proposals`, the same eight toolbar filter ids, page size 20 with `DEFAULT_RECORDS_PAGE_SIZE_OPTIONS`. Old bookmarks and the analytics hygiene links keep working; saved column layouts (`dt.proposals`) keep working and gain the Contract column.
- **Never total proposals** (D3): no sum of prices anywhere, the count is a record count.
- **Hydration (data-views H3):** the table view and the dashboard configs are static constants imported by both the server loader and the client hook.

## Review Focus

1. **The records page shows the same rows as before for the same URL**, for every filter and sort that existed, as the super-admin and as an agent (an agent sees only proposals on meetings they take part in, `rules/agent.ts:23`). Pinned by Task 0's baseline and Task 4 Step 2's comparison.
2. **The dashboard's two proposals sections and the "awaiting signature" count are unchanged**, and the page's prefetch and the client read share one key (no second request on load). Pinned by Task 4 Step 2 (reads per load) and Step 3 (hydration parity warnings in the console).
3. **Approving from the Status cell behaves as today:** with a project on the meeting it approves in place; without one it opens "New project — <customer>"; after the project is created the proposal is approved and the toast links to the project. Code read only (a write), plus opening the modal and closing it without submitting.
4. **A contract stamp left over from a recalled envelope never decides the state.** Pinned by Task 1 Step 1's test cases.
5. **Expanding a row re-renders one row; opening a dialog re-renders none** (records probe), and **a return to the tab shows cached rows without dimming** (carried instant-return checks). Pinned by Task 4 Step 4.
6. **The status-change callback no longer depends on the rows.** Today `handleStatusChange` lists `pagination.rows` in its dependencies, so every refetch gives the table a new `meta` and re-renders every row; the new meta entries take the row. Pinned by the records probe after a background refetch (Task 4 Step 4).

## File map

| Task | Files |
|---|---|
| 0 Preconditions, baseline | none changed; workspace `.superpowers/sdd/2026-12-07-proposals-entity-table/`; `scripts/perf/page-probe.mjs` (one `PAGES` entry) |
| 1 Pure pieces | new `src/shared/modules/proposals/core/lib/get-contract-state.ts`, `core/constants/contract-state-badges.ts`, `core/components/contract-state-badge.tsx`, `core/lib/to-sow-summary.ts`, `core/constants/proposal-kind-labels.ts` · moved `src/features/agent-dashboard/lib/map-proposal-row-to-card-data.ts` → `src/shared/modules/proposals/core/lib/map-proposal-row-to-card-data.ts` · `src/features/agent-dashboard/ui/components/dashboard-proposal-card.tsx` · `src/shared/modules/proposals/core/components/overview-card.tsx` (`Scopes` part) |
| 2 Field list, read, table, page | new `src/shared/modules/proposals/core/dal/proposal-fields.ts`, `core/dal/server/proposal-field-sql.ts`, `core/hooks/use-proposal-status-change.tsx`, `core/components/proposals-table/use-proposals-table.tsx`, `core/constants/proposals-records-table-view.ts`, `src/features/records-management/ui/components/proposals-records-table.tsx` · moved `src/features/customer-pipelines/ui/components/create-project-{modal,form}.tsx` → `src/shared/modules/projects/core/components/` · modified `src/shared/modules/proposals/core/dal/server/queries.ts`, `core/lib/columns-registry.tsx`, `src/features/records-management/ui/views/proposals-records-view.tsx`, `src/app/(frontend)/dashboard/(records)/proposals/page.tsx`, `src/features/agent-dashboard/constants/dashboard-queries.ts`, `src/features/agent-dashboard/ui/components/{dashboard-proposal-section,dashboard-proposals,dashboard-snapshot-strip}.tsx`, `src/app/(frontend)/dashboard/(home)/page.tsx`, `src/shared/dal/client/lib/from-paginated-query.ts` (comment) · deleted `src/features/proposal-flow/ui/components/table/index.tsx`, `src/features/proposal-flow/constants/{proposals-table-query-config,proposal-table-filter-config}.ts`, `src/shared/dal/server/lib/query/{filters,sort}.ts` (Owner confirms 7) |
| 3 Contract column, expanded row | `src/shared/modules/proposals/core/lib/columns-registry.tsx` · new `src/features/records-management/ui/components/proposal-row-panel/{index,proposal-row-action-bar,proposal-row-details,proposal-contract-pane,proposal-scope-pane}.tsx` · `src/features/records-management/ui/views/proposals-records-view.tsx` · `src/shared/modules/proposals/core/components/proposals-table/use-proposals-table.tsx` (skeleton height) |
| 4 Verify | none changed; review flows on the lane's board page |
| 5 Hand-off (docs, on `main` after merge) | `docs/plans/2026-09-26-records-management-epic.md` (R3 row, §3.1 ledger row), `docs/plans/2026-10-12-data-views-epic.md` (DV8 row, §7 last bullet), `GLOSSARY.md` (one clause), `docs/codebase-conventions/query-toolkit.md` (if Owner confirms 7), `src/shared/modules/proposals/core/DOCS.md` (if it names the old table) |

---

### Task 0: Preconditions and baseline

**Files:** none in `src/`. Workspace `.superpowers/sdd/2026-12-07-proposals-entity-table/` (git-ignored).

- [ ] **Step 1: Owner rulings.** Confirm the owner has ruled on every Owner confirms item (1–12). Record each answer in `.superpowers/sdd/2026-12-07-proposals-entity-table/progress.md`. Where an item was declined, follow its "if declined" text.

- [ ] **Step 2: Base and neighbours.** In the lane worktree:
  ```bash
  git log --oneline -1
  git merge-base --is-ancestor ad317ddf9 HEAD && echo DV3-DV4-in
  git -C /home/olis-solutions/olis-v3/nextjs/tri-pros-website log --oneline origin/main -1
  gh pr view 298 -R OlisDevSpot/tri-pros-website --json state,mergedAt
  git -C /home/olis-solutions/olis-v3/nextjs/tri-pros-website log origin/main --oneline -- src/shared/dal/lib/query/filter-rule-tree.ts | head -1
  ```
  Expected: `DV3-DV4-in`. Record in the ledger: whether PR #298 has merged (decides Task 3 Step 6), and whether FR4 is on `main` (a non-empty last line decides Task 2 Steps 4 and 11). Re-read the sister plan's "shared parts" section if the file exists by now.

- [ ] **Step 3: The files this plan touches are clean and as read.** Run `git status --short` over every path in the File map. Then:
  ```bash
  grep -n "pagination.rows, updateProposal" src/features/proposal-flow/ui/components/table/index.tsx
  grep -n "buildFilterWhere\|buildOrderBy" -r src --include=*.ts --include=*.tsx -l
  grep -rn "CreateProjectModal\|create-project-form" src --include=*.ts --include=*.tsx -l
  grep -rn "PROPOSALS_TABLE_QUERY_CONFIG\|PROPOSAL_FILTER_CONFIG\|PastProposalsTable\|awaitingProposalsInput\|sentProposalsInput\|mapProposalRowToCardData" src -l
  ```
  Expected: one line from the first; `src/shared/modules/proposals/core/dal/server/queries.ts` plus the two helper files from the second; the modal, form and `table/index.tsx` from the third; the importer list for the fourth matches this plan's File map (`table/index.tsx`, the two configs, `proposals-records-view.tsx`, the proposals `page.tsx`, `dashboard-queries.ts`, `dashboard-proposals.tsx`, `dashboard-snapshot-strip.tsx`, `(home)/page.tsx`, `map-proposal-row-to-card-data.ts`, `dashboard-proposal-card.tsx`). Anything else: stop and add it to the plan's scope with the owner.

- [ ] **Step 4: Copy the carried check scripts.** The instant-return and states checks live in the main checkout's git-ignored workspace and are not in a new worktree:
  ```bash
  W=.superpowers/sdd/2026-12-07-proposals-entity-table
  mkdir -p $W/tests
  cp /home/olis-solutions/olis-v3/nextjs/tri-pros-website/.superpowers/sdd/2026-10-13-data-view-phase-1/check-{lib,states,return,error-return}.mjs $W/
  grep -n "proposals" $W/check-*.mjs | head
  ```
  Expected: `check-return.mjs`, `check-error-return.mjs` and `check-states.mjs` already list `/dashboard/proposals`. If one doesn't, add the proposals path to its list in the copy (a tool, not app code).

- [ ] **Step 5: A probe entry for proposals.** `scripts/perf/page-probe.mjs` has no proposals entry. Add one beside `meetings` in `PAGES` (a committed script, so it rides in Task 2's commit):
  ```js
  'proposals': { path: '/dashboard/proposals', link: '/dashboard/proposals', item: 'tbody tr[data-proposal-row]', htmlMarker: 'data-proposal-row', cardNames: ['TableRow'] },
  ```

- [ ] **Step 6: Baseline, before any edit.** Confirm the review slot or the dev server answers (`ss -ltnp | grep -E ':300[01]'`; none → stop and ask Oliver). Ask the owner for one agent account that reads some proposals; export it as `AGENT=<email>` for the session and never write it into a committed file. Then, read-only:
  ```bash
  W=.superpowers/sdd/2026-12-07-proposals-entity-table
  node scripts/perf/page-probe.mjs proposals > $W/page-probe-before.txt
  node scripts/perf/records-probe.mjs /dashboard/proposals > $W/records-probe-before.txt
  node $W/check-return.mjs > $W/return-before.txt
  node $W/check-error-return.mjs > $W/error-return-before.txt
  ```
  And capture, with Playwright through `/api/dev/playwright-session` (`&as=<email>` for the agent, never `&role=`; never print `.env.local` or a URL with `secret=`), for the super-admin and the agent, at 1440 px and 390 px, light and dark: `/dashboard/proposals` with each of these URLs, recording the column headers, the page-1 row texts, and the `proposalsRouter.business.list` request's input and returned ids and total:
  - no params; `?pp_sort=price&pp_dir=desc`; `?pp_sort=label&pp_dir=asc`; `?pp_sort=sentAt&pp_dir=desc`; `?pp_sort=viewCount&pp_dir=desc` (today this silently orders by Created);
  - `?pp_status=sent,approved`; `?pp_kind=additional-work`; `?pp_pipeline=projects`; `?pp_price={"min":10000,"max":50000}`; `?pp_createdAt={"from":"2026-01-01"}`; `?pp_sentAt={"from":"2026-06-01"}`; `?pp_missingApprovedAt=true`; `?pp_noProject=true`;
  - `?pp_q=<a customer name with rows>`; `?pp_p=2`; `?pp_ps=50`;
  - the two analytics hygiene links (`hygieneHref('undatedSales', …)`, `hygieneHref('newSalesWithoutProject', …)` in `features/analytics/lib/hygiene-links.ts`);
  - and `/dashboard` (home): the two proposals sections' rows and the "awaiting signature" chip count.
  The DV4 capture script (git history: `git show a6548d23e:docs/superpowers/plans/2026-10-05-customers-entity-table-and-fixed-filters-part-2.md`, Task 1 Step 1) is the model; set `LIST_READS` to `['proposalsRouter.business.list']`. Save as `$W/baseline-<who>.json` plus screenshots. Note console errors already present: they are the baseline.

---

### Task 1: Pure pieces (contract state, scope summary, the card mapper, the Scopes part)

**Files:**
- Create: `src/shared/modules/proposals/core/lib/get-contract-state.ts`
- Create: `src/shared/modules/proposals/core/constants/contract-state-badges.ts`
- Create: `src/shared/modules/proposals/core/components/contract-state-badge.tsx`
- Create: `src/shared/modules/proposals/core/lib/to-sow-summary.ts`
- Create: `src/shared/modules/proposals/core/constants/proposal-kind-labels.ts`
- Move: `src/features/agent-dashboard/lib/map-proposal-row-to-card-data.ts` → `src/shared/modules/proposals/core/lib/map-proposal-row-to-card-data.ts`
- Modify: `src/features/agent-dashboard/ui/components/dashboard-proposal-card.tsx` (import path)
- Modify: `src/shared/modules/proposals/core/components/overview-card.tsx` (new `Scopes` part)

**Interfaces produced:**
- `type ContractState = 'none' | 'draft' | 'sent' | 'viewed' | 'signed' | 'declined'`
- `getContractState(proposal: ContractFields): { state: ContractState, at: string | null, events: { sent, viewed, signed, declined: string | null } }`
- `CONTRACT_STATE_BADGES: Record<Exclude<ContractState, 'none'>, { label: string, className: string }>`
- `ContractStateBadge({ state, className? })`
- `toSowSummary(sow: ProjectSection['data']['sow']): SowTradeScope[]`
- `PROPOSAL_KIND_LABELS: Record<ProposalKind, string>`
- `mapProposalRowToCardData(row, timeSince?)` at its new path, body unchanged except `sowSummary: toSowSummary(sow)`
- `ProposalOverviewCard.Scopes({ className? })`

- [ ] **Step 1: Test `getContractState` first.** Create `.superpowers/sdd/2026-12-07-proposals-entity-table/tests/get-contract-state.test.ts` with cases (use Postgres-shaped strings, `'2026-10-14 19:00:00+00'`, as the list read returns them):
  1. no envelope id, every stamp null → `none`, `at` null;
  2. no envelope id, `contractSignedAt` set (left from a removed envelope) → `none`;
  3. envelope id, nothing sent → `draft`;
  4. envelope id, sent → `sent`, `at` = sent;
  5. sent then viewed after it → `viewed`;
  6. viewed **before** sent (left from a recalled envelope) → `sent`, `events.viewed` null;
  7. declined before sent (declined, recalled, resent) → `sent`, `events.declined` null;
  8. signed after sent, also viewed → `signed`, `at` = signed;
  9. declined after sent → `declined`.
  Run `pnpm exec tsx --test <file>`: it fails (no module).

- [ ] **Step 2: Implement it.** `src/shared/modules/proposals/core/lib/get-contract-state.ts`:
  ```ts
  import type { Proposal } from '@/shared/db/schema/proposals'

  export type ContractState = 'none' | 'draft' | 'sent' | 'viewed' | 'signed' | 'declined'

  type ContractFields = Pick<Proposal, 'contractEnvelopeId' | 'contractSentAt' | 'contractViewedAt' | 'contractSignedAt' | 'contractDeclinedAt'>

  export interface ContractStateResult {
    state: ContractState
    at: string | null
    events: { sent: string | null, viewed: string | null, signed: string | null, declined: string | null }
  }

  const NO_EVENTS = { sent: null, viewed: null, signed: null, declined: null }

  export function getContractState(proposal: ContractFields): ContractStateResult {
    if (!proposal.contractEnvelopeId) {
      return { state: 'none', at: null, events: NO_EVENTS }
    }
    const sent = proposal.contractSentAt
    // Recall and discard clear only the envelope id and the sent stamp, so an older stamp belongs to an envelope that is gone.
    const current = (stamp: string | null) => (stamp && (!sent || new Date(stamp).getTime() >= new Date(sent).getTime()) ? stamp : null)
    const events = { sent, viewed: current(proposal.contractViewedAt), signed: current(proposal.contractSignedAt), declined: current(proposal.contractDeclinedAt) }
    if (events.signed) {
      return { state: 'signed', at: events.signed, events }
    }
    if (events.declined) {
      return { state: 'declined', at: events.declined, events }
    }
    if (events.viewed) {
      return { state: 'viewed', at: events.viewed, events }
    }
    if (sent) {
      return { state: 'sent', at: sent, events }
    }
    return { state: 'draft', at: null, events }
  }
  ```
  Re-run the test: 9/9 pass.

- [ ] **Step 3: The badge.** `core/constants/contract-state-badges.ts` (tones as `getEnvelopeStatusBadge` uses them, `src/shared/components/contract-status-panel/lib/get-status-badge.ts`; no raw palette, `pnpm theme:check` enforces it):
  ```ts
  import type { ContractState } from '@/shared/modules/proposals/core/lib/get-contract-state'

  import { toneClasses } from '@/shared/constants/status-tones'

  export const CONTRACT_STATE_BADGES: Record<Exclude<ContractState, 'none'>, { label: string, className: string }> = {
    draft: { label: 'Draft', className: 'border-border bg-muted text-muted-foreground' },
    sent: { label: 'Sent', className: toneClasses('pending').fill },
    viewed: { label: 'Viewed', className: toneClasses('attention').fill },
    signed: { label: 'Signed', className: toneClasses('success').fill },
    declined: { label: 'Declined', className: toneClasses('danger').fill },
  }
  ```
  `core/components/contract-state-badge.tsx`: a `Badge` (`@/shared/components/ui/badge`) with `cn('text-xs', CONTRACT_STATE_BADGES[state].className, className)` and the label; props `{ state: Exclude<ContractState, 'none'>, className?: string }`. Check both schemes in Task 4 (memory `feedback-no-mechanical-surface-sweeps.md`).

- [ ] **Step 4: `toSowSummary` and the mapper's move.** Create `core/lib/to-sow-summary.ts` with the derivation now inline in the mapper (`map-proposal-row-to-card-data.ts:20-25`):
  ```ts
  import type { ProjectSection, SowTradeScope } from '@/shared/modules/proposals/core/types'

  export function toSowSummary(sow: ProjectSection['data']['sow']): SowTradeScope[] {
    return sow
      .filter(section => Boolean(section.trade.label))
      .map(section => ({
        trade: section.trade.label,
        scopes: section.scopes.filter(scope => Boolean(scope.label)).map(scope => ({ id: scope.id, label: scope.label })),
      }))
  }
  ```
  Move the mapper file with `git mv`, replace its inline derivation with `const sowSummary = toSowSummary(sow)`, keep its doc comment's "why" (the list ships `projectJSON`), and re-point `dashboard-proposal-card.tsx`'s import to `@/shared/modules/proposals/core/lib/map-proposal-row-to-card-data`. The profile's own parse (`src/shared/entities/meetings/dal/server/meetings-with-proposals.ts:65-82`) reads untyped JSON text from SQL and stays as it is: a different input, not a copy.

- [ ] **Step 5: Kind labels.** `core/constants/proposal-kind-labels.ts`:
  ```ts
  import type { ProposalKind } from '@/shared/constants/enums/proposals'

  export const PROPOSAL_KIND_LABELS: Record<ProposalKind, string> = {
    'initial-sale': 'Initial sale',
    'additional-work': 'Additional work',
  }
  ```
  Today's filter labels, kept. If FR4 (Title Case option labels, its O13) is on `main` by now, use `Initial Sale` / `Additional Work`.

- [ ] **Step 6: The `Scopes` part.** In `overview-card.tsx`, after `Trades` (or after #298's `SentAt` if it merged), add a part that groups `sowSummary` by trade (two SOW sections may share a trade, and the part keys by trade) and lists each trade with its scope labels, the same look as `ProjectScopesPane` (`features/records-management/ui/components/project-row-panel/project-scopes-pane.tsx:26-33`):
  ```tsx
  function Scopes({ className }: { className?: string }) {
    const { proposal } = useProposalOverviewCard()
    const trades = useMemo(() => {
      const scopesByTrade = new Map<string, string[]>()
      for (const section of proposal.sowSummary ?? []) {
        scopesByTrade.set(section.trade, [...(scopesByTrade.get(section.trade) ?? []), ...section.scopes.map(scope => scope.label)])
      }
      return [...scopesByTrade]
    }, [proposal.sowSummary])

    if (trades.length === 0) {
      return null
    }
    return (
      <ul className={cn('flex flex-col gap-2', className)}>
        {trades.map(([trade, scopes]) => (
          <li key={trade}>
            <span className="text-sm font-medium">{trade}</span>
            {scopes.length > 0 && <span className="block text-xs text-muted-foreground">{scopes.join(', ')}</span>}
          </li>
        ))}
      </ul>
    )
  }
  ```
  Add `Scopes` to the `Object.assign` export list.

- [ ] **Step 7: Gates and commit.** `pnpm tsc`, `pnpm lint`, `pnpm theme:check`. Then `git add -- <the five new files and the moved file>` and, as its own call, commit the Task 1 paths (including the old mapper path, now deleted): `feat(proposals): contract state, scope summary and the Scopes card part (#360)`.

---

### Task 2: The field list, the read, and every caller of it (one commit)

The read's input type changes, so every caller moves in the same commit: the records page onto the entity table hook, and the dashboard onto data-view configs. Nothing is committed until Step 13.

**Files:** see the File map's Task 2 row.

**Interfaces produced:**
- `PROPOSAL_FIELDS` (`core/dal/proposal-fields.ts`), `PROPOSAL_FIELD_SQL` (`core/dal/server/proposal-field-sql.ts`)
- `proposalListInputSchema = fieldListInput(PROPOSAL_FIELDS, { pagination: true })`, `ProposalListInput`, `ProposalListRow` (adds `meetingScheduledFor`, `meetingType`, `meetingOutcome`, `ownerName`, `ownerImage`)
- `useProposalStatusChange(): { changeStatus(proposal: StatusChangeTarget, status: ProposalStatus): void, dialogs: ReactNode }`
- `ProposalColumnKey = keyof typeof PROPOSAL_COLUMNS`; `ProposalTableMeta.onUpdateStatus?: (proposal: ProposalRow, status: ProposalStatus) => void`
- `UseProposalsTableOptions { renderExpandedRow?: RenderExpandedRow<ProposalRow> }`; `useProposalsTable(tableView: EntityTableView<ProposalColumnKey, typeof PROPOSAL_FIELDS>, options?)` → `{ query, visibility, dataTableProps, dialogs }`. No `fixed` option: D45 adds a prop only when a second table view needs it.
- `PROPOSALS_RECORDS_TABLE_VIEW`; `ProposalsRecordsTable({ renderExpandedRow? })`
- `DASHBOARD_AWAITING_PROPOSALS_QUERY`, `DASHBOARD_SENT_PROPOSALS_QUERY`

- [ ] **Step 1: The field list.** `src/shared/modules/proposals/core/dal/proposal-fields.ts` (isomorphic, like `projects/core/dal/project-fields.ts`). Ids are today's filter and sort ids, so URLs and the dashboard keep their keys; `customerId` and `meetingId` filters go (no caller passes them):
  ```ts
  import z from 'zod'

  import { proposalKinds, proposalStatuses } from '@/shared/constants/enums'
  import { boolean, dateRange, defineFieldList, fixedOnly, multiSelect, numberRange, select } from '@/shared/dal/lib/query/field-list'
  import { PIPELINE_LABELS } from '@/shared/domains/pipelines/constants/pipeline-registry'
  import { capitalize, formatAsDollars } from '@/shared/lib/formatters'
  import { PROPOSAL_KIND_LABELS } from '@/shared/modules/proposals/core/constants/proposal-kind-labels'

  /** Every filterable and sortable proposals field; each id is both the URL key suffix and the read's filter/sort key. */
  export const PROPOSAL_FIELDS = defineFieldList({
    label: { label: 'Proposal', sort: true },
    customerName: { label: 'Customer', sort: true },
    status: { label: 'Status', filter: multiSelect({ values: proposalStatuses, optionLabel: capitalize }), sort: true },
    kind: { label: 'Kind', filter: multiSelect({ values: proposalKinds, optionLabel: kind => PROPOSAL_KIND_LABELS[kind] }) },
    createdAt: { label: 'Created', filter: dateRange(), sort: true },
    sentAt: { label: 'Sent', filter: dateRange(), sort: true },
    pipeline: { label: 'Pipeline', filter: select({ values: ['projects', 'fresh', 'rehash', 'dead'], optionLabel: pipeline => PIPELINE_LABELS[pipeline] }) },
    // Covers kitchens and baths through whole-home remodels; $1k steps keep the URL tidy while dragging.
    price: { label: 'Price', filter: numberRange({ min: 0, max: 300_000, step: 1_000, formatValue: formatAsDollars }), sort: true },
    missingApprovedAt: { label: 'No approval date', filter: boolean() },
    noProject: { label: 'No project', filter: boolean() },
    contractSentAt: { label: 'Contract sent', sort: true },
    // Never-sent proposals fall back to their created date, as the dashboard card's "time since" does.
    sentRecency: { label: 'Last sent', sort: true },
    viewCount: { label: 'Seen', sort: true },
    awaitingSignature: { filter: fixedOnly(z.boolean()) },
    sentNoContract: { filter: fixedOnly(z.boolean()) },
  })
  ```

- [ ] **Step 2: The field SQL.** `src/shared/modules/proposals/core/dal/server/proposal-field-sql.ts`, ported from `listProposals`' closures (`queries.ts:156-231`). An empty multi-select never reaches its condition (`defineFieldSql` skips inactive values), so the old `v.length > 0` guards go:
  ```ts
  import { and, count, desc, eq, gte, inArray, isNotNull, isNull, lte, sql } from 'drizzle-orm'

  import { dateRangeCondition, defineFieldSql } from '@/shared/dal/server/lib/query/field-sql'
  import { customers } from '@/shared/db/schema/customers'
  import { meetings } from '@/shared/db/schema/meetings'
  import { proposalViews } from '@/shared/db/schema/proposal-views'
  import { proposals } from '@/shared/db/schema/proposals'
  import { PROPOSAL_FIELDS } from '@/shared/modules/proposals/core/dal/proposal-fields'
  import 'server-only'

  export const PROPOSAL_FIELD_SQL = defineFieldSql(PROPOSAL_FIELDS, {
    filter: {
      status: v => inArray(proposals.status, v),
      kind: v => inArray(proposals.kind, v),
      createdAt: v => dateRangeCondition(proposals.createdAt, v),
      sentAt: v => dateRangeCondition(proposals.sentAt, v),
      pipeline: v => (v === 'projects'
        ? sql`${meetings.projectId} IS NOT NULL`
        : and(sql`${meetings.projectId} IS NULL`, eq(meetings.pipeline, v))),
      // The filter is in dollars; the stored rollup is in cents.
      price: v => and(
        typeof v.min === 'number' ? gte(proposals.finalTcpCents, Math.round(v.min * 100)) : undefined,
        typeof v.max === 'number' ? lte(proposals.finalTcpCents, Math.round(v.max * 100)) : undefined,
      ),
      // An approved proposal with no approval date can't be placed in any month's sales.
      missingApprovedAt: v => (v ? isNull(proposals.approvedAt) : undefined),
      noProject: v => (v ? isNull(meetings.projectId) : undefined),
      awaitingSignature: v => (v
        ? and(isNotNull(proposals.contractSentAt), isNull(proposals.contractSignedAt), isNull(proposals.contractDeclinedAt))
        : undefined),
      // Partitions the active proposals with `awaitingSignature`: no overlap.
      sentNoContract: v => (v ? and(eq(proposals.status, 'sent'), isNull(proposals.contractSentAt)) : undefined),
    },
    sort: {
      label: proposals.label,
      // Needs the customers join, which the page query always has.
      customerName: customers.name,
      status: proposals.status,
      createdAt: proposals.createdAt,
      sentAt: proposals.sentAt,
      price: proposals.finalTcpCents,
      contractSentAt: proposals.contractSentAt,
      sentRecency: sql`coalesce(${proposals.sentAt}, ${proposals.createdAt})`,
      // The page query groups by proposal, so the aggregate is per row.
      viewCount: count(proposalViews.id),
    },
  }, { defaultOrder: [desc(proposals.createdAt)], tieBreaker: proposals.id })
  ```
  Behaviour notes for the reviewer: `dateRangeCondition` is the same inclusive `gte`/`lte` as before; `pipeline: 'leads'` is no longer accepted (the toolbar never offered it; the server returned no rows for it).

- [ ] **Step 3: Test the port.** `.superpowers/sdd/2026-12-07-proposals-entity-table/tests/proposal-field-sql.test.ts` (run with `NODE_OPTIONS=--conditions=react-server`): render `PROPOSAL_FIELD_SQL.where({...})` and `.orderBy(...)` with `new PgDialect().sqlToQuery(...)` and assert the SQL text and params for: `status: ['sent','approved']`; `status: []` → `undefined`; `price: { min: 10000 }` → one `>=` with `1000000`; `pipeline: 'projects'`; `pipeline: 'fresh'`; `awaitingSignature: true`; `awaitingSignature: false` → `undefined`; `orderBy(undefined)` → `created_at desc, id asc`; `orderBy({ sortBy: 'viewCount', sortDir: 'desc' })` → `count(...) desc nulls last, id asc`; `orderBy({ sortBy: 'sentRecency', sortDir: 'desc' })`.

- [ ] **Step 4: The read on the field list.** In `src/shared/modules/proposals/core/dal/server/queries.ts`:
  - Replace `proposalListFiltersSchema` and `proposalListInputSchema` (`:63-78`) with
    ```ts
    export const proposalListInputSchema = fieldListInput(PROPOSAL_FIELDS, { pagination: true })
    export type ProposalListInput = z.infer<typeof proposalListInputSchema>
    ```
  - Widen `ProposalListRow` with `meetingScheduledFor: string | null`, `meetingType: MeetingType | null`, `meetingOutcome: MeetingOutcome | null`, `ownerName: string | null`, `ownerImage: string | null` (types from `@/shared/constants/enums`).
  - In `listProposals`: delete the hand-written `searchWhere`, the `buildFilterWhere` block and the `buildOrderBy` block (`:150-233`), and build
    ```ts
    const where = and(
      permit(ctx, 'read', proposalServerSpec).sql,
      buildSearchWhere(input.search, [proposals.label, customers.name]),
      PROPOSAL_FIELD_SQL.where(input.filters),
    )
    const orderBy = PROPOSAL_FIELD_SQL.orderBy(input.sort)
    ```
    If FR4 is on `main` (Task 0 Step 2), use its signatures instead: `PROPOSAL_FIELD_SQL.where(input, ctx.actor.ability)` and `.orderBy(input.sort, ctx.actor.ability)`.
  - In the page query's `select`, add `meetingScheduledFor: meetings.scheduledFor`, `meetingType: meetings.meetingType`, `meetingOutcome: meetings.meetingOutcome`, `ownerName: user.name`, `ownerImage: user.image`; add `.leftJoin(user, eq(user.id, proposals.ownerId))` after the customers join; extend `.groupBy(...)` with `meetings.scheduledFor, meetings.meetingType, meetings.meetingOutcome, user.name, user.image`. The count query needs no `user` join (nothing filters on it).
  - Imports: drop `buildFilterWhere`, `buildOrderBy`, `paginatedQueryInput`, `dateRangeSchema`, `numberRangeSchema`, `pipelines`, and any `drizzle-orm` names left unused (`gte`, `lte`, `isNotNull`, `isNull`, `or`, `inArray` if so; `pnpm lint` lists them); add `buildSearchWhere` (`@/shared/dal/server/lib/query/search`), `fieldListInput` (`@/shared/dal/server/lib/query/field-list-input`), `PROPOSAL_FIELDS`, `PROPOSAL_FIELD_SQL`, `user` (`@/shared/db/schema/auth`).
  - `ProposalRow` in the registry is `AppRouterOutputs[...]['list']['rows'][number]`, so it picks the new fields up.

- [ ] **Step 5: The dashboard on data-view configs.** In `src/features/agent-dashboard/constants/dashboard-queries.ts`: replace `awaitingProposalsInput()` and `sentProposalsInput()` (`:64-82`) with two configs, and rewrite the file's opening comment's last sentence ("Proposals have no field list yet …") to say every module's config is checked against its entity's field list:
  ```ts
  /** Proposals awaiting the homeowner's signature: contract sent, unsigned and undeclined. */
  export const DASHBOARD_AWAITING_PROPOSALS_QUERY = {
    fields: PROPOSAL_FIELDS,
    paramPrefix: 'dpw',
    toolbar: [],
    defaultSort: { sortBy: 'contractSentAt', sortDir: 'desc' },
    // A proposal can be declined while its contract envelope still reads unsigned and undeclined; the envelope
    // alone would keep it listed as waiting for a signature.
    fixed: { awaitingSignature: true, status: OPEN_PROPOSAL_STATUSES },
    window: { kind: 'first', count: DASHBOARD_LIMITS.proposalsPerSection },
  } as const satisfies DataViewQueryConfig<typeof PROPOSAL_FIELDS>

  /** Proposals sent with no contract envelope yet, newest send first (created date when never sent), as the card's "time since" reads. */
  export const DASHBOARD_SENT_PROPOSALS_QUERY = {
    fields: PROPOSAL_FIELDS,
    paramPrefix: 'dps',
    toolbar: [],
    defaultSort: { sortBy: 'sentRecency', sortDir: 'desc' },
    fixed: { sentNoContract: true },
    window: { kind: 'first', count: DASHBOARD_LIMITS.proposalsPerSection },
  } as const satisfies DataViewQueryConfig<typeof PROPOSAL_FIELDS>
  ```
  Drop the `ProposalListInput` import; import `PROPOSAL_FIELDS`. Then:
  - `dashboard-proposal-section.tsx`: `input: DataViewInput<typeof PROPOSAL_FIELDS>` (as `dashboard-project-section.tsx:18`), its doc comment "The static input of the config the page prefetches, so the key matches (hydration parity)".
  - `dashboard-proposals.tsx`: `input={staticDataViewInput(DASHBOARD_AWAITING_PROPOSALS_QUERY)}` and `input={staticDataViewInput(DASHBOARD_SENT_PROPOSALS_QUERY)}`; update its doc comment's builder names.
  - `dashboard-snapshot-strip.tsx:25`: `trpc.proposalsRouter.business.list.queryOptions(staticDataViewInput(DASHBOARD_AWAITING_PROPOSALS_QUERY))`.
  - `(home)/page.tsx:30-31`: the same two `staticDataViewInput(...)` calls; fix its import line.
  The key shape changes once (a cold cache after deploy); server and client build it from the same constant.

- [ ] **Step 6: Move the project-creation modal** (Owner confirms 1). `git mv` `src/features/customer-pipelines/ui/components/create-project-modal.tsx` and `create-project-form.tsx` to `src/shared/modules/projects/core/components/`. In the form, re-point `import type { CustomerProfileProposal } from '@/features/customer-pipelines/types'` to `@/shared/entities/customers/types` (the feature's type re-exports it). The modal's relative `./create-project-form` import still resolves. `grep -rn "features/customer-pipelines/ui/components/create-project" src` must print nothing after Step 9.

- [ ] **Step 7: The status change hook** (Owner confirms 2). `src/shared/modules/proposals/core/hooks/use-proposal-status-change.tsx`, today's behaviour from `PastProposalsTable` (`table/index.tsx:64-120`), taking the proposal instead of looking it up in the rows:
  ```tsx
  'use client'

  import type { ProposalStatus } from '@/shared/constants/enums'

  import { useRouter } from 'next/navigation'
  import { useCallback, useState } from 'react'
  import { toast } from 'sonner'

  import { ROOTS } from '@/shared/config/roots'
  import { useProposalActions } from '@/shared/modules/proposals/core/hooks/use-proposal-actions'
  import { CreateProjectModal } from '@/shared/modules/projects/core/components/create-project-modal'

  export interface StatusChangeTarget {
    id: string
    meetingId: string | null
    customerId: string | null
    customerName: string | null
    meetingProjectId: string | null
  }

  interface ProjectPrompt {
    proposalId: string
    customerId: string
    customerName: string
    meetingId: string
  }

  export function useProposalStatusChange() {
    const router = useRouter()
    const { mutate: updateProposal } = useProposalActions().updateProposal
    const [projectPrompt, setProjectPrompt] = useState<ProjectPrompt | null>(null)

    const changeStatus = useCallback((proposal: StatusChangeTarget, status: ProposalStatus) => {
      if (status !== 'approved') {
        updateProposal({ id: proposal.id, data: { status } }, { onSuccess: () => toast.success('Status updated') })
        return
      }
      if (!proposal.meetingId || !proposal.customerId) {
        return
      }
      // The meeting's current project, not the frozen `kind`: a re-approved initial sale already has its
      // project, and opening the modal again would create a duplicate.
      if (proposal.meetingProjectId) {
        updateProposal(
          { id: proposal.id, data: { status: 'approved', approvedAt: new Date().toISOString() } },
          { onSuccess: () => toast.success('Proposal approved') },
        )
        return
      }
      setProjectPrompt({ proposalId: proposal.id, customerId: proposal.customerId, customerName: proposal.customerName ?? 'Customer', meetingId: proposal.meetingId })
    }, [updateProposal])

    const handleProjectCreated = useCallback((selectedProposalId: string, projectId?: string) => {
      updateProposal({ id: selectedProposalId, data: { status: 'approved', approvedAt: new Date().toISOString() } })
      setProjectPrompt(null)
      if (projectId) {
        toast.success('Project created', {
          description: 'Proposal approved and project is ready.',
          action: { label: 'View Project', onClick: () => router.push(ROOTS.dashboard.projects.byId(projectId)) },
        })
      }
    }, [router, updateProposal])

    const dialogs = projectPrompt && (
      <CreateProjectModal
        isOpen
        customerId={projectPrompt.customerId}
        customerName={projectPrompt.customerName}
        proposalId={projectPrompt.proposalId}
        meetingId={projectPrompt.meetingId}
        onSuccess={handleProjectCreated}
        onClose={() => setProjectPrompt(null)}
      />
    )

    return { changeStatus, dialogs }
  }
  ```
  `mutate` keeps its identity across renders (TanStack v5), so `changeStatus` does too. Compare line by line with `table/index.tsx:64-120` before deleting that file: every toast, branch and order must match.

- [ ] **Step 8: The registry.** In `src/shared/modules/proposals/core/lib/columns-registry.tsx`:
  - `ProposalTableMeta.onUpdateStatus?: (proposal: ProposalRow, status: ProposalStatus) => void`, and the Status cell calls `meta?.onUpdateStatus?.(row.original, status)`.
  - Type the registry against the field list, as projects does: `} as const satisfies ColumnRegistry<ProposalRow, SortId<typeof PROPOSAL_FIELDS>>` (imports `SortId`, `type PROPOSAL_FIELDS`). A sort id the field list lacks now fails `pnpm tsc`.
  - After the registry: `export type ProposalColumnKey = keyof typeof PROPOSAL_COLUMNS`.

- [ ] **Step 9: The entity table hook.** `src/shared/modules/proposals/core/components/proposals-table/use-proposals-table.tsx`:
  ```tsx
  'use client'

  import type { RenderExpandedRow } from '@/shared/components/data-view/table/types/entity-expanded-row'
  import type { EntityTableView } from '@/shared/components/data-view/table/types/entity-table-view'
  import type { PROPOSAL_FIELDS } from '@/shared/modules/proposals/core/dal/proposal-fields'
  import type { ProposalColumnKey, ProposalRow, ProposalTableMeta } from '@/shared/modules/proposals/core/lib/columns-registry'

  import { useRouter } from 'next/navigation'
  import { useCallback, useMemo } from 'react'
  import { toast } from 'sonner'

  import { useEntityTable } from '@/shared/components/data-view/table/lib/use-entity-table'
  import { ROOTS } from '@/shared/config/roots'
  import { useDataViewQuery } from '@/shared/dal/client/hooks/use-data-view-query'
  import { openCustomerProfile } from '@/shared/modules/customers/core/lib/open-customer-profile'
  import { PROPOSAL_ACTIONS } from '@/shared/modules/proposals/core/constants/actions'
  import { useProposalActionConfigs } from '@/shared/modules/proposals/core/hooks/use-proposal-action-configs'
  import { useProposalActions } from '@/shared/modules/proposals/core/hooks/use-proposal-actions'
  import { useProposalStatusChange } from '@/shared/modules/proposals/core/hooks/use-proposal-status-change'
  import { PROPOSAL_COLUMNS } from '@/shared/modules/proposals/core/lib/columns-registry'
  import { useTRPC } from '@/trpc/helpers'

  export interface UseProposalsTableOptions {
    renderExpandedRow?: RenderExpandedRow<ProposalRow>
  }

  export function useProposalsTable(
    tableView: EntityTableView<ProposalColumnKey, typeof PROPOSAL_FIELDS>,
    { renderExpandedRow }: UseProposalsTableOptions = {},
  ) {
    const trpc = useTRPC()
    const router = useRouter()
    const query = useDataViewQuery(trpc.proposalsRouter.business.list, {}, tableView.query)
    const { mutate: updateProposal } = useProposalActions().updateProposal
    const { changeStatus, dialogs: statusDialogs } = useProposalStatusChange()

    const { actions: allActions, DeleteConfirmDialog } = useProposalActionConfigs<ProposalRow>()
    // Assign Rep only opens the editor here, which Edit already does.
    const actions = useMemo(() => allActions.filter(config => config.action.id !== PROPOSAL_ACTIONS.assignOwner.id), [allActions])

    const meta = useMemo(() => ({
      onUpdateStatus: changeStatus,
      onUpdateCreatedAt: (proposalId: string, date: Date) => updateProposal(
        { id: proposalId, data: { createdAt: date.toISOString() } },
        { onSuccess: () => toast.success('Created date updated') },
      ),
      onViewProfile: (customerId: string) => {
        openCustomerProfile({ customerId })
      },
    }) satisfies Omit<ProposalTableMeta, 'rowActions'>, [changeStatus, updateProposal])

    // Without an expanded row, a row click opens the proposal's edit page.
    const openEditor = useCallback((row: ProposalRow) => router.push(ROOTS.dashboard.proposals.byId(row.id)), [router])

    const table = useEntityTable({
      tableView,
      registry: PROPOSAL_COLUMNS,
      query,
      actions,
      meta,
      renderExpandedRow,
      onRowClick: openEditor,
      entityName: 'proposal',
      rowDataAttribute: 'data-proposal-row',
      skeletonRowClassName: 'h-[58.5px]',
    })

    return { ...table, dialogs: <><DeleteConfirmDialog />{statusDialogs}</> }
  }
  ```
  The default View (open the public review in a new tab) and Edit (open the editor) are what `PastProposalsTable` passed as overrides, so the hook passes none. If Owner confirms 3 was declined, drop the filter and pass `allActions`. If Owner confirms 12 was declined, drop `onRowClick`.

- [ ] **Step 10: The table view, the records table, the view and the page.**
  - `src/shared/modules/proposals/core/constants/proposals-records-table-view.ts` (Owner confirms 9):
    ```ts
    import type { EntityTableView } from '@/shared/components/data-view/table/types/entity-table-view'
    import type { ProposalColumnKey } from '@/shared/modules/proposals/core/lib/columns-registry'

    import { DEFAULT_RECORDS_PAGE_SIZE_OPTIONS } from '@/shared/dal/client/lib/constants'
    import { PROPOSAL_FIELDS } from '@/shared/modules/proposals/core/dal/proposal-fields'

    export const PROPOSALS_RECORDS_TABLE_VIEW = {
      tableId: 'proposals',
      query: {
        fields: PROPOSAL_FIELDS,
        paramPrefix: 'pp',
        toolbar: ['status', 'kind', 'createdAt', 'sentAt', 'pipeline', 'price', 'missingApprovedAt', 'noProject'],
        defaultSort: { sortBy: 'createdAt', sortDir: 'desc' },
        window: { kind: 'page', pageSize: 20, pageSizeOptions: DEFAULT_RECORDS_PAGE_SIZE_OPTIONS },
      },
      columns: ['label', 'price', 'status', 'createdAt', 'sentAt', 'viewCount'],
    } as const satisfies EntityTableView<ProposalColumnKey, typeof PROPOSAL_FIELDS>
    ```
    The toolbar keeps today's eight filters in today's order; the two booleans stay because the analytics hygiene links set them.
  - `src/features/records-management/ui/components/proposals-records-table.tsx`:
    ```tsx
    'use client'

    import type { UseProposalsTableOptions } from '@/shared/modules/proposals/core/components/proposals-table/use-proposals-table'

    import { EntityRecordsTable } from '@/shared/components/data-view/table/ui/entity-records-table'
    import { useProposalsTable } from '@/shared/modules/proposals/core/components/proposals-table/use-proposals-table'
    import { PROPOSALS_RECORDS_TABLE_VIEW } from '@/shared/modules/proposals/core/constants/proposals-records-table-view'

    export function ProposalsRecordsTable({ renderExpandedRow }: UseProposalsTableOptions) {
      const table = useProposalsTable(PROPOSALS_RECORDS_TABLE_VIEW, { renderExpandedRow })
      return <EntityRecordsTable title="Proposals" entityName="proposals" searchPlaceholder="Search by label or customer…" table={table} />
    }
    ```
  - `proposals-records-view.tsx`: render `<ProposalsRecordsTable />` in place of `<PastProposalsTable />` (Task 3 adds the expanded row). The frame and the boundary stay: the route already follows the loading-screen rule (its `page.tsx`, `loading.tsx` and the layout's `DASHBOARD_ROUTE_PENDING_VIEWS` entry all render `ProposalsRecordsView`), so `loading.tsx` and `route-pending-views.ts` are unchanged.
  - `(records)/proposals/page.tsx`: `const input = await loadDataViewQueryInput(searchParams, PROPOSALS_RECORDS_TABLE_VIEW.query)`; imports `loadDataViewQueryInput` (`@/shared/dal/server/lib/query/load-data-view-query-input`) and the table view; drop `loadPaginatedQueryInput` and the old config.

- [ ] **Step 11: Delete the old path; the links into the page.**
  - `git rm` `src/features/proposal-flow/ui/components/table/index.tsx`, `src/features/proposal-flow/constants/proposals-table-query-config.ts`, `src/features/proposal-flow/constants/proposal-table-filter-config.ts`.
  - Owner confirms 7: `git rm` `src/shared/dal/server/lib/query/filters.ts` and `sort.ts`. `grep -rn "query/filters'\|query/sort'\|buildFilterWhere\|buildOrderBy" src` prints nothing (docs are Task 5).
  - `src/shared/dal/client/lib/from-paginated-query.ts:24`: the doc comment names "(proposals, projects, campaign leads)"; it becomes "Lets campaign leads, still on `usePaginatedQuery`, use the data-view toolbar and table adapters."
  - Analytics hygiene links: without FR4 on `main`, `pp_status`, `pp_kind`, `pp_missingApprovedAt` and `pp_noProject` are still the field list's URL keys (`dataViewUrlKeys` → `makeQueryParsers`), so `hygiene-links.ts` is unchanged. With FR4 on `main`, rewrite its two proposals cases with FR's `dataViewHref(PROPOSALS_RECORDS_TABLE_VIEW.query, { status: [SALE_STATUS], missingApprovedAt: true })` and `{ kind: ['initial-sale'], status: [SALE_STATUS], noProject: true }`, as FR did for `meetingsWithoutOutcome`.

- [ ] **Step 12: Gates.** `pnpm tsc`, `pnpm lint`, `pnpm theme:check`. Then
  ```bash
  grep -rn "PastProposalsTable\|PROPOSALS_TABLE_QUERY_CONFIG\|PROPOSAL_FILTER_CONFIG\|awaitingProposalsInput\|sentProposalsInput\|proposalListFiltersSchema" src
  grep -rn "usePaginatedQuery\|fromPaginatedQuery\|loadPaginatedQueryInput" src --include=*.tsx --include=*.ts -l
  ```
  Expected: nothing from the first; the second lists only campaign leads' files, `campaigns/page.tsx`, the toolkit's own files and `data-view/table/types.ts`' doc comments.

- [ ] **Step 13: Commit.** Add the new files by explicit path, then commit every Task 2 path (moved, deleted and modified ones included, plus `scripts/perf/page-probe.mjs` from Task 0 Step 5) with an explicit pathspec: `feat(proposals): proposals read on a field list, the entity table hook and the records page on it (#360)`.

---

### Task 3: The contract column and the expanded row

**Files:**
- Modify: `src/shared/modules/proposals/core/lib/columns-registry.tsx` (`contract` column)
- Modify: `src/shared/modules/proposals/core/constants/proposals-records-table-view.ts` (`columns`)
- Create: `src/features/records-management/ui/components/proposal-row-panel/index.tsx`, `proposal-row-action-bar.tsx`, `proposal-row-details.tsx`, `proposal-contract-pane.tsx`, `proposal-scope-pane.tsx`
- Modify: `src/features/records-management/ui/views/proposals-records-view.tsx`
- Modify: `src/shared/modules/proposals/core/components/proposals-table/use-proposals-table.tsx` (skeleton height only, Step 9)

The panel reads nothing: every field comes from the row (D21 orchestration lives in the feature; no cross-entity read is needed). No customer pane (D51); no Approve action (D50).

- [ ] **Step 1: The Contract column** (D36). In the registry, after `status`:
  ```tsx
  contract: {
    label: 'Contract',
    sort: 'contractSentAt',
    cell: ({ row }) => {
      const contract = getContractState(row.original)
      if (contract.state === 'none') {
        return <span className="text-sm text-muted-foreground">—</span>
      }
      return (
        <div className="space-y-0.5">
          <ContractStateBadge state={contract.state} />
          {contract.at && (
            <p className="text-xs text-muted-foreground tabular-nums">
              {formatStringAsDate(contract.at, { month: 'short', day: 'numeric' })}
            </p>
          )}
        </div>
      )
    },
  },
  ```
  And the table view's `columns: ['label', 'price', 'status', 'contract', 'createdAt', 'sentAt', 'viewCount']`.

- [ ] **Step 2: `ProposalRowPanel`** (`proposal-row-panel/index.tsx`):
  ```tsx
  'use client'

  import type { EntityActionConfig } from '@/shared/components/entities/entity-actions/types'
  import type { ProposalRow } from '@/shared/modules/proposals/core/lib/columns-registry'

  import { ProposalContractPane } from '@/features/records-management/ui/components/proposal-row-panel/proposal-contract-pane'
  import { ProposalRowActionBar } from '@/features/records-management/ui/components/proposal-row-panel/proposal-row-action-bar'
  import { ProposalRowDetails } from '@/features/records-management/ui/components/proposal-row-panel/proposal-row-details'
  import { ProposalScopePane } from '@/features/records-management/ui/components/proposal-row-panel/proposal-scope-pane'
  import { ExpandedRowPanel } from '@/shared/components/data-view/table/ui/expanded-row-panel'

  interface ProposalRowPanelProps {
    proposal: ProposalRow
    actions: EntityActionConfig<ProposalRow>[]
  }

  export function ProposalRowPanel({ proposal, actions }: ProposalRowPanelProps) {
    return (
      <ExpandedRowPanel>
        <ExpandedRowPanel.ActionBar>
          <ProposalRowActionBar proposal={proposal} actions={actions} />
        </ExpandedRowPanel.ActionBar>
        <ExpandedRowPanel.Details>
          <ProposalRowDetails proposal={proposal} />
        </ExpandedRowPanel.Details>
        <ExpandedRowPanel.Panes className="@min-[600px]:grid-cols-2">
          <ProposalScopePane proposal={proposal} />
          <ProposalContractPane proposal={proposal} />
        </ExpandedRowPanel.Panes>
      </ExpandedRowPanel>
    )
  }
  ```

- [ ] **Step 3: Details** (`proposal-row-details.tsx`), the spec's list: status · kind · price · rep · created · sent · views · source meeting. Compose existing pieces: `ProposalStatusBadge` (`core/components/proposal-status-badge.tsx`), "Addendum" for `kind === 'additional-work'` (the word the Proposal cell's tooltip uses), `formatAsDollars(finalTcpCents / 100)` when `finalTcpCents` is set, `UserOverviewCard.InlineList` with `users={[{ id: proposal.ownerId, name: proposal.ownerName, image: proposal.ownerImage }]}` and `mode="full"` when `ownerName` is set (as `MeetingRowDetails` shows participants), `Created <formatStringAsDate>`, `Sent <date>` when sent, `<n> views · last <date>` when `viewCount > 0`, and when `meetingScheduledFor` is set: `Meeting <date> · <meetingType>` plus `MeetingOutcomeBadge outcome={proposal.meetingOutcome}` (when non-null). Each item is a `<span>` (the `Details` slot lays them out). Dates use `formatStringAsDate(…, { month: 'short', day: 'numeric' })`, adding `year: 'numeric'` when the year is not the current one (D30's rule for "Sent" dates).

- [ ] **Step 4: Contract pane** (`proposal-contract-pane.tsx`): `ExpandedRowPanel.Pane title="Contract"`. With `getContractState(proposal).state === 'none'`: `<p className="text-sm text-muted-foreground">No contract sent</p>`. Otherwise the `ContractStateBadge` and a `<dl>` of the non-null `events` (Sent, Viewed, Signed, Declined) with `formatDateCell(...).dayAtTime` values, as detail rows (`grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm`). `AgreementTimeline` is homeowner-facing and stays untouched (D44).

- [ ] **Step 5: Scope and price pane** (`proposal-scope-pane.tsx`, Owner confirms 4):
  ```tsx
  'use client'

  import type { ProposalRow } from '@/shared/modules/proposals/core/lib/columns-registry'

  import { useMemo } from 'react'

  import { ExpandedRowPanel } from '@/shared/components/data-view/table/ui/expanded-row-panel'
  import { ProposalOverviewCard } from '@/shared/modules/proposals/core/components/overview-card'
  import { ProposalActionsHost } from '@/shared/modules/proposals/core/components/proposal-actions-host'
  import { mapProposalRowToCardData } from '@/shared/modules/proposals/core/lib/map-proposal-row-to-card-data'

  export function ProposalScopePane({ proposal }: { proposal: ProposalRow }) {
    const card = useMemo(() => mapProposalRowToCardData(proposal), [proposal])
    return (
      <ExpandedRowPanel.Pane title="Scope and price">
        <ProposalActionsHost>
          <ProposalOverviewCard proposal={card} className="flex flex-col gap-2">
            <ProposalOverviewCard.Value fallback={<span className="text-sm text-muted-foreground">No price yet</span>} />
            {card.sowSummary?.length
              ? <ProposalOverviewCard.Scopes />
              : <p className="text-sm text-muted-foreground">No scopes recorded</p>}
          </ProposalOverviewCard>
        </ProposalActionsHost>
      </ExpandedRowPanel.Pane>
    )
  }
  ```
  Not `SectionFinancialsSummary` (agent-only cost and margin, D44).

- [ ] **Step 6: Action bar** (`proposal-row-action-bar.tsx`), as `ProjectRowActionBar`:
  ```tsx
  const toolbarActions = useMemo(
    () => withToolbarRoles(actions, { primaryId: PROPOSAL_ACTIONS.view.id, promotedIds: [PROPOSAL_ACTIONS.shareByEmail.id] }),
    [actions],
  )
  return <EntityActionMenu entity={proposal} actions={toolbarActions} mode="toolbar" />
  ```
  Primary View Proposal; promoted Copy Link (Email); the rest (Edit, Copy Link (SMS), Duplicate, Delete) under More. **If PR #298 merged first** (Task 0 Step 2), `shareByEmail` is an item of the `copyLink` group: promote `PROPOSAL_ACTIONS.copyLink.id` instead, after checking that `EntityActionMenu mode="toolbar"` renders a group config as a button with its items (read `entity-action-menu.tsx` on `main`); if it doesn't, promote nothing and say so in the task report. No Approve (D50).

- [ ] **Step 7: Wire it.** In `proposals-records-view.tsx`, as `projects-records-view.tsx` does:
  ```tsx
  // Module level keeps its identity stable, so the table's props don't churn.
  function renderProposalRowPanel(row: ProposalRow, { actions }: EntityExpandedRowContext<ProposalRow>) {
    return <ProposalRowPanel proposal={row} actions={actions} />
  }
  ```
  and `<ProposalsRecordsTable renderExpandedRow={renderProposalRowPanel} />`.

- [ ] **Step 8: Clicks inside a row never toggle it.** Check by hand on the review slot: the Status picker, the Created picker, the customer name link and the row menu each act without expanding or collapsing the row (`row-interactive-selector.ts` covers buttons and links; the Created cell stops propagation itself).

- [ ] **Step 9: Skeleton height.** With the Contract column in, measure real row heights at 1440 px (a row with a contract date and one without, a long label) the way projects did (records tracker A14): read `getBoundingClientRect().height` of `tbody tr[data-proposal-row]`. Set `skeletonRowClassName` in the hook to the common height. If the shared skeleton investigation (§ Shared parts) has landed a different mechanism, follow it instead and drop this step.

- [ ] **Step 10: Gates and commit.** `pnpm tsc`, `pnpm lint`, `pnpm theme:check`; `git add` the five new panel files; commit the Task 3 paths: `feat(proposals): contract column and the proposals expanded row (#360)`. Open the draft PR into `OlisDevSpot/Epic-Data-views` now if it isn't open (shipping.md: draft PR at the first working screen).

---

### Task 4: Verify

Everything read-only. Results and screenshots go to `.superpowers/sdd/2026-12-07-proposals-entity-table/` and the review flows to the lane's board page (`docs/agents/shipping.md`, Verify; #365).

- [ ] **Step 1: The Verify list.** `pnpm tsc`, `pnpm lint`, `pnpm theme:check`. The two throwaway test files pass. `grep -rni "review focus\|owner confirms\|task [0-9]\|D[0-9][0-9]\b" src/shared/modules/proposals src/features/records-management src/features/agent-dashboard` finds no comment citing the plan (memory `feedback-sdd-brief-comments-cite-plans.md`).

- [ ] **Step 2: Same rows.** Re-run Task 0 Step 6's capture on the review slot (`pnpm review feat/360-proposals-entity-table` from the main checkout; Oliver's server on :3001) or the preview. For every URL, the same row ids and total as the baseline, except: `pp_sort=viewCount` now orders by views (Owner confirms 11), and the column list gains Contract. One `proposalsRouter.business.list` request per page load (the prefetch is adopted; `readCount` small). The hygiene links land with their chips showing and the same rows. Home: the two sections and the chip count match.

- [ ] **Step 3: Walkable user flows** (each with a screenshot, super-admin in light and dark, 1440 px and 390 px; the agent at 1440 px light):
  1. **Filter:** apply Status, then Kind, then Price; chips show; rows narrow; clear all.
  2. **Sort:** click each sortable header (Proposal, Price, Contract, Created, Sent, Seen); on a phone, the Sort sheet lists the field list's sortable fields including "Contract sent" and "Last sent".
  3. **Search:** a customer name; then `%` (no rows unless a label contains `%`).
  4. **Row actions:** row menu shows View, Edit, Copy link (Email, SMS), Duplicate, Delete and no Assign Rep; View opens the public review in a new tab; Edit opens the editor; Copy link copies (read the clipboard toast). Never confirm Delete or run Duplicate.
  5. **Expanded row:** a row click expands it; the action bar (View primary, Copy link promoted, More); details; the Scope and price pane; the Contract pane for a proposal with no envelope, one sent, one signed (pick existing rows). A second click collapses it. Expand at 390 px: the panel pins to the visible width (D5).
  6. **Status cell:** open the picker, choose nothing; choosing "approved" on a row without a project opens "New project — <customer>"; close it without submitting. Write paths are Oliver's (Review Focus 3).
  7. **Empty:** a filter with no match (e.g. Price min 299000 plus Status declined) shows `DataView.Empty` ("No proposals", "No proposals match these filters") in place of the table, toolbar still there.
  8. **Return to the tab:** go to another records page and back within 30 s and after 30 s (throttled per tracker H2): cached rows on the first frame, nothing dims, the hairline only past 30 s.
  9. **Agent:** the agent sees only their reach, same as the baseline; the Status picker and Created picker work for them as before (they hold `update Proposal`).

- [ ] **Step 4: Probes and carried checks.**
  ```bash
  W=.superpowers/sdd/2026-12-07-proposals-entity-table
  node scripts/perf/page-probe.mjs proposals > $W/page-probe-after.txt
  node scripts/perf/records-probe.mjs /dashboard/proposals > $W/records-probe-after.txt
  node $W/check-states.mjs > $W/states-after.txt
  node $W/check-return.mjs > $W/return-after.txt
  node $W/check-error-return.mjs > $W/error-return-after.txt
  ```
  Expected: the records probe shows expand re-rendering one row and a dialog open re-rendering none; after a background refetch (press Refresh), no row re-renders for an unchanged row (Review Focus 6; before, every row did). Page probe no slower than before beyond run noise (dev React; compare runs, not absolutes). States, return and error-return: every proposals line PASS.

- [ ] **Step 5: Report.** In the PR body and the lane's board page: what changed for a user (Owner confirms 11), the flows with screenshots, probe before/after, and any check that failed with its cause. Status `In Review` only when this all passes.

---

### Task 5: Hand-off (docs, on `main`, after the plan PR merges into the epic branch)

Docs go straight to `main` (`docs/agents/shipping.md`, Changes that take no lane). Re-read each file live before editing (memory `feedback-reread-live-before-shared-writes.md`); another agent edits the trackers today.

- [ ] Records tracker `docs/plans/2026-09-26-records-management-epic.md`: the R3 row → built, with the commit range and what it left out (bulk delete → DV9; Status cell → the approval-route work); the §3.1 ledger row "Proposals records" → `[x]` in every column, file `features/records-management/ui/components/proposals-records-table.tsx`; §6 "Imports between features": the proposal-flow → customer-pipelines `create-project-modal` import is gone.
- [ ] Data-views tracker `docs/plans/2026-10-12-data-views-epic.md`: the DV8 row → built (without "ends `fromPaginatedQuery`"); §7's last bullet (the header row written out twice) → done, proposals composes `EntityRecordsTable`.
- [ ] `GLOSSARY.md:135`: drop "the proposals table and" from the `fromPaginatedQuery` clause; only campaign leads reads through it.
- [ ] If Owner confirms 7 was ruled yes: `docs/codebase-conventions/query-toolkit.md:8-10` drops `buildOrderBy, buildFilterWhere` from the server primitives. The filter rules lane edits the same file (its R11); keep the edit to those two names.
- [ ] `src/shared/modules/proposals/core/DOCS.md`: if it names `PastProposalsTable`, `proposal-table-filter-config` or the old list filters, point it at `PROPOSAL_FIELDS` (verify first; DOCS.md files are not grown, only corrected).
- [ ] Tell the filter rules lane (issue #309) on its issue that proposals is a field-list view now (§ Shared parts, the FR bullets), and #285's lane that `table/index.tsx` is gone and `create-project-form.tsx` moved.
- [ ] Delete this plan once its checkpoint reaches prod (CLAUDE.md: a plan is deleted once it ships).

---

## Open questions

1. **Order against the filter rules lane (issue #309, FR4 · FR5) and PR #298.** Both change lines this plan touches, and which lands first is not known. The plan carries both branches (Task 2 Steps 4 and 11; Task 3 Step 6). Owner: is there a preferred order? Recommend DV8 before FR4, so FR4 migrates one more field-list view instead of keeping a flat exemption.
2. **DV8 before DV6?** (data-views tracker, Open.) Nothing here depends on DV5 or DV6. Recommend: either order; the two plans share no `src/` file, only tracker rows on `main`.
3. **The shared table skeleton investigation** may change how a table's skeleton height is set. Task 3 Step 9 follows its outcome if it lands first; otherwise DV8 sets a measured class like every other table.
4. **Owner confirms 1–12** are unanswered. Items 1 and 2 decide where the status change lives; the rest are names, copy and small behaviours.

**Confidence: 7/10** — every file, line and signature was read at `bfccba5fa` and the plan follows the shipped customers and projects tables, but twelve owner confirmations (two of which move files), two neighbouring lanes with unknown landing order, and the open skeleton investigation keep it below a build-ready 8.
