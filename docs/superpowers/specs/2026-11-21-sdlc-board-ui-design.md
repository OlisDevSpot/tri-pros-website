# SDLC Board UI

Spec for the board UI plan (#316), under the AI-native SDLC epic (#315). Approved by the owner 2026-11-21, amended 2026-11-23, 2026-11-29 and 2026-12-01. This text lived in the body of #316 from 2026-11-23 to 2026-12-03 and is moved here unchanged; before that it was `docs/superpowers/specs/2026-11-21-ship-board-ui-design.md` (#299).

Read it with three later rulings in mind, each of which wins over the text below:

- **Orca is the cockpit (owner 2026-12-03, R4.1 in `docs/plans/2026-11-29-ai-native-sdlc-epic.md`).** The board keeps the epic map, the epic overview and the review flows on its existing lane page. The status strip, the toolbar and the lane page redesign (tasks 7, 8 and 10) are dropped.
- **The board is a view, not a store (owner 2026-12-01).** Lanes are drawn from GitHub and git and no session writes a board row; decisions are asked in the lane's session and recorded with the lane's issue. Sections 4, 6.4 and 8 predate this.
- **The epic overview has its own spec:** `docs/superpowers/specs/2026-11-30-epic-overview-design.md`. It wins over section 6.2.

Tasks and status: `docs/superpowers/plans/2026-11-21-sdlc-board-ui.md`.

## 1. Goal

The owner's words (2026-11-21): the board must let him "orchestrate the orchestrators". He delegates work to agent teams, each run by one orchestrator, and his observability is this board. It must show, the way he ships, what each lane is doing, what is waiting on him and what is broken, and let him act from there. More and more of that happens on the iPad and the phone, where he often talks to a voice agent that reads and writes the board while he watches.

He also wants the GitHub issues model revived and "improved tremendously", with the data kept "in the place that is the easiest to keep in sync". Each epic has "its own rules, requirements and journey" that must stay visible while work happens inside it. Since 2026-11-23 that place is the epic's GitHub issue and its sub-issues, not a file under `docs/plans/`.

## 2. Decisions already made

| # | Decision | Source |
|---|---|---|
| 1 | GitHub issues are the record of all work; Project 3's Status shows what is in flight. The board is where the owner orchestrates. | owner, 2026-11-21 |
| 2 | Three kinds of work: **epic** (an issue labelled `epic`; its plans are sub-issues), **standalone plan** (one issue), **bug** (an issue labelled `bug`, on the hotfix path). Areas are `area:*` labels. | owner, 2026-11-21 |
| 3 | One worktree per plan. No alternative branches off a lane; a new idea gets its own worktree and lane. | owner, 2026-11-21 |
| 4 | The shared vocabulary (§3) and one home per fact (§4) are approved. | owner, 2026-11-21 |
| 5 | Direction **B, the epic map**, over A (inbox) and C (mission control). | owner, 2026-11-21 (studies page) |
| 6 | Corrections to B: an epic overview with its requirements, rules and journey; native filtering by kind (epics, standalone, bugs); search across epics, plans, bugs and lanes; collapsible epics; "nice UI/UX features". | owner, 2026-11-21 |
| 7 | Bring back v7's "blocked by / blocking" diagram (the blocker map). Use the studies page's main concepts and layout as the baseline. | owner, 2026-11-21 |
| 8 | Fold v7's per-lane findings (its lane page sections) into B's layout. | owner via the orient session, 2026-11-21 |
| 9 | Laptop proportions lead the layout; iPad and phone are designed too. R8.1 still holds for the phone's first screen. | owner, 2026-11-21 |
| 10 | Mocks use real data with stand-ins marked. | owner, 2026-11-21 |
| 11 | Scope split: this lane is what the board shows and does; what has to exist behind it becomes follow-up lanes (§12). | owner, 2026-11-21 |
| 12 | Kept from the orient design: "decision", "owner check", "Watch out", "N waiting on you"; decisions are their own docs keyed by lane; answers are given on the page and applied by the agent. | orient design decisions 4, 12, 15 |
| 13 | An epic is one parent lane: its own row, epic issue and branch; each plan is a sub-issue and a child lane whose branch and PR stack on the epic's branch. *(amended 2026-11-23: "tracker" became the epic issue)* | owner, requirement 1.4, 2026-11-21 |
| 14 | An epic's requirements live in its committed tracker file, the one the epic issue links to (ADR-0007). *(amended 2026-11-29 to follow ADR-0007)* ~~An epic's requirements live in its issue body, a `## Requirements` table (`ID`, `Requirement`, `Status`, grouped under `###` headings). The AI-native SDLC's R0–R8 move there from the board's `requirements` collection (§8.6). *(amended 2026-11-23; was: board collection and tracker files)*~~ **Deprecated 2026-11-29** | owner, 2026-11-23 · ADR-0007, 2026-11-24 |
| 15 | The epic overview's Journey lists the epic's plans; a lane page shows only that plan's own steps. | owner, 2026-11-21 |
| 16 | Steps are named On prod · This release · Next · Later everywhere. | owner, 2026-11-21 |
| 17 | The board's written facts are kept in sync by a SDLC sync skill that runs as work happens and keeps GitHub issues and the board aligned, not by `/orient`. The skill is its own design (§12). | owner, 2026-11-21 |
| 18 | Type-check collisions get their own red edge, "imports break", once the check exists. | owner, 2026-11-21 |
| 19 | The sync skill is designed right after the AI-native SDLC epic; the other proposed parallel-lane skills keep the 15 Nov order (after Tasks 1–16). Only the board slices that need its outputs wait for it (decision 33). *(amended 2026-11-23; was: before this board's build)* | owner, 2026-11-21 · 2026-11-23 |
| 20 | File areas come from the PR's changed files when a PR exists, from the sync skill otherwise. | owner, 2026-11-21 |
| 21 | Rulings live in the rulings table of the issue's tracker file (ADR-0007). An override edits the original row in place: the new text takes over under the same ID, and the old text stays struck through and marked `Deprecated <date>`; a new ID is only for a genuinely new decision. The Rules tab and the lane page read that table. Rulings already posted as `Ruling <ID>:` comments stay until #336 moves them. *(amended 2026-11-29 to follow ADR-0007)* ~~Rulings are issue comments, one per ruling, on the issue they rule on (the epic or a plan). Each starts `Ruling <ID>:` (for example `Ruling WF7:`). An override edits the original comment: the new text takes over under the same ID with "updated by the owner <date>", and the old text stays below as `**Deprecated <date>**` + struck-through text. A new ID is only for a genuinely new decision. The Rules tab and the lane page read these comments. *(amended 2026-11-23; was: the tracker's rulings table)*~~ **Deprecated 2026-11-29** | owner, 2026-11-23 · ADR-0007, 2026-11-24 |
| 22 | Blocking between issues lives in GitHub's native "blocked by" links (written by `/to-tickets`). The board's connector cannot read them, so the sync skill copies them to the lane row (`blockedBy`, with `blockedBySyncedAt`), and the blocker map says when they were copied. `stackedOn` (a git fact) and `blockReason` stay on the row. *(amended 2026-11-23; was: the row is the home)* | owner, 2026-11-23 |
| 23 | A lane on the agent's move is "gone quiet" after 4 days with no commit, push, preview build or check-in. | owner, 2026-11-21 |
| 24 | **Start on issue** sits on each Backlog row and shows a copyable one-line command that starts a worktree session on that issue; it starts no agent. The session it starts creates the lane row `issue-<n>` (the lane hook, §8.3); the page writes no row. *(amended 2026-11-23; was: the button creates the lane row under its epic. A page-side create would fail `update` on a missing doc and lock the page read-only)* | owner, 2026-11-21 · 2026-11-23 · Ruling BU24 |
| 25 | "Gone quiet" is kept; "signal" is not used (the strip is the **status strip**, each count a **status filter**); "pull into flight" becomes **Start on issue**. | owner, 2026-11-21 |
| 26 | The orient session keeps the `ship-board-ui` row; this work gets a row keyed by this issue's number. | owner, 2026-11-21 |
| 27 | A plan is done in two stages: "On prod" when its issue closes; "This release" when its PR merged into the epic branch. The epic's progress bar shows both. | owner, 2026-11-21 |
| 28 | In an epic's Journey, open plans with no lane go under Next when labelled P0 or P1, otherwise Later. | owner, 2026-11-21 |
| 29 | One lane carries one issue. Lanes that bundle items today split: each item gets its own issue and lane, stacked where one builds on another. | owner, 2026-11-21 |
| 30 | The tab bar stays with Now renamed Map; board-wide decisions show as one "Board · N waiting on you" row on the map and count in "waiting on you". | owner, 2026-11-21 |
| 31 | Work that touches only docs, scripts, skills or outside services gets no worktree: at most a branch off the main checkout. The board's source (`.claude/skills/ship-board/`, an artifact page) and its build follow that rule. | owner, 2026-11-21 |
| 32 | This spec lives here, as a sub-issue of the AI-native SDLC epic, which is the main epic for the AI-native SDLC. | owner, 2026-11-23 |
| 33 | Slice this issue now. Only the tasks that need the sync skill's outputs (a phase's `step`, `brief.areas` for unpushed branches, the `blockedBy` copy, a refreshed collisions snapshot) are blocked by #321; everything else ships first on the §8.4 fallbacks. *(updated 2026-11-24 by Ruling DC1: the slices are tasks in `## Tracker`, so the wait is written on task 11 rather than as a GitHub link.)* | owner, 2026-11-23 · Ruling BU33 |
| 34 | A lane's epic is its issue's GitHub parent. Membership is never a blocker: `stackedOn` stays for real git stacking only. The AI-native SDLC epic (#315) gets an epic row. A plan's tasks are the checklist in its own body (Ruling DC1), shown on its lane page, never as nested lanes. *(amended 2026-11-24; was: a plan's sub-issues, #311's T1–T16, nest under its row)* | owner, 2026-11-23 · Ruling BU34 |
| 35 | A plan in an epic opens its PR against the epic branch; "This release" means merged there (decision 27). `CLAUDE.md`'s "Epic worktrees ship in slices" line is fixed to match on a `docs/` branch (#334). | owner, 2026-11-23 · Ruling BU35 |
| 36 | A plan is tracked in a `## Tracker` checklist in its own issue body, not in sub-issues; `/to-tickets` on a plan writes that checklist. Sub-issues are one level: an epic's plans. | owner, 2026-11-24 · Ruling DC1 on #315 |
| 37 | An epic shows once on the map: its block header carries the epic lane's own chips (stage, whose move, check-in, waiting) and its Next line; the block lists only its plans. | owner, 2026-11-24 · Ruling BU37 |
| 38 | The board ships from merged code: each task's PR merges before the republish. The first GitHub republish asks for the whole §8 tool list once (`issue_read`, `list_issues`, `list_pull_requests`, `pull_request_read`, `list_commits`, plus Vercel's `list_deployments`), so later tasks add no new permission prompt. | owner, 2026-11-24 · Ruling BU38 |

