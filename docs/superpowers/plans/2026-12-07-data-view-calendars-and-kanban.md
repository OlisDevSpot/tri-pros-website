# Data-view calendars and kanban (DV5 + DV6) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the last four hand-built data views onto the `DataView` parts. These are the schedule's meetings calendar, the schedule's activities calendar, the dashboard meetings hub and the pipeline kanban. The plan deletes the page bars, query toolbars, fill cells, dim wrapper and empty state they write by hand, and moves the pipeline route onto the loading-screen rule.

**Issues:** issue #358 (DV5 calendars) and issue #359 (DV6 pipeline kanban), one plan and one lane (owner 2026-12-07, records tracker D72). Epic: issue #354 (Data views). Tracker: `docs/plans/2026-10-12-data-views-epic.md` (DV5, DV6 rows; §3 rulings; hazards H1, H2, H4; §6 carried verification; §7 deferred minors). Rulings this plan implements: D72 (one plan), D73 (`Body` opt-out of the stale dim), D74 (kanban empty state is `DataView.Empty`), all in `docs/plans/2026-09-26-records-management-epic.md`. The sister plan is issue #360 (DV8 proposals entity table), `docs/superpowers/plans/2026-12-07-proposals-entity-table.md` (D75: the two plans cite each other).

**Architecture:** Each view's own component (the one that calls `useDataViewQuery`) renders `<DataView query entityName>` as its outermost element and composes `Bar` → `Toolbar` → `QueryToolbar.Standard` and `Body` around the unchanged body (`ScheduleCalendar`, `DashboardMeetingsCalendar`, `KanbanBoard`). The calendars and the hub draw skeleton cards in place of rows of another key, so their `Body` opts out of the stale dim (D73). The kanban keeps the dim and adds, through `className`, the no-drag rule for stale rows and its move settle. Its empty state becomes `Body`'s `empty`. The pipeline's `DataViewBoundary` moves inside `CustomerPipelineView`, so its page, its `loading.tsx` and the layout's pending view render one component (the loading-screen rule; hazard H4 retires).

**Tech Stack:** Next.js 15 App Router, React 19, TanStack Query 5, nuqs, Tailwind v4, dnd-kit, Playwright for browser checks.

**Spec:** `docs/superpowers/specs/2026-10-07-data-view-surface-design.md` §3.5, §4 (Calendars, Kanban, Dashboard meetings hub), §6 phases 2–3, §11. Read §3.5 and §4 before Task 1. Known stale in the spec: its compound paths are now `src/shared/components/data-view/core/`; the pipeline-schedule probe is `scripts/perf/page-probe.mjs`; `records-page-shell.tsx` is deleted; its line numbers predate DV3/DV4. This plan's references were checked at `origin/main@bfccba5fa` (2026-12-07). Task 8 deletes the spec.

## Global Constraints

