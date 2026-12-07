---
name: ship-lane
description: Use when the owner says "/ship-lane", "ship this lane", "take this lane to Oliver", "get PR #N ready for review", "ship the checkpoint", or when a lane's build is done and its PR must reach the owner. Takes one lane from build done to waiting on Oliver.
---

# Ship lane

Takes one lane from "build done" to "waiting on Oliver": caught up, checked, reviewed, its review flows run on the preview, and its PR body opening with the right `Merge with:` and `Schema change:` lines. It never merges, never marks anything done, and stops at the first step that fails.

The steps are `docs/agents/shipping.md` (Verify, PR); what goes on issues and PRs is `docs/agents/issue-tracker.md`. This skill is the order to do them in. It restates no rule.

## Input

`/ship-lane` in the lane's worktree, or `/ship-lane #<issue>` for a lane whose branch carries no number.

## The rules are functions

Every ship rule is a function in the SDLC board's core, called through one script. Never work a rule out by hand, and never write its result from memory:

```bash
node .claude/skills/sdlc-board/scripts/rule.mjs <function> < input.json
```

JSON in on stdin, JSON out on stdout. A nonzero exit is one line saying what the input lacks: fix the input, never the answer. The exact input shapes are the tests in `.claude/skills/sdlc-board/test/ship-rules.test.mjs` and `checkpoint-rules.test.mjs`.

| Function | Input | Answer |
|---|---|---|
| `epicCarriesHead` | `{cherry}`: the text `git cherry origin/<epic branch> origin/<head> origin/<base>` printed | true or false |
| `mergeMethod` | `{base, head, headIsEpic, epicCarriesHead}` | `"Squash"` or `"Merge commit"` |
| `schemaChangeLine` | `{issues: [{number, touchesSchema}]}`: the PR's issue, or a checkpoint's plans | `{line, mismatch}` |
| `schemaDiffMismatch` | `{line, paths}`: every path the PR changes | the mismatch, or null |
| `checkpointPlans` | `{epic, epicBranch, subIssues: [{number, state}], prs: [{number, base, head, state, mergedAt, body}]}` | `{plans, closedByHand, namedNotPlans, lastCheckpoint, openCheckpoint}` |
| `closesLine` | `{epic, plans: [numbers]}` | `{closes, refs}` |
| `epicScan` | `{epics: [open Epic numbers], commits: [{sha, message}], linked: [numbers]}` | `{hits, warnings}` |

## Steps

1. **Find the lane.**
   - The issue comes from the branch name, read the way `.claude/hooks/lane-context.sh` reads it, or from the number passed in.
   - Read the issue, its parent epic if it has one, and its type (`gh issue view <n> --json number,title,state,issueType,parent,subIssues`).
   - Read its `Touches Schema` field with the query in `docs/agents/issue-tracker.md` (Issue fields).
   - Read its board row: `ArtifactData` query on `lanes` where `issue == <n>`. Keep the `version` you read.
   - Read its PR: `gh pr list --head <branch> --json number,baseRefName,headRefName,isDraft,body`. No PR yet: open a draft against the lane's base first.
   - A **checkpoint** is a PR whose head is an epic branch and whose base is `main`. The issue in hand is then the epic.
2. **Catch up.** `git fetch origin`, merge `origin/<branch>`, then the base (`origin/main`, or `origin/<epic branch>` for a plan). Never rebase, never force-push. A conflict: stop and resolve it in the worktree, then start this step again. An epic branch is caught up in its epic's home (`.worktrees/Epic-<name>`), or, for an epic with no home, in a temporary worktree under `.worktrees/`, removed after.
3. **Checks.** The Verify list in `docs/agents/shipping.md`, items 1 to 4. Any failure: fix it, commit, and go back to step 2.
4. **Review.**
   - `mattpocock-skills:code-review` on what changed since `/implement`'s review, on both axes (our standards, the issue's spec). Fix what it finds.
   - A merge-risk verdict, written by you: which other open lanes touch the same files (`gh pr list --json number,headRefName,files`), and what Oliver must not merge before this.
5. **Review flows.** Write them on the lane's board page as `sdlc-board` describes (`kind: "flow"`, through `.claude/skills/sdlc-board/scripts/check-brief.mjs`). Run each one with Playwright on the lane's preview, signed in through the route in the Verify list's item 5, and take a screenshot of each. A failing flow is fixed before going on. A step that writes data is Oliver's: mark it, never run it.
6. **The PR body,** in the format of `mattpocock-skills:pr`, from `.github/pull_request_template.md`.
   - Line 1: `Merge with: <mergeMethod's answer>`. `headIsEpic` is whether the head branch's issue is type `Epic`. `epicCarriesHead` is asked only for a plan whose PR goes straight into `main`; otherwise pass `false`.
   - Line 2: `schemaChangeLine`'s `line`. A `mismatch` stops the run: tell Oliver which issue's field is empty. Then `schemaDiffMismatch` with the output of `git diff --name-only origin/<base>...origin/<head>`; anything but null stops the run.
   - A plan PR into its epic branch carries `Refs #<plan>`. A plain lane carries `Closes #<n>`, or `Refs #<n>` when the lane keeps going.
   - The last line links the lane's board page: `<board url>#lane-<row id>`. The body holds no copy of the review flows.
   - Write it with `gh api -X PATCH repos/OlisDevSpot/tri-pros-website/pulls/<n> -F body=@<file>`. `gh pr edit` fails on this repo with a Projects (classic) GraphQL error.
7. **Checkpoint only.**
   - `checkpointPlans`, with the epic's sub-issues and every PR whose base or head is the epic branch (`gh pr list --state all --base <epic branch>`, and `--head <epic branch>`).
   - `closesLine` on its `plans`: the body carries `closes` and `refs`, each on its own line. `schemaChangeLine` takes the same plans.
   - Report `closedByHand` to Oliver as "closed but not on prod", and `namedNotPlans` as "named on the PR but not a plan of this epic". Neither is fixed here.
   - `epicScan`: `epics` from `gh issue list --state open --search "type:Epic"`, `commits` every commit in `origin/main..origin/<head>` with its whole message, `linked` the PR's `closingIssuesReferences`. Each line in `warnings` goes directly under `Merge with:` in the body and into the lane row's `brief.watch`. Commits are never rewritten.
8. **Hand over,** only when every step above passed.
   - The board row: `brief.mergeWith` is step 6's method, `move` is `you`, `stage` is `review`, `next` says what Oliver does. Validate the brief with `.claude/skills/sdlc-board/scripts/check-brief.mjs` first, and pin the write to the version read in step 1.
   - `gh pr ready <n>` if it is a draft.
   - Project 3 Status `In Review`, with the snippet in `docs/agents/issue-tracker.md` (Project 3 Status). An epic has no Status: a checkpoint sets nothing.
   - Tell Oliver: the PR, its `Merge with:` line, the lane page, each warning, and anything reported in step 7.

## Never

- Merge a PR, push code to `main`, start a dev server, run `pnpm build`, or write to a database.
- Run the prod schema step. On `Schema change: yes` it is Oliver's, before he merges.
- Close an issue by hand, or put a closing keyword on an epic.
- Hand over with a step skipped. A step that cannot run is reported, and the lane stays with the agent.
