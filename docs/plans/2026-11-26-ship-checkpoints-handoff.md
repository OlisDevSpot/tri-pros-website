# Handoff: ship checkpoints: one ship flow, merge-commit checkpoints, `/ship-lane` and `/after-merge` (#315)

Owner grilling of 2026-11-26 (`origin/main` was `f703f099f`). It started from one question: how does an epic ship part of its work to `main` and keep going? Worked example: data views, epic #354, branch `feat/data-views`, checkpoint PR #297. The rulings below are final; `/stress-test-plan` amended SC1, SC2, SC8 and SC10 with the owner's rulings of 2026-11-30. Their lasting home is the Rulings table of epic #315's tracker, `docs/plans/2026-11-29-dev-cycle-epic.md` (owner 2026-11-30, ADR-0007): step 1 copies them there. Delete this file when step 1 is pushed and the step 3 issue exists.

## Read first
1. The rulings table below, then epic #315's tracker `docs/plans/2026-11-29-dev-cycle-epic.md` (on `main` since `3fada818b`). This checkpoint flow is part of the parallel ship flow: every step lands in that tracker and fits #315's requirements (R1.1, R1.4, R5.1, R5.2, R7.2, R8.6).
2. The `## GitHub workflow` section of `CLAUDE.md`, then `docs/agents/issue-tracker.md`. These are what step 1 rewrites.
3. #369's body (`gh issue view 369`) and `docs/plans/2026-11-25-336-no-code-pilot-handoff.md`. Step 1 runs as a no-code unit through #369's stages.
4. Epic #315 and its open sub-issues #311, #316, #321, #365, #373. Step 3 must fit beside them.

Verify before you trust any of this. Where this file and the code, git or GitHub disagree, stop and flag it as stale.

## Rulings (owner, 2026-11-26)