## 3. Vocabulary

| Word | Means |
|---|---|
| Epic | A GitHub issue labelled `epic`. Its body holds its goal, spec and `## Requirements`; its comments hold its rulings; its sub-issues are its plans. It is also a lane (decision 13): its own row, branch and checkpoint PR. |
| Plan | A GitHub issue for one piece of work, a sub-issue of an epic or standalone. Its spec is its issue body (`/to-spec`); its tasks are the `## Tracker` checklist in that body (`/to-tickets`, Ruling DC1), never sub-issues. |
| Bug | A GitHub issue labelled `bug`. Ships on the hotfix path. |
| Lane | One issue being worked on now: its own worktree, branch `{type}/{issue}-{slug}`, draft PR and preview. |
| Orchestrator | The one Claude Code session that runs a lane and its subagents. |
| Board | The SDLC board artifact, where the owner sees and steers lanes. |
| Ruling | An owner decision recorded as one issue comment starting `Ruling <ID>:` (decision 21); an override edits that comment and keeps the old text struck through as deprecated. Replaces the old "tracker" rulings tables. |
| Decision / owner check / "N waiting on you" | A question the owner answers; a thing only he verifies; the count of both. |
| Activity | A lane's timeline: its own commits (not main's, merged in), pushes, preview builds, PR events, orchestrator check-ins. |
| Checkpoint PR | An epic branch's PR into `main`: how an epic's merged plans reach prod. |
| Backlog | Open issues with no lane row, folded under the map. Not a Project 3 Status (Project 3 has none). |
| Status filter "waiting on you" | "N waiting on you" (open decisions and owner checks) plus lanes with a merge-ready PR or `move: you`. The count on a lane page stays decisions and checks only. |

