# Ship Checkpoints Tooling Plan

> **Status**
> - Stage: build · tasks 1–5 built on `main`; task 6 built on `main` (`faab868a7`; 145 sdlc-board unit tests pass, page checks clean at 1280, 820 and 390) and not yet live: the republish with the `get_file_contents` grant and the `flow_nodes` migration are held for the owner, to land in one sitting
> - Built on: `main` (tasks 1–6, 8, 9; WF16) and lane `chore/374-ship-checkpoints` (task 7) · Verified at: `main@faab868a7` 2026-12-01
> - Done: spec, stress test, rulings SC9, SC10, SC16 (3) overridden in place, PR template comments
> - Next: the owner's word on the republish and the migration (script `.claude/skills/sdlc-board/scripts/migrate-flow-nodes.mjs`, map `flow-migration-map.json`: 34 of 79 old requirements matched, 45 go to one board decision; backup in `~/claude-archive/2026-12-02-flow-nodes-backup/`) · task 7 (the workflow lane) when its session starts · task 9: the first live runs are on PR #417 (heating and cooling checkpoint; owner 2026-12-03) · task 8 once the owner reshapes it
> - Open (owner): Review Focus 1 and the spec say `git cherry` is empty for PR #291, which holds only with `origin/main` as its limit (the code uses the three-argument form) · task 3 and the spec say 27 of 50 bullets were unlabelled; 36 of 76 were, all now labelled · whether the closing-reference parser reads the URL form · whether the epic scan becomes a core function (task 4) · whether the gate's shape check fires only when the commit carries `shipping.md` · a `SKILL.md` line for `rule.mjs` and `check-shipping.mjs` · **PR #297 (data views checkpoint) and PR #291 (trade scene release 3) were merged 2026-12-01 before `/ship-lane` ran live**, so task 8 box 2 and task 9 boxes 1 to 3 no longer fit: proposed, task 8 becomes the data views row's `issue: 354`, the `Closes` check recorded as done in task 4's dry walk, and the empty `Touches Schema` field on #358 to #363; task 9 becomes the first live runs of `/finish-merge` on PR #297 and PR #291 · whether `/finish-merge` runs live before task 7's workflow exists · the board doc's key is still `after-merge` (rename is cosmetic) · task 5 box 4: the one-skill-per-job line is in `docs/agents/shipping.md`, not `CLAUDE.md`; it landed there in `3c738d464`; the board doc update is to be confirmed
> - Blocked: none