| # | Ruling |
|---|---|
| SC1 | An epic ships to `main` as many times as needed. One checkpoint PR per release: it merges and closes, and the next draft checkpoint PR opens from the same epic branch when the first plan PR merges into it after the checkpoint (owner 2026-11-30). Right after a merge-commit checkpoint the epic branch equals `main`, and GitHub refuses a PR with no commits; no empty marker commits. GLOSSARY "Checkpoint PR" changes to match. The epic-folders line "stays open" goes, and so does #315's R1.1 "keeps its draft checkpoint PR into main open". |
| SC2 | Merge methods: checkpoint PR (epic → `main`) = **Create a merge commit**. Plan PR (plan → epic branch) = **Squash**. Plain lane or hotfix → `main` = **Squash**. A plan PR that goes straight into `main` while its epic branch already carries its commits = **Create a merge commit**, so the epic's next checkpoint merges cleanly (owner 2026-11-30; live case: PR #291, trade-scene release 3, whose commits are all on `feat/302-trade-scenes`). |
| SC3 | Every PR body opens with `Merge with: Squash` or `Merge with: Merge commit`, and the lane's board page shows the same line. GitHub's merge button defaults to the method used last, and no ruleset can tell an epic branch from a plain lane (both are `feat/<N>-…`). |
| SC4 | Repo setting: merge commits take the PR's title and body (`merge_commit_title: PR_TITLE`, `merge_commit_message: PR_BODY`). Owner said yes; apply it in step 1. |
| SC5 | "Delete branch after merge" stays **off** (it is off today). A branch is deleted by hand when its lane or epic is finished. Deleting a merged branch, by hand or automatically, makes GitHub move every open PR based on it onto `main`. |
| SC6 | One CI step, the same for every PR: when a PR merges and its head branch still exists, CI merges the base into that branch. No label, and CI opens no PRs. A conflict leaves a failed run for the agent. After a merge-commit checkpoint, this sync is a fast-forward. |
| SC7 | A lane worktree merges `origin/<branch>` before its next commit, because CI may have added a commit on GitHub. Never force-push. |
| SC8 | Plan PRs carry `Refs #<plan>`. The checkpoint PR carries `Closes #<plan>` for every plan it ships, one keyword per issue (`Closes #308, closes #356, closes #357`; GitHub links only the number right after a keyword), plus `Refs #<epic>`. Closed means on prod, with no step done by hand. This replaces `docs/agents/issue-tracker.md` line 113 (plans closed by hand on merge into the epic branch). |
| SC9 | Every merge into `main` scans the commit messages it brings in. A closing keyword naming an open epic is flagged before the merge. A merge commit carries every epic commit message, and GitHub closes any issue those messages name with a closing keyword. |
| SC10 | The PR template gets a required `Schema change: yes / no` line. On "yes", the prod schema step is the owner's, before merging; agents never run it. Today that step is `db:push:prod`; once #311's Tasks 9–10 land it is the migration in the PR, running on deploy (#315 R5.2), and `shipping.md` says so. The PR template counts as docs: add `.github/pull_request_template.md` to the docs-only list. |
| SC11 | No new skill. The board's two **proposed** skills cover shipping, each with an epic case (the issue carries the `epic` label). `/ship-lane` (stage 6) adds the `Merge with` line, the SC8 `Closes` list of plans merged since the last checkpoint, and the SC9 scan. `/after-merge` (stage 10) confirms the SC6 sync ran or redoes it, opens the next draft checkpoint PR when a plan PR is the first to merge into its epic branch since the last checkpoint (SC1), and updates the board row through ship-board's code. Both write PR bodies with Matt's `pr` format. A plain lane that ships and continues needs one line in `shipping.md`: its agent opens a new PR. The name `epic-ship-checkpoint` is dropped. |
| SC12 | Review flows stay where #365 put them: the lane's board page. `/ship-lane` writes them and runs each with Playwright on the preview, with a screenshot, before the lane reaches the owner. They replace `/ship-lane`'s "3–5 item what to check" list. The PR and the issue link to the lane page and hold no copy. |
| SC13 | Single source of truth: `docs/agents/shipping.md` holds the ship steps. `CLAUDE.md` keeps a three-line pointer. `issue-tracker.md` covers only what goes into issue and PR bodies. `GLOSSARY.md` covers only definitions. The memories keep only the *why* plus a pointer to `shipping.md`. |
| SC14 | The board's Flow tab reads `shipping.md` live from `main` on GitHub (precedent: the Map tab, #341) and draws it. The enforced, practiced and aspired ratings stay in the board database, attached to the bullet they rate. A ship-board test fails if `shipping.md`'s shape changes in a way the page can't read. Rule wording changes go through board decisions, and the agent edits `shipping.md`. The wording in `flow_nodes` is folded into `shipping.md` or dropped, and the field goes. |
| SC15 | The board's "Stack on the branch" card drops "Needs 'delete branch after merge' on" (SC5). |
| SC16 | Order: (1) docs push. (2) #372 merges. (3) One chore lane: SC6 CI sync, `/ship-lane`, `/after-merge`, SC14 Flow tab, SC15 card. (4) `/ship-lane` takes #297 to the owner. (5) The owner merges #297 with a merge commit, and `/after-merge` runs as its first live test. #297 waits for the tools; data views and filter rules wait one lane longer. |

## Corrections found after the grilling
- **`docs/superpowers/specs/2026-11-01-worktree-pr-flow-design.md` and its plan are live, not shipped.** The grilling assumed they had shipped. The plan's status is "building · T1 done", issue #311 is open, and its T16 is "Branch protection on". **Keep both.** Step 1 edits the plan's line 40 ("the owner squash-merges") to match SC2. Step 3 reconciles with T16: protection rules must let the SC6 sync push to branches.
- `docs/superpowers/plans/2026-11-18-parallel-lanes-lean-cut.md` shipped: #292 merged 2026-11-21, though its status block still says "draft PR #292 open". Its spec, `2026-11-14-parallel-lanes-foundation-design.md`, says "re-scoped to the lean cut". Both may be deleted only if #369's four-check inventory passes. A spec section that only a later plan would build stays.
- Review flows: the owner recalled them as living "in the issues". #365 rules the lane's board page, and #308, #356 and #357 hold none. SC12 follows #365.
- **Found by `/stress-test-plan` (2026-11-30), verified against code, git and GitHub:**
  - ⚠️ Stale ref: SC14 cites the Map tab (#341) as the precedent for reading a repo file, but `.claude/skills/ship-board/page.html:845` and `:913` read only `list_issues` and `get_sub_issues`; nothing on the page reads a file. Reading `shipping.md` needs `get_file_contents`, a new connector grant against #316's BU38 ("one grant, later tasks add no new permission prompt"). Step 3 question 3 settles it.
  - The old squash-only rulings were live in five places: #315 R5.1 (overridden in place in `3fada818b`), #315 R1.1, ruling WF3 on #311, the worktree-pr-flow spec (`:130`, `:211`) and plan (`:40`, `:429`, `:443`). Step 1 overrides the rest in place.
  - #315's tracker carries a stray fragment of the old body under Context ("…`## Requirements` in the epic's body; rulings as issue comments… Trackers under `docs/plans/` are retired for this epic", plus a duplicate Plans and Board bullet). ADR-0007 reversed it; step 1 removes it.
  - `/ship-lane` already has three step lists: the board's `skills/ship-lane` (6 steps), `skills/after-merge` (8 steps, including "Right after each Squash and merge"), and #311's plan "Handed to the lane-linking plan" item 5 (`docs/superpowers/plans/2026-11-01-worktree-pr-flow.md:443`: `_journal.json` regeneration, `wt:db` re-link, `merge-risk`). Step 3 merges all three.
  - Four worktrees can't take the WF16 merge as-is: `.worktrees/trade-scenes` (69 changed files) and `.worktrees/scene-layout-lab` (10) are dirty, so `git merge` refuses before it starts; `.worktrees/issue-285` has one changed file, is 100+ commits behind, and conflicted on the first WF16 run.
  - The repo setting already reads `merge_commit_message=PR_TITLE` (title is `MERGE_MESSAGE`), so a read-back of "`PR_TITLE`" alone passes before any change.

## Step 1: the docs push. Execute it; no spec needed.
Run it as one #369 unit: **Ask → Inventory → Dry run → owner "apply" → Apply → Read-back → Log**. Work in the main checkout on `main`. Stop at the dry run and wait for "apply".

Scope:
- **Create** `docs/agents/shipping.md`. It holds the ship steps that hold today: SC1, SC2, SC3, SC5, SC7, SC8, SC10, and the plain-lane line from SC11. Move in the procedure from `CLAUDE.md`'s GitHub workflow section: Start, Base, Branch, Draft PR, Verify, PR, Ship, "Shipping doesn't end the lane", Epics, Epic folders, End, Hotfix, Docs (WF16), Local main. Until step 3 ships, the SC6 sync is written as a manual step: the agent runs `git merge origin/main` into the branch, or the owner presses "Update branch" (which merges the PR's base, so on a plan PR the epic branch, not `main`).
  - Shape it for SC14's parser: one `##` per stage, headed with `CLAUDE.md`'s 12 stage names word for word, one bullet per rule, so each bullet has a stable anchor for its rating.
  - One line near the top replaces `CLAUDE.md`'s "Older docs" bullet: this file wins over any older plan, spec or memory that says otherwise.
  - The Docs (WF16) bullet carries the owner's 2026-11-29 widening (memory `feedback-ship-docs-immediately`): all skill code under `.claude/skills/` ships like docs. `CLAUDE.md:91` still says "skill prose".
  - The Epic folders bullet keeps a step for epic branches on a docs push: "Update branch" on the epic's open checkpoint PR; with none open (SC1), the branch catches up when its next PR opens.
- **`CLAUDE.md`:** the GitHub workflow section shrinks to the 12-stage list, the one-skill-per-job line, the "Board / issues" bullet (`:94`, board, issues and Project 3 links) and a three-line pointer to `shipping.md`. In the stage list, stage 9 "Squash and merge" (`:73`) becomes "the method on the PR's `Merge with:` line", and each "below" (Start / Base / Branch, Draft PR, Docs, Ship) points at `docs/agents/shipping.md#<stage>`. The "Older docs" bullet goes (its rule moves into `shipping.md`).
- **`docs/agents/issue-tracker.md`:** line 113 → SC8. Line 111 drops the `docs` branch type (docs take no branch). Line 126 "The 'what to check' list goes on the PR" → the PR links the lane's board page (SC12). Line 128 "`Closes` closes the issue" → only on merges into `main`; a plan PR into its epic branch carries `Refs` (SC8). Remove the step prose that `shipping.md` now owns, by line, in the dry run.
- **`GLOSSARY.md`:** "Checkpoint PR" → SC1, including when the next one opens. Define "plan PR" (a PR into an epic branch) and "plain lane" (a lane that is neither an epic nor a plan in one) beside it; the owner agrees the wording in the dry run.
- **`.github/pull_request_template.md`:** the `Merge with:` line first, then `Schema change: yes / no` (SC3, SC10). `Closes #<issue-number>` becomes both forms with the SC8 rule in one line. The "Build passes (`pnpm build`)" box goes (never `pnpm build`). The "Test Plan" section becomes a link to the lane's board page (SC12).
- **Old squash-only rulings, overridden in place** (owner 2026-11-30; memory `feedback-rulings-override-in-place`): new text on top, the old struck through, marked Deprecated with the date and SC2.
  - #315's tracker `docs/plans/2026-11-29-dev-cycle-epic.md`: R1.1's "keeps its draft checkpoint PR into main open" → SC1. (R5.1 is already done.)
  - Ruling WF3, a comment on #311: edit the comment in place.
  - The worktree-pr-flow spec `docs/superpowers/specs/2026-11-01-worktree-pr-flow-design.md` `:130` and `:211`.
  - The worktree-pr-flow plan `docs/superpowers/plans/2026-11-01-worktree-pr-flow.md`: `:40` → SC2; `:41`'s pointer at `CLAUDE.md` "Verify on the preview" → `shipping.md`; `:429` (T16, "WF3: squash is a convention") and `:443` ("No repo setting change (WF3)") → SC2 and SC4. `:370` stays (a plain lane squashes).
- **#315's tracker:** SC1–SC16 become rows of its Rulings table, amended as in this file. Remove the stray old-body fragment under Context. Status block: Done and Next move on. Log: one line for this push, and one `flow_changes` row on the board with its reason (R7.2).
- **Lean-cut plan and its spec:** delete or keep per the inventory above.
- **Memories** (`~/.claude/projects/-home-olis-solutions-olis-v3-nextjs-tri-pros-website/memory/`): `feedback-ship-flow-squash-merge.md` keeps its *why* ("the owner asked for one fixed, provably safe sequence") and points at `shipping.md`, and its "squash only, no alternatives" text goes. `reference-github-workflow.md` and `project-epic-folders-trial.md` lose their step prose and point at `shipping.md`. Three more, too (owner 2026-11-30): `feedback-epic-parent-lane-stacked-plans.md` (its "until it ships, squash…" line: SC2 has shipped), `feedback-ship-docs-immediately.md` (the full WF16 steps) and `feedback-work-on-main.md` (it points at the "Older docs" bullet, which goes). Each keeps its *why* and points at `shipping.md` (memory `feedback-memories-hold-why-not-steps`). Update the MEMORY.md lines to match.
- **Repo setting (SC4):** the dry run records today's values (`merge_commit_title=MERGE_MESSAGE`, `merge_commit_message=PR_TITLE`) for rollback. Then `gh api -X PATCH repos/OlisDevSpot/tri-pros-website -f merge_commit_title=PR_TITLE -f merge_commit_message=PR_BODY`, and read both fields back.
- **#297's body:** add `Refs #354`. Its first line becomes `Merge with: Merge commit`.
- **#291's body** (trade-scene release 3, SC2's new row): its first line becomes `Merge with: Merge commit`.
- **Reopen #304** (heating & cooling; owner 2026-11-30). It was closed by hand on 2026-11-26 under the old line 113, but its work is only on `feat/302-trade-scenes`. Under SC8 it closes when #302's checkpoint PR reaches `main`. A comment says why.
- **Before each GitHub write** (#297, #291, the WF3 comment, the new issue and its sub-issue link, the repo setting): re-read the live object and diff it against what the dry run read (memory `feedback-reread-live-before-shared-writes`).
- **Open the step 3 issue** as a sub-issue of #315 in the plan-body shape (`docs/agents/issue-tracker.md`: steps table, `**Confidence: N/10**`, `## Open questions` holding step 3's questions below), labelled `chore` and `area:infrastructure`, `needs-info` while it is rated below 8/10. Its body links the #315 tracker, not this file, which gets deleted. `blocked_by` #365, whose PR is #372 (step 2).
- **Retro findings:** R2, R4 and R5 are done (see the table at the end of this file). R1 goes into the step 3 issue body.
- **Commit this handoff file with the push.**

Apply as WF16 describes (now `shipping.md`'s Docs bullet): commit by explicit path, including the uncommitted `.claude/skills/orient/REFERENCE.md` (R4), `git push origin main`, then `git merge --no-edit origin/main` into every branch under `.worktrees/`. Skip `review` and any worktree mid-merge or mid-rebase; on a conflict, `git merge --abort` and report it; when git refuses because a worktree's uncommitted edits touch merged files (`trade-scenes`, `scene-layout-lab` today), skip and report it, and never stash. `.worktrees/data-views` holds 12 unpushed commits that merge `main` into the branch; merging `main` into it again is safe. `feat/302-trade-scenes` has no checkout and no open checkpoint PR: leave it (SC1).

Done when:
- `git show origin/main:docs/agents/shipping.md` exists and has one `##` per stage, named as in `CLAUDE.md`'s stage list.
- `grep -rniE "squash( and merge)?\**( only)?|stays open|close the plan issue by hand" CLAUDE.md docs/agents .github docs/plans/2026-11-29-dev-cycle-epic.md ~/.claude/projects/-home-olis-solutions-olis-v3-nextjs-tri-pros-website/memory/feedback-ship-flow-squash-merge.md` shows only struck-through (Deprecated) text and SC2's own squash rows.
- The repo setting reads back `merge_commit_title=PR_TITLE` and `merge_commit_message=PR_BODY`.
- #315's tracker Rulings table holds SC1–SC16, and WF3 on #311 reads Deprecated.
- The step 3 issue exists under #315, with R1 and the open questions in its body.

## Step 2: #372. Owner action.
#372 (review flows on the lane page, #365) is open and mergeable. `/ship-lane` writes flows into that section, so #372 merges before step 3's `/ship-lane` work starts. Check it merged and stop if it hasn't.

## Step 3: the chore lane. Needs a spec first.
**Why a spec:** it spans four systems: a GitHub Action, two skills, the board page with a database migration, and a parser test. It also has to fit three open sub-issues of #315 that touch the same ground. Built straight from this table, it would collide with them.

Path: the owner types `/to-spec` on the step 3 issue (shaping is this file, so `/grill-with-docs` is done). Then `/to-tickets` slices it, and `/stress-test-plan` checks the plan.

The spec must settle these (open, not ruled):
1. **Fit with #311, #321 and the board's proposed skills.**
   - #311 T16: which branch protection lets the SC6 sync push?
   - #321, the sync skill: is it the board's proposed `/lane-sync`, and is `/after-merge`'s board write part of it?
   - The board's Skills tab lists `/lane-sync` (build order 1), `/new-lane` (2), `/ship-lane` (3), `/after-merge` (4), `/review-queue`, `/collisions`, `/control-tower`, `/compound`. Their step lists live in the board database, collection `skills` (read with `ArtifactData`). Reconcile `/ship-lane`'s and `/after-merge`'s steps with SC11 and SC12. Decide whether either depends on `/lane-sync` landing first.
   - `/ship-lane` has a third step list, #311's plan item 5 (`docs/superpowers/plans/2026-11-01-worktree-pr-flow.md:443`: `_journal.json` regeneration, `wt:db` re-link, `merge-risk`). The spec merges the board's two lists and item 5 into one `SKILL.md` each, says which old steps survive, and marks item 5 moved.
   - The built-in `/ship` and `/steward` skip the `Merge with` line and the review flows: list them as replaced in `CLAUDE.md`'s one-skill-per-job line.
   - Fit beside #373 (run the parallel ship flow as loops), opened under #315 on 2026-11-29.
   - How this serves #315's R8.6 (a merge on the iPad is a complete step: board, local `main` and the other lanes catch up with no laptop step).
   - **Ship vehicle:** under the owner's 2026-11-29 widening, `/ship-lane`, `/after-merge` and the board's Flow tab are skill code and go straight to `main` (WF16). Only the SC6 Action (CI) is a lane. Split the work along that line.
2. **The SC6 Action:**
   - The trigger: `pull_request: closed` with `merged == true`, for every base.
   - The token: a push made with `GITHUB_TOKEN` starts no other workflow run (GitHub's documented rule), so PR Checks won't run on the sync commit; Vercel deploys from its own app's push webhook. Confirm both, and pick the token (`GITHUB_TOKEN`, an app token or a PAT).
   - What happens when the head branch was already deleted?
   - What a failed run leaves behind for `/after-merge`.
   - Skip plan branches whose worktree is gone (epic folders delete them at merge), or sync them anyway.
   - Docs pushes reach `main` with no PR, so the Action never runs for them. Does it also run on `push: main`, sharing one workflow file with #311 T16's `push: main` guard?
   - Weigh the Action against GitHub's update-branch API, which `/after-merge` could call.
3. **The SC14 Flow tab:**
   - How the page reads a repo file. The Map tab (#341) reads only issues (`list_issues`, `get_sub_issues`), so it is no precedent: reading `shipping.md` needs `get_file_contents`, a new connector grant. Record it as an amendment to #316's BU38.
   - Where the parser lives: `lane-core.js`, beside #316 task 9's planned `parseRequirements` and `parseRulings`.
   - #316 §8 keeps `flow_nodes`, `flow_changes` and `skills` "as they are"; the Flow tab's Edit and the Skills tab's Approve write them (`page.html:1036`, `:980`). Reconcile with #316.
   - The bullet-anchor scheme that ties ratings to `shipping.md` bullets.
   - Migrating existing `flow_nodes` ratings.
   - The parser test in `.claude/skills/ship-board/test/`.
4. **Moving the proposed-skills list into the repo** (retro finding 1, below), so the Skills tab renders a file the way the Flow tab will.
5. **PR Checks on plan PRs into epic branches.** Today `pr-checks.yml` runs only `branches: [main]`, and this is the follow-up chore the epic-folders trial owes. Fold it in or leave it separate.
6. **The SC9 scan as a guard.** `pr-checks.yml` already runs on every PR into `main`; a job there that fails on a closing keyword naming an open epic is a guard, where `/ship-lane` prose is a habit. Decide where it lives. Note `squash_merge_commit_message=COMMIT_MESSAGES`: a plan PR's commit messages reach `main` through the next checkpoint.
7. **The "plans merged since the last checkpoint" list (SC8)** is the same set as #316 task 9's planned "This release" predicate in `lane-core.js`. One function for both the board and `/ship-lane`.
8. **SC3 on the board:** which piece writes the `Merge with` line onto the lane's board page.

## Steps 4–5: after step 3 ships
`/ship-lane #354` takes #297 to the owner: lint, tsc, code review, review flows run on the preview, and the body per SC3, SC8, SC9 and SC10 (`Closes #308, closes #356, closes #357`, as #297's body already has it, and `Schema change: no`). The owner walks the flows and merges with **Create a merge commit**. Then `/after-merge` confirms the sync, finds the epic branch equal to `main`, and records on the board row that the next draft checkpoint PR (`Refs #354`) opens when the first plan PR merges into `feat/data-views` (SC1). That run is the skills' acceptance test. Record anything they missed as a finding on the step 3 issue.

## Retro findings from this session (2026-11-26)
This file is deleted once step 1 is pushed and the step 3 issue exists, so no finding may live only here. The owner ruled no GitHub issues for findings (2026-11-29). R2, R4 and R5 landed in the grilling session; only R1 remains, for step 1 to carry into the step 3 issue.

| # | Finding | Home |
|---|---|---|
| R1 | **Proposed skills are invisible to grep.** They live only in the board database. A duplicate skill (`epic-ship-checkpoint`) was proposed and its name accepted before the overlap with `/ship-lane` and `/after-merge` surfaced, and it took the owner's question to find it. | Step 3 issue body, as open question 4. The guard is the list moving into a repo file, plus a pointer in `CLAUDE.md`'s one-skill-per-job line. |
| R2 | **A live plan was called shipped without checking.** That was the worktree-pr-flow plan, see Corrections. The miss happened while proposing, before any inventory ran. **Done:** memory `feedback-inventory-before-proposing-deletes.md`. |
| R3 | **`CLAUDE.md` carries procedure.** It is 114 lines, and most of the GitHub workflow section is steps every session loads. Its header says "Address book + commands. Keep it short". | Step 1 (SC13) fixes it. Nothing to file. |
| R4 | **Stale status blocks.** The lean-cut plan still says "draft PR #292 open" after #292 merged. A cheap check: flag any status block that names a PR GitHub reports as merged. **Done:** `.claude/skills/orient/REFERENCE.md` check 2 gains "PRs the block names". Uncommitted in the main checkout; step 1's docs push carries it. |
| R5 | **A memory that steers hard and restates a rule** (`feedback-ship-flow-squash-merge`: "no alternatives") goes wrong the moment the rule changes. Step 1 (SC13) fixes `feedback-ship-flow-squash-merge`. **Done:** the general rule, memory `feedback-memories-hold-why-not-steps.md`. |
