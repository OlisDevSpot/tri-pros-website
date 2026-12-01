# Shipping

How every issue moves from an idea to prod: the 12 stages, one section each, one bullet per rule. `CLAUDE.md` lists the stages; this file holds their steps, and what each stage writes to issues and PRs is in `docs/agents/issue-tracker.md`. The ship board's Flow tab draws this file (ruling SC14, epic #315).

This file wins over any older plan, spec or memory that says otherwise ("work on main", "the workbench", "stage on local main", `/pre-ship`, `pnpm hotfix`, "squash and merge only"). Rulings behind it: the Rulings table in `docs/plans/2026-11-29-dev-cycle-epic.md` (SC1–SC16, WF rulings).

## Capture and triage

- An issue form (Bug, Feature, Epic) or `gh issue create`, then `/triage` (Oliver) sets readiness.
- An epic's body is a contract: lead paragraph, Done when, Out of scope, Links, nothing else (`docs/agents/issue-tracker.md`, Epic body).
- A small, clear issue skips to Open the lane.

## Shape

- `/grill-with-docs` then `/to-spec` (Oliver): the spec is a file under `docs/superpowers/specs/` and the issue body links to it (ADR-0007).
- An epic is shaped once as a whole; its tracker holds the requirements every plan serves (an epic's rulings are requirement rows; `GLOSSARY.md`, Requirement), and lives on `main` (Changes that take no lane, below).
- A foggy epic gets `/wayfinder` (Oliver) first. Screen changes: `/ui-warmup`, `/ui-exploration`.
- Glossary and ADR edits, and any ruling written into a doc, are committed and pushed to `main` the moment the owner agrees each one, not at the end of the session: parallel sessions read `main`, never each other's working copies (Changes that take no lane, below).

## Slice

- `/to-tickets` (Oliver). On an epic: its plans as sub-issues, every order between them a native blocked-by link, each rated on whether a fresh session can build it from what it has: 8/10 or higher is `ready-for-agent` once the owner sets its priority; below is `needs-info` and goes back through Shape, against the epic, before its lane opens.
- On a plan: its tasks go in its tracker file, never sub-issues. `/stress-test-plan` checks them.

## Open the lane

- One issue from the ready queue (`docs/agents/issue-tracker.md`: `ready-for-agent`, unblocked, unassigned, never an epic; by priority, then oldest): assign it, Project 3 Status `In Progress`, and a board row keyed by the issue number.
- **Start:** a new worktree per lane, in Orca (`orca.yaml` installs deps and claims a free `PORT`) or `claude --worktree`. `.worktreeinclude` copies `.env`, `.env.local`, `.claude/settings.local.json`.
- **Base:** branch from `origin/main`. A branch off local main carries every unshipped commit on it and can't ship until they do.
- **Branch:** `{feat|fix|refactor|chore}/<issue-number>-<slug>`; the number is how a session finds its issue and board row. Changes that take no lane take no branch.
- **Epic plans:** an epic is a lane with its own branch; its sub-issues are its plans; a plan's tasks are in its tracker file (ADR-0007). Each plan gets its own worktree and branch off the epic branch (or the plan it stacks on) and opens its PR against the epic branch.
- **Epic folders (trial, piloted on #302's next plans, owner 2026-11-25):** a new epic's lanes live under `.worktrees/e<N>-<slug>/`, a plain folder, not a worktree. Each plan is a worktree inside it, `<N>-<slug>` on `{type}/<N>-<slug>`; the worktree is deleted once its PR merges into the epic branch (follow-up work is a new plan). The epic branch has no checkout; a conflict "Update branch" can't take is resolved in a temporary `e<N>-<slug>/_sync` worktree, deleted after. Until the follow-up chore lands, the ship board still opens lanes flat. Issues outside an epic stay flat at `.worktrees/<N>-<slug>`; existing worktrees don't move. Judged at the `/retro` after #302's first checkpoint PR; if it wins, it replaces one worktree per epic.
- **Neon copies:** only a plan that changes the schema gets a copy, `wt/<N>-<slug>` forked from `development`, deleted with its worktree; an epic gets none; two plans never share a copy (`drizzle-kit push` drops the other's columns).
- **Hotfix:** a small lane. Open its issue, then start it like any lane on `fix/<N>-<slug>` from `origin/main` and change only the fix. A schema change is never a hotfix: it is a lane with its own Neon copy.

## Build

- `/implement #N` (Oliver): `tdd` test-first, Matt's `code-review` at the end. Bugs: `diagnosing-bugs`.
- **Draft PR early:** open a draft PR at the first working screen; every push rebuilds its Vercel preview. Oliver's notes arrive as preview comments.
- **Pull before you commit:** before each commit, `git fetch` and merge `origin/<branch>` into the worktree; CI or the "Update branch" button may have added a commit on GitHub. Never rebase, never force-push.

## Verify

- `pnpm lint && pnpm tsc`, the lane's tests, then Playwright against the lane's preview: first navigation to `/api/dev/playwright-session?secret=<DEV_LOGIN_SECRET>&x-vercel-protection-bypass=<VERCEL_AUTOMATION_BYPASS_SECRET>&x-vercel-set-bypass-cookie=true` (both secrets in `.env.local`). No dev server needed.
- Review flows live on the lane's board page (#365): written and run with Playwright on the preview, each with a screenshot. The PR and the issue link to the lane page and hold no copy.
- A lane reaches Oliver only after this passes.
- Until PR Checks runs on PRs into epic branches (`pr-checks.yml` has `branches: [main]`), a plan's own `pnpm lint && pnpm tsc` is its only check.
- Hotfix: UI, copy or style needs only `pnpm lint && pnpm tsc` and the preview. Business or server logic also needs the lane's tests and the Playwright check.

## PR

- `pnpm lint && pnpm tsc` first; use the template (`.github/pull_request_template.md`). Status moves to `In Review` only when the PR is ready for Oliver.
- **Merge with:** every PR body opens with `Merge with: Squash` or `Merge with: Merge commit`, and the lane's board page shows the same line. GitHub's merge button defaults to the method used last, and no ruleset can tell an epic branch from a plain lane.
- **Which method:** a checkpoint PR (epic branch into `main`) = Merge commit. A plan PR (into its epic branch) = Squash. A plain lane or a hotfix into `main` = Squash. A plan PR straight into `main` whose commits its epic branch already carries = Merge commit, so the epic's next checkpoint merges cleanly.
- **Closes and Refs:** a plan PR into its epic branch carries `Refs #<plan>`. The checkpoint PR carries `Closes #<plan>` for every plan it ships, one keyword per issue (`Closes #308, closes #356, closes #357`), plus `Refs #<epic>`. A plain lane's PR carries `Closes #N` when it finishes the issue, `Refs #N` when the lane keeps going. Closed means on prod: GitHub closes issues only on merges into `main`, so no issue is closed by hand.
- **Closing-keyword scan:** `/ship-lane` scans the commit messages a PR into `main` brings in, and its body, and warns on the PR and the lane's board page when a closing keyword names an open epic: a merge commit carries every epic commit message into `main`, and GitHub closes any issue those messages name. `/after-merge` reopens an epic the merge closed (SC9).
- **Schema change:** every PR body carries `Schema change: yes / no`. On yes, the prod schema step is Oliver's, before merging; agents never run it. Today that step is `db:push:prod`; once #311's Tasks 9–10 land it is the migration in the PR, applied on deploy.
- **Checkpoint PR:** an epic reaches prod through its checkpoint PR, the epic branch into `main`, as many times as needed, one per release. Its draft opens when the first plan PR merges into the epic branch after the last checkpoint: right after a checkpoint the epic branch equals `main`, and GitHub refuses a PR with no commits. Never an empty marker commit.

## Review

- Oliver, on the iPad preview, walking the review flows on the lane's board page. Notes go on the preview or the board; each decision is a row in the plan tracker's rulings table, or, when it binds two or more of an epic's plans, a requirement row in the epic's tracker (#375: an epic tracker not yet moved keeps its rulings table until it is).

## Merge

- Oliver merges, with the method on the PR's `Merge with:` line; that is the one step that deploys prod. Agents never merge a PR and never push code to `main`.
- Merge commits take the PR's title and body (repo setting `merge_commit_title: PR_TITLE`, `merge_commit_message: PR_BODY`).
- "Delete branch after merge" stays off. Deleting a merged branch, by hand or automatically, moves every open PR based on it onto the merged PR's base.

## Release

- The merge into `main` deploys prod. Local main catches up with `git pull --ff-only origin main`; a refusal means local main has commits of its own: stop and look, never let it merge.

## Catch up

- **Shipping doesn't end the lane:** a lane may ship when it is good enough and keep going (bug hunting, the next part); its branch and worktree stay.
- **Base into branch:** right after a PR merges, while its head branch still exists, merge its base into that branch (`git merge origin/main`, or the epic branch for a plan PR, or "Update branch" on its next PR), so the next PR shows only new work. After a merge-commit checkpoint this is a fast-forward. Until CI does this step (the ship checkpoints chore lane under #315), the lane's agent does it by hand.
- A plain lane that ships and continues: its agent opens a new PR.
- After a checkpoint: the next draft checkpoint PR opens with the first plan PR that merges into the epic branch (PR, above).
- **End:** the session ends when its PR merges. New work, including more work in the same worktree, starts a new session, not a compacted old one.
- A branch and its worktree are deleted by hand, only when the lane or epic is finished.

## Learn

- `/retro` (Oliver); each finding becomes a guard or a `chore` issue. `session-capture` at session end; `/handoff` (Oliver) at any stage.

## Changes that take no lane

- **What goes on main (WF16, owner 2026-11-24, widened 2026-11-29 and 2026-11-30):** docs and anything not critical to the codebase or to real-world infrastructure: anything under `docs/`, `CLAUDE.md`, `GLOSSARY.md`, skills under `.claude/skills/` (prose, scripts, page sources, tests), issue forms under `.github/ISSUE_TEMPLATE/`, and `.github/pull_request_template.md`. No branch, worktree or PR.
- **An epic's tracker lives on `main` (owner 2026-12-01)**, for as long as the epic runs: one copy, never edited on the epic branch or a plan's branch, and the epic issue links `main`'s copy. Each edit is a docs push, and its catch-up merges it into the worktrees of the epic's plans. A plan's own tracker still travels on its lane branch (`docs/agents/issue-tracker.md`, Links).
- **What takes a lane:** app code, config, real-world infrastructure such as GitHub Actions, and a dangerous script (one that writes to a database or changes the schema), however small. A lane is a worktree; never a branch in the main checkout.
- **`package.json` alone is not a reason for a lane (owner 2026-12-01):** a straightforward edit, such as removing or renaming a script entry, goes on main. It takes a lane when it comes with something that does: app code, a dependency change, or a dangerous script.
- **Scripts and hooks (owner 2026-11-30):** `.claude/hooks/` go on main. A script under `scripts/` that only reads, or does nothing dangerous, goes on main too; only a dangerous one takes a lane.
- **How:** commit on `main` by explicit path, `git push origin main`, then `bash scripts/catch-up-worktrees.sh`: it merges `origin/main` into every branch checked out under `.worktrees/` (epic-folder plans included), skips `review` (detached) and any worktree mid-merge or mid-rebase, aborts a conflict, skips a worktree whose uncommitted edits are in the way (never stash), and lists each one it could not merge; tell Oliver about those. An epic branch with no checkout catches up through "Update branch" on its open checkpoint PR, or when its next PR opens.
- When the main checkout is on another branch or holds someone's edits, build the commit from `origin/main` with a temporary index and `git commit-tree`, push it to `main`, then `git fetch origin main:main`.
- **Local main** mirrors prod and moves only by `git pull --ff-only origin main` or a docs push. Code is never committed in the main checkout.