> **For agentic workers:** build each task with `/implement`; review with `mattpocock-skills:code-review`. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** the ship steps in `docs/agents/shipping.md` stop being done from memory. A workflow merges a merged PR's base back into its head branch; `/ship-lane` takes a lane to Oliver with the right `Merge with:`, `Schema change:` and `Closes` lines; `/finish-merge` tidies up after Oliver merges; the board's Flow tab draws `shipping.md` itself. The data views checkpoint (PR #297) is the first live run.

**Spec:** `docs/superpowers/specs/2026-12-01-ship-checkpoints-tooling-design.md`. Issue #374, a plan under the AI-native SDLC epic (#315); rulings SC1–SC16 in `docs/plans/2026-11-29-ai-native-sdlc-epic.md`.

## Global Constraints

- **Vehicles (WF16):** tasks 1–6, 8 and 9 commit on `main` by explicit path, push, then `bash scripts/catch-up-worktrees.sh`; report the worktrees it refuses. Task 7 alone is a worktree lane: `.worktrees/374-ship-checkpoints` on `chore/374-ship-checkpoints` from `origin/main`.
- Never stash, reset, rebase or force-push. Agents never merge a PR and never push code to `main`. Never start a dev server, never `pnpm build`, no DB writes.
- **Board writes** (migration, skills, republish) are pinned to the version last read; read live first. A republish passes the whole capabilities object and waits for its code to be on `main` (BU38).
- **Tests:** `node --test '.claude/skills/sdlc-board/test/*.test.mjs'` for the core functions; the page harness (`*.checks.mjs`, mock store, fake connector) for the page. Tests never touch the live board, GitHub or a database.
- New core functions are pure and live in `LaneCore` (`.claude/skills/sdlc-board/lane-core.js`). Skills reach them through one read-only dispatcher script beside `check-brief.mjs`: `<function> <json in>` → json out. No per-function wrappers.
- `shipping.md` is an LF file: after a scripted edit, check `git diff --shortstat`.
- Comments say why, never what. No new `DOCS.md`. No new glossary term.

## Review Focus

1. **PR #291 (trade scene release 3) must come out `Merge with: Merge commit`.** Its tip is not on `feat/302-trade-scenes`; it is one merge commit ahead and `git cherry` is empty. `epicCarriesHead` is patch identity, not tip containment. Test in task 1.
2. **The epic-scan warning line must not parse as a closing reference.** The checkpoint body becomes the merge commit message (`merge_commit_message: PR_BODY`). Test in task 2.
3. **An empty `Touches Schema` is a mismatch, not No.** A checkpoint is yes when any of its plans is Yes, even though the epic's own field is No. Test in task 2.
4. **The pre-commit gate checks the working tree.** A pathspec commit (`git commit -- docs/agents/shipping.md`) stages at commit time, so the shape test runs when `shipping.md` differs from `HEAD` in the index or the working tree, not only when it is staged. Test in task 3.
5. **The data views shape:** no plan PRs were ever opened into `feat/data-views`. Its plans are known only from PR #297's `Closes` line, and the checkpoint's-plans function must read that line as a source. Test in task 2, live in task 8.
6. **The workflow never pushes to `main` or a fork.** The guards are job conditions, so a failing guard skips the job. Checked in task 7.
7. **`/finish-merge` twice changes nothing.** Every step reads current state first; a 422 "already exists" on the draft checkpoint counts as done. Live in task 9.

---

### Task 1: Merge method on the PR and the lane page

Shared rule SC2, the `mergeWith` brief field, and the dispatcher the skills call.

**Files:** `lane-core.js`, a new dispatcher script in `sdlc-board/scripts/`, `page.html` (or `lane-view.js`) for the lane page line, tests in `sdlc-board/test/`.

**Blocked by:** none.

- [x] Merge-method function: inputs base, head, `headIsEpic`, `epicCarriesHead`; output `Squash` or `Merge commit`. Cases: epic into `main` → Merge commit; a head the epic carries into `main` → Merge commit; anything into an epic branch → Squash; plain lane or hotfix into `main` → Squash.
- [x] Unit tests for every case, plus PR #291's real shape (`epicCarriesHead` true although the tip is not on the epic branch).
- [x] `mergeWith` brief field, checked in `validateBrief`; valid and invalid cases tested.
- [x] The dispatcher script: one entry point, function name plus JSON on stdin, JSON on stdout, nonzero exit with a one-line error on bad input. A test calls it as a process.
- [x] The lane page shows `Merge with: <method>` from the brief; harness check with and without the field.
- [ ] Commit on `main`, push, catch up worktrees; republish the board.

### Task 2: The checkpoint's plans and the PR lines

**Files:** `lane-core.js`, the dispatcher's function table, tests.

**Blocked by:** task 1 (the dispatcher).

- [x] **The checkpoint's plans:** the epic's sub-issues whose plan PR merged into the epic branch after the last merged checkpoint PR, plus those named in the open checkpoint PR's `Closes` line. Tests: merged before and after the last checkpoint; named only in `Closes` (the data views shape); a plan with only an open PR (left out); a plan closed by hand (reported, left out of the line).
- [x] **`Closes` line:** `Closes #a, closes #b, …`, one keyword per issue, plus `Refs #<epic>`; the epic never takes a closing keyword.
- [x] **`Schema change:` line:** from `Touches Schema`; for a checkpoint, yes when any plan is Yes; an empty field returns a mismatch. A second function compares the line with the list of changed paths under the schema and migration folders and returns the mismatch, if any.
- [x] **Closing-reference parser** for full commit messages: close/closes/closed, fix/fixes/fixed, resolve/resolves/resolved, any case, optional colon; `#N` and `OlisDevSpot/tri-pros-website#N`; not inside words; `Refs` doesn't count. The epic-scan warning line (its exact text defined here, as a constant) must not match.
- [x] Each function is reachable through the dispatcher.
- [x] Commit on `main`, push, catch up worktrees.

### Task 3: `shipping.md` reader, labels and shape guard

**Files:** `lane-core.js` (section splitter, slug helper taken out of the doc-id code, stage list, reader), `docs/agents/shipping.md`, `.claude/hooks/pre-commit-gate.sh`, tests and fixtures.

**Blocked by:** none.

- [x] One `##` section splitter and one slug helper, shared with the epic overview's tracker parser (#316 task 9). The doc-id code uses the slug helper and its tests still pass.
- [x] The twelve steps and their node ids, once in `LaneCore`: triage, shape, plan (the Slice section), open, build, verify, pr, review, merge, release, catchup, learn. "Changes that take no lane" is read as a separate section.
- [x] The reader returns the sections in order, each with its bullets (anchor `<section slug>/<label slug>`, label, text; nested sub-bullets belong to their parent), plus shape errors: a stage missing or out of order, an unlabelled bullet, two labels in one section with the same slug.
- [x] Docs push: every unlabelled bullet in `shipping.md` gets a bold label (27 of 50 today). Wording otherwise unchanged; `git diff --shortstat` checked.
- [x] The shape test runs on the real file and on fixtures (missing stage, unlabelled bullet, duplicate labels).
- [x] The pre-commit gate runs the shape test when `shipping.md` differs from `HEAD` (index or working tree) and blocks with a one-line rule. Try it: a scratch edit that removes a label is blocked; restore it with the Edit tool.
- [x] Commit on `main`, push, catch up worktrees.

### Task 4: `/ship-lane`

**Files:** `.claude/skills/ship-lane/SKILL.md`; board `skills` docs.

**Blocked by:** tasks 1, 2.

- [x] The eight steps as in the spec: find the lane (from the branch the way the lane hook reads it, cited not restated, or from `/ship-lane #N`); catch up (`origin/<branch>`, then the base; never rebase); checks; review (`mattpocock-skills:code-review` on what changed since `/implement`'s review, plus the `merge-risk` verdict); review flows on the lane page, run with Playwright on the preview, a screenshot each; the PR body through the REST PR endpoint, opening with the computed `Merge with:` and `Schema change:` lines (stop on a field or diff mismatch); the checkpoint-only `Closes` line, closed-by-hand report and epic scan (`closingIssuesReferences` plus the parser on every commit the PR brings into `main`; a hit adds the warning line under `Merge with:` and on the lane page); hand over (`mergeWith` on the brief, move to Oliver, ready for review, Project 3 `In Review`).
- [x] Every rule it uses is called through the dispatcher, never restated in prose.
- [x] Dry walk-through on PR #297 (data views checkpoint) up to the body it would write, printed, not written.
- [x] Board `skills` doc for `ship-lane` → built, with its file path. #311's handover list item 5 gets a pointer, written in #311's own copy under the apply-answers guard.
- [x] Commit on `main`, push, catch up worktrees.

### Task 5: `/finish-merge`

**Files:** `.claude/skills/finish-merge/SKILL.md`; `check-brief.mjs` and `validateLane`; board `skills` docs; `CLAUDE.md`.

**Blocked by:** tasks 1, 2.

- [x] `check-brief` accepts a lane row and runs `validateLane`, which checks `stage` against the lane stages; valid and invalid cases tested.
- [x] The eight idempotent steps as in the spec: read the PR; pull local main `--ff-only` when the base is `main`; catch up (find the `base-into-branch #<PR>` run, wait, confirm, or redo it under `shipping.md`'s guards in the lane worktree or a temporary one, deleted after; when the workflow isn't live yet, the run is missing and it redoes it); retarget stacked PRs; epic repair only when the `closed` event's commit is in the merged range; the draft checkpoint (open it, a 422 counts as done, or rewrite the open one's `Closes`, `Schema change:` and scan); the issue (closed check, `In Progress` after a `Refs` ship, unblocked issues reported); the board row through `check-brief`.
- [x] Every step states the read it makes before it writes.
- [ ] Board `skills` doc for `finish-merge` → built. `CLAUDE.md`'s one-skill-per-job line adds `/ship-lane` and `/finish-merge` and lists the built-in `/ship` and `/steward` as replaced.
- [x] Commit on `main`, push, catch up worktrees.

### Task 6: Flow tab reads `shipping.md`, plus board cleanup

**Files:** `page.html` / `lane-view.js`, `lane-core.js` (orphan check is the page's), harness checks and baseline, board db (`flow_nodes`, `flow_changes`, `decisions`).

**Blocked by:** task 3.

- [ ] One cached file reader through the GitHub connector's `get_file_contents` (one-off call, five-minute cache, base64 then UTF-8), shared with the overview's tracker reads. The `get_file_contents` grant is added unless #316's republish already did.
- [x] The Flow tab draws the twelve steps from the reader, each rule with its rating; "Orphan ratings" lists ratings with no matching anchor. Read failures show "GitHub isn't connected" or "Couldn't read shipping.md" with the reason.
- [x] Edit changes a rating only (logged to `flow_changes`); "Change the wording" files a board decision.
- [x] Stack card: parent merges with its `Merge with:` method, `/finish-merge` retargets the child, the child merges its new base once; the "delete branch after merge" note goes. Reference tab: "squash-merge only" becomes the SC2 methods; squash-then-delete rows say "merged". Harness baseline updated.
- [x] Harness: `shipping.md` and `flow_nodes` fixtures, GitHub denied, read failure, orphan ratings, the Stack card and Reference text; 1280, 820 and 390, light and dark, no overflow, no console errors.
- [ ] Migration: back up `flow_nodes` and `flow_changes` under `~/claude-archive/`; re-key each rating by anchor; drop the wording fields (name, summary, requirement text, outputs, prevents) and keep the structure fields; put every unmatched requirement into one board decision (fold into `shipping.md` or drop); delete no rating until it is answered. Logged in the tracker.
- [ ] Commit on `main`, push, catch up worktrees; republish the board; check the live Flow tab in a browser at 390 and 1280.

### Task 7: Base-into-branch workflow (the lane)

**Files:** a new workflow under `.github/workflows/`; `docs/agents/shipping.md` (Catch up) after it is live.

**Blocked by:** none. Worktree lane `chore/374-ship-checkpoints`.

- [ ] Workflow on `pull_request` `closed`, every base, `run-name: base-into-branch #<PR>`, separate from PR Checks. Job conditions: merged; head repo is this repo; head isn't the default branch; head isn't the base.
- [ ] Steps: check out the head with full history (a deleted branch ends green with a notice); Actions bot identity; fetch the base; `git merge --no-edit origin/<base>`; push. A conflict aborts and fails the run; a refused push fetches and retries once, then fails.
- [ ] `permissions: contents: write`, `GITHUB_TOKEN`; concurrency one group per head branch, queued not cancelled.
- [ ] `pnpm lint && pnpm tsc` in the worktree; open the PR with `Merge with: Squash`, `Schema change: no`, `Refs #374`. Oliver merges.
- [ ] First live check: the workflow's own PR merge runs it on `chore/374-ship-checkpoints` (green, or skipped by a guard as expected); the run name is findable.
- [ ] Each live epic branch catches up once (Update branch on its open checkpoint PR, or a temporary worktree): `feat/data-views`, `feat/302-trade-scenes`.
- [ ] Docs push on `main`: the Catch up clause "Until CI does this step…" comes out of `shipping.md`.

### Task 8: Data views migration

**Files:** board db (the data views lane row); PR #297's body; issue #354 and its sub-issues (read; writes only on Oliver's word).

**Blocked by:** task 2.

- [ ] The data views lane row carries `issue: 354`, so `/ship-lane #354` finds it. The branch isn't renamed.
- [ ] PR #297's `Closes` line (`Closes #308, closes #356, closes #357`, `Refs #354`) is checked against what is on `feat/data-views`, through the checkpoint's-plans function. Any sub-issue whose work isn't on the branch, or is on it but not named, is put to Oliver, not guessed.
- [ ] Sub-issues #358–#363 are confirmed to follow the new flow: plan worktrees and plan PRs into `feat/data-views`, `Refs #<plan>`, Squash. Nothing is opened for them here.
- [ ] Logged in the tracker; filter rules and trade scenes get the same check when their turn comes (not this task).

### Task 9: Live runs

The first live runs are on PR #417 (heating and cooling checkpoint, `feat/302-trade-scenes` into `main`; owner 2026-12-03). PR #297 (data views checkpoint) merged on 2026-12-01 before either skill ran.

**Blocked by:** tasks 4, 5. Whether the runs wait for task 7's workflow is the owner's open call (status block).

- [ ] `/ship-lane #302` takes PR #417 to Oliver: `Merge with: Merge commit`, `Schema change:` from the plans, `Closes` line, epic scan clean or warned, review flows on the lane's board page.
- [ ] Oliver merges PR #417 with a merge commit. With task 7 landed, the CI catch-up fast-forwards `feat/302-trade-scenes`; without it, `/finish-merge` does the catch-up.
- [ ] `/finish-merge 417` settles the issues and leaves the trade scenes epic (#302) open; a second run changes nothing.
- [ ] The `/retro` after it judges the open ruling EP5 (does a plan that can ship alone skip the epic branch).
- [ ] **Second check, when it happens:** the first plan PR into an epic branch after a checkpoint shows the catch-up from the epic branch into the plan branch and the next draft checkpoint opening; the plan after it shows the draft kept current. Recorded in the tracker when it happens; it doesn't hold this plan open.
- [ ] Conflict path and epic repair are covered by the unit cases and the skills' prose; not staged live.
