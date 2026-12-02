# GitHub Matches the Rules Plan

> **Status**
> - Stage: plan · tracker written 2026-12-01 from the owner's answers; not claimed, not started (#377, P1)
> - Built on: `main` and GitHub itself (a read-only script, docs, issue forms, GitHub settings; no lane) · Verified at: — · issue #377, a `Docs` issue under the dev cycle epic (#315)
> - Done: nothing built. Found already true on 2026-12-01: the `P0`–`P3` labels are deleted; the `Effort`, `Start date` and `Target date` fields are gone; issue #279 (proposals façade follow-ups) is P2; epic #302 (3D trade scenes) has no Status; every issue under an epic has a type
> - Next: the owner says build · then task 1, the before picture
> - Open: whether `/wayfinder` stays in the flow now that its labels are not wanted (task 2) · the owner's line each on issue #309 (filter rules core) and issue #310 (office TV mode), which are claimed but not ready (task 3)
> - Blocked: task 3's first box is the owner's hand in Project 3's settings · task 5 waits for the owner's OK on task 4's table

> **For agentic workers:** build with `/implement #377`. Steps use checkbox (`- [ ]`) syntax for tracking. There is no test suite: each task ends with the check named under it.

**Goal:** GitHub's setup and its open issues match the rules in `docs/agents/issue-tracker.md`. The issue type is the one home of an issue's kind, so no category label is left. No issue is in an impossible state. The triage queue holds only issues that are waiting on triage. One read-only script shows every breach, and it finds none.

