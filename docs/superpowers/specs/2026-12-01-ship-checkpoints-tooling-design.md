# Ship checkpoints tooling

Spec for issue #374 (ship checkpoints tooling), a plan under the dev cycle epic (#315). The rulings it serves are SC1–SC16 in the epic's tracker, `docs/plans/2026-11-29-dev-cycle-epic.md`; the steps it automates are in `docs/agents/shipping.md`. Written 2026-12-01 from the issue's eight open questions, the board's proposed skills, #311's handed-over ship requirements, and the approved epic overview spec (`docs/superpowers/specs/2026-11-30-epic-overview-design.md`). Owner calls this sitting: the test seams below; the epic scan (SC9) belongs to the ship skill, not to CI.

## Problem Statement

Oliver ships an epic in releases: plans merge into the epic branch, and a checkpoint PR takes the epic branch into `main` with a merge commit, as many times as the epic needs. Each of those steps is written in `docs/agents/shipping.md`, but every one is done by hand, from memory, by whichever session is at the laptop:

- After any PR merges, someone must merge its base back into its head branch, or the next PR from that branch shows old work again. If nobody is at the laptop, it doesn't happen.
- Every PR body must open with the right `Merge with:` line, because GitHub's merge button defaults to whatever was used last and nothing else tells Oliver which method a PR needs. A wrong click (squash on a checkpoint) breaks the epic's next checkpoint.
- A checkpoint PR must list `Closes #<plan>` for exactly the plans merged since the last checkpoint, one keyword each. Getting that list right means reading the epic's sub-issues and PR history by hand.
- A checkpoint carries every epic commit message into `main`, and any one that says "fixes #<epic>" would close the epic on merge.
- When the first plan merges after a checkpoint, the next draft checkpoint PR must be opened, or the release has no PR to watch.
- The board's Flow tab draws a hand-kept copy of the flow (`flow_nodes`) that already disagrees with `shipping.md`, and its Stack card and Reference tab still teach squash-only and "delete branch after merge", both overruled.

