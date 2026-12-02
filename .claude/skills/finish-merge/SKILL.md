---
name: finish-merge
description: Use when the owner says "/finish-merge", "finish the merge of PR #N", "PR #N is merged, tidy up", "catch the lane up after the merge", or right after Oliver merges any PR. Takes the merged PR's number and settles everything the merge left open.
---

# Finish merge

Runs after Oliver merges a PR. It catches the PR's head branch up with its base, moves stacked PRs, reopens an epic the merge closed by accident, keeps the epic's draft checkpoint PR current, settles the issue and marks the lane on the board.

The steps it carries out are `docs/agents/shipping.md` (Release, Catch up); what goes on issues and PRs is `docs/agents/issue-tracker.md`. The ship rules are the functions listed in the `ship-lane` skill, called the same way: `node .claude/skills/sdlc-board/scripts/rule.mjs <function> < input.json`. It restates no rule.

## Input

`/finish-merge <PR number>`. Nothing else: every other fact is read.

## Safe to run twice

Every step reads the current state first and writes only what that read shows is missing. A second run on the same PR reads, finds nothing to do, and says so. Say "nothing to do" per step in the report, so a rerun is visibly a no-op.

## Steps

1. **Read.** No write.
   - The PR: `gh pr view <n> --json number,state,baseRefName,headRefName,mergedAt,mergeCommit,body,closingIssuesReferences,headRepositoryOwner`. Not `MERGED`: stop, there is nothing to finish.
   - The merged range: every commit the merge put on the base, `git rev-list <mergeCommit>^1..<mergeCommit>` after `git fetch origin`.
   - The lane's board row: `ArtifactData` query on `lanes` where `pr == <n>`, else where `branch == <head>`. Keep its `version`.
   - Which kind of PR it was: a **checkpoint** (head is an epic branch, base `main`), a **plan PR** (base is an epic branch), or a **plain lane** (anything else into `main`).
2. **Local main,** when the base is `main`. Read: `git -C <main checkout> status -sb`. Write: `git -C <main checkout> pull --ff-only origin main`. A refusal means local main has commits of its own: stop and tell Oliver.
3. **Catch up the head branch.** Read first: does the head still exist (`git ls-remote --heads origin <head>`), and does it already contain the base (`git merge-base --is-ancestor origin/<base> origin/<head>`)? Gone, or already contains it: nothing to do.
   - Otherwise find the CI run: `gh run list --limit 100 --json displayTitle,status,conclusion,databaseId`, the one titled `base-into-branch #<n>`.
   - Queued or in progress: `gh run watch <id>`, then read the head again.
   - Green: confirm the head contains the base. Skipped by a guard (head is the default branch, a fork, or the base itself): nothing to do.
   - Red or missing (the workflow may not be live on that base yet): redo it by hand, under the guards in `docs/agents/shipping.md` (Changes that take no lane, How). In the lane's worktree when it is clean and not mid-merge, else in a temporary worktree under `.worktrees/`, removed after: `git merge origin/<head>`, `git merge --no-edit origin/<base>`, `git push origin <head>`. A conflict: `git merge --abort`, leave everything as it was, and report it to Oliver. Never stash, never rebase, never force-push.
4. **Stacked PRs.** Read: `gh pr list --state open --base <head> --json number,title`. For each, write: `gh api -X PATCH repos/OlisDevSpot/tri-pros-website/pulls/<child> -f base=<merged PR's base>`, and a comment on it saying it now targets that base and must merge it in once. None: nothing to do.
5. **Epic repair,** when the base is `main`.
   - Read: the epics closed since `mergedAt` (`gh issue list --state closed --search "type:Epic closed:>=<mergedAt>"`). None: nothing to do.
   - `epicScan` with those epics, the merged range's commits with their whole messages, and the PR's `closingIssuesReferences`.
   - For each hit, read the epic's `closed` event (`gh api repos/OlisDevSpot/tri-pros-website/issues/<epic>/timeline`): reopen it only when that event's `commit_id` is in the merged range. Write: `gh issue reopen <epic>` with a comment naming the commit. An epic closed any other way was closed on purpose and stays closed.
6. **The epic's checkpoint PR,** only when the PR merged into an epic branch.
   - Read: `gh pr list --state open --head <epic branch> --base main --json number,body`; the epic's sub-issues with their state and `Touches Schema` field; every PR whose base or head is the epic branch.
   - `checkpointPlans`, then `closesLine` and `schemaChangeLine` on its plans, then `epicScan` on `origin/main..origin/<epic branch>`.
   - **None open:** write a draft, `gh api -X POST repos/OlisDevSpot/tri-pros-website/pulls -f title=<the epic's title> -f head=<epic branch> -f base=main -F draft=true -F body=@<file>`. The body opens with `Merge with: Merge commit`, then any warning, then the `Schema change:` line, and ends with the `closes` and `refs` lines. A 422 "already exists" counts as done. A 422 "no commits between" means the epic branch equals `main`: nothing to open.
   - **One open:** compare its `Merge with:`, warning, `Schema change:`, `Closes` and `Refs` lines with the computed ones. Different: write only those lines, with the REST PR endpoint. The same: nothing to do.
   - Report `closedByHand` as "closed but not on prod", and a `schemaChangeLine` mismatch as the field Oliver must set.
7. **The issue.**
   - Read each issue the PR named with a closing keyword (`closingIssuesReferences`): it must be closed. One still open: report it, never close it by hand.
   - A PR that said `Refs`: read the issue's Project 3 Status; when it is not `In Progress`, set it with the snippet in `docs/agents/issue-tracker.md` (Project 3 Status). An epic has no Status: a checkpoint's `Refs #<epic>` sets nothing.
   - Read what each closed issue was blocking (GraphQL `blocking` on the issue, with each one's `blockedBy`), and report every open issue left with no open blocker. Nothing is written for them.
   - A reopened epic needs no Status write: Project 3 restores it.
8. **The board row.** Read the row again; if its `version` moved, use the new one.
   - **Finished** (a plain lane whose PR said `Closes`, or a plan PR merged into its epic branch): `stage: "shipped"`.
   - **Continuing** (a checkpoint whose epic is still open, or a PR that said `Refs`): the stage goes back to `build`, `move` to `agent`, and `brief.timeline` gains `{date, label: "PR #<n> merged; the lane continues"}` unless that entry is already there.
   - Either way `next` says what happens now, and `updated` is today. Apply the change to a copy of the whole row, check it with `node .claude/skills/sdlc-board/scripts/check-brief.mjs <file>`, then write the changed fields with `ArtifactData` update pinned to the version read. A row that already reads this way: nothing to do.

## Report

One line per step: what it read, what it wrote or "nothing to do". Then, for Oliver: a conflict left unmerged, an issue that did not close, plans closed by hand, the issues the merge unblocked, and the draft checkpoint PR's link.

## Never

- Merge a PR, push code to `main`, start a dev server, run `pnpm build`, or write to a database.
- Delete a branch or a worktree other than the temporary one this run made.
- Close an issue by hand, or reopen an epic whose `closed` event is not a commit in the merged range.
- Catch up other lanes, smoke-check prod, or rewrite a commit.