**Spec:** `docs/superpowers/specs/2026-12-01-flow-untangle-design.md` (Piece 2: GitHub cleanup; Testing Decisions). The off-contract epics (#3, #248, #256, the body of #316) and the plan-file cull belong to epic #336 (move live work onto GitHub issues), not here. PR #291 (trade-scene release 3) and its checkpoint PR are the trade scenes epic's, not here.

**Evidence, on this machine:** `~/claude-archive/2026-12-01-flow-untangle/03-github.md` is the audit of live GitHub against the rules, with the offending issue numbers. Its counts are from the morning of 2026-12-01 and have moved: re-read live.

## Rulings

Owner, 2026-12-01, answering the breakdown of this plan.

| ID | Ruling |
|---|---|
| GH1 | No issue carries a category label: the issue type has overtaken it. `bug`, `enhancement`, `refactor` and `chore` are all deleted. This overrides the spec's "`refactor` and `chore` stay". |
| GH2 | A category label is deleted only after every open issue has a type, so the kind of an issue is never lost. The order in the issue's first task table (labels, then backlog) is reversed. |
| GH3 | The five `wayfinder:*` labels are not created. The doc lines that name them go. |
| GH4 | Standalone work that is ready or claimed is type `Plan`: issues #55, #161, #234, #272, #279, #285 and #310. |
| GH5 | The `wontfix` label is deleted. A rejected issue is closed as not planned, and that is the whole record. |
| GH6 | The before-and-after script is kept as a standing check beside `pnpm flow:check --online`. |

## Global Constraints

- **Vehicle:** files go straight to `main` (`docs/agents/shipping.md`, Changes that take no lane): commit by explicit path, push, then `bash scripts/catch-up-worktrees.sh` and report the worktrees it refuses. The claim comes first: assign issue #377 and set its Status to `In Progress` before task 1.
- **Re-read live before every write.** Other sessions are editing issues and flow docs the same day. A fix already made is skipped and ticked.
- **Deleting a label is not reversible:** it leaves every issue at once. Before each delete, save the list of issues that carry the label under `~/claude-archive/2026-12-01-github-cleanup/`.
- **Closing an issue is the owner's call.** Task 4 proposes; nothing is closed before he has read the table.
- **The owner's hand:** creating or deleting an issue type or field, and turning a Project 3 workflow on or off, are done in GitHub's settings. The API cannot.
- **Rate limit:** GraphQL is shared across sessions and a secondary limit was hit on 2026-12-01. Batch reads into one query; pause between bulk writes.
- **A ruling lands in one sitting:** when a label goes, `triage-labels.md`, `issue-tracker.md`, the forms and the drift check's lists change in the same commit.
- Issues, PRs and rulings are named in words with the code as a handle.

---

### Task 1: Before picture

**Blocked by:** none. **Files:** one read-only script under `scripts/`, with a `package.json` entry beside `flow:check`.

- [ ] A script that reads GitHub through `gh` and writes nothing. It prints:
  - open issues by type, by state label and by Project 3 Status;
  - the ready queue, as `scripts/ready-queue.sh` gives it;
  - the epics with no sub-issues;
  - the labels, issue fields and Project 3 workflows that exist.
- [ ] It lists every issue that breaks a rule, one line each with the issue's title and the rule in words:
  - an open issue with no type;
  - an issue that is not an epic with a number of state labels other than one (a `Feature Request` may carry none);
  - an epic with a Status or an assignee;
  - an open issue with Status `Done`;
  - an issue with a Status and no assignee;
  - an issue with a Status whose state label is `needs-triage` or `needs-info`;
  - a `ready-for-agent` issue with no Priority;
  - an issue carrying a label the rules have retired.
- [ ] Exit code 1 when a breach is listed, so it can stand beside `pnpm flow:check --online` (the standing-check ruling, GH6).
- [ ] Run it and save the output under `~/claude-archive/2026-12-01-github-cleanup/before.txt`. Paste the counts into this tracker.
- **Check:** every impossible state in the audit's section 4 that is still live appears in the list, or its absence is explained in one line here. At the time of writing: 186 open issues, 104 with no type, 124 `needs-triage` (110 of them opened March to August 2026), Status on 14 open issues.

### Task 2: Forms, the `epic` label, the wayfinder lines

**Blocked by:** 1. **Files:** `.github/ISSUE_TEMPLATE/`, `docs/agents/issue-tracker.md`, `docs/agents/triage-labels.md`, `scripts/check-flow-drift.mjs`.

- [ ] The Bug form sets type `Bug` and applies `needs-triage` only. The Feature form applies `needs-triage` only. No form applies `bug`, `enhancement` or `epic`.
- [ ] The `epic` label is deleted (it is on no issue) and comes off the drift check's retired list as a thing that still exists.
- [ ] The wayfinder labels are not created (the no-wayfinder-labels ruling, GH3): the lines that name them leave `issue-tracker.md` and `triage-labels.md`, and `wayfinder:map` leaves the drift check's planned list.
- [ ] **Open, for the owner:** `issue-tracker.md` (Wayfinding operations) describes a map and its tickets by those labels, and `shipping.md` sends a foggy epic to `/wayfinder`. Without the labels the section does not work as written. Either `/wayfinder` leaves the flow and both mentions go, or the section is rewritten to mark a map another way. Ask before editing either.
- **Check:** `pnpm flow:check --online` passes; a new issue opened from each form on GitHub carries the type and `needs-triage` and nothing else (open one of each, then close it as not planned).

### Task 3: Status means what it says

**Blocked by:** 1. **Files:** Project 3, the issues named, `docs/agents/issue-tracker.md`.

- [ ] **The owner's hand:** in Project 3's settings, the "Pull request merged" workflow is turned off, so a plan merged into an epic branch is not set to `Done`. "Item closed" stays on: closing is what sets `Done`.
- [ ] `issue-tracker.md` loses "until #377 turns it off" and says what is true after the switch.
- [ ] Epic #347 (proposal editor) loses `In Progress`.
- [ ] Issue #304 (heating and cooling) goes from `Done` to `In Progress`: it is merged into the trade scenes epic branch and is not on prod.
- [ ] Issue #285 (CASL scope compiler, phase 0) loses its Status and its assignee, and the spec and plan links in its body point at files that exist on `main`, or say plainly that the file is on the lane branch.
- [ ] Issue #309 (filter rules core) is `needs-info` with open blockers, and issue #310 (office TV mode) is `ready-for-human` with no priority; both are claimed and `In Progress`. Put one line on each to the owner (make it ready, or take it out of flight) and apply his answer.
- [ ] Issue #306 (the homeowner's proposal page) is `In Progress` with an open blocker: say so to the owner in the same message; change nothing without his word.
- [ ] The dev cycle issues that still carry `needs-triage` though they are shaped or parked (#312, #321, #365, #369, #373) get the state label that is true, or none where the type is `Feature Request`.
- **Check:** task 1's script lists no epic with a Status, no open issue that is `Done`, and no issue in flight that is `needs-triage` or `needs-info`.

### Task 4: Triage backlog, the proposal

**Blocked by:** 1. **Files:** a table under `~/claude-archive/2026-12-01-github-cleanup/`, shown to the owner; nothing on GitHub changes.

- [ ] Every open issue with no type gets one row: its number, a few words of its title, and one proposal with its reason:
  - **close**, naming the epic or the merged PR that supersedes it (check the code first: an idea already built is closed as done, with the PR);
  - **keep as `Feature Request`** with no state label (the parked idea);
  - **`Plan`**, for the seven issues of the standalone-work ruling (GH4), keeping their state label;
  - **`Bug`** or **`Docs`** where that is what it is.
- [ ] The three old P0 issues are triaged in the same table: issue #210 (agent-scoped visibility), issue #223 (the Google Calendar cron's silent inbound drop) and issue #222 (SEO root tracker). Each gets a recommendation the owner can accept in one word.
- [ ] The epic-shaped issues get a proposal each: issue #178 (Ably realtime kernel), issue #195 (construction data) and issue #345 (in-app intake). Becoming an `Epic` means the epic body contract and sub-issues, which is epic #336's work; say so in the row.
- [ ] The four title-duplicate pairs from the audit (#216 and #165; #215 and #240; #148 and #237; #43 and #361) are compared by body and one of each pair proposed for closing where they are the same.
- [ ] The table is sorted so the owner reads by exception: closes first, grouped by the epic that supersedes them, then everything proposed as a plain keep.
- **Check:** the row count equals the script's count of open issues with no type, plus the typed issues named above.

### Task 5: Triage backlog, applied

**Blocked by:** 4 and the owner's OK on its table.

- [ ] Each close is written with a comment that names what supersedes it: done where the work is on prod, not planned otherwise.
- [ ] Each kept issue gets its type; a parked `Feature Request` loses `needs-triage`.
- [ ] The three P0 issues carry what the owner ruled.
- **Check:** the script lists no open issue with no type, and `needs-triage` is only on issues opened since 2026-11-01 or ruled to stay.

### Task 6: The category labels and `wontfix` are deleted

**Blocked by:** 5. **Files:** GitHub labels, `docs/agents/triage-labels.md`, `docs/agents/issue-tracker.md`, `scripts/check-flow-drift.mjs`, `GLOSSARY.md` if it names a category.

- [ ] The script shows no open issue with no type. Then the list of issues carrying each label is saved, and `bug`, `enhancement`, `refactor`, `chore` and `wontfix` are deleted (the no-category ruling, GH1; the wontfix ruling, GH5).
- [ ] `triage-labels.md` loses its Category roles section and maps the skills' two category roles and the `wontfix` role to what replaces them: the issue type, and a close as not planned. `issue-tracker.md`'s Create line stops asking for a category label.
- [ ] Any other doc, skill or script that applies or filters by one of the five labels is fixed in the same commit (`grep` the repo and `~/.claude/skills/`).
- [ ] The five names go on the drift check's retired list.
- **Check:** `pnpm flow:check --online` passes, and `gh label list` shows the four state labels and the `area:*` labels only.

### Task 7: After picture

**Blocked by:** 2, 3, 6.

- [ ] Run the script, save the output beside `before.txt`, and put the two sets of counts side by side in this tracker.
- [ ] Every breach still listed is fixed, or named here with the issue that owns it.
- [ ] Issue #377 moves to `In Review` and the owner reads the result.
- **Check:** the script exits 0.