The data views checkpoint (PR #297) is waiting on exactly these tools.

## Solution

Five pieces, built as one plan:

1. **The branch sync (CI).** When any PR merges and its head branch still exists, a GitHub workflow merges the PR's base into that head branch and pushes. A conflict leaves a failed run, and nothing else. After a merge-commit checkpoint the sync is a fast-forward.
2. **`/ship-lane`** (stage 6, Verify into PR). One skill that takes a lane from "build done" to "waiting on Oliver": catches up with the base, checks, reviews, runs the review flows on the preview, and writes the PR with the right `Merge with:` and `Schema change:` lines. On a checkpoint PR it also writes the `Closes` list of plans merged since the last checkpoint and runs the epic scan.
3. **`/after-merge`** (stages 10–11, Release and Catch up). One skill run after Oliver merges: confirms the CI sync ran (or redoes it), reopens an epic a checkpoint closed by accident, opens the next draft checkpoint PR when a plan is the first to merge since the last checkpoint, settles the issue's Project status, and marks the lane shipped or continuing on the board.
4. **The Flow tab reads `shipping.md`.** The board draws the flow from `shipping.md` on `main`, live. The enforced / practiced / aspired ratings stay in the board's database, each attached to the `shipping.md` bullet it rates. A test fails when `shipping.md` changes shape in a way the page can't read.
5. **Board cleanup.** The "Stack on the branch" card and the Reference tab stop teaching squash-only and "delete branch after merge".

The built-in `/ship` and `/steward` are not used in this flow: they don't write the `Merge with:` line. `CLAUDE.md`'s one-skill-per-job line lists them as replaced.

## User Stories

### Oliver, merging

1. As Oliver, I want every PR body to open with `Merge with: Squash` or `Merge with: Merge commit`, so that I never have to work out which button to press.
2. As Oliver, I want the lane's board page to show the same `Merge with:` line as the PR, so that I see it whether I review on the board or on GitHub.
3. As Oliver, I want a checkpoint PR to say `Merge with: Merge commit`, so that the epic branch's history stays joined to `main` and the next checkpoint merges cleanly.
4. As Oliver, I want a plan PR into its epic branch to say `Merge with: Squash`, so that each plan lands on the epic branch as one commit.
5. As Oliver, I want a plan PR that goes straight into `main` while its epic branch already carries its commits to say `Merge with: Merge commit`, so that the epic's next checkpoint doesn't conflict with it (the live case: PR #291, trade scene release 3).
6. As Oliver, I want every PR body to carry `Schema change: yes / no`, so that I know before merging whether I owe the prod schema step.
7. As Oliver, I want a "yes" to tell me what the prod schema step is today, so that I don't merge first and break prod.
8. As Oliver, I want the checkpoint PR to list `Closes #<plan>` for exactly the plans merged into the epic branch since the last checkpoint, so that merging it closes what reached prod and nothing else.
9. As Oliver, I want the checkpoint PR to carry `Refs #<epic>`, never a closing keyword for the epic, so that the epic stays open between releases.
10. As Oliver, I want `/ship-lane` to warn me on the PR and the board page when a commit message the checkpoint carries would close an open epic, so that I'm not surprised when it closes.
11. As Oliver, I want a lane to reach me only after its review flows ran on the preview with screenshots, so that my review sitting is spent judging, not finding broken pages.
12. As Oliver, I want the PR and the issue to link to the lane's board page instead of copying the review flows, so that there's one place to walk them.

### Oliver, after merging

13. As Oliver, I want the merged PR's head branch to catch up with its base without anyone at the laptop, so that the lane's next PR shows only new work.
14. As Oliver, I want a sync that conflicts to fail loudly in Actions and be picked up by `/after-merge`, so that a conflict is never silently skipped.
15. As Oliver, I want the next draft checkpoint PR to open on its own when the first plan merges into the epic branch after a checkpoint, so that every release has a PR I can watch.
16. As Oliver, I want no empty marker commits to hold a checkpoint PR open, so that the epic's history stays honest.
17. As Oliver, I want an epic a checkpoint closed by accident to be reopened with a comment naming the commit that closed it, so that the board and Project 3 never show a live epic as done.
18. As Oliver, I want the lane marked shipped or continuing on the board after a merge, so that the board matches what happened.
19. As Oliver, I want a lane that shipped with `Refs` to go back to `In Progress` in Project 3, so that the project shows it is still being worked.
20. As Oliver, I want `/after-merge` to tell me which issues the merge unblocked, so that I can open the next lane.
21. As Oliver, I want `/after-merge` to be safe to run twice, so that rerunning it after a hiccup does no harm (and a later loop, #373, can run it on the merge event).
22. As Oliver, I want the data views checkpoint (PR #297) to be the first live run of all of this, so that the tools are proven on real work before the next epic depends on them.

### Oliver, on the board

23. As Oliver, I want the Flow tab to draw `shipping.md` as it is on `main`, so that the board and the written rules can't drift.
24. As Oliver, I want each rule on the Flow tab to keep its enforced / practiced / aspired rating, so that I can see which rules are guarded, which are habits, and which are wishes.
25. As Oliver, I want a rating to stay attached to its rule when the wording around it changes, so that editing `shipping.md` doesn't wipe the ratings.
26. As Oliver, I want a rule whose rating was lost (its bullet removed or renamed) to show up as an orphan rating, so that nothing disappears silently.
27. As Oliver, I want the Flow tab to say "GitHub isn't connected" or "couldn't read shipping.md" when it can't read the file, so that an empty tab is never mistaken for an empty flow.
28. As Oliver, I want wording changes to a rule to go through a board decision that an agent then applies to `shipping.md`, so that the file stays the one source.
29. As Oliver, I want the "Stack on the branch" card to stop saying it needs "delete branch after merge" on, so that the board doesn't teach a ruling I overruled (SC5, SC15).
30. As Oliver, I want the Reference tab's squash-only line gone, so that the research notes match SC2.
31. As Oliver, I want the board's proposed `/ship-lane` and `/after-merge` skill cards to show as built once their skill files exist, so that the Skills tab tells the truth.

### Lane agents

32. As a lane agent, I want one `/ship-lane` that holds every ship step in order, so that I don't merge three step lists from memory (the board's two proposed skills and #311's handed-over list).
33. As a lane agent, I want `/ship-lane` to merge the base into my branch first, never rebase, so that the PR shows only my work and nothing is force-pushed.
34. As a lane agent, I want `/ship-lane` to run lint, the type check and the lane's tests before anything goes to Oliver, so that CI isn't the first check.
35. As a lane agent, I want `/ship-lane` to run Matt's code review on what changed since `/implement`'s review, so that late changes get reviewed too.
36. As a lane agent, I want `/ship-lane` to compute the merge method from the branch's place in the epic, so that I never pick it by hand.
37. As a lane agent, I want `/ship-lane` to compute the checkpoint's `Closes` list from GitHub, so that I don't read sub-issues and PR history by hand.
38. As a lane agent, I want `/ship-lane` to write the PR body in Matt's `pr` format through the REST API, so that the Projects-classic GraphQL error that breaks `gh pr edit` doesn't stop me.
39. As a lane agent, I want `/ship-lane` to set Project 3 Status to `In Review` and the board row's move to Oliver only at the end, so that nothing reaches Oliver half done.
40. As a lane agent, I want `/ship-lane` to say what to do when the lane changes the schema, so that I never run a prod schema step myself.
41. As a lane agent, I want `/after-merge` to find the CI sync's run for the merged PR and redo the merge in the lane's worktree when it failed, so that a conflict is resolved by someone who can see the code.
42. As a lane agent whose worktree is behind GitHub, I want to merge `origin/<branch>` before my next commit (SC7), so that the CI sync commit never makes my push fail.
43. As a lane agent in a plan worktree that was deleted after its merge, I want the CI sync on its old branch to be harmless, so that nobody has to clean up after it.

### Maintainers of the flow

44. As whoever edits `shipping.md` on `main`, I want the ship-board test to fail when my edit breaks the shape the Flow tab reads, so that I find out before the board does.
45. As whoever edits `shipping.md`, I want the shape rule to be short and stated in the test's failure message, so that I can fix my edit without reading the parser.
46. As whoever maintains the board, I want "which plans are in this release" to be one function used by both the board's epic overview and `/ship-lane`, so that the two never disagree (#316 task 9's `planStep`).
47. As whoever maintains the board, I want the merge-method rule (SC2) to be one function, so that `/ship-lane` and the lane page show the same line.
48. As whoever runs the sync skill later (#321), I want `/after-merge`'s board write to go through ship-board's existing validation, so that #321 can take it over without a second write path.

## Implementation Decisions

### Vehicles

- The two GitHub workflow changes are real-world infrastructure: they take a worktree lane on `chore/374-ship-checkpoints`, a PR into `main`, `Merge with: Squash`.
- Everything else (the two skills, the board's code, page and tests, `shipping.md`, `CLAUDE.md`, the tracker) is skill code or docs and goes straight to `main` (WF16, widened 2026-11-29 and 2026-11-30).
- The board republish waits for its code to be on `main` (Ruling BU38).

### The branch sync (CI)

- A new workflow, separate from PR Checks, triggered on `pull_request` `closed` for every base branch, running only when the PR merged.
- Steps: check out the head branch; if it no longer exists, end green with a notice. Merge `origin/<base>` into it with `--no-edit` (fast-forward allowed) and push.
  - If the merge conflicts, abort it and fail the run.
  - The run's summary names the PR, head and base, so `/after-merge` can find it.
- **Token: the workflow's own `GITHUB_TOKEN`** with `contents: write`.
  - A push made with it starts no other workflow run, so PR Checks does not run on the sync commit. The sync merges code that has already been checked, and the lane's next push triggers checks as usual.
  - Vercel deploys from its own GitHub App webhook, which fires on every push, so the branch's preview rebuilds.
  - Confirm both on the first live run.
- **Branch protection (#311 T16):** the planned ruleset covers only `main`. The sync pushes only to head branches and never to `main`, so it needs no bypass. If a later ruleset protects epic branches, it must let this workflow push.
- **Sync commit message:** git's default `Merge remote-tracking branch 'origin/<base>' into <head>`. It must never contain a closing keyword.
- **Concurrency:** one group per head branch, queued rather than cancelled, so two merges in a row sync in order.
- **Scope:**
  - Every merged PR, the same rule (SC6): no label, no allow-list, no PRs opened.
  - A plan branch whose worktree is gone is synced anyway, which is harmless.
  - No `push: main` trigger: a docs push already catches up the worktrees by hand (WF16), and an epic branch with no checkout catches up through its checkpoint PR.
- GitHub's update-branch API was considered and rejected: it works only on an open PR, and the merged PR is closed.

### Shared rules in the board's core module

The board's core module (`LaneCore`, loaded by the page and importable from Node) gains pure functions. The skills reach them through small read-only Node scripts in the ship-board skill. One module, one test seam.

- **Merge method (SC2):** given the PR's base, its head, whether the head is an epic branch (the head issue's type is `Epic`), and whether the epic branch already contains the head's tip, returns `Squash` or `Merge commit`.
  - Epic branch into `main`: Merge commit.
  - Into an epic branch: Squash.
  - A plain lane or hotfix into `main`: Squash.
  - A plan into `main` whose commits its epic branch already carries: Merge commit.
- **The release predicate:** the epic overview spec's `planStep` (its decision 8). The plans merged since the last checkpoint are those whose PR merged into the epic branch after the last merged checkpoint PR and whose issue is still open.
  - Whichever lands first, this plan or #316 task 9, builds it once, to the overview spec's definition.
- **The checkpoint `Closes` line:** from that list, `Closes #a, closes #b, …`, one keyword per issue, plus `Refs #<epic>`.
- **Closing references:** given text, returns every issue number GitHub would close.
  - Keywords: close, closes, closed, fix, fixes, fixed, resolve, resolves, resolved; any case, optional colon.
  - Forms: `#N` and `owner/repo#N` for this repo.
- **`shipping.md` parser:** given the file's text, returns its stage sections in order, each with its bullets. Each bullet has a stable anchor, its label and its text, and anything the page can't read comes back as a shape error.

### The `shipping.md` shape and bullet anchors

- **Sections:** each `##` heading is a section. The first twelve are the twelve stages in `CLAUDE.md`'s order; "Changes that take no lane" follows them and is drawn apart from the stage track.
- **Bold labels:** every bullet opens with a bold label (`- **Merge with:** …`). Bullets that don't have one yet get one in the same docs push that lands the parser.
- **Anchors:** a bullet's anchor is `<section slug>/<label slug>`. It survives rewording of the text, and changes only when the label is renamed.
- **The shape test** runs on the real `shipping.md` and fails when:
  - a stage section is missing or out of order;
  - a bullet has no label;
  - two labels in one section share a slug;
  - a rating in the fixtures points at an anchor that no longer exists.
- The failure message states the rule in one line.
- Nested sub-bullets belong to their parent bullet and get no anchor.

### The Flow tab

- **Reading `shipping.md`:**
  - The tab reads `shipping.md` from `main` through the board's GitHub connector (`get_file_contents`), the same grant the epic overview spec adds. Whichever republish lands first adds it, passing the whole capabilities object as the ship-board skill's Republish section says.
  - It uses a one-off call with a five-minute cache, never a watch, to stay out of the Map's watch budget.
  - When the file can't be read: the tab shows "GitHub isn't connected" (the existing copy) or "Couldn't read shipping.md" with the reason. It never shows an empty flow.
- **Drawing:**
  - The twelve stages become the track the tab draws today; each stage's bullets are its rules, and each rule shows its rating.
  - Ratings with no matching anchor are listed under "Orphan ratings" so nothing vanishes.
- **Ratings storage:**
  - Ratings stay in the board database, in the existing `flow_nodes` collection, one document per stage. The document id is the stage's existing node id (triage, shape, plan, open, build, verify, pr, review, merge, release, catchup, learn).
  - Ratings are keyed by bullet anchor: status (enforced / practiced / aspired), the "how" note, and the date.
  - Rule wording (`requirements[].text`, `summary`) leaves the database (SC14). This amends #316 §8's "flow_nodes kept as they are", and SC14 wins because it is the later ruling.
- **Editing:**
  - The tab's Edit changes a rating only, and still logs each change to `flow_changes`.
  - "Change the wording" files a board decision for the rule. An agent applying the answer edits `shipping.md` on `main`.
- **Migration** (a one-off, recorded in the tracker's log):
  1. Back up `flow_nodes` and `flow_changes` first, pinned under `~/claude-archive/` as #323 did.
  2. Each existing requirement is matched to the bullet it rates, and its rating moves to that anchor.
  3. A requirement no bullet covers becomes one board decision listing them all, each with two choices: fold it into `shipping.md` as a new bullet, or drop it.
  4. No rating is deleted until that decision is answered.

### Board cleanup (SC15)

- The "Stack on the branch" card:
  - The parent PR is merged with the method on its `Merge with:` line.
  - The child merges its new base in once.
  - The note "Needs 'delete branch after merge' on" goes; branch deletion stays manual (SC5).
- The Reference tab's research intro drops "squash-merge only" in favour of the SC2 methods; the stacking table rows that assume a squash-then-delete parent say "merged" instead.

### `/ship-lane`

One `SKILL.md` in the repo's skills folder. It merges three step lists: the board's proposed `ship-lane` card, #311's "Handed to the lane-linking plan" item 5, and SC3, SC8, SC9, SC10, SC12. In order:

1. Find the lane from the issue number in the branch name; read its issue, its parent epic, and its board row.
2. **Catch up:**
   - Merge `origin/<branch>`, then the base (`origin/main`, or the epic branch for a plan), never rebasing.
   - On a conflict, stop and resolve it in the worktree.
   - The migration-journal and `wt:db` re-link steps from #311 join here once #311's Tasks 9–10 land; until then, a schema change follows SC10's "yes" path.
3. **Checks:** lint, the type check, the lane's tests.
4. **Review:**
   - Matt's code review on what changed since `/implement`'s review: our standards, and the issue's spec.
   - The `merge-risk` overlap report.
5. **Review flows (SC12):**
   - Write them on the lane's board page.
   - Run each with Playwright on the lane's preview, through the signed-in playwright-session route.
   - Attach a screenshot to each. A failing flow is fixed before going on.
6. **The PR body,** in Matt's `pr` format:
   - It opens with the `Merge with:` line from the merge-method rule, then the `Schema change:` line.
   - It ends with the link to the lane's board page.
   - A plan PR carries `Refs #<plan>`. A plain lane carries `Closes #N` when the PR finishes the issue, `Refs #N` when the lane keeps going.
   - Written with the REST PR endpoint, not `gh pr edit`.
7. **Checkpoint PR only:**
   - The `Closes` line from the release list, plus `Refs #<epic>`.
   - The epic scan: every commit message the PR brings into `main`, plus the PR body, is checked against the closing-references rule.
   - When a hit names an open epic, the skill adds a "Merging this closes epic #N through commit <sha>; `/after-merge` reopens it" line under the `Merge with:` line and the same line on the lane's board page.
   - Commits are never rewritten (no force-push).
8. **Hand over:**
   - Set the board row's `Merge with:` line (SC3) and move to Oliver.
   - Mark the PR ready if it was a draft.
   - Set Project 3 Status to `In Review`.

### `/after-merge`

One `SKILL.md`, idempotent: each step checks the current state before acting, so a second run does nothing new. Input: the merged PR's number, or the lane's branch. In order:

1. Read the PR (base, head, merge method, merge time) and the lane's row.
2. Pull local main with `--ff-only` when the base is `main`. A refusal stops the run.
3. **Sync:**
   - Find the branch sync's run for this PR.
   - Green: confirm the head contains the base.
   - Red or missing: redo the merge in the lane's worktree when one exists, or in a temporary `_sync` worktree under the epic folder for a branch with no checkout. On a conflict, stop and report it to Oliver.
4. **Epic repair:** if the base is `main` and an open epic named by the epic scan is now closed, reopen it and comment which commit closed it.
5. **Next checkpoint:**
   - If the PR merged into an epic branch and no checkpoint PR from that epic branch is open, open the next draft checkpoint PR.
   - It is titled for the release, with the `Merge with: Merge commit` line, the `Closes` line from the release list, and `Refs #<epic>`.
   - It opens only now: right after a checkpoint the epic branch equals `main`, and GitHub refuses an empty PR (SC1).
6. **The issue:**
   - Confirm it closed when the PR said `Closes`.
   - After a `Refs` ship, set Project 3 Status back to `In Progress`.
   - Report issues the merge unblocked.
7. **The board row:** set stage `shipped` (the lane is finished) or keep it live with a "continuing" timeline entry. Write through ship-board's brief check, never around it.

What `/after-merge` doesn't do: smoke-check prod screens (a later addition), run `/collisions` (not built), or catch up other idle lanes (each lane does that before its next commit, SC7).

### Fit with the open sibling plans

- **#321, the sync skill:** `/after-merge` writes only the merged lane's row, through the same validation #321 will use. When #321 ships, its general sync replaces that one write and `/after-merge` calls it. Neither skill needs `/lane-sync` first.
- **#373, the flow as loops:** `/after-merge` is its candidate loop 2. Being idempotent and taking the PR number as its only input is what lets a merge event run it later. Nothing here starts a loop.
- **#311 T16, branch protection:** no change, as above. #311 item 5's ship-skill requirements are absorbed into `/ship-lane`, and #311's handover list points there.

### Docs and records, on `main`

- **SC9 overridden in place** in the dev cycle tracker (owner 2026-12-01): "the checkpoint is handled by the skill that ships it". `/ship-lane` scans before handover and warns; `/after-merge` repairs. No pre-merge CI check.
- **`shipping.md`:**
  - The Closing-keyword scan bullet names `/ship-lane`.
  - Catch up's "Until CI does this step" clause goes once the sync workflow is live.
  - Every bullet gets its bold label.
- **`CLAUDE.md`:** the one-skill-per-job line adds `/ship-lane` (ship) and `/after-merge` (after a merge) and lists the built-in `/ship` and `/steward` as replaced.
- **The board's `skills` documents** for `/ship-lane` and `/after-merge` move to built, with their steps replaced by a pointer to the skill files.

## Testing Decisions

- **What a good test is here:** it calls a pure function with real-shaped input and checks the output a person would see: the method line, the `Closes` line, the anchors, the shape error. It never checks how the function gets there, and never touches the live board, GitHub or a database.
- **Seam 1, the board's core module** (`node --test` on the ship-board tests, the existing pattern in `lane-core.test.mjs` and `shared-rules.test.mjs`):
  - **Merge method:** all four SC2 cases, plus a hotfix and an epic branch with no issue.
  - **Release predicate:** merged-into-epic before and after the last checkpoint, closed-not-on-prod, a plan with no PR. The overview spec's `planStep` cases are shared, not duplicated.
  - **`Closes` line:** one keyword per issue, the epic as `Refs`, an empty release.
  - **Closing references:** every keyword form and case, colon or none, `owner/repo#N`, numbers inside words that must not match, and the `Refs` form, which must not match.
  - **`shipping.md` parser:** run on the real file (the shape test) and on broken fixtures (a missing stage, an unlabelled bullet, a duplicate label, an orphan rating).
- **Seam 2, the board page** (the existing harness on the mock store and fake connector, the pattern in `map.checks.mjs`):
  - The Flow tab with a `shipping.md` fixture, GitHub denied, a read failure, and orphan ratings.
  - The Stack card's new text; the lane page's `Merge with:` line.
  - At 1280, 820 and 390, light and dark, with no overflow and no console errors.
- **Seam 3, the live run** (SC16 steps 4–5), which proves the workflow and both skills:
  - `/ship-lane` takes the data views PR #297 to Oliver.
  - Oliver merges it with a merge commit.
  - The branch sync fast-forwards `feat/data-views`; check that PR Checks didn't run on the sync push and that Vercel rebuilt the branch preview.
  - `/after-merge` runs and finds nothing to redo.
  - A second `/after-merge` changes nothing.
  - The first plan merge into an epic branch after that proves the draft checkpoint step.
- The workflow and the skill prose get no unit tests. Their logic is the shared functions above plus `git` and `gh` calls, and the live run is their test.

## Out of Scope

- PR Checks on PRs into epic branches (`pr-checks.yml` runs only on PRs into `main`). It stays the separate chore the epic-folders trial owes.
- A CI check for the epic scan, per the owner's 2026-12-01 call.
- Moving the board's proposed-skills list into a repo file (retro finding R1). This plan makes `/ship-lane` and `/after-merge` real files, so they're greppable; moving the rest is its own chore issue.
- The general board sync (#321), loops (#373), the review-load cap, and running `/after-merge` on the merge event.
- Branch protection itself (#311 T16).
- `/after-merge` smoke-checking prod, running `/collisions`, or catching up other idle lanes.
- Migration-journal regeneration and `wt:db` re-linking in `/ship-lane`, until #311 Tasks 9–10 build them.
- The epic folders trial's own ship-board change (opening lanes under `e<N>-<slug>/`).

## Further Notes

- Order inside the plan:
  1. The core functions and their tests.
  2. The `shipping.md` labels docs push with the shape test.
  3. The two skills.
  4. The board page, migration and republish.
  5. The workflow lane's PR, merged by Oliver.
  6. The live run on #297.
  - The workflow must be live before the live run.
- The issue's 4/10 confidence came from four systems and three sibling plans sharing the ground. The siblings' boundaries are now drawn above, and the only new permission is `get_file_contents`, which the approved overview spec already adds.
- The fit with #321 and #373 is "leave room, build nothing for them". If the owner wants `/after-merge` to be #321's first slice instead, the `/after-merge` section moves to #321 and this plan keeps the rest.
- `ready-for-agent` waits on an owner-set priority (`shipping.md`, Slice). The Priority and Confidence issue fields don't exist yet; this issue carries its confidence in its body until they do.
