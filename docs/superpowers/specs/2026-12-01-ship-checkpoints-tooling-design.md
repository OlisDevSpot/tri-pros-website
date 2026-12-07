# Ship checkpoints tooling

Spec for issue #374 (ship checkpoints tooling), a plan under the AI-native SDLC epic (#315).

- **Rulings it serves:** SC1–SC16 in the epic's tracker, `docs/plans/2026-11-29-ai-native-sdlc-epic.md`.
- **Steps it automates:** `docs/agents/shipping.md`.
- **Written 2026-12-01** from the issue's eight open questions, the board's proposed skills, #311's handed-over ship requirements, and the approved epic overview spec (`docs/superpowers/specs/2026-11-30-epic-overview-design.md`).
- **Stress-tested the same day** (`/stress-test-plan`, four reviewers; findings folded in below).

**Owner rulings, 2026-12-01:**
- **Test seams:** the board's core functions, the board page, and the live run.
- **The epic scan (SC9):** belongs to the ship skill, not CI.
- **The merge method:** computed for each PR and printed in the PR body; no issue field, since PRs carry no issue fields.
- **The schema line:** the `Touches Schema` issue field is the source, and `/ship-lane` writes the PR line from it and checks it against the diff.
- **The data views epic:** moves onto the new system as a scheduled migration; no fallback logic in the tools.
- **An open draft checkpoint:** kept current on every plan merge.

## Problem Statement

Oliver ships an epic in releases. Plans merge into the epic branch, and a checkpoint PR takes the epic branch into `main` with a merge commit, as many times as the epic needs. Each step is written in `docs/agents/shipping.md`, but every one is done by hand, from memory, by whichever session is at the laptop:

- After any PR merges, someone must merge its base back into its head branch ("Base into branch"), or the next PR from that branch shows old work again. If nobody is at the laptop, it doesn't happen.
- Every PR body must open with the right `Merge with:` line. GitHub's merge button defaults to whatever was used last, and nothing else tells Oliver which method a PR needs. A wrong click (squash on a checkpoint) breaks the epic's next checkpoint.
- A checkpoint PR must list `Closes #<plan>` for exactly the plans it ships, one keyword each. Building that list means reading the epic's sub-issues and PR history by hand, and the list goes stale as more plans merge.
- A checkpoint carries every epic commit message into `main`, and any one that says "fixes #<epic>" would close the epic on merge.
- When the first plan merges after a checkpoint, the next draft checkpoint PR must be opened, or the release has no PR to watch.
- The board's Flow tab draws a hand-kept copy of the flow (`flow_nodes`) that already disagrees with `shipping.md`. Its Stack card and Reference tab still teach squash-only and "delete branch after merge", both overruled.