- **Lane.** One worktree on `feat/358-data-view-calendars-and-kanban`, branched from the epic branch `OlisDevSpot/Epic-Data-views`, created as an Orca child of the epic home `.worktrees/Epic-Data-views` (`docs/agents/shipping.md`, Open the lane). Its PR targets the epic branch (Owner confirms 5). `Touches Schema: No`.
- **Git.** Never stash, checkout, restore, reset, clean or `--amend`. `git add` new files by explicit path; commit with `git commit -m "…" -- <explicit paths>` and a Bash timeout of 300 s (the pre-commit gate runs tsc and lint, about 110 s). Run `git show --stat HEAD` after each commit. Before each commit, `git fetch` and merge `origin/<branch>`. Never rebase, never force-push, never push to `main`.
- **Before editing a file:** `git status --short <file>`. Any line you did not cause → STOP and report.
- **Dev server.** Only Oliver starts one. Before any browser step, check `ss -ltnp | grep ":$PORT\b"` (PORT from the lane's `.env.local`). Nothing listening → STOP and ask Oliver to start it. Never `pnpm dev`, `next dev` or `pnpm build`.
- **Data.** No database writes, dev included. Browser sign-in only through `/api/dev/playwright-session?secret=…&as=<email>&redirect=…`, reading the secret from `.env.local` without printing it. **Never pass `role=`**: it creates or rewrites a `dev+<role>` user (`src/app/api/dev/playwright-session/route.ts:78-90`). Super-admin = no `as`; agent = `as=oliver@triprosremodeling.com`. A real kanban move writes data, so only Oliver performs one; the agent-run move check fakes the server's answer (Task 6).
- **Same rows, same URL keys, same controls** on every migrated view. Nothing reads, filters, sorts or shows differently (spec §1 non-goals).
- **`DataView.Body` never clips horizontally** (no `overflow-hidden`, `overflow-x-*` or `overflow-clip` on it or on any new wrapper between `<main>` and a bleeding body); `KanbanBoard` and the schedule grids apply `bleed-x` themselves (`docs/codebase-conventions/app-shell.md#page-insets-and-bleed`). Vertical containment stays `overflow-y-clip` on the page root.
- **Code rules.** One component per file, named exports, `@/` imports, no barrel additions. Comments say why, never what, and never cite this plan, the spec, a task or a ruling. When a subagent copies a snippet from this plan, its comments are notes: keep the reason, drop any citation.
- **`entityName` on `DataView` is the plural** ("meetings", "activities", "customers").
- **Names.** Every name not in the spec's §2 or below is the owner's first (see Owner confirms).
- **Verify list** (`docs/agents/shipping.md`, Verify): `pnpm tsc`, `pnpm lint`, `pnpm theme:check`, the checks in Task 6, then the preview. Per task: `pnpm tsc` and `pnpm exec eslint <files>`; the lane's `pnpm lint` once, at Task 6. `pnpm exec eslint` runs with `CI=1` so it matches the package script's strict config.
- **Docs.** The trackers, the glossary and the spec live on `main` and change only there (Task 8). The lane's commits carry code only.

## Owner confirms

1. **The `Body` opt-out's name (D73).** **Recommended: `hidesStaleRows`** (boolean, default `false`): `<DataView.Body hidesStaleRows>`. It names a fact about the body (it already hides rows of another key behind its own skeleton), in the spec's vocabulary ("stale", "rows"; GLOSSARY.md, Data view terms: "the stale states around it"). Alternative: `dimsStale` (boolean, default `true`), written `dimsStale={false}` at the three call sites. Either way, under the opt-out `Body` still sets `data-stale` and `aria-busy`, so assistive tech and the probes still see the state; only the opacity classes go.
2. **The pipeline's data-view component.** Recommended: `CustomerPipelineKanban` in `src/features/customer-pipelines/ui/components/customer-pipeline-kanban.tsx`. `CustomerPipelineView` stays the route's view and becomes its frame and boundary, as `MeetingsRecordsView` wraps `MeetingsRecordsTable`. Alternative: `CustomerPipelineBoard`.
3. **Workspace and check names:** `.superpowers/sdd/2026-12-07-data-view-calendars-and-kanban/` (git-ignored), with `check-calendars-kanban.mjs` and `shots.mjs`. Recommended: yes.
4. **Visible kanban changes the spec already settled (§3.5), listed so the owner sees them on the preview.** A filter change's stale dim goes from 50 % to 60 % opacity, and so does a move's settle. `aria-busy` now also marks stale rows. The empty title reads "No customers" (was "No Customers") with no card fill (D74). No decision is asked; say so if any of it is unwanted.
5. **PR base and closing keywords.** The owner's ruling says `Closes #358, closes #359`. `docs/agents/issue-tracker.md` (Branches and PRs) says a plan PR into its epic branch carries `Refs`, because GitHub closes issues only on merges into `main`. **Recommended:** the plan PR goes into `OlisDevSpot/Epic-Data-views` (Merge with: Squash) with `Refs #358, refs #359`, and the epic's checkpoint PR carries `Closes #358, closes #359`. Alternative: the PR goes straight into `main` (Squash) with `Closes #358, closes #359`.
6. **When the spec is deleted.** Recommended: Task 8 runs on `main` once this plan's PR has merged into the epic branch. By then the last phase is built, its rules live in `core/ui/body.tsx`, `core/ui/root.tsx` and `core/ui/boundary.tsx`, and the tracker keeps the decisions. Alternative: wait for the checkpoint PR to reach prod.

## Review Focus

1. **A week step on the schedule.** The date controls (`CalendarHeader`, inside `ScheduleCalendar`, inside `Body`) stay at full strength while the next week loads. The grid shows skeleton cards, never the old week's cards. *Pinned by:* Task 6 `check-calendars-kanban.mjs` (opacity 1 on `Body` while `data-stale="true"`), and the week-entry check.
2. **The hub's month picker** stays at full strength and clickable while a month loads, and the agenda shows its two skeleton rows. *Pinned by:* Task 6, hub case.
3. **A filter change on the kanban.** Stale rows dim to 60 % after 200 ms and cannot be dragged. A refresh never dims. *Pinned by:* Task 6, pipeline stale and refresh cases.
4. **A kanban move.** The board dims at once and blocks dragging until the move settles and the board re-reads, then returns to full strength. *Pinned by:* Task 6's faked-failure move (no write), and Oliver's real move on the preview.
5. **The schedule highlight** (`?highlightMeeting=<id>`, from a customer profile's meeting link) scrolls to the card and starts its 10 s timer once, on the real page only. It must not fire on a loading screen or in a boundary fallback. Before this plan, the boundary's suspense fallback could start the scroll and the timer, and then the real card was never scrolled to (tracker §7, first deferred minor). *Pinned by:* Task 6 highlight case (cold load, throttled).
6. **The pipeline loading screen** shows the cached board on a return, and a bad cached row stays inside the view (`DataViewPendingContext` `'error'` row-less). This now happens through one boundary inside `CustomerPipelineView`, not one in the page and another in `loading.tsx`. *Pinned by:* `check-return.mjs` and `check-error-return.mjs` before and after.

## Shared parts and sister plans

- **This plan owns the only change to the shared `DataView` parts:** `src/shared/components/data-view/core/ui/body.tsx` gains the opt-out (Owner confirms 1). The sister plan, issue #360 (DV8 proposals entity table, `docs/superpowers/plans/2026-12-07-proposals-entity-table.md`), changes neither `Body` nor `Empty`. If DV8 needs a `Body` or `Empty` change, it is raised with the owner and lands here, or after this plan merges. If DV8 merges into the epic branch first and touches `body.tsx` anyway, this lane merges the epic branch in and keeps both changes (the opt-out is one prop and one conditional class string).
- **Files the two plans share:** none in `src/`. DV8 works in the table body, `EntityRecordsTable`, the proposals route and the records field lists; this plan touches none of them. Both update their own rows in the data-views tracker and may touch the records tracker. Those edits are docs on `main`: re-read the live file before each write (`docs/agents/issue-tracker.md`, Re-read live).
- **DV8 cites the tracker, not the spec.** Task 8 deletes the spec. It greps `docs/` for remaining citations, DV8's plan included, and re-points them to the tracker §3.
- **The table skeleton investigation** (tracker H7: the customers records page's skeleton rows are the wrong height on prod) is separate. This plan changes no table code and no table skeleton. It does change two loading views, `pipeline/[pipeline]/loading.tsx` and `PipelineRoutePendingView`, which render the kanban's own skeleton cards. It also changes `Body`, which wraps every table. If that investigation's fix edits `body.tsx`, the two changes are independent lines; merge both.
- **Issue #309 (FR4 · FR5 filter rules), lane `.worktrees/filter-rules`, branch `feat/filter-rules`. No order between the two (owner 2026-12-07; tracker H6).**
  - On the branch today, `git diff origin/main...feat/filter-rules --stat` shows FR0 only. Its `src/` changes are `schedule-calendar-config.ts`, `query-toolbar/ui/filter-trigger.tsx`, `constants/enums/meetings.ts`, `constants/enums/pipelines.ts`, `entities/meetings/constants/status-colors.ts`, `lib/values-in-groups.ts`, and `projects/core/dal/server/project-field-sql.ts`. This plan edits none of these.
  - The FR4 · FR5 plan on that branch (`docs/superpowers/plans/2026-10-23-filter-rules-core-and-builder.md`, Task 6) will edit several files. It removes the `T` generic from `data-view/core/ui/root.tsx` and `data-view/core/lib/context.ts`. It edits the query toolbar's internals and the configs `SCHEDULE_MEETINGS_QUERY`, `SCHEDULE_ACTIVITIES_QUERY`, `CUSTOMER_PIPELINE_QUERY` and `DASHBOARD_MEETINGS_QUERY`. It also edits `dal/client/lib/types.ts` and `use-data-view-query.ts`. This plan edits none of those files.
  - The one dependency is by type, not by file. This plan's call sites pass `query` to `<DataView>` with no explicit generics, so they compile on either side of the `T` removal. `DataView.Empty` reads `filterSort.activeFilterCount` and `filterSort.search`, which FR's shared base keeps. The kanban's own read of `activeFilterCount` is deleted here (its empty copy moves to `DataView.Empty`), which removes one FR touch point.
  - **Shared docs:** `GLOSSARY.md` "Data view terms". FR edits the filter entries (around line 140). Task 8 edits the section's opening sentence (line 133). These are separate hunks and merge cleanly. Re-read live before writing.
  - **To merge cleanly:** whichever lands second merges the epic branch (or `main`) in and runs `pnpm tsc`. No hand resolution is expected.
- **Other active worktrees (scanned 2026-12-07 at `origin/main@bfccba5fa`):** no branch edits a file this plan edits, and none holds uncommitted changes to one. Files near this plan that other branches change:

| Branch (worktree) | Files near this plan | Overlap |
|---|---|---|
| `feat/home-visit-messages` | `schedule-management/ui/components/meeting-card.tsx`, `schedule-management/types/index.ts`, `customer-pipelines/ui/components/customer-kanban-card.tsx`, `agent-dashboard/ui/components/dashboard-meeting-card.tsx` | Cards rendered inside these bodies; not edited here. None |
| `feat/edit-proposal-layout-2`, `feat/proposal-page` | `schedule-management/ui/components/dot-actions.tsx` | None |
| `refactor/285-…-casl-scope-compiler` (locked) | `customer-pipelines/dal/server/move-customer-pipeline-item.ts`, `schedule-management/ui/components/activity-form.tsx`, `customer-pipelines/ui/components/create-project-form.tsx` | Server move and two forms; not edited here. None |
| `feat/office-tv-mode` | `agent-dashboard/ui/components/dashboard-session-content.tsx` | None |
| `feat/scene-layout-lab`, `feat/trade-scenes-foundation` (merge-base 2026-10-20) | `data-view/table/ui/data-table-body.tsx`, `table/types.ts`, `table/lib/to-data-table-pagination*.ts` (older than `main`, which is ahead) | Not this plan's files; relevant to the skeleton investigation only |
| `main` checkout | `docs/plans/2026-10-12-data-views-epic.md` (uncommitted, another session) | Task 8 re-reads it live |

---

## Preflight (controller, before Task 1)

- [ ] **P1: The lane, a clean index and the dev server.**

```bash
cd <lane worktree>
git branch --show-current          # feat/358-data-view-calendars-and-kanban
git diff --cached --stat           # must print nothing
git log -1 --format=%h origin/main # record it in $W/progress.md
grep '^PORT=' .env.local; ss -ltnp | grep ":$(grep '^PORT=' .env.local | cut -d= -f2)\b"   # nothing → STOP, ask Oliver to start the dev server
```

A fresh non-Orca worktree also needs `pnpm install --frozen-lockfile` and `next-env.d.ts` copied from the main checkout, or `pnpm tsc` fails on SVG imports. Probes need the dev DB on the current schema. A missing column 500s meetings, and every probe goes through it. If that happens, STOP and tell Oliver; never push a schema.

- [ ] **P2: Workspace and carried checks** (tracker §6). The instant-tab-return checks are git-ignored and live only in the main checkout:

```bash
M=/home/olis-solutions/olis-v3/nextjs/tri-pros-website
W=.superpowers/sdd/2026-12-07-data-view-calendars-and-kanban
mkdir -p $W
cp $M/.superpowers/sdd/2026-10-12-instant-tab-return/{check-lib.mjs,check-return.mjs,check-error-return.mjs,check-home.mjs,check-week-entry.mjs} $W/
echo docs/superpowers/plans/2026-12-07-data-view-calendars-and-kanban.md > $W/plan-path
grep -n "role=" $W/*.mjs   # only check-lib's doc comment may match; no call passes role=
```

- [ ] **P3: Baselines (before any code change).** Settle about 1.5 s after the first rows before typing in any check (a loading screen draws cached rows, so a too-early keystroke is lost).

```bash
W=.superpowers/sdd/2026-12-07-data-view-calendars-and-kanban
for k in schedule pipeline-fresh pipeline-leads; do node scripts/perf/page-probe.mjs $k 3 > $W/probe-before-$k.txt 2>&1; done
node scripts/perf/layout-probe.mjs --only home,pipeline,schedule-week,schedule-today > $W/layout-before-390.txt 2>&1; echo "exit $?"
node scripts/perf/layout-probe.mjs --only home,pipeline,schedule-week,schedule-today --viewport 1440x900 > $W/layout-before-1440.txt 2>&1; echo "exit $?"
timeout 590 node $W/check-return.mjs > $W/return-before.txt 2>&1; echo "exit $?"
timeout 400 node $W/check-error-return.mjs > $W/error-return-before.txt 2>&1; echo "exit $?"
timeout 400 node $W/check-home.mjs > $W/home-before.txt 2>&1; echo "exit $?"
timeout 400 node $W/check-week-entry.mjs > $W/week-before.txt 2>&1; echo "exit $?"
```

Expected: PASS everywhere. Record any pre-existing FAIL in `$W/progress.md` before Task 1; it is not this plan's to fix.

---

### Task 1: `Body` opts out of the stale dim

**Files:**
- Modify: `src/shared/components/data-view/core/ui/body.tsx`

**Interfaces:**
- Produces: `<DataView.Body hidesStaleRows? empty? className?>`. `hidesStaleRows` (default `false`) drops the opacity classes; `data-stale`, `aria-busy` and the empty rule are unchanged.

- [ ] **Step 1:** `git status --short src/shared/components/data-view/core/ui/body.tsx` → no output.

- [ ] **Step 2: Edit `body.tsx`** to this shape (the props interface, the signature and the `className` change; the rest stays):

```tsx
interface DataViewBodyProps {
  /** `true` for the default copy, copy of its own, or a node. Without it the children always render (a calendar keeps its grid). */
  empty?: true | { title?: string, description?: string } | ReactElement
  /** For a body that already draws its own skeleton in place of rows of another key: a dim would only grey out its controls. */
  hidesStaleRows?: boolean
  className?: string
  children: ReactNode
}

export function DataViewBody({ empty, hidesStaleRows = false, className, children }: DataViewBodyProps) {
  const { query } = useDataView()
  // A stale or pending empty result belongs to another key or to nothing yet; saying "no match" for it would be false.
  const showsEmpty = empty !== undefined && query.rows.length === 0 && !query.isPending && !query.isStale
  return (
    // Only rows of another key dim; a refresh of these rows stays at full strength and the toolbar's hairline says so.
    // No x clipping here: the bodies bleed to the screen edge through this cell.
    <div
      data-slot="data-view-body"
      data-stale={query.isStale || undefined}
      aria-busy={query.isStale || query.isFetching || undefined}
      className={cn(
        'min-h-0 flex-1',
        !hidesStaleRows && 'transition-opacity duration-200 data-[stale=true]:opacity-60 data-[stale=true]:delay-200',
        className,
      )}
    >
      {showsEmpty ? renderEmpty(empty) : children}
    </div>
  )
}
```

Use whichever name Owner confirms 1 settles; with `dimsStale`, the default is `true` and the condition is `dimsStale &&`.

- [ ] **Step 3: Verify.** `pnpm tsc 2>&1 | tail -3` (no errors) and `CI=1 pnpm exec eslint src/shared/components/data-view/core/ui/body.tsx`. The records tables pass no prop, so their class string is unchanged.

- [ ] **Step 4: Commit.**

```bash
git commit -m "feat(data-view): Body can leave the stale dim to a body that hides stale rows itself

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- src/shared/components/data-view/core/ui/body.tsx
git show --stat HEAD
```

---

### Task 2: The schedule's meetings calendar on the parts; the highlight reads below the boundary

**Files:**
- Modify: `src/features/schedule-management/ui/components/schedule-meetings-calendar.tsx`
- Modify: `src/features/schedule-management/ui/views/schedule-view.tsx`
- Modify: `src/features/schedule-management/hooks/use-schedule-highlight.ts` (its comment only)

**Interfaces:**
- Consumes: Task 1's `hidesStaleRows`; `DataView` from `@/shared/components/data-view/core/data-view`.
- Changes: `ScheduleMeetingsCalendarProps` loses `isHighlighted` and `highlightRef`; the component calls `useScheduleHighlight()` itself.

- [ ] **Step 1:** `git status --short` on the three files → no output.

- [ ] **Step 2: `schedule-meetings-calendar.tsx`.** Drop the `PageBar` import, keep `QueryToolbar` (for `.Standard`), and add `DataView` and `useScheduleHighlight`. The `renderCard`/`renderCompact` callbacks are unchanged; they now close over the hook's values instead of props.

```tsx
interface ScheduleMeetingsCalendarProps {
  showToggle: ReactNode
  showSaturday: boolean
  onToggleSaturday: () => void
  onNewActivity: () => void
}

export function ScheduleMeetingsCalendar({ showToggle, showSaturday, onToggleSaturday, onNewActivity }: ScheduleMeetingsCalendarProps) {
  const trpc = useTRPC()
  const query = useDataViewQuery(trpc.meetingsRouter.reads.list, {}, SCHEDULE_MEETINGS_QUERY)
  const { updateScheduledFor } = useMeetingActions()
  // Read under the boundary, so its suspense and error fallbacks are pending views and never scroll or start the timer.
  const { isHighlighted, highlightRef } = useScheduleHighlight()

  // …events, handleUpdateScheduledFor, renderCard, renderCompact unchanged…

  return (
    <DataView query={query} entityName="meetings">
      <MeetingActionsHost>
        <div className="flex h-full min-h-0 flex-col gap-(--gutter)">
          <DataView.Bar>
            <DataView.Toolbar>
              <QueryToolbar.Standard leading={showToggle} searchPlaceholder="Search by customer or type…" />
            </DataView.Toolbar>
          </DataView.Bar>
          <DataView.Body hidesStaleRows>
            <ScheduleCalendar
              events={events}
              dateWindow={query.window}
              showSaturday={showSaturday}
              renderCard={renderCard}
              renderCompact={renderCompact}
              controlsRight={(
                <ScheduleControlsBar
                  calendarView={query.window.view}
                  onCalendarViewChange={query.window.setView}
                  showSaturday={showSaturday}
                  onToggleSaturday={onToggleSaturday}
                  onNewActivity={onNewActivity}
                />
              )}
            />
          </DataView.Body>
        </div>
      </MeetingActionsHost>
    </DataView>
  )
}
```

- [ ] **Step 3: `schedule-view.tsx`.** Delete the `useScheduleHighlight` import and call, and the two props passed to `ScheduleMeetingsCalendar`. Nothing else changes: both boundaries, `ActivityForm` and the outer `overflow-y-clip` frame stay.

- [ ] **Step 4: `use-schedule-highlight.ts`, the comment in `highlightRef`.** It now holds in a boundary's fallbacks too:

```ts
        // Only fire once, only for the highlighted meeting, only on mount (not unmount), and only on the page: a
        // loading screen or a boundary's fallback unmounts a moment later, and its scroll and timer would run twice.
```

- [ ] **Step 5: Verify.**

```bash
pnpm tsc 2>&1 | tail -3
CI=1 pnpm exec eslint src/features/schedule-management
grep -rn "isHighlighted\|highlightRef" src/features/schedule-management   # only the hook, the calendar and meeting-card
```

On the dev server, open `/dashboard/schedule` once. Expect no page error and no `<DataView> needs a <DataViewBoundary>` throw.

- [ ] **Step 6: Commit** by path (the three files): `refactor(schedule): the meetings calendar composes the DataView parts; its highlight reads under the boundary`.

---

### Task 3: The schedule's activities calendar on the parts

**Files:**
- Modify: `src/features/schedule-management/ui/components/schedule-activities-calendar.tsx`

- [ ] **Step 1:** `git status --short` on the file → no output.

- [ ] **Step 2: Compose the parts.** Drop the `PageBar` import and add `DataView`. The delete dialog renders inside the root, beside the column, as `table.dialogs` does in `EntityRecordsTable`:

```tsx
  return (
    <DataView query={query} entityName="activities">
      <div className="flex h-full min-h-0 flex-col gap-(--gutter)">
        <DataView.Bar>
          <DataView.Toolbar>
            <QueryToolbar.Standard leading={showToggle} searchPlaceholder="Search by title or notes…" />
          </DataView.Toolbar>
        </DataView.Bar>
        <DataView.Body hidesStaleRows>
          <ScheduleCalendar /* props unchanged */ />
        </DataView.Body>
      </div>
      <DeleteConfirmDialog />
    </DataView>
  )
```

- [ ] **Step 3: Verify.** `pnpm tsc`, `CI=1 pnpm exec eslint <file>`. Open `/dashboard/schedule?show=activities` once and check for no page error. Then `grep -rn "PageBar" src/features/schedule-management` → no output.

- [ ] **Step 4: Commit** by path: `refactor(schedule): the activities calendar composes the DataView parts`.

---

### Task 4: The dashboard meetings hub on the parts

**Files:**
- Modify: `src/features/agent-dashboard/ui/components/dashboard-meetings-hub.tsx`

The hub has no `Bar`, `Title`, `Count` or `Toolbar` (spec §4): `DashboardModule` keeps its own heading and its Today and See-all actions. `DashboardView` already holds the boundary.

- [ ] **Step 1:** `git status --short` on the file → no output.

- [ ] **Step 2: Wrap the module.** Import `DataView`. `Body` sits inside the module card, around the calendar only, so the header's actions are never inside the stale state:

```tsx
  return (
    <DataView query={query} entityName="meetings">
      <DashboardModule title="Meetings" action={/* unchanged */}>
        <DataView.Body hidesStaleRows>
          <DashboardMeetingsCalendar
            rows={query.rows}
            isPending={isPending}
            month={anchor}
            onMonthChange={setAnchor}
            selectedDay={shownDay}
            onSelectDay={setPickedDay}
          />
        </DataView.Body>
      </DashboardModule>
    </DataView>
  )
```

`Body`'s `min-h-0 flex-1` is inert inside the module's block layout. Check this in Task 6's 1440 and 390 screenshots, where the hub must look exactly as before.

- [ ] **Step 3: Verify.** `pnpm tsc` (`DASHBOARD_MEETINGS_QUERY` has `toolbar: []`, so the root infers `T = never`, which its constraint accepts), `CI=1 pnpm exec eslint <file>`. Open `/dashboard` once: no page error.

- [ ] **Step 4: Commit** by path: `refactor(dashboard): the meetings hub sits in a DataView root and Body`.

---

### Task 5: The pipeline kanban on the parts, and its route on the loading-screen rule

**Files:**
- Create: `src/features/customer-pipelines/ui/components/customer-pipeline-kanban.tsx` (Owner confirms 2)
- Modify: `src/features/customer-pipelines/ui/views/customer-pipeline-view.tsx`
- Modify: `src/app/(frontend)/dashboard/pipeline/[pipeline]/page.tsx`
- Modify: `src/app/(frontend)/dashboard/pipeline/[pipeline]/loading.tsx`
- Modify: `src/features/agent-dashboard/ui/components/pipeline-route-pending-view.tsx`

**Interfaces:**
- Produces: `CustomerPipelineKanban` (no props), the data view. `CustomerPipelineView` (no props, export unchanged, still re-exported by `ui/views/index.ts`) is its frame and boundary.

- [ ] **Step 1:** `git status --short` on the five paths → no output.

- [ ] **Step 2: Create `customer-pipeline-kanban.tsx`.** Move `CustomerPipelineView`'s body here whole: the two module constants, `getItemValue`, every hook, the mutation, `handleMoveItem`, the overrides and `renderCard`. Rename the function `CustomerPipelineKanban`. Then replace its return. The `PageBar`, `EmptyState` and outer frame imports go, and `DataView` comes in:

```tsx
  return (
    <DataView query={query} entityName="customers">
      <MeetingActionsHost>
        <ProposalActionsHost>
          <CustomerActionsHost overrides={customerOverrides}>
            <ProjectActionsHost>
              <div className="flex h-full min-h-0 flex-col gap-(--gutter)">
                <DataView.Bar className="shrink-0">
                  {/* the metrics bar, PipelineSelect and KanbanStageFilter row, unchanged */}
                  <DataView.Toolbar>
                    <QueryToolbar.Standard searchPlaceholder="Search by name, email or phone…" sort />
                  </DataView.Toolbar>
                </DataView.Bar>

                {/* A drop onto rows of another key would move the wrong card, and a move holds the board until it saves and re-reads. */}
                <DataView.Body
                  empty={{ description: 'Start by scheduling meetings with customers' }}
                  className={cn('data-[stale=true]:pointer-events-none', isMoving && 'pointer-events-none opacity-60')}
                >
                  <KanbanBoard<CustomerPipelineItem> /* props unchanged */ />
                </DataView.Body>
                {/* CreateMeetingModal block, unchanged */}
              </div>
            </ProjectActionsHost>
          </CustomerActionsHost>
        </ProposalActionsHost>
      </MeetingActionsHost>
    </DataView>
  )
```

Notes for the implementer:
- `empty` gives only the description. The title defaults to `No customers` (D74). `DataView.Empty` swaps in "No customers match these filters" when a filter or search is active, which the old inline ternary did by hand. The `bg-card` fill and the centring wrapper go: `EmptyState` already fills and centres.
- The settle's comment above `settlingMove` stays, but its "dims the board" now happens through `Body`'s `className`. Keep the reason (a viewer's own refetch dims; a background one does not).
- `CustomerPipelineMetricsBar`'s `isLoading={query.isPending || query.isStale}` is unchanged.

- [ ] **Step 3: `customer-pipeline-view.tsx` becomes the frame and the boundary** (the loading-screen rule: the page, `loading.tsx` and the layout's pending view all render this one component):

```tsx
'use client'

import { CustomerPipelineKanban } from '@/features/customer-pipelines/ui/components/customer-pipeline-kanban'
import { DataViewBoundary } from '@/shared/components/data-view/core/ui/boundary'

// Clips vertically only: the board's scroller reaches out into the page's side insets.
export function CustomerPipelineView() {
  return (
    <div className="flex h-full w-full flex-col overflow-y-clip">
      <DataViewBoundary>
        <CustomerPipelineKanban />
      </DataViewBoundary>
    </div>
  )
}
```

- [ ] **Step 4: The three renderings drop their own boundary.**
  - `page.tsx`: the return becomes `<HydrateClient><CustomerPipelineView /></HydrateClient>`; delete the `DataViewBoundary` import.
  - `loading.tsx`: `<DataViewPending><CustomerPipelineView /></DataViewPending>`; delete the `DataViewBoundary` import.
  - `pipeline-route-pending-view.tsx`: `<PipelineProvider><CustomerPipelineView /></PipelineProvider>`; delete the `DataViewBoundary` import; its comment about the provider stays.

- [ ] **Step 5: Verify.**

```bash
pnpm tsc 2>&1 | tail -3
CI=1 pnpm exec eslint src/features/customer-pipelines "src/app/(frontend)/dashboard/pipeline" src/features/agent-dashboard/ui/components/pipeline-route-pending-view.tsx
grep -rn "DataViewBoundary" "src/app/(frontend)/dashboard" src/features/agent-dashboard/ui/components/pipeline-route-pending-view.tsx   # expect no output
grep -rn "EmptyState\|PageBar" src/features/customer-pipelines   # expect no output
```

Open `/dashboard/pipeline/fresh` and `/dashboard/pipeline/leads` once each and check for no page error.

- [ ] **Step 6: Commit** by path (all five; `git add` the new file first): `refactor(pipeline): the kanban composes the DataView parts; its boundary moves inside the view`.

---

### Task 6: Verification and the review flows

**Files:**
- Test: `$W/check-calendars-kanban.mjs`, `$W/shots.mjs` (workspace, not committed)

- [ ] **Step 1: Write `$W/check-calendars-kanban.mjs`.** It forces each state read-only and screenshots it once. It uses `openPage(redirect, extra, { viewport })` from the copied `check-lib.mjs`. If that signature differs, adapt the call and leave `check-lib.mjs` alone. Cases, at 1440×900 and 390×844, as super-admin:

| View | Case | How | Assert |
|---|---|---|---|
| schedule (week) | step | CDP latency 1500 ms, click `Next` (`aria-label="Next"` in `CalendarHeader`) | `Body` has `data-stale="true"`, computed opacity `1`; the `Previous` button's opacity `1` and clickable; skeleton cards shown, no `MeetingCard` of the old week |
| schedule (month) | step | `?s_v=month`, same | same |
| schedule (activities) | step | `?show=activities`, same | same |
| schedule | highlight | throttled cold load of `/dashboard/schedule?highlightMeeting=<id of a meeting in the shown week, read from the page's first rows>` | the card is in view (`getBoundingClientRect` inside the viewport) once the page commits; `highlightMeeting` leaves the URL about 10 s later |
| hub | month | `/dashboard`, CDP latency, click the day picker's next-month button (`getByRole('button', { name: /next month/i })`) | `Body` opacity `1`, picker buttons clickable, the agenda's skeleton rows shown |
| pipeline (fresh) | stale | CDP latency, type `a` in `Search customers` | after 600 ms: `Body` opacity `0.6`, `pointer-events: none`, `aria-busy="true"` |
| pipeline | refresh | click `Refresh` | opacity `1`, no `data-stale` |
| pipeline | empty | search `zzqx-no-such-record` | `Body` shows "No customers" and "No customers match these filters"; the `EmptyState` root has no `bg-card` class; clearing the search brings the cards back |
| pipeline | move | `page.route` on `customerPipelinesRouter.moveCustomerPipelineItem`: wait 1500 ms, then `route.fulfill({ status: 500, body: 'forced' })`. Drag the first card of a stage to a column its stage may move to (`pipelineConfigs.fresh.allowedTransitions`) with `mouse.down` → `mouse.move` in 10 steps past 8 px → `mouse.up` | during the wait: `Body` opacity `0.6`, `pointer-events: none`. After it: the "Failed to move customer" toast, then opacity `1`. Nothing is written: the faked answer never reaches the server |
| pipeline | error | `page.route` on `getCustomerPipelineItems` → 500, then search `b` | `Try again` shows above a row-less board, with no `EmptyState`; clearing the search escapes it |
| all | page errors | `errors` from `openPage` | empty |

If dnd-kit can't be driven to a drop in Playwright after a fair try, record it in `progress.md` and leave the move to Oliver's flow (below); do not fake it another way. If the forced 500 takes longer than 90 s to surface (TanStack retries a 5xx read), raise the wait. Don't switch to a 4xx.

- [ ] **Step 2: Run the whole suite.**

```bash
W=.superpowers/sdd/2026-12-07-data-view-calendars-and-kanban
timeout 1200 node $W/check-calendars-kanban.mjs > $W/final-states.txt 2>&1; echo "states exit $?"
timeout 590 node $W/check-return.mjs > $W/return-after.txt 2>&1; echo "return exit $?"
timeout 400 node $W/check-error-return.mjs > $W/error-return-after.txt 2>&1; echo "error-return exit $?"
timeout 400 node $W/check-home.mjs > $W/home-after.txt 2>&1; echo "home exit $?"
timeout 400 node $W/check-week-entry.mjs > $W/week-after.txt 2>&1; echo "week exit $?"
node scripts/perf/layout-probe.mjs --only home,pipeline,schedule-week,schedule-today > $W/layout-after-390.txt 2>&1; echo "layout390 exit $?"
node scripts/perf/layout-probe.mjs --only home,pipeline,schedule-week,schedule-today --viewport 1440x900 > $W/layout-after-1440.txt 2>&1; echo "layout1440 exit $?"
for k in schedule pipeline-fresh pipeline-leads; do node scripts/perf/page-probe.mjs $k 3 > $W/probe-after-$k.txt 2>&1; done
for k in schedule pipeline-fresh pipeline-leads; do diff <(grep -E "^=== |card renders" $W/probe-before-$k.txt) <(grep -E "^=== |card renders" $W/probe-after-$k.txt) && echo "$k cards: same"; done
pnpm tsc 2>&1 | tail -3; echo "tsc exit $?"
pnpm lint > $W/final-lint.log 2>&1; echo "lint exit $?"
pnpm theme:check > $W/final-theme.log 2>&1; echo "theme exit $?"
```

Expected: every exit 0; each probe prints "cards: same" (card renders per item unchanged); the instant-return checks pass under their throttling (H2: dev doesn't prefetch `loading.tsx`, so the scripts throttle CDP to 300 ms latency, 60 000 B/s); the layout probe confirms `Body` cut no bleed on the board or the week grid. A timing difference in the probes alone is noise on dev; report it, don't chase it.

- [ ] **Step 3: Screenshots.** `$W/shots.mjs` covers schedule (week), schedule (activities), `/dashboard` and `/dashboard/pipeline/fresh` at 1440 and 390, light and dark (`page.emulateMedia({ colorScheme })`), as super-admin (no `as`) and as agent (`as=oliver@triprosremodeling.com`). Save them as `$W/shot-<view>-<width>-<scheme>-<role>.png` (expect 32). Look at each one: the bars, toolbars, calendars, hub and board must look as before. The only intended difference is the kanban's empty state (dashed box, no card fill) when it shows.

- [ ] **Step 4: Draft PR and the review flows.** Open the draft PR early (`docs/agents/shipping.md`, Build). The flows below go on the lane's board page (#365), run by the agent on the preview first with a screenshot each. Oliver walks them on the iPad preview, or on the review slot (`pnpm review feat/358-data-view-calendars-and-kanban` from the main checkout; his dev server on :3001):
  1. **Schedule week and month step.** Open Schedule, step a week forward and back, switch to Month and step a month. The date controls never grey out; the grid shows grey placeholder cards until the new week's meetings land.
  2. **Activities.** Switch "Show" to Activities and step a week. Same as flow 1; a dot's ⋯ → Delete opens the confirm dialog (cancel it).
  3. **Highlight.** From a customer's profile, open one of their meetings in the schedule. The page scrolls to that card and it glows, once.
  4. **Home hub.** On the dashboard, page the Meetings calendar to next month and back, pick a day, press the Today icon. The month picker never greys out; the agenda shows two placeholder rows while a month loads.
  5. **Kanban filter and empty.** On the Fresh pipeline, search a name: the board greys slightly while it loads and can't be dragged. Search nonsense: a dashed "No customers / No customers match these filters" box with no card fill. Clear it: the board returns.
  6. **Kanban move (Oliver only: it writes data).** Drag a card to the next stage. The board greys at once and can't be dragged until the move saves, then the card sits in its new column.
  7. **Instant return.** Open Pipeline, then Schedule, then Home, then Pipeline again. Each return shows its cards at once, with no grey and no placeholder flash.

- [ ] **Step 5: Hand back.** Report the commit list, the suite results, the probe comparison, where the screenshots are, and anything recorded in `progress.md`. The final whole-branch review (`code-review`, most capable model) runs over the lane's commits before `/ship-lane`.

---

### Task 7: Self-review sweep (before the final review)

- [ ] **Step 1:** Comments cite nothing: `grep -rn -i "review focus\|plan call\|task [0-9]\|DV[0-9]\|D7[0-9]\|spec §" src/shared/components/data-view/core/ui/body.tsx src/features/schedule-management src/features/agent-dashboard/ui/components/dashboard-meetings-hub.tsx src/features/customer-pipelines "src/app/(frontend)/dashboard/pipeline" src/features/agent-dashboard/ui/components/pipeline-route-pending-view.tsx` → no output.
- [ ] **Step 2:** The spec's success criteria for these phases: `grep -rn "PageBar" src/features/schedule-management src/features/customer-pipelines` → no output; `grep -rln "useDataViewQuery" src/features src/shared | xargs grep -L "DataView\b\|DataView "` lists only hooks and files that pass their query to a `DataView` elsewhere. Every `useDataViewQuery` caller renders inside a root, except the dashboard's card lists (DV11, a non-goal) and the action-queue/snapshot reads. Record that list in `progress.md`.

---

### Task 8 (on `main`, docs only, after the PR merges): delete the spec, keep its decisions

Docs go straight to `main` (`docs/agents/shipping.md`, Changes that take no lane). This runs in the main checkout or the epic home, never in the lane. Re-read every file live first; another session may hold the trackers.

**Files:**
- Delete: `docs/superpowers/specs/2026-10-07-data-view-surface-design.md`
- Modify: `docs/plans/2026-10-12-data-views-epic.md`, `docs/plans/2026-09-26-records-management-epic.md`, `GLOSSARY.md`, and any other file the grep in Step 1 lists (the DV8 plan included)

- [ ] **Step 1: Inventory.** `grep -rln "2026-10-07-data-view-surface-design\|data-view spec" docs GLOSSARY.md CLAUDE.md` and record the list. Every hit is re-pointed in Step 3 or is history (a shipped plan's git copy).
- [ ] **Step 2: Carry the decisions into the tracker's §3.** Add a section "Data-view design decisions (kept from the deleted spec, 2026-12-07)" with:
  - the spec's §11 table #1–#18 verbatim, with #13's stale rule marked "amended by D73: a body that hides stale rows itself opts out (`hidesStaleRows`)";
  - the loading-screen rule (spec §3.8, one paragraph): a route's page, its `loading.tsx` and the layout's pending-view entry render one component that owns every `DataViewBoundary` inside it; no lint guard;
  - one line saying where the rest now lives in code: `src/shared/components/data-view/core/ui/` (`root.tsx` boundary check, `body.tsx` stale and empty rules, `count.tsx`, `empty.tsx` copy, `boundary.tsx` and `pending.tsx`).
- [ ] **Step 3: Re-point.**
  - Tracker §1 "Defined in" cells and "Vocabulary is in data-view spec §2" → this tracker's §3 and `GLOSSARY.md` "Data view terms".
  - Records tracker D65, D67 and D73: "data-view spec §x" → "data-views tracker §3".
  - `GLOSSARY.md` line 133 (fixed on `main` in `8f7fafa17`) says the calendars, the hub and the kanban "still compose `DataViewBoundary` and `QueryToolbar` themselves until they move onto it". Rewrite that sentence to say every data view, these included, composes the `DataView` parts.
- [ ] **Step 4: Tracker rows.** DV5 and DV6 → `[x]`, with the PR (named "PR #N (data-view calendars and kanban)") and its squash commit on the epic branch. Retire H4 (the pipeline is on the loading-screen rule), and close §7's first deferred minor (the schedule highlight now reads under the boundary). H1 now names DV8 only.
- [ ] **Step 5: Check and commit.** Run the Step 1 grep again; no hit may remain outside history. Then:

```bash
git rm docs/superpowers/specs/2026-10-07-data-view-surface-design.md
git commit -m "docs(data-views): DV5 and DV6 built; the data-view spec's decisions move into the tracker and the spec goes (#358, #359)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -- docs/superpowers/specs/2026-10-07-data-view-surface-design.md docs/plans/2026-10-12-data-views-epic.md docs/plans/2026-09-26-records-management-epic.md GLOSSARY.md <other re-pointed files>
git show --stat HEAD
```

The commit message names the issues with no closing keyword (`#358`, not `closes #358`): only the checkpoint PR closes them.

---

## Self-review notes

- **Spec coverage (phases 2–3, §6):** schedule meetings (Task 2), schedule activities (Task 3), dashboard meetings hub (Task 4), pipeline kanban with its boundary moved inside the view (Task 5). Deleted: the two hand-copied strips and fill cells (Tasks 2–3); the kanban's dim wrapper and `EmptyState` (Task 5); the boundaries in `pipeline/[pipeline]/page.tsx`, `loading.tsx` and `PipelineRoutePendingView` (Task 5). §3.5's move settle through `className`: Task 5. §8's verification: Task 6. §10, delete the spec when the third phase ships: Task 8.
- **Rulings:** D72 (one plan) is this file. D73 (opt-out): Task 1, used in Tasks 2–4; name in Owner confirms 1. D74 (kanban `DataView.Empty`, no `bg-card`): Task 5. No ordering link to issue #309 (FR4 · FR5): see Shared parts.
- **Tracker items closed here:** H4 (Task 5), §7's schedule-highlight minor (Task 2), and the §6 carried checks (Task 6).
- **Spec drift found while planning:** the spec's paths (`data-view/` → `data-view/core/`) and its probe (`.superpowers/harness/pipeline-schedule-perf/` → `scripts/perf/page-probe.mjs`). `GLOSSARY.md:133` was corrected on `main` in `8f7fafa17`; Task 8 only drops its "until they move" clause. The spec itself goes.
- **Not in this plan:** a view-type switch (D77 sets it as the direction; the parts stay body-agnostic, so nothing here blocks it), the dashboard card lists (DV11), loading screens for other routes (DV10), bulk actions (DV9), the table skeleton height (H7).

**Confidence: 8/10.** Every file, the code shape and the checks are named against `origin/main@bfccba5fa`, and no other lane edits these files. What holds it below 9: the owner's answers to Owner confirms 1, 2 and 5, and whether Playwright can drive a dnd-kit drop for the agent-run move check (Oliver's own move covers it if not).
