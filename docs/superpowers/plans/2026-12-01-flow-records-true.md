# Flow Records Plan

> **Status**
> - Stage: shipped · accepted by the owner and closed 2026-12-03 (#376) · all seven tasks built 2026-12-01 · leftovers have homes: the hook stops asking for board rows with the board UI plan (#316, task 13); a fresh session resuming a lane from its `## Handoff` comment is proven in lane tools (#378, task 5)
> - Built on: `main` (docs, skills, hooks and a read-only script; no lane) · Verified at: — · issue #376, a plan under the AI-native SDLC epic (#315)
> - Done: tasks 1 to 7. `pnpm flow:check` (baseline 7 findings offline, 9 online; now 0 and 0); the flow docs; the memory pass; the AI-native SDLC tracker's rulings FU1 to FU24; the handoff rule, `session-capture` and `/orient`; the gate and the lane hook; the machine cleanup. Issue #335 (gate judges the commit) is closed by task 6
> - Next: the owner reads the result and answers the open points · `bash scripts/catch-up-worktrees.sh` so every lane gets the new hook and docs · a fresh session to confirm task 7's check (no superpowers block, one `grill-with-docs`) and task 5's (a new session resumes a lane from its `## Handoff` comment)
> - Open: where a decision is recorded for a small issue with no tracker (task 2) · the three designs built as proposed stand unless the owner changes them: the gate runs the drift check offline only; docs-only means every path is `.md` or under `docs/`; the handoff is one `## Handoff` comment edited in place · task 4 landed its rows in today's shape; the AI-native SDLC sort (#375 task 6) reshapes them · the stage words: the glossary now has the board's eight, older status blocks keep the six until rewritten, and the epic tracker shape guard uses a third list for a requirement's status
> - Blocked: task 6's last box (the hook stops asking for board rows) waits for the board UI plan (#316)

> **For agentic workers:** build with `/implement #376`; review with `mattpocock-skills:code-review`. Steps use checkbox (`- [ ]`) syntax for tracking. There is no test suite: each task ends with the check named under it.

**Goal:** every fact of the AI-native SDLC has one home, and every other place points at it. The flow docs, the memory directory and the AI-native SDLC tracker stop disagreeing, overruled text is gone, and a check in the commit gate fails any docs commit that names a skill, script, command, label, field, file or issue that does not exist.

**The one-home table** is in the spec (Solution). It decides every edit below: a rule found in two places loses one copy, and the copy that stays is the one in the home the table names.

**Evidence, on this machine:** `~/claude-archive/2026-12-01-flow-untangle/`. `answers.md` holds Oliver's 51 answers; a code such as (Q7) is its number there. The audit reports give each finding with file and line:

| Report | Used by |
|---|---|
| `01-rulings.md`: every ruling against what implements it | tasks 2, 4 |
| `02-flow-docs.md`: 22 contradictions (C1 to C22), 22 dangling statements, 15 duplicated rules, 16 vocabulary collisions | tasks 1, 2 |
| `05-skills.md`: skills, hooks and scripts the flow names | tasks 1, 5, 6, 7 |
| `06-memory.md`: 62 flow memories file by file, the index lines, 21 decisions held only in memory | task 3 |

Line numbers in the reports are from the morning of 2026-12-01 and have moved.

## Rulings

Owner, 2026-12-01, unless dated otherwise. Each is the answer in `answers.md` with that number.

| ID | Ruling | Date |
|---|---|---|
| FR1 | One home per kind of fact; every other place points at it and never restates it. A rule found in two places loses one copy (Q1). | 2026-12-01 |
| FR2 | Overruled text is removed from every operative document. A ruling is finished only when every copy is updated in the same sitting (Q4, Q23). | 2026-12-01 |
| FR3 | Docs state only what exists. A step whose skill is not built is written as done by hand (Q12). | 2026-12-01 |
| FR4 | An epic is not a lane: never worked, no Status, no assignee. A lane is one worktree, one branch, one PR, carrying one or more plans of the same epic (Q8, Q9). | 2026-12-01 |
| FR5 | Every tracker, an epic's and a plan's, lives on `main` in one copy. ADR-0007 is amended to match (Q41). | 2026-12-01 |
| FR6 | Project 3 Status is the one home of flight: `In Progress` = a worktree exists, `In Review` = a PR is waiting on the owner, `Done` = on prod (Q10). | 2026-12-01 |
| FR7 | The epic-folders trial is dropped. One shape: an epic branch with no checkout, plans as ordinary worktrees stacked on it (Q36). | 2026-12-01, confirmed 2026-12-03 |
| FR8 | Verify is lint, tsc, visual smoke tests and scripts. "We don't have tests in our app." `mattpocock-skills:tdd` leaves Build (Q26, Q31). | 2026-12-01 |
| FR9 | One set of stage names, the board's eight; `shipping.md`'s twelve sections are steps. `shipping.md` holds the single Verify list the commit gate and CI follow (Q44). | 2026-12-01 |
| FR10 | Skill names are verb first: `/add-lane`, `/ship-lane`, `/finish-merge`, `/sync-lane` (Q43, Q51). | 2026-12-01 |
| FR11 | `CLAUDE.md`'s workflow section is cut to a three-line pointer at `shipping.md` (Q34). | 2026-12-01 |
| FR12 | Memory-only flow rules become one line each in `shipping.md` or `issue-tracker.md`; each flow memory is rewritten to the reason plus a pointer (Q21). | 2026-12-01 |
| FR13 | A drift check verifies that every named skill, script, label, field, file and issue link exists, and runs in the pre-commit gate for docs commits (Q13). | 2026-12-01 |
| FR14 | A lane's handoff lives on its issue, written by `session-capture`. `/handoff` and loose handoff files leave the flow (Q14). | 2026-12-01 |
| FR15 | `/orient` shrinks to verifying a tracker against the tree and git and writing the status block. The roadmap artifact is frozen and dropped from `/orient` (Q19, Q42). | 2026-12-01 |
| FR16 | The lane hook moves into the repo, stops writing board rows, and speaks on `main` too (Q33). | 2026-12-01 |
| FR17 | The gate's `node_modules` rule is removed: it "just shouldn't be a rule in the gate" (Q39; first said 2026-11-23, issue #335). | 2026-12-01 |
| FR18 | Reversals: a lane's `.env` is a symlink; a review step by a second agent is allowed; closing as not planned needs no `wontfix` label (Q39). | 2026-12-01 |
| FR19 | New requirements for the AI-native SDLC tracker: explain, compare and defend before each setup task; pages lead with pictures and data; a bug found in review becomes an issue attached to its PR; board work is done only when republished and visible (Q40). | 2026-12-01 |
| FR20 | Delete the April `grill-with-docs` and `grill-me` copies; disable superpowers; one review skill, `mattpocock-skills:code-review`; `convention-auditor` stays (Q25). | 2026-12-01 |
| FR21 | Say "plan" and "epic", never "plan issue" or "epic issue" (Q15). | 2026-12-01 |
| FR22 | A `package.json` edit alone is not a reason for a lane. | 2026-12-01 |

## Global Constraints

- **Vehicle:** everything here goes straight to `main` (`docs/agents/shipping.md`, Changes that take no lane): commit by explicit path, push, then `bash scripts/catch-up-worktrees.sh` and report the worktrees it refuses. Tasks 3, 5 and 7 also edit files outside the repo (the memory directory, `~/.claude/skills/`, `~/.claude/settings.json`); copy each to `~/claude-archive/` before changing or deleting it.
- **Re-read live before every edit.** Another session fixed several findings on 2026-12-01 (the dispatch script and `docs/workflow.md` are already gone; the `P0` to `P3` labels are retired) and may still be writing flow docs. A finding already fixed is skipped and ticked. Commit only your own paths.
- **A finding is fixed in its one home.** Never fix a contradiction by making two copies agree: delete one and leave a pointer.
- **Each ruling lands in one sitting:** the home is edited, every other copy is removed, and the push follows.
- Never stash, checkout, reset, rebase or force-push. Never start a dev server, never `pnpm build`, no database writes.
- **Not this plan's:** GitHub labels, fields, Status values and automations (#377); `scripts/hotfix.sh`, the `package.json` prune, the catch-up order and the deny list (#378); board pages and the Flow tab (#316, #374); the epic tracker shape (#375); deleting plan files (#336). Where a doc sentence depends on one of those, write what is true today and name the issue that changes it.
- Issues, PRs, requirements and rulings are named in words with the code as a handle. Comments say why, never what. No new `DOCS.md` or convention doc.

## Review Focus

1. **The drift check must not be satisfied by deleting the mention of something that should exist.** A name the docs need but that is not built yet (`/ship-lane`, `/finish-merge`, `/add-lane`, `/sync-lane`) sits in the check's planned list with the issue that builds it. The check fails when a planned name now exists, so the list cannot go stale. Task 1.
2. **Retired names are still named once**, in the line of `shipping.md` that says this file wins over them. The check has to let a doc name a thing as retired. Task 1.
3. **`.env` in a lane.** Q39 says symlink; `shipping.md` says `.worktreeinclude` copies it. Read what Orca and `claude --worktree` do today before writing either. If the machinery copies, the doc says "copies today" and #378 gets the change. Task 2.
4. **"Closing sets `Done`"** stays true only for merges into `main`. The "PR merged sets Done" automation is turned off in #377, not here; until then the doc says a plan merged into an epic branch is set back by hand. Task 2.
5. **Memory is not in git.** A deleted memory is gone unless it was copied first. Task 3 copies the whole directory before its first edit.
6. **The gate judges the commit, not the checkout.** A docs-only commit from a checkout with no `node_modules` passes. A pathspec commit is judged by its pathspec, not by the working tree. Task 6.
7. **The hook must never break a session:** every path exits 0, and it is silent outside this repo. Task 6.

---

### Task 1: Drift check, report only

**Blocked by:** none. **Files:** `scripts/check-flow-drift.mjs`, run as `pnpm flow:check` (`--online`, `--summary`, or file paths to narrow it).

- [x] A script that reads the flow docs (`CLAUDE.md`, `GLOSSARY.md`, `docs/agents/`, ADR-0007, the PR template, the AI-native SDLC tracker), every project skill's `SKILL.md`, and the memory index, and lists every name that does not resolve:
  - a `/skill` against project skills, user skills, enabled plugins' skills and the built-in commands;
  - a repo path (`scripts/…`, `docs/…`, `.claude/…`, `src/…`) against the tree;
  - a `pnpm <name>` against `package.json`;
  - a memory index link against the memory directory.
- [x] With `--online` it also checks, through `gh`: a label against the repo's labels, an issue field against the account's fields, and an issue or PR number against GitHub. Proposed: the gate runs without `--online`, so a commit never waits on the network; `--online` is run by hand at the end of tasks 2 and 3.
- [x] A planned list in the script: a name, and the issue that builds it. A planned name that is missing passes; a planned name that now exists fails with "remove it from the planned list" (review focus 1). A retired list works the same way for names the docs mention only as retired (review focus 2).
- [x] Output is one line per finding: file, line, the name, what kind of thing it was read as. Exit code 1 when anything is listed.
- [x] Run it on `main` before task 2 touches anything and paste the count by kind into this tracker's status block. That run is the baseline.
- **Check:** every dangling statement in `02-flow-docs.md` §3 that is still live appears in the output, or its absence is explained in one line here.

**Baseline, 2026-12-01, before task 2:** offline 7 findings (5 skill: `/after-merge`, once in `shipping.md` and four times in the AI-native SDLC tracker; 2 path: `memory/MEMORY.md` and `memory/reference-github-workflow.md` in `CLAUDE.md`). With `--online` 9: the same plus the `wayfinder:map` label in `issue-tracker.md` and `triage-labels.md`. Notices that do not fail the run: `pnpm hotfix` and `scripts/hotfix.sh` named as retired and still there (issue #378), and the `epic`, `bug` and `enhancement` labels named as retired and still there (issue #377).

**Against §3:** the missing skills (X1), the `memory/` paths (X4) and the wayfinder labels (X8) are listed; `/ship-lane` passes as planned. The dispatch, hotfix-header and `docs/workflow.md` statements (X9 to X12) are gone with their files. The lane hook's lines (X6, X16, X21) are outside the repo until task 6 moves it in. `docs/README.md` (X18) is not a flow doc. The rest are sentences about behaviour with no name to resolve (the Flow tab claim X2, the WF rulings X3, the `gh` version X5, "the lane's tests" X7, the deny list X13, the gate's reach X14 and X15, the Neon copy X17, "the board" X19, the template's default line X20, the Project 3 automation X22): task 2 fixes those by hand.

**Two things the check does beyond the task text:** a retired name that still exists is a notice, not a failure, when the retired list names the issue that removes it; and a planned name that no doc mentions is a notice.

### Task 2: Flow docs state only what exists

**Blocked by:** none. **Files:** `docs/agents/shipping.md`, `docs/agents/issue-tracker.md`, `docs/agents/triage-labels.md`, `CLAUDE.md`, `GLOSSARY.md`, `docs/adr/0007-*`, `.github/pull_request_template.md`, the ship checkpoints spec and plan (#374), the sdlc-board skill, the board's skill cards.

- [x] **Work the reports.** `02-flow-docs.md` §2 (C1 to C22), §3, §4 and §5, and the rows of `01-rulings.md` classed as overruled-but-surviving or stale-in-one-place. Tick each off in a list under this task as fixed, already fixed, or handed to a named issue.
- [x] **The model** (FR4 to FR7): an epic is not a lane ("an epic is a lane with its own branch" goes); a lane carries one or more plans of one epic ("one issue = one lane" goes from `CLAUDE.md` and the glossary); every tracker lives on `main` (ADR-0007's per-branch copy and the link switch at Open the lane go; so does "a plan's own tracker still travels on its lane branch"); the three Status meanings; the epic-folders paragraph and every other mention of the trial go.
- [x] **Only what exists** (FR3): `/ship-lane` and `/finish-merge` steps are written as done by hand, naming the issue that builds them (#374); "the Flow tab draws this file" and any claim that `main` is protected go until true; the `gh` 2.67 sentence at the top of `issue-tracker.md` goes.
- [x] **Verify and Build** (FR8, FR9): one Verify list in `shipping.md` (lint, tsc, the theme check, visual smoke tests on the preview, the lane's scripts); "the lane's tests" and `tdd` go wherever they appear; `pnpm review` gets one line under Review; the eight stage names are the board's and the twelve sections are called steps, in `shipping.md`, `issue-tracker.md` and `CLAUDE.md`.
- [x] **Names and words** (FR10, FR21): `/after-merge` becomes `/finish-merge`, `/new-lane` becomes `/add-lane`, `/lane-sync` becomes `/sync-lane`, in the docs, the PR template, the ship checkpoints spec and plan, and the board's skill cards (re-read the cards live first); "plan issue" and "epic issue" become "plan" and "epic".
- [x] **Reversals** (FR18): `.env` (review focus 3); a second-agent review step is allowed; `wontfix` is no longer required on a close as not planned; `convention-auditor` is no longer called replaced.
- [x] **`CLAUDE.md`** (FR11): the GitHub workflow section becomes three lines pointing at `shipping.md` and `issue-tracker.md`. The one-skill-per-job paragraph moves to `shipping.md`; the board line and the dated prune claim go.
- [x] **Rules from the board** move into `shipping.md`: the hard gate, approach comparison, approach rejected, and the scenarios. Merge order is dropped.
- [x] **Stale facts in passing:** the sdlc-board skill's Rollback section names a backup that would erase a week of content; point it at `~/claude-archive/2026-12-01-board-backup/`.
- **Check:** task 1's script, with `--online`, lists nothing in the files this task owns. `grep` finds none of: `after-merge`, `new-lane`, `lane-sync`, `Epic folders`, `plan issue`, `epic issue`, `tdd` in the flow docs.

**Worked, 2026-12-01.** Against `02-flow-docs.md`:

| Finding | Outcome |
|---|---|
| Which `gh` (C1, X5, D13) | fixed: the 2.67 sentence is gone |
| What an epic tracker holds (C2) | already fixed in the glossary; `shipping.md` and ADR-0007 now point at it. The AI-native SDLC tracker's own Rulings table waits for the epic tracker standard plan (#375) |
| Is an epic a lane (C3), one lane one PR (C16), the three names for an epic's place (V16) | fixed: not a lane; a lane carries one or more plans of one epic; the epic-folders trial is gone |
| Where a plan's tracker is edited (C4) | fixed: `main`, one copy, in `shipping.md`, `issue-tracker.md`, ADR-0007 and the glossary |
| What a plan branch catches up with (C5) | written as a known gap; the script change is the lane tools plan (#378) |
| Where review notes go (C6), a decision with no tracker (C7) | fixed in `shipping.md` (Review): preview comments or the board's review-flow note; decisions recorded with the lane's issue. A small issue with no tracker still has no written place: open, see below |
| Who does the after-merge work (C8) | fixed: the lane's agent, else the next session on that lane, until `/finish-merge` (#374) |
| Hotfix command (C9, X12, V13, V14) | the doc says never run it; the script and entry go in #378 |
| The dispatch flow (C10, X9 to X11) | already fixed by another session |
| What verified means (C11, X7) | fixed: one Verify list; the CI difference is named and handed to #374 |
| When a worktree is deleted (C12) | fixed with the trial's removal |
| Branch types (C13), the hook's "from CLAUDE.md" (X6) | the docs agree; the hook's `docs` type and its wording are task 6 |
| How a lane starts (C14) | `shipping.md` says by hand until `/add-lane` (#378). The board's Start command is #316 |
| Ruling comments, the WF rulings (C15, X3) | `shipping.md` no longer names a WF table; the rows are task 4 |
| The `Feature Request` type (C17) | handed to the GitHub plan (#377), which types plans and parks ideas |
| The review slot (C18) | fixed: one line under Review |
| Stale "squash only" copies (C19) | in two plan files outside the flow docs; handed to the plan-file cull (#336) |
| "Main is protected" (C20) | `shipping.md` says it is not and why; the tracker's row is task 4; the deny list is #378 |
| `CLAUDE.md` against the single-source ruling (C21, D10 to D12, X4, X13) | fixed: three lines; the `memory/` paths and the one-skill paragraph moved or went |
| The `epic` label (C22) | the docs agree it is retired; deleting the label is #377 |
| Missing skills written as live (X1) | fixed |
| The Flow tab claim (X2) | removed |
| The wayfinder labels (X8) | the docs say they are not there yet; on the check's planned list under #377 |
| The gate's reach and its cost on docs commits (X14, X15), the hook outside the repo (X16, X21) | task 6 |
| The Neon copy has no command (X17) | fixed: "by hand" |
| `docs/README.md` (X18) | not a flow doc; left |
| "The board" for Project 3 (X19) | left: the sentence reads correctly in its section |
| The template's default `Closes` line (X20) | fixed |
| The Project 3 automation (X22) | still unverified from the shell; the doc names it and #377 turns its sibling off |
| Duplicates D1 to D9, D14, D15 | `Closes` and `Refs`, the ready queue, plan readiness, the epic body and Status moves now live in `issue-tracker.md` with a pointer from `shipping.md`; merge method and the schema line stay in `shipping.md`. The glossary still states the merge method inside its PR terms (D1): left, it defines the three PR kinds |
| Vocabulary V1 | fixed: one Stage list, the board's eight; the twelve sections are steps |
| Vocabulary V2 to V12, V15 | left: each word is defined once in the glossary, and the collisions are between sections, which the glossary's flagged-ambiguities list already covers |

**Renames:** done in the docs, the PR template, the ship checkpoints spec and plan, the AI-native SDLC tracker, and the names on the board's three skill cards (other cards still mention the old names in their text; #316). **Board rules:** the hard gate, approach comparison, approach rejected and the scenarios are in `shipping.md`; merge order is dropped. **`.env`:** `.worktreeinclude` copies it today, so the doc says so and names `/add-lane` (#378) for the symlink. **Superpowers:** `docs/how-to/ui-exploration.md` no longer calls it.

**Checks:** `pnpm flow:check --online` lists nothing. The grep finds only the glossary's two `_Avoid_` notes ("plan issue", "epic issue"), which are the rule itself.

**From `01-rulings.md`, overruled text that survives outside the flow docs:** the Epic form row (EB5) in the move-live-work tracker, the branch-with-`git switch -c` comment (WF5) and the sync-skill comment (BU33) on issue #311, decisions 31 and 36 in issue #316's body, and the squash-only habits (K2) in the parallel lanes spec and plan. All handed to the plan-file and issue-body cleanup (#336).

**Left open:** where a decision is recorded for a small issue that has no tracker. The owner's answer says "on the lane's issue" and the tracker rule says "no ruling comments"; nothing was written for that case.

### Task 3: Memory rules move into the flow docs

**Blocked by:** task 2. **Files:** `docs/agents/shipping.md`, `docs/agents/issue-tracker.md`, the memory directory and `MEMORY.md`.

- [x] Copy the memory directory to `~/claude-archive/` first (review focus 5).
- [x] One line each, in the step it belongs to: never force-remove a worktree and "cleanup" never covers a lane; "go ahead" is not approval to build; scope is the spec and a one-off job never enters `package.json`; prove a doc shipped before proposing its deletion; re-read live before a shared write and before answering "what is left"; subagents in a shared tree use no stash, commit by explicit path and never amend; review-flow steps that write data are Oliver's; lane catch-up is a script's job; skills are not tracked as issues; Vercel Authentication stays on previews; Oliver refused a hook that blocks commits on `main`.
- [x] `06-memory.md` §5: each of the 21 memory-only decisions gets its home, is marked "fine in memory", or is handed to a named issue. The ones that are requirements of the AI-native SDLC go to task 4's list.
- [x] `06-memory.md` §3: each of the 62 flow memories is left as current, corrected, cut to the reason and a pointer, or deleted. The AI-native SDLC memory becomes a short pointer once its memory-only decisions are in the repo. The dispatch, git-playbook and epic-folders memories are deleted.
- [x] `06-memory.md` §4: every `MEMORY.md` line matches its file; lines for deleted files go.
- **Check:** task 1's script lists nothing in `MEMORY.md`. No flow memory holds a numbered sequence of steps.

**Worked, 2026-12-01.** Backup: `~/claude-archive/2026-12-01-memory-backup/` (242 files, before the first edit).

- **Rules now in the docs.** `shipping.md`: "go ahead" is not approval to build, scope is the spec, subagents in a shared tree (Build); data-writing review steps are Oliver's, Vercel Authentication stays on (Verify); never force-remove a worktree (Catch up); catch-up is the script's job, the refused hook on `main` (Changes that take no lane). `issue-tracker.md`: re-read live before a shared write, a skill is not an issue (Conventions); prove a doc shipped, judge by evidence and never by date, never delete an untracked file (Shipped).
- **The 21 memory-only decisions (§5).** In the flow docs: 2, 4, 5, 6, 7, 8, 9, 21. In the AI-native SDLC tracker (task 4): 1, 11, 12, 13, 14, 15, and 16 as an open question. Issue #335's quote (10) is this tracker's node_modules ruling (FR17). The four merge follow-ups (17) are issue #416. Fine in memory: 3 (two trade-scene worktrees wait for that epic's orchestrator), 18, 19. The roadmap artifact's answers (20) are task 5.
- **Deleted** (each superseded or contradicted by `shipping.md`): the proportionate-change-vehicle, no-worktree-for-non-app-work, epic-folders-trial, PR-preflight, git-workflow-playbook, preflight-staged-index and verification-workflow memories. The dispatch memory was already gone. Their owner quotes moved into the ship-docs-immediately memory.
- **Cut to the reason and a pointer:** ship flow (renamed one-fixed-sequence), work on main (renamed local-main-mirrors-prod), epic and stacked plans, epic body, rulings override in place, re-read live, review flows, no build, ping on staleness, capture before clear, subagent shared-tree safety, db push dev, never force-remove, the GitHub workflow reference, Neon branching, the drain, the docs prune, and the AI-native SDLC rework (34 KB to 15 lines).
- **Stale lines fixed** in the product memories that said "on local main, unpushed", named `pnpm hotfix` or `/pre-ship`, or had PR #291 squash-merging.
- **Left for later tasks:** the pre-commit hook memory (task 6 changes the gate) and the roadmap artifact memory (task 5).
- **Index:** `pnpm flow:check` lists nothing in `MEMORY.md`.

### Task 4: AI-native SDLC tracker holds the new rulings

**Blocked by:** the epic tracker standard plan (#375), task 6, which sorts this tracker into the standard shape. Open: land the rows below in today's shape now and let that task sort them (recommended, so the tracker is not wrong while it waits), or wait.

**Files:** `docs/plans/2026-11-29-ai-native-sdlc-epic.md`.

- [x] Overrides in place, new text on top and the old struck through: the "skills after tasks 1 to 16" requirement (R7.3) becomes ship skills first; "no AI reviewer for now" (R3.3) is reworded to allow a second-agent review step; the epic-folders trial row (R1.1) is replaced by the one epic shape; the 14 November "live status lives on this board" answer gives way to Project 3 Status.
- [x] New requirement rows: the four in FR19; an epic is not a lane; a lane carries plans of one epic; every tracker on `main`; the handoff on the issue; one home per fact.
- [x] The worktree-flow rulings posted as comments on issue #311 that still bind become requirement rows, each checked against `01-rulings.md` (WF section). The comments are not deleted here; #336 owns that.
- [x] The memory-only decisions task 3 sent here.
- [x] `shipping.md`'s second paragraph stops naming a Rulings table once #375 task 6 removes it.
- **Check:** `checkEpicTracker` (the sdlc-board skill's shape guard) reports no new problem from these rows. Every row's Decided column names Oliver and the date.

**Worked, 2026-12-01, in today's shape** (the recommended answer to the open question; the AI-native SDLC sort in #375 reshapes the rows). Rulings FU1 to FU24 added to the tracker's Rulings table, each naming the owner and the answer it comes from. Overridden in place: R1.1, R1.4, R3.3, R3.4, R4.1, R4.3, R5.1, R7.3. From #311's comments: WF5 (with its 25 November override), WF6, WF15 and WF16 (with its widenings) are rows now; WF7 to WF14 are that plan's own and stay with it; WF1 to WF4 are done or overruled. The owner's 2026-10-29 goal and the six bottlenecks are in Context. `checkEpicTracker` reported 19 problems before and 18 after (the `trial` status is gone); none is new. The last box is met early: `shipping.md` no longer names a Rulings table. The rows have no Decided column because the Rulings table has none; each row names the owner and the answer in its text, and the AI-native SDLC sort (#375) gives them the column.

### Task 5: Handoff lives on the issue

**Blocked by:** task 2. **Files:** `~/.claude/skills/session-capture/`, `.claude/skills/orient/`, `docs/agents/issue-tracker.md`, `docs/agents/shipping.md`, the roadmap artifact memory.

- [x] `issue-tracker.md` gets the rule: a lane's handoff is on its issue. Built as proposed: one comment that opens with `## Handoff`, edited in place by each session, so there is one current handoff and GitHub keeps the history. Work with no lane (docs on `main`) hands off through the status block of its tracker.
- [x] `session-capture` writes that comment: what is done, what is next, what is waiting on Oliver, the branch and its last commit. It stops writing a loose handoff file and stops writing the board row.
- [x] `/handoff` is no longer named in `CLAUDE.md` or `shipping.md` (it ships with the plugin and cannot be removed).
- [x] `/orient` does one job: verify a tracker against the tree and git, and write the status block. Its board briefing, its apply-answers step and its roadmap read go.
- [x] The roadmap artifact: its answers are exported to one file under `~/claude-archive/`, its memory says frozen, and nothing in the flow docs or skills reads it.
- **Check:** a live run at the end of this plan's own session: `session-capture` writes the handoff on issue #376, and a fresh session given only "resume issue #376" states the right next step.

**Worked, 2026-12-01.** The rule is `docs/agents/issue-tracker.md` (Handoff), with the command that edits the comment in place. `session-capture` (backup in `~/claude-archive/2026-12-01-skills-backup/`) writes that comment for a lane and the tracker's status block for work with no lane; it no longer writes the board row, decision docs or applies board answers. `/orient` is 45 lines: verify, write the status block, report in chat; its brief, pictures, board-write and dry-output reference sections are gone, so nothing writes a lane's `brief` until the sync skill (#321). `/handoff` is named nowhere in the flow docs. The roadmap artifact's 374 decisions are in `~/claude-archive/2026-12-01-roadmap-export/roadmap-decisions.md`: 59 answered (23 by the owner, 36 settled from git during its last refresh), 315 never answered; its memory says frozen.

**Not done:** nobody checked the 23 owner answers against their epics' trackers. **The check as written** asked for the handoff on issue #376, but this plan has no lane, so by the rule its handoff is this status block.

### Task 6: The gate enforces it

**Blocked by:** tasks 1, 2 and 3. **Files:** `.claude/hooks/pre-commit-gate.sh`, a new `.claude/hooks/lane-context.sh`, `.claude/settings.json`, `~/.claude/settings.json`, `docs/agents/shipping.md`.

- [x] The gate reads which paths the commit carries: the pathspec after `--`, else the staged index, plus tracked changes for `-a`.
- [x] Built as proposed: a commit whose every path is a `.md` file or sits under `docs/` is docs-only; anything else is code. Docs-only: no tsc, no lint, no `node_modules` needed; the drift check runs when a path is one the check reads. Code: the Verify list's commands run, and missing `node_modules` blocks only here, with the install command in the message.
- [x] The gate's commands are the Verify list in `shipping.md`, and the list says the gate and CI run it. If `.github/workflows/pr-checks.yml` runs something different, write the difference on issue #374 (the ship checkpoints lane, which already edits workflows); do not edit the workflow here.
- [x] The lane hook moves from `~/.claude/hooks/` into the repo and is registered in the project's settings; the home registration is removed. It uses the project directory, not a hard-coded path.
- [x] On `main` it says: docs, skills, hooks and safe scripts go straight to `main`; code takes a lane; the steps are in `shipping.md`. In a lane it names the issue and says to read its handoff comment and tracker.
- [ ] It stops telling sessions to write board rows once the board draws lanes live (#316). Until then that paragraph stays, marked with the issue that removes it. This box stays open when the plan closes and moves to #316.
- **Check:** a dry run of four commits, read against the rule: docs-only from a checkout with no `node_modules` (passes); docs-only naming a skill that does not exist (blocked, the finding shown); a code commit with a type error (blocked); a clean code commit (passes). A new session on `main` and one in a lane each print the right lines. Merging this closes issue #335 (pre-commit gate judges the commit).

**Worked, 2026-12-01.** The gate finds a commit after `cd <dir> &&` and `git -C <dir>`, takes its paths from the pathspec, else the staged index (plus tracked changes for `-a`), and runs the drift check on those paths for every commit. A commit whose earlier part runs `git add` is judged as code, because its files are not staged when the hook runs. The lane hook is `.claude/hooks/lane-context.sh`, registered in `.claude/settings.json`; the home registration and the home copy are removed (both backed up in `~/claude-archive/2026-12-01-skills-backup/`). A lane's worktree gets the hook when catch-up brings this commit in. It no longer has sessions apply board answers.

**Dry runs:** docs-only from a repo with no `node_modules` passes; docs-only naming `/no-such-skill` is blocked with the finding, by pathspec and by staged index after `cd`; a code commit with no `node_modules` is blocked with the install command; a code commit with a type error is blocked by tsc; a clean code commit passes. The hook printed the right lines on `main` and in a lane (issue #365's worktree) and nothing outside the repo.

**Known limit:** the gate also fires on a commit command quoted inside another command. The CI differences are a comment on issue #374.

### Task 7: Machine cleanup

**Blocked by:** none. **Files:** `~/.claude/skills/`, `~/.claude/settings.json`. Nothing in the repo.

- [x] Copy to `~/claude-archive/`, then delete: the April copies of `grill-with-docs` and `grill-me`, `ponytail-review` and `merge-risk`. Check first where each is linked from (`05-skills.md` §3 names an `AGENTS` folder behind the April copies).
- [x] Disable the superpowers plugin. `05-skills.md` §3 says two places still use it on purpose; read them first and tell Oliver if either breaks.
- [x] Remove from the flow docs any line that names one of these (task 2 should have left none).
- **Check:** a fresh session's skill list shows one `grill-with-docs`, no superpowers skills, no `ponytail-review` and no `merge-risk`; its first message carries no "You have superpowers" block.

**Worked, 2026-12-01.** Backups in `~/claude-archive/2026-12-01-skills-backup/`. Removed: the `grill-with-docs` and `grill-me` links in `~/.claude/skills/` and the April folders behind them in `~/.agents/skills/`, and the `ponytail-review` and `merge-risk` skills. Superpowers is off in `~/.claude/settings.json`. Its two intended uses: UI exploration's parallel dispatch is now plain parallel subagents in `docs/how-to/ui-exploration.md`; the board's Verify card still names `verification-before-completion` in the board's database (#316).

**One change to how UI exploration grills.** The April `grill-with-docs` had been made loadable by sessions earlier the same day so `/ui-exploration` could run it. With it gone, `docs/how-to/ui-exploration.md` loads `mattpocock-skills:grilling` and `mattpocock-skills:domain-modeling`, the two skills the plugin's `/grill-with-docs` is made of and which a session can load. The memory about the hand edit is deleted.

**Left:** `~/.agents/.skill-lock.json` still lists `grill-me` and `grill-with-docs`, so a skills update there may reinstall them; `~/.agents/skills/` still holds other April skills that are not linked and so not loaded (`tdd`, `diagnose`, `triage`, `to-issues`, `to-prd`, `write-a-skill` and more). **The check** needs a fresh session: this one was started before the change.

---

## Review, 2026-12-01

`mattpocock-skills:code-review` since `07424d64c`, two readers. Fixed in the same sitting:

- **The gate could judge a code commit as docs-only**, from a ` -- ` inside the message or in a later command, and from a pathspec given without `--`. It also missed a commit on a second line, after `cd ~/…`, after `git -c`, behind an env prefix and inside a subshell. It now reads the command word by word the way a shell would. Named `git add <paths>` earlier in the same command are counted; a vaguer add, or anything else that moves the index, makes the commit code. A commit quoted inside another command no longer fires it. Twenty-five command shapes were run against it.
- **The drift check:** a planned name fails when it exists and when no doc names it any more (review focus 1); the `bug` and `enhancement` labels left the retired list because the docs still prescribe them until the GitHub plan (#377); a name from a disabled plugin now fails; a crash of the check no longer blocks a commit.
- **The lane hook** told a branch with no issue number it was not a lane; lanes opened before 2026-12-01 keep their names, so it now says how to find the issue.
- **Stale text the first pass missed:** the trial in the AI-native SDLC tracker's EP1 and EP5 rows; "twelve stages", "the lane's tests", the removed `merge-risk` skill and the trial in the ship checkpoints spec and plan; superpowers and `/grill-me` in `shipping.md`.

Left, and why:

- **The gate is a text reader.** `git commit` inside `eval`, a script file or `$(…)` is not seen, and neither is a commit typed in a plain terminal.
- **The drift check reads any one-segment backticked `/word` as a slash command.** A route such as `/dashboard` goes on its short not-a-skill list.
- **Rules still stated in more than one home:** what a lane and an epic are (`shipping.md`, `issue-tracker.md`, the glossary) and the Verify items in the PR template's checklist. Each copy is one line; the glossary's is the definition.
- **Written without an owner answer behind it,** for the owner to confirm or strike: catch-up after a merge falls to the next session on that lane when the merging session is gone (`shipping.md`, Catch up); work with no lane hands off through its tracker's status block, and no handoff goes in an issue body (`issue-tracker.md`, Handoff).

**Gate simplified, 2026-12-01 (owner: "Simplify").** The gate's shell-like parser is replaced by a few patterns: it judges the staged files plus whatever follows a `--`, and runs the code checks whenever it cannot tell. Two misreads are accepted: text that quotes a commit command or a message containing ` -- ` can cost a tsc run, and a pathspec with no `--` is judged by the staged files only. The file went from 161 lines to 88.