The data views checkpoint (PR #297) is waiting on these tools. Its epic was built the old way: plans committed straight onto `feat/data-views`, with no plan PRs and no issue number in the branch name.

## Solution

Six pieces, built as one plan:

1. **Base into branch (CI).** When a PR merges and its head branch still exists in this repo, a GitHub workflow merges the PR's base into that head branch and pushes.
   - It never touches `main` or a fork.
   - A conflict leaves a failed run, and nothing else.
   - After a merge-commit checkpoint, the merge is a fast-forward.
2. **`/ship-lane`** (stage 6 Verify into stage 7 PR). One skill that takes a lane from "build done" to "waiting on Oliver".
   - It catches up with the base, checks, reviews, runs the review flows on the preview, and writes the PR body.
   - The body carries a computed `Merge with:` line and a `Schema change:` line taken from the `Touches Schema` field.
   - On a checkpoint PR it also writes the `Closes` list and runs the epic scan.
3. **`/finish-merge`** (stages 10 Release and 11 Catch up). One skill, run after Oliver merges. It:
   - confirms the CI catch-up ran, or redoes it;
   - retargets stacked PRs;
   - reopens an epic a checkpoint closed by accident;
   - opens the next draft checkpoint PR, or keeps the open one current;
   - settles the issue's Project status;
   - marks the lane on the board.
4. **The Flow tab reads `shipping.md`.** The board draws the flow from `shipping.md` on `main`, live.
   - The enforced / practiced / aspired ratings stay in the board's database, each attached to the `shipping.md` bullet it rates.
   - A pre-commit test fails when `shipping.md` changes shape in a way the page can't read.
5. **Board cleanup.** The "Stack on the branch" card and the Reference tab stop teaching squash-only and "delete branch after merge".
6. **The data views migration.** Before `/ship-lane` takes PR #297 to Oliver, the data views epic is brought onto the new system, so the tools need no special case for it.

The built-in `/ship` and `/steward` aren't used in this flow, because they don't write the `Merge with:` line. `CLAUDE.md`'s one-skill-per-job line lists them as replaced.

## User Stories

### Oliver, merging

1. As Oliver, I want every PR body to open with `Merge with: Squash` or `Merge with: Merge commit`, so that I never have to work out which button to press.
2. As Oliver, I want the merge method computed from the PR itself (its base, whether its head is an epic, whether the epic branch already has its commits), so that nobody sets it by hand and it can't drift.
3. As Oliver, I want the lane's board page to show the same `Merge with:` line as the PR, so that I see it whether I review on the board or on GitHub.
4. As Oliver, I want a checkpoint PR to say `Merge with: Merge commit`, so that the epic branch's history stays joined to `main` and the next checkpoint merges cleanly.
5. As Oliver, I want a plan PR into its epic branch to say `Merge with: Squash`, so that each plan lands on the epic branch as one commit.
6. As Oliver, I want a plan PR that goes straight into `main`, while its epic branch already carries its commits, to say `Merge with: Merge commit`, so that the epic's next checkpoint doesn't conflict with it. The live case is PR #291 (trade scene release 3), whose only commit missing from the epic branch is a merge of `main`.
7. As Oliver, I want the PR's `Schema change:` line written from the issue's `Touches Schema` field, so that the field is the one source and I still see the answer on the PR when I click Merge.
8. As Oliver, I want a checkpoint's `Schema change:` to read yes when any plan in the release touches the schema, so that the epic's own field (always No) doesn't hide a schema step.
9. As Oliver, I want `/ship-lane` to stop when the PR's schema changes disagree with the `Touches Schema` field, so that a wrong field never reaches me.
10. As Oliver, I want a "yes" to tell me what the prod schema step is today, so that I don't merge first and break prod.
11. As Oliver, I want the checkpoint PR to list `Closes #<plan>` for exactly the plans it ships, so that merging it closes what reached prod and nothing else.
12. As Oliver, I want the checkpoint PR to carry `Refs #<epic>`, never a closing keyword for the epic, so that the epic stays open between releases.
13. As Oliver, I want `/ship-lane` to warn me on the PR and the board page when the checkpoint would close an open epic, whether through a commit message or a link in the PR's sidebar, so that I'm not surprised.
14. As Oliver, I want a plan that was closed by hand before reaching prod reported as "closed but not on prod", so that it can be reopened rather than silently dropped.
15. As Oliver, I want a lane to reach me only after its review flows ran on the preview with screenshots, so that my review sitting is spent judging.
16. As Oliver, I want the PR and the issue to link to the lane's board page instead of copying the review flows, so that there's one place to walk them.

### Oliver, after merging

17. As Oliver, I want the merged PR's head branch to catch up with its base without anyone at the laptop, so that the lane's next PR shows only new work.
18. As Oliver, I want the catch-up workflow never to push to `main` or to a fork's branch, so that it can never deploy prod.
19. As Oliver, I want a catch-up that conflicts to fail loudly and be picked up by `/finish-merge`, so that a conflict is never silently skipped.
20. As Oliver, I want the next draft checkpoint PR to open when the first plan merges into the epic branch after a checkpoint, so that every release has a PR I can watch.
21. As Oliver, I want an open draft checkpoint's `Closes` list and epic scan brought up to date every time a plan merges into the epic branch, so that the checkpoint is always ready to hand over.
22. As Oliver, I want no empty marker commits to hold a checkpoint PR open, so that the epic's history stays honest.
23. As Oliver, I want an epic that a checkpoint's commit closed by accident reopened with a comment naming the commit, so that the board and Project 3 never show a live epic as done.
24. As Oliver, I want an epic I closed on purpose left closed, so that rerunning `/finish-merge` never undoes my decision.
25. As Oliver, I want a PR stacked on the merged branch retargeted to that branch's base, so that I never merge a child into a dead branch.
26. As Oliver, I want the lane marked shipped or continuing on the board after a merge, so that the board matches what happened.
27. As Oliver, I want a lane that shipped with `Refs` to go back to `In Progress` in Project 3, so that the project shows it is still being worked.
28. As Oliver, I want `/finish-merge` to tell me which issues the merge unblocked, so that I can open the next lane.
29. As Oliver, I want `/finish-merge` to be safe to run twice, so that rerunning it does no harm and a later loop (#373) can run it on the merge event.

### Oliver, on the board

30. As Oliver, I want the Flow tab to draw `shipping.md` as it is on `main`, so that the board and the written rules can't drift.
31. As Oliver, I want each rule on the Flow tab to keep its enforced / practiced / aspired rating, so that I can see which rules are guarded, which are habits, and which are wishes.
32. As Oliver, I want a rating to stay attached to its rule when the wording around it changes, so that editing `shipping.md` doesn't wipe the ratings.
33. As Oliver, I want a rating whose rule was removed or renamed shown as an orphan rating, so that nothing disappears silently.
34. As Oliver, I want the Flow tab to say "GitHub isn't connected" or "Couldn't read shipping.md" when it can't read the file, so that an empty tab is never mistaken for an empty flow.
35. As Oliver, I want wording changes to a rule to go through a board decision that an agent applies to `shipping.md`, so that the file stays the one source.
36. As Oliver, I want the "Stack on the branch" card to stop saying it needs "delete branch after merge" on (SC5, SC15).
37. As Oliver, I want the Reference tab's squash-only line gone, so that the research notes match SC2.
38. As Oliver, I want the board's `/ship-lane` and `/finish-merge` skill cards to show as built once their skill files exist.

### The data views epic

39. As Oliver, I want the data views epic (issue #354) brought onto the new system before its checkpoint (PR #297) goes through `/ship-lane`, so that the first live run uses the tools as designed rather than a special case.
40. As Oliver, I want the plans already built on `feat/data-views` (today #308, #356, #357) recorded as the checkpoint's plans, so that merging #297 closes them.
41. As Oliver, I want the data views plans still to come to follow the new flow (plan PRs into the epic branch), so that the next checkpoint is built by the tools.

### Lane agents

42. As a lane agent, I want one `/ship-lane` that holds every ship step in order, so that I don't merge three step lists from memory.
43. As a lane agent, I want `/ship-lane` to find my lane from the branch name the way the lane hook does, or from an issue number I pass it, so that a branch without a number still ships.
44. As a lane agent, I want `/ship-lane` to merge `origin/<branch>` and then the base into my branch, never rebasing, so that the PR shows only my work and nothing is force-pushed.
45. As a lane agent, I want `/ship-lane` to run the commands of the Verify list (the type check, lint, the theme check, the lane's check scripts) before anything goes to Oliver.
46. As a lane agent, I want `/ship-lane` to run Matt's code review on what changed since `/implement`'s review, so that late changes get reviewed too.
47. As a lane agent, I want `/ship-lane` to write the PR body through the REST API, so that the Projects-classic GraphQL error that breaks `gh pr edit` doesn't stop me.
48. As a lane agent, I want `/ship-lane` to set Project 3 Status to `In Review` and the board row's move to Oliver only at the end, so that nothing reaches Oliver half done.
49. As a lane agent, I want `/finish-merge` to wait for a catch-up run that's still going, and to redo a failed one in the lane's worktree under `shipping.md`'s guards (skip a dirty or mid-merge tree, abort on conflict, never stash), so that a conflict is resolved by someone who can see the code.
50. As a lane agent whose worktree is behind GitHub, I want to merge `origin/<branch>` before my next commit (SC7), so that the catch-up commit never makes my push fail.

### Maintainers of the flow

51. As whoever commits `shipping.md` on `main`, I want the pre-commit hook to run the shape test and refuse an edit the Flow tab can't read, so that I find out before the board does.
52. As whoever edits `shipping.md`, I want the shape rule stated in one line in the failure message.
53. As whoever maintains the board, I want one function for "the plans a checkpoint ships", used by the epic overview's `planStep` and by both skills, so that the board and the PR never disagree.
54. As whoever maintains the board, I want the merge-method rule to be one function used by `/ship-lane`. The lane page shows the line `/ship-lane` stored, because the page can't read issue types or commit history.
55. As whoever runs the sync skill later (#321), I want `/finish-merge`'s board write to go through sdlc-board's validation, so that #321 can take it over without a second write path.

## Implementation Decisions

### Vehicles

- **The workflow** is real-world infrastructure: it takes a worktree lane on `chore/374-ship-checkpoints`, with a PR into `main` and `Merge with: Squash`.
- **Everything else goes straight to `main`** (WF16, widened 2026-11-29 and 2026-11-30): the two skills, the board's code, page and tests, the pre-commit hook change, `shipping.md`, `CLAUDE.md`, the PR template and the tracker. Commits are by explicit path; never stash, reset or force-push.
- **The board republish** waits for its code to be on `main` (Ruling BU38).
- **Board writes:** every one (the migration, both skills) is pinned to the version last read.

### Base into branch (CI)

- **Trigger:** a new workflow, separate from PR Checks, on `pull_request` `closed` for every base branch, with `run-name: base-into-branch #<PR>`, so `/finish-merge` can find its run.
- **Guards, as conditions in the workflow:**
  - the PR merged;
  - its head repo is this repo;
  - its head is not the default branch;
  - its head is not its base.
  - When a guard fails, the job is skipped. This is what makes "never pushes to `main`" true.
- **Steps:**
  1. Check out the head branch with full history.
  2. If the branch no longer exists, end green with a notice.
  3. Set the Actions bot as the git identity, fetch the base, and merge `origin/<base>` with `--no-edit` (fast-forward allowed).
  4. Push.
  - **Conflict:** abort the merge and fail the run.
  - **Push refused** (the lane pushed in the meantime): fetch and retry once, then fail.
- **Token:** the workflow's own `GITHUB_TOKEN`, with `contents: write` (the repo's default workflow permission is read-only).
  - A push made with it starts no other workflow run.
  - Vercel deploys from its own GitHub App webhook, so the branch's preview rebuilds.
  - Unverified: the token probably can't push a merge that brings in changed workflow files. That run fails, and `/finish-merge` redoes it.
- **Where the workflow runs from:** it runs from the file in the base branch. An epic branch that hasn't merged `main` since the workflow landed won't run it.
  - The plan's last step brings each live epic branch up to date once: Update branch on its open checkpoint PR, or a temporary worktree.
- **Branch protection (#311 T16):** the planned ruleset covers only `main`, and the guards keep this workflow off `main`. A later ruleset on epic branches must let this workflow push.
- **Commit message:** git's default `Merge remote-tracking branch 'origin/<base>' into <head>`, which never contains a closing keyword.
- **Concurrency:** one group per head branch, queued rather than cancelled.
- **Scope:** every merged PR passing the guards, under one rule (SC6). There is no `push: main` trigger.
- **Rejected:** GitHub's update-branch API, which works only on open PRs.

### Shared rules in the board's core module

`LaneCore`, loaded by the page and importable from Node, gains pure functions. The skills reach them through one read-only dispatcher script beside `check-brief.mjs` (`<function> <json in>` → json out), not one wrapper per function.

- **Merge method (SC2):**
  - Inputs: the PR's base and head; `headIsEpic`, a boolean the caller reads with the board's existing epic check (today the `epic` label; the Epic type once the connector can read it); and `epicCarriesHead`, a boolean.
  - `epicCarriesHead` is true when every non-merge commit on the head is already on the epic branch by patch identity (`git cherry` empty). It is not "the epic branch contains the head's tip", which is false for #291.
  - The method:
    - an epic into `main`, or a head the epic carries into `main`: Merge commit;
    - into an epic branch: Squash;
    - a plain lane or hotfix into `main`: Squash.
- **The checkpoint's plans:** the epic's sub-issues that are either:
  - plans whose PR merged into the epic branch after the last merged checkpoint PR, or
  - plans named in the open checkpoint PR's `Closes` line.
  - `/finish-merge` keeps that line current, so it is the running record. The data views migration seeds it.
  - The overview's `planStep` reuses this function for its "merged into the epic branch" case (decision 8), and keeps its own wider "This release" (open PRs, lanes in flight) for the board. Whichever lands first, this plan or #316 task 9, builds it.
- **The `Closes` line:**
  - From the checkpoint's plans: `Closes #a, closes #b, …`, one keyword per issue, plus `Refs #<epic>`.
  - Issues closed by hand are left out of the line and reported as "closed but not on prod".
- **The `Schema change:` line:**
  - Yes when the issue's `Touches Schema` is Yes. For a checkpoint, yes when any of its plans has Yes.
  - The skill checks this against the PR's changes to the schema and migration folders and stops on a mismatch. An empty field counts as a mismatch to resolve, not as No.
- **Closing references:**
  - **PR body and sidebar links:** GitHub's `closingIssuesReferences` on the PR. It also sees links added in the sidebar, which a text parser can't.
  - **Commit messages, read in full:** a text parser, because squash commits on the epic branch carry every lane commit's message (`squash_merge_commit_message: COMMIT_MESSAGES`).
    - Keywords: close, closes, closed, fix, fixes, fixed, resolve, resolves, resolved; any case, optional colon.
    - Forms: `#N` and `owner/repo#N` for this repo.
  - The epic-scan warning's own wording must never parse as a closing reference, because the checkpoint's body becomes the merge commit message (`merge_commit_message: PR_BODY`).
- **Markdown sections:** one `##` section splitter and one slug helper, the latter taken out of the existing doc-id code. Both are shared with the overview's tracker parser, not a second parser.
- **The `shipping.md` reader:** built on the splitter. It returns the stage sections in order, each with its bullets (anchor, label, text), plus shape errors.

### The `shipping.md` shape and bullet anchors

- **Steps:** the twelve steps and their node ids live once, in `LaneCore`: triage, shape, plan (the Slice section), open, build, verify, pr, review, merge, release, catchup, learn. "Changes that take no lane" follows them and is drawn apart from the track.
- **Bullets:** every bullet opens with a bold label (`- **Merge with:** …`). Today 27 of the 50 have none; they get labels in the docs push that lands the reader (LF file; check `git diff --shortstat` after a scripted edit).
- **Anchors:** a bullet's anchor is `<section slug>/<label slug>`. It survives rewording; it changes when its label or its section heading is renamed. Nested sub-bullets belong to their parent bullet.
- **The shape test** runs on the real `shipping.md` and fails when:
  - a stage section is missing or out of order;
  - a bullet has no label;
  - two labels in one section share a slug.
- **Where it runs:** the pre-commit hook runs it whenever `shipping.md` is staged (hooks go on `main`), and its failure message states the rule in one line.

### The Flow tab

- **Reading `shipping.md`:**
  - It reads the file from `main` through the board's GitHub connector (`get_file_contents`), the grant the epic overview spec adds. Whichever republish lands first adds it, passing the whole capabilities object.
  - One cached file reader (one-off call, five-minute cache, base64 then UTF-8 decode) is shared with the overview's tracker reads.
  - Read failures show "GitHub isn't connected" (existing copy) or "Couldn't read shipping.md" with the reason.
- **What it draws:** the twelve steps as the track, each step's bullets as its rules, each rule with its rating. Ratings with no matching anchor are listed as "Orphan ratings"; that check is the page's, tested in the harness.
- **Ratings:** stay in `flow_nodes`, one document per stage under its node id, keyed by bullet anchor (status, "how" note, date).
  - The heading and wording come from `shipping.md`, and wording leaves the database (SC14): name, summary, requirement text, outputs, prevents.
  - Structure fields the page draws stay until a follow-up: order, actor, gate, loops, skills.
  - This amends #316 §8's "reads used as they are" for `flow_nodes`; SC14 wins as the later ruling.
- **Editing:** Edit changes a rating only, logged to `flow_changes`. "Change the wording" files a board decision, and an agent applying the answer edits `shipping.md` on `main`.
- **Migration** (one-off, logged in the tracker):
  1. Back up `flow_nodes` and `flow_changes` under `~/claude-archive/`.
  2. Match each requirement to the bullet it rates.
  3. Put each unmatched requirement into one board decision, with the choice to fold it into `shipping.md` or drop it.
  4. Delete no rating until that decision is answered.

### Board fields

- **The merge method on the lane page:** a new brief field, `mergeWith` (Squash or Merge commit). `/ship-lane` writes it, `validateBrief` validates it, and a test covers it. It is built first, before either skill writes it.
- **`check-brief`** also accepts a lane row and runs `validateLane`, which gains a check on `stage` against the lane stages. `/finish-merge` writes through it.

### Board cleanup (SC15)

- **The "Stack on the branch" card:**
  - The parent PR merges with the method on its `Merge with:` line.
  - `/finish-merge` retargets the child to the parent's base.
  - The child merges its new base in once.
  - The "Needs 'delete branch after merge' on" note goes; branch deletion stays manual (SC5).
- **The Reference tab:** its research intro drops "squash-merge only" for the SC2 methods; stacking rows that assume squash-then-delete say "merged". The Reference baseline text in the harness is updated with it.

### `/ship-lane`

One `SKILL.md` in the repo's skills folder. It merges three step lists: the board's proposed `ship-lane` card, #311's "Handed to the lane-linking plan" item 5, and SC3, SC8, SC9, SC10, SC12.

1. **Find the lane:**
   - Take the issue from the branch name, as the lane hook does (cite it; don't restate it), or from an issue number passed as the argument.
   - Read the issue, its parent epic, its `Touches Schema` field, and its board row.
2. **Catch up:**
   - Merge `origin/<branch>`, then the base (`origin/main`, or the epic branch for a plan). Never rebase. On a conflict, stop and resolve it in the worktree.
   - #311's migration-journal and `wt:db` re-link steps join here once its Tasks 9–10 land.
3. **Checks:** the Verify list's commands in `docs/agents/shipping.md`: the type check, lint, the theme check, the lane's check scripts.
4. **Review:**
   - Matt's code review on what changed since `/implement`'s review, along two axes: our standards, and the issue's spec.
   - A merge-risk verdict on the PR, written by the skill itself (#311 item 5; the separate `merge-risk` skill was removed 2026-12-01).
5. **Review flows (SC12):**
   - Write them on the lane's board page.
   - Run each with Playwright on the lane's preview, through the signed-in playwright-session route, with a screenshot each.
   - Fix a failing flow before going on.
6. **The PR body,** in Matt's `pr` format, from the PR template, written with the REST PR endpoint:
   - It opens with the computed `Merge with:` line and the `Schema change:` line (stopping on a field or diff mismatch).
   - It ends with the lane page link.
   - `Refs #<plan>` for a plan PR; `Closes #N` or `Refs #N` for a plain lane.
7. **Checkpoint PR only:**
   - Add the `Closes` line from the checkpoint's plans, with `Refs #<epic>`.
   - Report plans closed by hand.
   - **The epic scan:** `closingIssuesReferences` on the PR, plus the text parser on every commit message the PR brings into `main`.
   - A hit naming an open epic adds a warning line under `Merge with:`, and the same line on the lane page, naming the epic and the commit or link. Commits are never rewritten.
8. **Hand over:**
   - Write `mergeWith` on the lane's brief; set the move to Oliver.
   - Mark the PR ready if it was a draft.
   - Set Project 3 Status to `In Review`, using the snippet in `issue-tracker.md`.

### `/finish-merge`

One `SKILL.md`, idempotent: each step checks the current state first. Input: the merged PR's number.

1. **Read** the PR (base, head, method, merge time, merged range) and the lane's row.
2. **Pull local main** with `--ff-only` when the base is `main`. A refusal stops the run.
3. **Catch up:**
   - Find the `base-into-branch #<PR>` run.
   - If it's queued or in progress, wait for it.
   - If it's green, confirm the head contains the base.
   - If it's red or missing (a guard skip excepted), redo the merge under the guards in `shipping.md` ("Changes that take no lane", How):
     - in the lane's worktree when it is clean and not mid-merge;
     - else in a temporary worktree (under `.worktrees/`), deleted after;
     - on a conflict, `git merge --abort` and report to Oliver.
4. **Stacked PRs:** retarget every open PR whose base is the merged head to the merged PR's base, and say so on each.
5. **Epic repair:** for each open epic the epic scan named, reopen it and comment the commit, but only when its `closed` timeline event points at a commit inside the merged range. An epic closed any other way stays closed.
6. **The checkpoint**, when the PR merged into an epic branch:
   - **No open checkpoint PR from that branch:** open a draft one with `Merge with: Merge commit`, the `Closes` line and `Refs #<epic>`. GitHub's "already exists" answer counts as done.
   - **One is open:** rewrite its `Closes` line, recompute its `Schema change:`, and rerun the epic scan.
   - A draft opens only now: right after a checkpoint the epic branch equals `main`, and GitHub refuses an empty PR (SC1).
7. **The issue:**
   - Confirm it closed when the PR said `Closes`.
   - After a `Refs` ship, set Project 3 Status back to `In Progress`.
   - Report the issues the merge unblocked. Reopening an epic needs no Status write: Project 3's built-in "reopened" workflow restores it.
8. **The board row:** `stage: "shipped"` (lane finished) or kept live with a "continuing" timeline entry, written through `check-brief`.

What `/finish-merge` doesn't do: smoke-check prod screens, run `/collisions` (not built), or catch up other idle lanes (each lane does that before its next commit, SC7).

### The data views migration (owner 2026-12-01)

A scheduled task, run before `/ship-lane` takes PR #297 to Oliver (SC16 step 4). It brings the data views epic (issue #354) onto the new system:

- **The epic:** #354 is type Epic and carries the `epic` label. Its board row carries `issue: 354`, so `/ship-lane #354` finds the lane even though `feat/data-views` has no number. The branch isn't renamed, because GitHub's handling of a renamed head branch on an open PR is unverified.
- **The checkpoint's plans:** PR #297's `Closes` line is checked against what is on the branch. Today it reads `Closes #308, closes #356, closes #357` with `Refs #354`; it becomes the seed record the shared function reads. Each sub-issue whose work is not on the branch is confirmed with Oliver, not guessed.
- **The rest of the epic:** sub-issues #358–#363 follow the new flow from here: plan worktrees and plan PRs into the epic branch, `Refs #<plan>`, Squash. Since PR #297 merged (2026-12-02), `feat/data-views` is retired and the epic branch is its Orca home's `OlisDevSpot/Epic-Data-views` (`docs/agents/shipping.md`, Epic plans).
- **The filter rules lane,** which waits on data views, is checked for the same shape when its turn comes.
- **The trade scenes epic (#302)** gets the same check before its next checkpoint (PR #291 is its plan-straight-to-`main` case). Its tracker reshape is already the overview spec's task.

### Fit with the open sibling plans

- **#321, the sync skill:** `/finish-merge` writes only the merged lane's row, through the same validation. When #321 ships, its general sync replaces that write. Neither skill needs `/sync-lane` first.
- **#373, the flow as loops:** `/finish-merge` is its candidate loop 2. Being idempotent and taking the PR number as its only input is what lets a merge event run it later. Nothing here starts a loop.
- **#311 T16, branch protection:** no change, as above. #311's item 5 is absorbed into `/ship-lane`; #311's handover list gets a pointer, written in #311's own copy under the board's apply-answers guard.

### Docs and records, on `main`

- **Rulings overridden in place in the AI-native SDLC tracker:**
  - **SC9** (done 2026-12-01).
  - **SC10** (done 2026-12-01): the PR line is written from `Touches Schema` and checked against the diff.
  - **SC16 (3)** (done 2026-12-01): the workflow ships in a lane; the rest goes on `main`; the data views migration comes before step 4.
- **`shipping.md`:**
  - Every bullet gets its bold label.
  - The Catch up clause "Until CI does this step" goes once the workflow is live.
  - The scan bullet already names `/ship-lane`.
- **The PR template** (done 2026-12-01): its comments say `/ship-lane` writes both lines, and that `Schema change:` comes from `Touches Schema`.
- **`CLAUDE.md`:** the one-skill-per-job line adds `/ship-lane` and `/finish-merge` and lists the built-in `/ship` and `/steward` as replaced.
- **The board's `skills` docs** for both skills move to built, with a pointer to their files.
- **`GLOSSARY.md`:** no new term. The spec uses "Base into branch" and "Checkpoint PR" as `shipping.md` and the glossary have them. "The checkpoint's plans" is a phrase, not a term; it differs from the Journey's "This release" on purpose (that one counts lanes in flight).

## Testing Decisions

- **What a good test is here:** it calls a pure function with real-shaped input and checks what a person would see: the method line, the `Closes` line, the anchors, the shape error. It never touches the live board, GitHub or a database.
- **Seam 1, the board's core module** (`node --test`; prior art: `lane-core.test.mjs`, `shared-rules.test.mjs`):
  - **Merge method:** all SC2 cases, plus a hotfix. `epicCarriesHead` is tested on PR #291's real commit shape (one merge commit ahead, no other missing patches).
  - **The checkpoint's plans:**
    - merged into the epic branch before and after the last checkpoint;
    - named only in an open checkpoint's `Closes` (the data views shape);
    - a plan with an open PR, which is not included;
    - closed by hand, which is reported.
  - **`Closes` and `Schema change:` lines:** one keyword per issue; the epic as `Refs`; any plan Yes makes the checkpoint yes; an empty field is a mismatch.
  - **Closing references:** every keyword form, case and colon; `owner/repo#N`; numbers inside words; `Refs`; the epic-scan warning line, which must not match.
  - **`shipping.md` reader and shape:** run on the real file, and on fixtures with a missing stage, an unlabelled bullet, and duplicate labels.
  - **Brief and lane checks:** `mergeWith` valid and invalid; lane `stage` valid and invalid.
- **Seam 2, the board page** (harness, mock store, fake connector gaining `get_file_contents`; prior art: `map.checks.mjs`):
  - The Flow tab with a `shipping.md` fixture and `flow_nodes` fixtures; GitHub denied; read failure; orphan ratings.
  - The Stack card text, the Reference baseline, and the lane page's `Merge with:` line.
  - At 1280, 820 and 390, light and dark, with no overflow and no console errors.
- **Seam 3, the live runs:**
  1. **After the data views migration:**
     - `/ship-lane #354` takes PR #297 to Oliver.
     - Oliver merges it with a merge commit.
     - The CI catch-up fast-forwards `feat/data-views`, and Vercel rebuilds its preview.
     - `/finish-merge` finds nothing to redo; a second run changes nothing.
  2. **The first data views plan PR into the epic branch (`OlisDevSpot/Epic-Data-views`)** proves what #297 can't:
     - the catch-up from the epic branch into the plan branch;
     - opening the next draft checkpoint;
     - and on the plan after it, keeping that draft current.
  3. **Not provable live without staging a fault:** the conflict path and epic repair. Both are covered by the unit cases and the skills' prose.

## Out of Scope

- PR Checks on PRs into epic branches. It remains a separate chore.
- A CI check for the epic scan (owner 2026-12-01).
- A "Merge with" issue field (owner 2026-12-01: PRs carry no issue fields; the method is computed per PR).
- Moving the board's proposed-skills list into a repo file (retro finding R1). It is its own chore issue.
- The general board sync (#321), loops (#373), the review-load cap, and running `/finish-merge` on the merge event.
- Branch protection itself (#311 T16).
- `/finish-merge` smoke-checking prod, running `/collisions`, or catching up other idle lanes.
- Migration-journal regeneration and `wt:db` re-linking in `/ship-lane`, until #311 Tasks 9–10.
- Renaming `feat/data-views`.

## Further Notes

**Order inside the plan:**
1. The core functions, the `mergeWith` field and the lane check, with tests.
2. The `shipping.md` labels push, with the shape test and the pre-commit hook.
3. The two skills.
4. The board page, the `flow_nodes` migration and the republish.
5. The workflow lane's PR, merged by Oliver; then each live epic branch caught up once.
6. The data views migration.
7. The live runs.

**Issue fields on #374:** Priority P1 (owner 2026-12-01), Touches Schema No, and Confidence. The Confidence value follows this stress test's verdict.
