# Epic overview: one panel to steer an epic

> **Status**
> - Stage: spec · approved by the owner 2026-12-01
> - Built on: `main` · Verified at: — · page: https://claude.ai/artifact/7D8kgccA7iy6f8ATWzLdqS
> - Done: warm-up rounds 1–2 (https://claude.ai/artifact/K7RH2RBZFSSom3U9rhA3K4), studies page (https://claude.ai/artifact/AEJFjUYgYY1cLTQA26mx8A), the trade scenes tracker in the standard shape on `main` (#375, `0e1f46794`, 2026-12-01; `parseTracker`, `statusWord` and `checkEpicTracker` built in `lane-core.js`)
> - Next: the build plan for #316 task 9; its parser functions exist already (#375 task 1)
> - Open: none (order and the migration in §10)
> - Blocked: none

Issue: #316 (board UI), task 9 "Epic overview". Pilot epic: #302 (3D trade scenes). The studies page is the reference rendering; where this spec and the mock differ, this spec wins.

## 1. Goal

The owner steers several epics through agent sessions and needs one place per epic that answers, in one look: how far the epic is against its Done when contract, what is waiting on him and the one action that moves it, how the epic got here, and every requirement and decision the epic and its plans have agreed. In the owner's words: "having an easy to understand view … is key to helping me keep track of the required orchestrations and steering of each epic and plan", and "it's important that we have access to these decisions and requirements in this Epic Tracker overview."

It lives inside the lane board, never as a separate page per epic (orient's standalone pages were retired into the board on 2026-11-21, PR #295).

## 2. Decisions already made

| # | Decision | Who, when |
|---|---|---|
| 1 | Hybrid freshness: GitHub facts are read live; what only an agent can judge is a snapshot `/orient` writes, and the panel shows its date. | owner 2026-11-29 |
| 2 | Home: the lane board, fed by `/orient` at epic altitude; the warm-up artifacts are studies for #316 task 9. | owner 2026-11-29 |
| 3 | Layout: round 2's B1 as the Journey tab (contract ring, next 3 steps with action buttons, epic timeline, plan cards with readiness meters), B2's swimlanes plus "days since anything moved" as a Timeline tab. | owner 2026-11-30 |
| 4 | Requirements and decisions come from the tracker files the issues link to (ADR-0007), the epic's and every plan's. | owner 2026-11-30 |
| 5 | **Standard tracker shape only.** An epic tracker has `## Context`, `## Requirements` and `## Log`, and no `## Rulings`: its rulings are requirement rows. Requirements sit under up to five fixed `###` groups (Scope · Rules · Constraints · Decisions · How the work runs) in `| ID | Requirement | Status | Decided |` tables, status agreed, open or proposed. An older tracker is reshaped by a docs push before its epic gets an overview; trade scenes first (#375). ~~The overview reads `## Requirements` (`###` groups of `| ID | Requirement | Status | … |` tables) and `## Rulings` (`| ID | Ruling | Date |`), the shape of `docs/plans/2026-11-29-ai-native-sdlc-epic.md`.~~ Deprecated 2026-12-01 | owner 2026-11-30, amended 2026-12-01 (#375 ET5–ET8) |
| 6 | Tabs: Journey · Timeline · Your move · Requirements · Decisions · Threads. The prototype's Rows tab goes (the standard shape has no order table). | studies page, owner "write the spec" 2026-11-30 |
| 7 | The board's own tokens and faces; "you" is amber. | warm-up round 1 |
| 8 | Steps everywhere: On prod · This release · Next · Later. A plan is On prod when its PR merged into `main`, or into the epic branch before a checkpoint PR merged; never because its issue is closed. This release: its PR merged into the epic branch, or a PR open, or its lane in flight. Next: open, no lane, `Priority` field `P0` or `P1`. Later: the rest. A plan closed before prod sits where its PR puts it, with a note on its card. | #316 decisions 16, 27, 28; ruling SC8 |
| 9 | An epic's tracker holds the requirements every plan serves, its rulings included; a plan's tracker holds its tasks and rulings. So Requirements reads the epic's tracker only; Decisions reads the `## Rulings` of every plan's tracker. | `docs/agents/shipping.md` (Shape) |

## 3. Content

**The Done when lines** (Claude's calls, from the builder check):
- A line is **ticked** only when its `- [x]` box on the epic issue is ticked. A line whose plans are all On prod but whose box is open says "Everything it names is on prod: tick it on the issue".
- Its **step** comes from the plans it cites (`#N` on the line): the furthest-behind of them. A line that cites no plan takes the step `/orient` judged (`brief.lines[].step`), else Later with "no plan yet".
- Its **short name** is `brief.lines[].short`, else the text before the first colon.
- **Joining the snapshot**: `brief.lines[]` carries the line's `text`; the panel matches on the normalised text. A line with no match (the owner edited it) shows the live text with "Changed since /orient ran" and no history.

**A plan's PR** (Claude's call): the newest PR whose body says `Closes #N` or `Refs #N`; else one whose head branch carries `/<N>-`; else the PR on its lane row's branch; else none. The lane row's `pr` field is not read (#316 retires it).


Header (all tabs): crumb `epic · #<n> · <areas> · branch <epic branch>`, the epic's name, the goal line (first paragraph of the epic issue body), a "Lane page" link (the epic lane's own page keeps its owner checks, watch-outs and the checkpoint PR's review flows), Close (Esc). Then the stats row, then the tabs.

**Stats row**, four cells:
1. Done when ticked: `<ticked>/<lines>` with one tick per line coloured by the line's step.
2. Plans in this release.
3. Moves waiting on you (amber).
4. Days since the last prod ship, with its date.

**Journey**
- *The contract*: a ring, one segment per Done when line, coloured by step; a labelled legend beside it carries each line's short name (colour is never alone).
- *Next 3 steps*: the first three of Your move, numbered, each with its action button.
- *How we got here*: a timeline of milestones from the epic's start to today, the next ship drawn dashed.
- *Plan cards* by step (four columns; two on tablet portrait), each with issue and PR, a 10-tick readiness meter from the `/to-tickets` rating, "your move" when the next action is the owner's, and the next step on tap.

**Timeline**
- One swimlane per Done when line on a calendar from the epic's first event to a week past today: segments shaping, building, waiting on you, blocked, idle; events (merged into a branch, on prod, other); a today line with an amber flag on lanes where the next move is the owner's.
- *Days since anything moved*: one bar per line, longest first, labelled with days and who holds it (you, agent or next plan, blocked).

**Your move** (live; Claude's call): every open `decisions` doc (decision or owner check) whose lane is the epic's lane or one of its plans' lanes, which is exactly what the Map counts as waiting on you, plus `/orient`'s `brief.moves` of kind look or command. Decisions and checks render as the existing decision card, answered in place; answering one removes it at once. Numbered in `/orient`'s order where it gave one (by what each unblocks), the rest after by age. Each card: kind (Look, You type, Decide), text, what it unblocks, action (Open PR, Copy `<command>`, or the card's own answer form). The stats row's count is this list's length.

**Requirements**
- The epic's tracker only (decision 9). A plan that cites a range of requirements (for example #366's "R237–R265") gets a link on its plan card that opens Requirements filtered to that range.
- A status bar (stacked, one segment per status word, tap to filter) with a labelled legend that also filters; a search over ID and text.
- Groups as folds (the `###` headings), each with a mini status bar and counts; rows show ID, text (two lines, whole on tap with its source columns), status chip.
- Empty state: "No `## Requirements` section yet" (a tracker in an older shape), linking the file.

**Decisions**: every `## Rulings` row of each plan's tracker (a plan's `Plan:` link, or a `Tracker:` link that is not the epic's), with a tracker chip per source, newest first, grouped by month: date, ID, tracker chip, text (three lines, whole on tap). A ruling overridden in place shows its current text and folds the struck-through text under "Earlier wording". Search over ID and text.

**Threads**: three counted cards: Open questions, Not in an issue yet, Watch out.

## 4. Architecture

- **Where it renders.** A new renderer `renderEpicOverview(laneRow, gh, files)` in `lane-view.js`, with its pieces (`ring`, `nextSteps`, `milestoneStrip`, `planCards`, `swimlanes`, `staleBars`, `movesList`, `requirementsView`, `rulingsView`, `threadCards`). It renders into a side panel over the Map: a wide panel (min(940px, 100% − 40px)) on laptop and iPad, a bottom sheet under 600px (#316 §6.5). Address `#epic-<issue>`; opened by the epic block's name and its Overview link (`page.html:856` today points at `#lane-<id>`; it changes to `#epic-<issue>`); Esc, Close and the scrim return to `#map`.
- **Pure rules in `lane-core.js`**, each unit-tested:
  - `trackerLinks(epicIssue, subIssues)` → `[{issue, label, path, ref, kind: "epic" | "plan" | "none"}]`: the epic's `Tracker:` link; a plan's `Plan:` link, or a `Tracker:` link that is not the epic's; else `none`.
  - `parseTracker(markdown)` → `{requirements: {found, groups: [{title, intro, rows: [{id, text, status, cells}]}]}, rulings: {found, rows: [{id, text, date, earlier}]}}`. It reads only `## Requirements` and `## Rulings`, up to the next `## `; tables by header (`ID` and `Requirement` columns; `ID`, `Ruling`, `Date`); a malformed row is kept as text, never dropped.
  - `statusWord(cell)` → the first word, lower-cased; agreed, open and proposed get a colour (the epic tracker's three words, #375 ET8); anything else shows as written in grey.
  - `planStep(plan, prs, epicBranch)` per decision 8, and `lineStep(line, plans)`.
- **Data, types and validation.** `validateBrief` gains the epic-altitude fields (§5); `scripts/check-brief.mjs` checks them.
- **Charts.** Hand-written SVG, the board's tokens only, a hover and focus tooltip on every mark, a text label or legend beside every colour. No chart library.
- **Responsive.** Two-column rows (ring + steps) stack under 900px of panel width; plan cards go 4 → 2 columns; the tab row scrolls sideways; charts scale by `viewBox`, and the swimlane scrolls inside its card under 600px.
- **Motion.** Panel slide 220 ms on the board's existing easing; none under `prefers-reduced-motion`.
- **Accessibility.** The panel is a dialog with focus moved in and returned on close; tabs are a tablist; chart marks are focusable with the tooltip on focus; tap targets at least 32 px (44 px on touch).

## 5. Data access

Reads as-is (board GitHub connector, `list_issues`, `issue_read get / get_sub_issues`, `list_pull_requests`, already in the manifest since #341): the epic issue body (goal, Done when), sub-issues (state, labels, `field_values` for `Priority`, body links), PRs into `main` and the epic branch.

**Required changes, run before the gated tasks:**
1. **Manifest:** the board's GitHub server adds `get_file_contents`. The republish passes the whole capabilities object (ship-board SKILL.md, Republish), with the live `db` rules read back first. The owner allows it once on the page.
2. **Brief fields** written by `/orient` at epic altitude, validated by `validateBrief`:
   - `moves: [{kind: "look" | "command" | "decide", text, unblocks, line?, pr?, issue?, command?, decision?}]` — a `decide` move names a `decisions` doc id; its card is the existing decision card.
   - `timeline` (exists: `{date, label}`) gains optional `kind: "prod" | "epic" | "event" | "next"`.
   - `lines: [{text, short, step?, holder: "you" | "agent" | "blocked", since, segments: [{from, to, kind, label}], events: [{date, kind, label}]}]` for the Done when lines and the Timeline tab (`text` is the join key, §3).
   - `threads: {open: [{ref, text}], unplaced: [...], watch: [...]}`.
3. **`/orient` (skill prose, `REFERENCE.md`):** at epic altitude, write the fields above; derive `lines` from git and the tracker's dated rows; read nothing it does not already read except per-plan PR dates.
4. **Tracker migration (docs push, decision 5):** the trade scenes tracker takes the standard shape (decision 5) before #302's overview shows it: issue #375, a plan under #315, with `checkEpicTracker` as its guard (§10).

UI adaptations at the edge: a tracker read failure, a tracker over the connector's limit (GitHub serves contents up to 1 MB) or a missing section renders the tab's empty state; the rest of the panel stands.

## 6. Error handling and edge cases

- GitHub not connected or denied: the stats cells read "—", Journey and Timeline show the brief's half with "GitHub isn't connected" (the board's existing `GH_MSG` copy); Requirements and Decisions say they need GitHub.
- Brief missing or older than its epic's last merge: the panel shows "Overview from <date>; run /orient on the tracker", never silent.
- A plan without a lane, without a PR, or closed before prod (SC8): stepped by decision 8; closed-not-on-prod is called out on its card.
- An epic with 40+ plans or 500+ requirements: plan cards fold per step beyond 6; requirement groups start folded except the first.
- Connector reads: tracker files by `callTool` with a 5-minute cache, refreshed when the panel opens; never a `watchTool` (they change rarely, and the watch budget is shared with the Map).

## 7. Verification

- Unit (`node --test '.claude/skills/ship-board/test/*.test.mjs'`): `parseTracker` on the AI-native SDLC epic tracker and the migrated trade scenes tracker, malformed rows, missing sections; `trackerLinks` on #302's sub-issue bodies; `planStep` on merged-into-main, merged-into-epic, checkpoint-after, closed-not-on-prod; `validateBrief` on the new fields.
- Harness (`test/harness.mjs`, mock store, a fake connector): every tab at 1280×800, 820×1180 and 390×844, light and dark, GitHub denied, a tracker missing its sections; `overflowPx: 0`, no console errors, DOM assertions (open filter shows only open rows; search for an ID finds it; a `decide` move renders the decision card).
- One live read on the real page after the republish; the owner's iPad and phone look closes the task.

## 8. Files

- Modify: `.claude/skills/ship-board/lane-core.js`, `lane-view.js`, `page.html`, `SKILL.md` (tool list), `scripts/check-brief.mjs`; tests and fixtures under `test/`.
- Modify: `.claude/skills/orient/SKILL.md`, `REFERENCE.md` (epic-altitude brief fields).
- Modify (docs push, its own task): `docs/plans/2026-10-16-trade-scenes-epic.md` on `main` (migration), and #302's tracker link repointed at `main`.
- All of it ships on `main` as skill code and docs (owner 2026-11-29, 2026-11-30), the tracker migration included: an epic's tracker lives on `main` and is merged into the worktrees of the epic's plans (owner 2026-12-01).

## 9. Out of scope and follow-ups

- The prototype artifact (https://claude.ai/artifact/YQGFzUZkzpGWmyJnD89aoC) stays as a frozen reference; it is not maintained.
- Migrating other trackers (meeting flow, analytics, CASL, records): each before its epic's overview is used.
- B3's unblock map: considered; its idea lives in each move's "unblocks" line.

## 10. Order and the migration

- **#302 first** (owner 2026-12-01). The trade scenes tracker migration is on the critical path: it lands before the overview's verification, and #302 is the first epic the owner looks at, with all six tabs filled. The AI-native SDLC epic (#315) is a second fixture for the parser tests once #375 task 6 moves it to the standard shape.
- **The migration is its own task** (owner 2026-12-01): a grilling session with the register in front of the owner decided how the register is pruned and grouped (owner 2026-12-01, rulings ET1–ET12 in `docs/superpowers/plans/2026-12-01-epic-tracker-standard.md`). It runs as a docs push on `main`, where an epic's tracker lives (owner 2026-12-01), with #302's tracker link moved from the epic branch to `main`, and the overview's verification tasks wait on it.

Nothing else is open.