Retired: the **tracker file** (an epic's file in `docs/plans/`). Its parts moved into the epic issue: status into the body and the lane row, requirements into the body, rulings into comments, plans into sub-issues. **Tracker** now means a plan's `## Tracker` checklist in its issue body (Ruling DC1).

New words (decision 25): **gone quiet**, **Start on issue**, **status strip** / **status filter**.

## 4. Where each fact lives

| Fact | Its one home | Who writes it | The board reads it |
|---|---|---|---|
| What the work is: title, kind, area, epic → plan | GitHub issue (title, labels, parent; decision 34) | owner or orchestrator | live, GitHub connector (`get_sub_issues` per epic gives membership) |
| Spec and goal | the issue body (goal = its first paragraph) | `/to-spec` | live |
| Requirements | the epic's tracker file, linked from the epic issue (decision 14, ADR-0007) | owner or orchestrator | live, the file read from the branch the issue links to |
| Rulings | the tracker file's rulings table (decision 21, ADR-0007) | orchestrator, copying the owner's ruling | live, the same file |
| Done / still needed | sub-issues closed / open | GitHub, when a PR with `Closes #N` merges | live |
| Blocked by / blocking | GitHub native links (decision 22) | `/to-tickets` | board db copy on the row, written by the sync skill as row ids (it maps each issue number to the row whose `issue` matches; an issue with no row is written `issue-<n>`) |
| PR, checks, changed files | GitHub | pushes | live |
| Preview, build state | Vercel | automatic | live, Vercel connector (as v7) |
| Commits per day | GitHub, the branch | pushes | live, for pushed branches |
| Stage, next step, whose move | lane row | orchestrator | board db |
| Orchestrator check-in | lane row `session` | the lane hook | board db |
| Stacked on, block reason | lane row `stackedOn`, `blockReason` | orchestrator | board db |
| Phases (with their step), watch-outs, agent's list, evidence, areas of unpushed branches | lane row `brief` | the sync skill (decision 17) | board db |
| Decisions and answers | `decisions` docs | orchestrator asks, owner answers on the page | board db |
| Collisions between lanes | `snapshots/collisions` | the sync skill | board db |

Rules for reading and writing: a fact is read from its home, never from a copy, with one named exception (blockers, decision 22). A fact is written in its home only; rows stop repeating what GitHub or Vercel know (title, PR number and state, labels). "Add a lane" means opening or picking the issue, then creating the row with the issue number. When the owner answers a decision on the board, the agent that applies it also writes the `Ruling <ID>:` comment on the issue.

## 5. Approaches

**What the board is (picked by the owner):** A inbox (a feed of what needs him, the work tree in a side column), **B epic map** (a status strip on top, then epics → plans → lanes), C mission control (a 14-day timeline per lane). B is the only one whose main structure is the agreed model; A's cards live on inside B's lane page and C's timeline inside each row's sparkline.

**How it is built (Claude's call, stated):**
1. **Evolve v7's plain HTML/JS** on a branch off the main checkout (decision 31) (`page.html`, `lane-core.js` pure and tested, `lane-view.js` renderers, the Playwright harness on a mock store). Chosen: the data schema, 28 unit tests, the harness and the blocker map already exist, and the studies mock already runs v7's `layoutBlockerMap` unchanged.
2. Rewrite in React from a CDN. Rejected: throws away the harness and tests for no gain the owner asked for.
3. The claude.ai Dashboard artifact type. Rejected: the board's interactions (answering decisions, the blocker map, the voice-agent writes) are custom.

## 6. Content and layout

The studies page, version 3, is the reference rendering for every screen below; where this section and the mock differ, this section wins.

### 6.1 The map (first screen)

Top to bottom:

1. **Top bar and tabs**: "AI-native SDLC", a short status line ("epic map · N lanes in flight", hidden on the phone), and v7's tab bar with **Map** in place of Now: Map · Decisions · Merge · Flow · Setup · Reference. Decisions keeps v7's grouped list (board-wide first).
2. **Status strip**: five counts, each a **status filter**, each a toggle that dims every row it does not match and unfolds the epics that hold a match. Tap again to clear. A count whose source has not answered (loading, denied, not connected) shows "—", never 0.
   - **waiting on you**: lanes with an open decision, an unticked owner check, a merge-ready PR, or `move: you`; plus epics with an open decision.
   - **broken**: a preview build in error, or a PR whose checks fail. Zero reads as a plain all-clear line.
   - **ready to merge**: PR open, checks pass, no conflicts, preview ready.
   - **gone quiet**: the agent's move and no commit, push, preview build or check-in for 4 days or more (decision 23).
   - **collisions**: lane pairs with conflicting files in the snapshot, plus type-check collisions once that check exists (§12).
3. **Toolbar** (sticky under the top bar):
   - **Search**: matches epic names, plan names, issue numbers (`#291`), branch names and next steps. A match opens its epic, highlights the text, and an empty result says what search covers and offers Clear. `/` focuses it from anywhere on the page; Esc clears it.
   - **Kind switch**: All · Epics · Standalone · Bugs, each with its count.
   - **Collapse all / Expand all**.
4. **Blocks**, top to bottom:
   - **Board · N waiting on you** (decision 30): one row for decisions with no `lane`, shown while any is open; tapping it opens the Decisions tab.
   - **Epic blocks**, one per epic row (decision 13); the header is the epic lane itself (decision 37), in the order the owner sets (the epic row's `order`). A lane sits in the block of its issue's GitHub parent (decision 34); a plan's tasks are its `## Tracker` checklist, shown on its lane page (decision 36). Each header: a fold chevron, the epic's name (opens the epic overview), `#issue epic`, area labels, "N waiting on you" when any, progress with both segments of decision 27 (On prod, and merged into the epic branch), the epic branch's own preview and checkpoint PR chips when it has them, an Overview button. Folded, the header still shows one state dot per lane.
   - **Standalone plans · N**: lanes whose issue has no parent and no `bug` label.
   - **Bugs · N in flight**: lanes whose issue is labelled `bug`.
   - **Backlog · N** (folded): open issues with no lane row, `epic` issues first; each row has **Start on issue** (decision 24).
   - A row with no `issue` yet goes under Standalone plans, marked "no issue yet".
   Folds persist per device in browser storage.

### 6.2 Epic overview

> Superseded where they differ by the [epic overview spec](https://github.com/OlisDevSpot/tri-pros-website/blob/main/docs/superpowers/specs/2026-11-30-epic-overview-design.md) (owner 2026-12-01): six tabs, and a plan is On prod by its PR, never because its issue is closed.

Opened from the epic's name or Overview. A wide side panel on laptop and iPad, a bottom sheet on the phone. Esc or Close returns to the map.

- Header: `epic · #issue · areas`, name, the goal line (the first paragraph of the epic issue's body).
- Summary: plans done (with bar), lanes in flight, waiting on you, open requirements.
- Tabs:
  - **Journey**: the epic's plans (sub-issues, in the epic's sub-issue order) in four steps, each linked to its lane when it has one:
    - **On prod**: the sub-issue is closed (its work reached main in a checkpoint merge or its own PR).
    - **This release**: open, and its PR merged into the epic branch (decision 35: a PR whose base is the epic branch, with `merged_at`), or its lane is in flight.
    - **Next**: open, no lane yet, labelled P0 or P1.
    - **Later**: open, no lane yet, P2, P3 or no priority label.
  - The progress bar counts **On prod** plans of all sub-issues; a second, lighter segment shows plans merged into the epic branch and not yet on prod.
  - **Requirements**: parsed from the epic's tracker file (ADR-0007), the copy on the branch the epic issue links to: its requirement rows as written, statuses such as agreed, open, changed, absorbed shown as written. A count of open items heads the tab. An epic whose issue links no tracker shows "no requirements yet" and a link to the issue.
  - **Rules**: every row of the rulings table in the epic's tracker and in its plans' trackers, newest first, each with its date (the update date when overridden), ID, the tracker it is in and its current text; an overridden ruling shows "updated <date>" and folds its struck-through text under "Earlier wording". No cap. While the files load the tab says so; a tracker that fails to load is named in one line and the rest still show.
  - **Plans**: the epic's lanes with state and preview.

### 6.3 Lane page (v7 folded in)

Opened by tapping a lane row, a Journey item, or a blocker-map node. On laptop and iPad a wide panel over the map with "← Map"; on the phone a full sheet. Sections in order:

1. **Header**: `epic › kind · #issue · branch`, name, goal, chips (state, stage, PR, preview — "not pushed" when a lane past build has no PR (R2.1) —, orchestrator check-in, database copy from the row's `neon` field (R1.2), "N waiting on you" → jumps to the cards, "N watch out" → jumps to Watch out), Next.
2. **Waiting on you**: merge-ready PR card; v7's decision cards (options with consequences, Claude's pick, own answer, optional note, Save); owner checks with Mark done; answered cards folded under "Answered · N" with the agent's reply and "waiting for the agent to apply" until `appliedOn`.
3. **Where it stands**: v7's release map from `brief.phases` with numbered pins (decisions), ✓ (checks) and ! (watch). A pin jumps to its card.
4. **What it blocks**: v7's blocker map, from `LaneCore.layoutBlockerMap`, fed by `resolveDeps` (§7): columns waits on / this lane / waiting on it / then; edges built on, waits (with reason), files conflict, overlap clean; parked and "+N more" dashed; a blocker issue with no lane row is a node "#N · no lane" that still blocks; "blockers as of <date>" from `blockedBySyncedAt`, and the overlaps row with "as of <date>" when the snapshot is stale. Epic membership draws no edge (decision 34). A node opens that lane's page.
5. **Activity · 14 days**: the sparkline at full width from the lane's own commits (the PR's commits when it has one, else the branch's commits less main's), preview builds and check-ins, a tick for each merged PR, plus the wait line ("N days since the last commit, built and not shipped") when the lane is past build and not shipped.
6. **Where the change lands**: files per area (decision 20), loaded when the page opens.
7. Folded: **Watch out**, **The agent is handling**, **Already decided** (the lane issue's `Ruling` comments, newest 6, with "all N" opening the full list; replaces `brief.decided`), **How the agent checked this**.

v7's inspector (tap a step, pin, node or bar to see its detail in a side panel) stays for the lane page's own details on laptop; on the phone details open inline.

### 6.4 Voice agent and live writes

When a row, card or epic changes because someone else wrote it to the board db (the voice agent, an orchestrator), the changed element flashes once (reduced motion: an outline instead); the page's own writes and connector refreshes do not flash. On the map the page writes only decision answers, owner checks and the lane edit form, which no longer writes `pr` (GitHub's) or `blockedBy` (the sync skill's copy); it says "add a blocked-by link on #N" instead. The Setup, Skills and Flow tabs keep their v7 writes.

### 6.5 Devices

- **Laptop (1280 and up)**: map with all columns; panels open at the right, 620 px (epic) and 780 px (lane).
- **iPad portrait (820)**: rows wrap chips to a second line; panels as on laptop, full width when narrower.
- **Phone (390)**: the first screen shows the status strip and the first epic without scrolling (R8.1); the status strip sits in one row of five; the kind switch fills the width; Collapse all, area labels and the Overview button hide (the epic name opens it); panels are sheets; the blocker map scrolls sideways at its natural size.
- Every action is a tap target of 32 px or more; keyboard shortcuts are extras.

## 7. Architecture

- **Pure logic in `lane-core.js`** (unit-tested, the one schema). The studies page's `lane-core.js` is v7's unchanged; its new logic sits inline in the mock's HTML and is ported, not copied, because it reads fields live rows do not have (`l.epic`, `l.kind === "bug"`, `l.collide`, `l.deploys`).
  - New: `kindOf(row, issue, parentOf)` from the issue's labels and GitHub parent (epic, standalone, bug); `stateOf` (parked, shipped, you, working, blocked, quiet, agent), which replaces `groupOf` everywhere (row dots, blocker-map nodes, Decisions grouping) so a lane reads the same in every place; `quietDays(lane, activity, today)` from the lane's own last commit, preview build and `session.lastSeen`, falling back to the row's `updated` so a fresh row is not "gone quiet"; the five status-filter predicates; `readyToMerge` (PR open, checks pass, `mergeable_state` clean, preview ready); `searchMatch`; `stepFor(phase)` (its `step`, else the §8.4 status fallback), which `pinsByStep` and `lane-view.js` both call instead of their own copies; `resolveDeps(lanes)` (`issue-<n>` ids with no row become "no lane" blockers instead of being dropped by `activeDeps`); `areasOf(paths)` (changed files → area rows); `parseRequirements` (an issue body's `## Requirements` section); `parseRulings` (issue comments → `{id, date, updatedOn, text, deprecated[{date, text}], issue}`, dates from the closing line, several deprecated blocks allowed, `created_at` only as a fallback).
  - Changed: `validateBrief` accepts `issue` as the brief's anchor (tracker, plan or spec no longer required) and stops validating `decided`, which `Already decided` replaces; `validateLane` checks row fields (`issue`, `order`, `blockedBy` as row ids, `blockedBySyncedAt`); `isEpic` (5+ phases) is renamed `hasStepMap`, so "epic" means the label only.
  - Kept: `layoutBlockerMap`, `openCount`, `waitGap`, `answerPatch`.
- **Renderers in `lane-view.js`**: map, blocks, row, status strip, toolbar, epic overview, lane page (reusing v7's decision card, release map and blocker map renderers). v7 copy that names trackers or "Run /orient" is reworded.
- **State**: one object; filter, kind, search text, open panel and tab are page state; folds go to browser storage (try/catch).
- **Live data**: GitHub and Vercel through the `mcp` capability, `watchTool` for displays with `refetchInterval` 120 s on map-level reads (as v7's Vercel watch). Failures per connector use v7's message table pattern (`VC_MSG`), one table per connector: the map still renders from board data, with a one-line notice of what is missing. A connector awaiting approval shows one button that makes a single `callTool` (a watch cannot ask). The age shown is the result's `cache.storedAt`. Text from GitHub (bodies, comments, table cells) is rendered as text only, never as HTML; links are followed only when they are https on github.com or vercel.app.
- **Watch budget** (the page allows 64 watches per view; one past that fails and never updates):
  - Map, always: `list_issues` (open; `epic` and `bug` labels and the backlog), `get_sub_issues` per epic row (membership, Journey, progress), one `list_pull_requests` (`state: all`, `sort: updated`, 100 per page) joined on `head.ref` in the page (every PR on a lane's branch, "N shipped", PRs merged into an epic branch), `pull_request_read` `get` and `get_check_runs` for open PRs only, Vercel `list_deployments` (keeping every deploy per branch, not only the newest). About 15 for today's board.
  - Only while a panel is open, released when it closes: `issue_read` `get_comments` (Rules, Already decided), `pull_request_read` `get_files` and `get_commits`, `list_commits` for a branch with no PR.
  - If a call filters PRs by head, the value is `OlisDevSpot:<branch>`: a bare branch is silently ignored and returns unrelated PRs.

## 8. Data access

**Reads used as they are:** `lanes`, `decisions`, `snapshots/collisions`, `setup`, `skills`, `flow_nodes`, `flow_changes` (board db); Vercel `list_deployments` (as v7). v7 never reads the `requirements` collection (it subscribes to none), so R0–R8 show nowhere today and step 6 can run at any time.

**Writes used as they are:** decision `answer`, `answeredOn`, `own`, `note`, `done` and the clears (v7); the lane edit form without `pr` and `blockedBy` (§6.4); the Setup, Skills and Flow tabs. The page creates no rows (decision 24).

**New reads (connector declaration, republish needed):** GitHub connector tools `issue_read` (get, get_comments, get_sub_issues), `list_issues` (backlog, by label), `list_pull_requests` (one repo-wide list), `pull_request_read` (get for `mergeable_state`, which the list never returns; get_check_runs, get_files, get_commits), `list_commits` (a branch with no PR). The manifest lists exactly these tools; methods are arguments, not separate grants. Checked live 2026-11-23: every call above returns what the board needs; `get_files` carries each file's full diff (227 files on #297 took 3 calls), and `list_commits` on a lane branch includes main's commits once main is merged in.

**Required changes, run before the dependent build tasks (each needs the owner's go):**
1. **Open the GitHub issues** for active work through the 12-stage flow (CLAUDE.md, GitHub workflow): one `epic` issue per epic (goal in its first paragraph, `## Requirements` in its body) with sub-issues for its plans; issues for standalone plans and bugs. Rulings that today sit in `docs/plans/` and `docs/superpowers/plans/` tables become `Ruling <ID>:` comments on their issues (for example WF1–WF15 on #311). Outward writes on GitHub.
2. **Rows gain `issue`** (one number). One lane is one issue (decision 29): lanes that bundle items today split, so "Data views DV3 · DV3a · DV4" becomes three issues and three lanes (DV3a and DV4 stacked on DV3 where they build on it), "Filter rules FR4 · FR5" two, and "Worktree → PR flow, Tasks 1–16" stays one lane on #311, its tasks in #311's `## Tracker` (Ruling DC1). Splitting a lane with commits on one branch is a git step the owner approves per lane. Epic rows carry the epic's issue; the AI-native SDLC epic (#315) gets one (decision 34). New rows are keyed `issue-<n>`; existing rows get `issue` added (14 of 21 already have it, 2026-11-23). Title, kind and PR number are read from GitHub; `name` and `pr` stay on old rows until the migration removes them. Every blocker a row holds by hand gets a GitHub "blocked by" link first (today `proposal-page` → `data-views` has none), so the first sync does not erase it.
3. **The lane hook finds a row by issue**: it parses the number from the branch name (`{type}/{issue}-{slug}`, the branch rule in CLAUDE.md), falling back to branch match for branches without one, and creates the row `issue-<n>` (stage, `move: agent`, an `order` after its epic's lanes) when the issue has none (decision 24). Fixes the shared-row collision of 2026-11-21 (two lanes on one branch). This issue owns it; #321 lists it only as a known gap.
4. **The sync skill exists** (decision 17, its own design): it writes `step` on each phase, `brief.areas` for unpushed branches, copies GitHub's "blocked by" links to `blockedBy` as row ids with `blockedBySyncedAt` (decision 22), refreshes `snapshots/collisions`, and keeps rows and issues aligned as work happens. Until it ships, the board places phases by status (shipped → On prod; built, building → This release; decided, plan, spec → Next; idea, parked → Later) and shows the snapshot's date. Only the slices that need these outputs wait for it (decision 33).
5. **Republish the board** with the GitHub connector declared alongside Vercel. Adding a server means passing the whole `capabilities` object, since a partial set revokes the rest: `db` (v7's current rules read back first and restated), `user`, and `mcp` with the Vercel entry and the GitHub entry (the connector's display name as the publish result states it). The ship-board SKILL.md Republish section says so for this publish.
6. **Move R0–R8 into the AI-native SDLC epic's body** (decision 14), then delete the board's `requirements` collection, so the requirements have one home. v7 does not read the collection, so this need not wait for step 5. Each requirement's extra fields (`leanCut`, `source`, `agreedOn`) become extra columns; R0's "how it should feel" text heads the section.
7. **Back up before 2 and 6**: a fresh pinned backup of `lanes`, `decisions` and `requirements`, plus v7's page and manifest, in `~/claude-archive/<date>-board-ui/`; the SKILL.md Rollback section points at it instead of the 11-21 backup and v6.

**Not available through connectors:** Project 3's Status column (no Projects tools) and GitHub's "blocked by" links (checked 2026-11-23: `issue_read` get returns no dependency field). Stage and whose move live on the row; blockers are copied to the row (decision 22).

## 9. Requirements map (R0–R8)

| Item | Where it is met |
|---|---|
| R0 (how it should feel; no items) | the whole layout; its text heads the Requirements section (§8.6) |
| 1.1 (open) | settled by 1.4 and decision 35; follow-up "git flow" lane updates the text |
| 1.2 | out of this lane (Neon copies); the row's `neon` field shows as a lane page chip (§6.3.1) |
| 1.3 | blocker map conflict edges + collisions status filter; type-check collisions: follow-up lane |
| 1.4 | epic blocks with their plans by GitHub parent (decision 34); plan PRs into the epic branch (decision 35); stackedOn edges for real git stacking |
| 2.1 | preview chip says "not pushed" when a lane past build has no PR (§6.3.1) |
| 2.2 (open) | follow-up lane "signed-in previews" |
| 2.3 | not the board's |
| 3.1 | status filters + ready to merge make a review sitting one screen |
| 3.2 | follow-up lane "preview notes reach the agent" |
| 3.3 | not the board's |
| 3.4 | "ready to merge" requires checks passing and a ready preview |
| 4.1 | the map; the Backlog block folded under it (§6.1.4) |
| 4.2 | the status strip then the map; one tap opens a lane page |
| 4.3 | lane hook keyed by issue (§8.3); full self-updating rows: follow-up lane |
| 4.4 | GitHub + Vercel live (§8) |
| 5.1–5.3 | not the board's; 5.1 shows as a conflict with 1.4 in the AI-native SDLC epic |
| 6.1, 6.2 | the page writes nothing outward; connectors use the viewer's own grants |
| 6.3 (open) | follow-up lane "Doppler env" |
| 7.1 | wait line and "gone quiet" make built-not-shipped visible |
| 7.2 | `flow_changes` stays on its own tab |
| 7.3 | not the board's |
| 8.1 | §6.5 phone first screen; tap targets |
| 8.2 | preview chip on every row and lane page, branch address, age, build state |
| 8.3 | follow-up lane "signed-in previews" |
| 8.4 | follow-up lane "phone notifications" |
| 8.5 | board half: answers and notes on decision cards; preview half: follow-up |
| 8.6 | follow-up lane "iPad merge catch-up" |
| 8.7 | see working / waiting / idle and answer: here; start a lane from the phone: "Start on issue" on Backlog rows (decision 24) + follow-up "always-on agents" |
| 8.8 | follow-up lane "always-on agents" |
| 8.9 | no secrets or bypass tokens in rows or links; preview links are Vercel branch addresses behind Vercel sign-in |

## 10. Error handling and edge cases

- A connector not connected, denied or failing: the map renders from board data; the affected chips show "—" with one notice naming the connector and how to connect it (v7's pattern).
- A row with no `issue`: it renders from its own `name`, marked "no issue yet" (old rows until migrated).
- An epic with no sub-issues: "no plans yet" instead of a bar.
- An epic body with no `## Requirements`, or a table that does not parse: "no requirements yet" with a link to the issue; a malformed row is shown as plain text, never dropped.
- A comment that starts `Ruling` but has no ID: listed with "no ID" so it can be fixed.
- Blockers never copied, or copied before the lane's last change: "blockers as of <date>" in amber.
- Two rows on one branch: allowed once rows are keyed by issue; the hook prefers the issue number.
- Collision snapshot older than a lane's last commit: "as of <date>" on the overlaps row (v7).
- Search with no match: the empty state with Clear; folds untouched.
- Read-only viewers: decision inputs disabled (v7); folds and search still work.
- Browser storage unavailable: folds reset each visit, nothing breaks.
- Rate limits and staleness: watches do not back off on their own; transient errors keep the last good data with its age (`cache.storedAt`), and a denial clears that connector's data. Comments, files and commits are fetched when an overview or lane page opens, not for the whole map (§7 watch budget).
- Loading or a connector missing: status-strip counts that depend on it show "—", never a false all-clear.
- A blocker issue with no lane row: drawn as "#N · no lane" and still counted as blocking.
- A row's `branch` that is not a ref ("none yet", "(merged, deleted)", several branches joined by " · "): no PR or deploy join, shown as written.

## 11. Verification

- `node --test '.claude/skills/ship-board/test/*.test.mjs'`: new pure functions, with real-data fixtures (v7 lanes and decisions; an epic body with a requirements table; ruling comments including an overridden one with deprecated text and a closing-line date that differs from `created_at`; a quiet lane; a merge-ready PR; a failing check; a PR with conflicts; a blocker issue with no row; a branch's commits that include main's).
- The harness's fake connector answers by (server, tool, input) from fixture files, instead of handing Vercel's payload to every call; flags `--deny=github|vercel` and `--approval=github` exercise the notices; its clock moves to the fixtures' date; the Now-groups baseline is re-taken as Map blocks.
- Harness states at 1280×800, 820×1180 and 390×844, light and dark: map, filtered by each status filter, each kind, a search hit and a miss, all folded, an epic overview on each tab, the Data views lane page, GitHub denied. Each with `overflowPx: 0` (the blocker map scrolls inside its own box) and no console errors, plus DOM assertions that fail when the logic is wrong: which rows a filter leaves undimmed, each count, the Rules order and dates, "—" while a connector loads, at most 64 watches registered.
- Phone check: at 390×844 the status strip and the first epic header are inside the first screen.
- Live check after the republish: one read of the connector data on the real page, and the owner looks on the iPad and the phone (the only check that closes the build).

## 12. Out of scope, and the follow-up lanes

- **Phone notifications** (8.4).
- **Always-on agents**: lanes that keep going with the laptop closed, and starting a lane from the phone (8.7 rest, 8.8).
- **iPad merge catch-up and self-updating rows**: a reconcile after every merge, rows checked against git and GitHub (8.6, 4.3).
- **Signed-in previews**: stable preview addresses every vendor accepts, landing signed in (8.3, 2.2).
- **Preview notes reach the agent** (3.2, 8.5 preview half).
- **Type-check collisions**: a job that type-checks lane pairs and writes their result next to the git snapshot (1.3).
- **Git flow**: merge commits, slices, requirement 5.1 and 1.1 rewritten (untangle handoff plan A).
- **The sync skill** (decision 17): the SDLC sync skill that keeps GitHub issues and the board in sync as work happens; starts from the proposed `/lane-sync` and its siblings, with its own brainstorm and requirements. Several board fields depend on it (§8.4). Blocks only the slices that need those fields (decision 33).
- **Doppler env** (6.3).
- **Glossary**: Epic, Plan (an issue), Lane, Orchestrator (a session), Ruling, Journey, Checkpoint PR, Backlog, gone quiet, Start on issue and status strip/filter join `GLOSSARY.md` on a `docs/` branch, scoped against its existing Orchestrator (data views) and Plan (automation) entries; with it, `CLAUDE.md`'s slice line (decision 35) and the "slice" sense in `docs/agents/issue-tracker.md` and `triage-labels.md` (an epic's sub-issues are plans; a plan's sub-issues are slices).
- **/orient and ship-board SKILL.md**: drop "tracker" (rulings tables, `brief.tracker` matching) for issue comments and `issue`; owned with #321.
- The Flow, Setup, Merge and Reference tabs stay as they are.

## 13. Calls made while writing

Every owner choice is ruled (decisions 13–38). Left as Claude's calls:

- Bugs are the `bug` label (`docs/agents/triage-labels.md`); the issue type Bug is not read.
- Folds persist per device in browser storage; nothing else is stored in the browser.
- A lane outlives its first PR (#296, ruling WF6): the page reads every PR on the lane's head branch; the PR chip shows the open PR, else the newest merged one, with "N shipped"; each merge is a tick on the activity timeline.
- A lane that ships and keeps going writes `Refs #N` on its PRs; only the PR that finishes the lane writes `Closes #N` (the 12-stage flow, `docs/agents/issue-tracker.md`). A plan reaches On prod (decision 27) when its lane is finished.
- A row's stage becomes `shipped` only when the lane is finished; a lane that merged a PR and keeps going stays in its working stage, and its merged PR shows on the chip.
- The Rules tab gathers rulings from the epic and its sub-issues, so a plan's rulings show in its epic too.
