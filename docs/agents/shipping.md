# Shipping

How every issue moves from an idea to prod: twelve steps, one section each, one bullet per rule. This file is the one home of the steps. What each step writes to issues and PRs is in `docs/agents/issue-tracker.md`; the words are in `GLOSSARY.md` (AI-native SDLC terms). A lane's stage is one of the SDLC board's eight words (`GLOSSARY.md`, Stage); the twelve sections here are steps, not stages.

This file wins over any older plan, spec or memory that says otherwise ("work on main", "the workbench", "stage on local main", `/pre-ship`, `pnpm hotfix`, "squash and merge only"). The requirements behind this file are in `docs/plans/2026-11-29-ai-native-sdlc-epic.md` (epic #315).

A step whose skill is not built is written here as done by hand, with the issue that builds the skill.

## Capture and triage

- **Capture:** An issue form (Bug, Feature, Epic) or `gh issue create`, then `/triage` (Oliver) sets readiness.
- **Epic body:** An epic's body is a contract: `docs/agents/issue-tracker.md` (Epic body).
- **Small issue:** A small, clear issue skips to Open the lane.
- **The hard gate closes that shortcut**, however sure the session is, when the change touches auth, middleware, env gates and server env, the database schema or migrations, payments, or outbound sends (SMS, email, push); adds a pattern the codebase has nowhere else; or has a cause not pinned to a file and line by reading code.

## Shape

- **Spec:** `/grill-with-docs` then `/to-spec` (Oliver): the spec is a file under `docs/superpowers/specs/` and the issue body links to it (ADR-0007).
- **Epic:** An epic is shaped once as a whole; its tracker holds the requirements every plan serves (`GLOSSARY.md`, Requirement).
- **Screen changes:** `/ui-warmup`, `/ui-exploration`.
- **Approach comparison:** a change to a shared prod-critical path made for one environment's problem (ngrok, a preview, one localhost port) comes with a comparison, each option with its cost and what it touches, and Oliver picks one before any code.
- **Agreed edits:** Glossary and ADR edits, and any ruling written into a doc, are committed and pushed to `main` the moment the owner agrees each one, not at the end of the session: parallel sessions read `main`, never each other's working copies (Changes that take no lane, below).

## Slice

- **Epic into plans:** `/to-tickets` (Oliver). On an epic: a handful of plans as sub-issues, never a long list; related or mutually blocking work folds into one plan, because each plan pays the whole cycle. Order, rating and readiness: `docs/agents/issue-tracker.md` (Blocking, Plan readiness).
- **On a plan:** its tasks go in its tracker file, never sub-issues. `/stress-test-plan` checks them.

## Open the lane

There is no skill for this step yet; every bullet is done by hand until `/add-lane` (#378).

- **A lane** is one worktree, one branch and one PR at a time, carrying one or more plans of the same epic, never two epics. An epic is not a lane: it is never worked, and has no Status and no assignee.
- **Claim:** One issue from the ready queue (`docs/agents/issue-tracker.md`, The ready queue): assign it, then Project 3 Status `In Progress`. The claim comes first whatever the type; an issue of type `Docs` then opens no lane and is worked on `main` (Changes that take no lane, below).
- **Review cap:** no agent opens a new lane on its own while 15 issues are `In Review`. A lane Oliver starts himself is never capped (owner 2026-12-03).
- **Start:** a new worktree per lane, in Orca (`orca.yaml` installs deps and claims a free `PORT`) or `claude --worktree`. `.worktreeinclude` copies `.env`, `.env.local` and `.claude/settings.local.json` today; the owner ruled the lane's `.env` a symlink (2026-12-01), which `/add-lane` (#378) will make.
- **Base:** branch from `origin/main`. A branch off local main carries every unshipped commit on it and can't ship until they do.
- **Branch:** `{feat|fix|refactor|chore}/<issue-number>-<slug>`; the number is how a session finds its issue. Lanes opened before 2026-12-01 keep their names. Changes that take no lane take no branch.
- **Where the worktree goes:** every worktree sits directly in `.worktrees/`: a lane as `.worktrees/<N>-<slug>`, an epic's home as `.worktrees/Epic-<name>`. No epic folders on disk: Orca can't create a worktree inside one (owner 2026-12-03). The epic → lane tree lives in Orca instead: a plan's lane is created as a child of its epic's home (`orca worktree create --parent-worktree path:<epic home>`; `orca worktree set --parent-worktree` re-parents one opened without it), and a lane outside any epic is top-level. Orca names a home `Epic: <epic title>` and a lane `<N> <a few words>` (owner 2026-12-06).
- **Epic plans:** an epic being worked has a home: one worktree, `.worktrees/Epic-<name>`, on its epic branch, where the epic's orchestrator runs and starts its plan lanes (amended-path's shape, owner 2026-12-06). An epic that already had an epic branch keeps it (`feat/302-trade-scenes`); a new one takes the branch Orca gives its home (`OlisDevSpot/Epic-<name>`). Each plan is an ordinary worktree on a branch off the epic branch (or the plan it stacks on), and opens its PR against the epic branch; a lane opened before 2026-12-06 keeps its PR's base. A conflict "Update branch" can't take is resolved in the epic's home.
- **Neon copies:** only a plan that changes the schema gets one, and only when Oliver chooses it: `wt/<N>-<slug>`, forked from `development` by hand (no command makes one), deleted with its worktree. An epic gets none; two plans never share a copy (`drizzle-kit push` drops the other's columns). The source becomes a masked copy of prod in #379.
- **Hotfix:** a small lane. Open its issue, then start it like any lane on `fix/<N>-<slug>` from `origin/main` and change only the fix. A schema change is never a hotfix: it is a lane with its own Neon copy.
- **The SessionStart hook** (`.claude/hooks/lane-context.sh`) tells a lane's session its issue, where its handoff is, and that its tracker is on `main`; on `main` it says what goes straight to `main`. It also has each lane's session write its row on the SDLC board, until the board draws lanes from GitHub and git (#316).

## Build

- **Skills:** `/implement #N` (Oliver), Matt's `code-review` at the end. Bugs: `diagnosing-bugs`. A review step by a second agent is allowed.
- **No test suite:** There is no test suite and no test-first step: the app has no tests. What proves a change is the Verify list.
- **"Go ahead" is not approval to build:** after a plan or spec edit, building starts only when Oliver says build, execute or run, or types `/implement`.
- **Scope is the spec:** anything the approved spec does not name, shared files above all (`package.json`, config), is asked about first. A one-off job is a one-time script, never a `package.json` entry.
- **An epic's orchestrator and its workers:** the epic's one main orchestrator starts its own worker agents through Orca, and they message each other: briefs, questions, answers, results (owner 2026-12-03). A question that is Oliver's goes up to him, and every decision is still written where decisions live (Review, below), never only in a message. Sessions that are not an orchestrator and its own worker don't message: they re-read live.
- **Subagents in a shared tree** never stash, checkout, restore or reset; they commit by explicit path and never amend. The session that sends them checks the staged index first (`git diff --cached`).
- **Draft PR early:** open a draft PR at the first working screen. Oliver's notes arrive as preview comments.
- **What Vercel builds:** every build is paid for, so `scripts/lib/vercel-ignore-build.mjs` decides each push (`vercel.json`, Ignored Build Step). A push builds only when it changes a file the site is built from: docs, `.claude/`, `.github/` and scripts (but `scripts/meta/`) build nothing, on `main` or a lane. A branch's first such push builds its preview; after that a branch with no PR builds nothing until its PR is open. A push whose last commit carries `[skip preview]` in its subject line builds no preview. Push finished rounds, not single commits.
- **Pull before you commit:** before each commit, `git fetch` and merge `origin/<branch>` into the worktree; CI or the "Update branch" button may have added a commit on GitHub. Never rebase, never force-push.

## Verify

The one Verify list. The commit gate and the PR template point here.

1. `pnpm tsc`
2. `pnpm lint`
3. `pnpm theme:check`
4. The lane's own check scripts: every `scripts/verify-*.ts` it added or whose subject it touched.
5. A visual smoke test: Playwright against the lane's preview. First navigation to `/api/dev/playwright-session?secret=<DEV_LOGIN_SECRET>&x-vercel-protection-bypass=<VERCEL_AUTOMATION_BYPASS_SECRET>&x-vercel-set-bypass-cookie=true` (both secrets in `.env.local`). No dev server needed.

- **The commit gate** (`.claude/hooks/pre-commit-gate.sh`) judges each commit by the paths it carries, in the checkout it commits to. A commit whose every path is a `.md` file or sits under `docs/` is docs-only: no tsc, no lint, no `node_modules` needed. Any other commit is code: it runs 1 to 3, and needs `node_modules` to do it. Either kind is blocked when one of its files names a skill, repo path, `pnpm` command or memory file that does not exist (`pnpm flow:check`; `--online` adds labels, fields, Status values and issue numbers, and is run by hand). The gate reads the files that are staged and the ones after `--`, so commit as `git commit -m "…" -- <paths>`; a command that stages first (`git add`, `commit -a`) is judged by every changed file in the checkout.
- **PR Checks:** PR Checks (`.github/workflows/pr-checks.yml`) runs `pnpm lint` and a build, on PRs into `main` only: a plan PR into an epic branch has only the gate. Bringing CI to this list is on #374.
- **Review flows:** Review flows live on the lane's board page (#365): written and run with Playwright on the preview, each with a screenshot. The PR and the issue link to the lane page and hold no copy.
- **Steps that write data:** A review-flow step that writes data is Oliver's: agents never write to the shared dev database to prove a flow.
- **Preview protection:** Vercel Authentication stays on for previews; each consumer that must get past it has its own bypass secret.
- **Before Oliver:** A lane reaches Oliver only after this passes.
- **Hotfix:** UI, copy or style needs 1 to 3 and the preview. Business or server logic needs the whole list.

## PR

`/ship-lane` (`.claude/skills/ship-lane/SKILL.md`) does all of this, in order.

- **Verify first:** The Verify list first; use the template (`.github/pull_request_template.md`). Status moves to `In Review` only when the PR is ready for Oliver.
- **Merge with:** every PR body opens with `Merge with: Squash` or `Merge with: Merge commit`, and the lane's board page shows the same line. GitHub's merge button defaults to the method used last, and no ruleset can tell an epic branch from a plain lane.
- **Which method:** a checkpoint PR (epic branch into `main`) = Merge commit. A plan PR (into its epic branch) = Squash. A plain lane or a hotfix into `main` = Squash. A plan PR straight into `main` whose commits its epic branch already carries = Merge commit, so the epic's next checkpoint merges cleanly.
- **Closes and Refs:** which keyword a PR carries is in `docs/agents/issue-tracker.md` (Branches and PRs). Closed means on prod: GitHub closes issues only on merges into `main`, so no issue is closed by hand.
- **Closing-keyword scan:** before a PR into `main` is marked ready, read the commit messages it brings in, and its body, for a closing keyword that names an open epic, and say so on the PR: a merge commit carries every epic commit message into `main`, and GitHub closes any issue those messages name. An epic a merge closed is reopened in Catch up.
- **Schema change:** every PR body carries `Schema change: yes / no`, from the issue's `Touches Schema` field, checked against the PR's schema and migration changes. On yes, the prod schema step is Oliver's, before merging; agents never run it. Today that step is `db:push:prod`; once #311's Tasks 9–10 land it is the migration in the PR, applied on deploy.
- **Checkpoint PR:** an epic reaches prod through its checkpoint PR, the epic branch into `main`, as many times as needed, one per release. Its draft opens when the first plan PR merges into the epic branch after the last checkpoint: right after a checkpoint the epic branch equals `main`, and GitHub refuses a PR with no commits. Never an empty marker commit.

## Review

- **Five reviewers before Oliver (owner 2026-12-18):** after the Verify list and the lane's own code review, five independent reviewers read the built output, one subject each: security, performance, UI/UX, business rules adherence (money rules included), and coding conventions (the `convention-auditor` agent). Each passes or fails with notes; a fail goes back to the lane's builder with the notes, the fix lands on the same branch, and that reviewer reads it again. The lane reaches Oliver only when all five pass. No skill runs this yet: the lane's orchestrator starts the reviewers and carries the notes (epic tracker, R3.5).
- **No PR ships without Oliver.** He judges taste and the business on the iPad preview, walking the review flows on the lane's board page. A pure UI change needs only that preview check. A PR that touches the schema or business logic stops for his deeper look at what changed there before it merges.
- **Review slot:** `pnpm review <branch|folder>` points the local review slot (`.worktrees/review`, port 3001) at a lane's latest commit, for what a preview cannot show; run it from the main checkout.
- **Notes** arrive as preview comments, or as a review flow's verdict and note on the lane's board page.
- **Decisions** are put to Oliver in the lane's session and recorded with the lane's issue: a row in the plan tracker's rulings table, or a requirement row in the epic's tracker when it binds two or more of the epic's plans (an epic tracker not yet in the standard shape keeps its rulings table, and moves when its epic is next worked).
- **A bug found in review** becomes an issue linked to its PR.
- **Approach rejected** (the approach, not the details): the PR goes back to draft with a comment saying why, and the rework lands on the same branch and PR as a revert plus the new approach. If the ruling is "don't fix", the PR is closed.

## Merge

- **Oliver merges:** Oliver merges, with the method on the PR's `Merge with:` line; that is the one step that deploys prod. Agents never merge a PR and never push code to `main`.
- **No branch protection:** Nothing on GitHub enforces those two rules: `main` has no branch protection, so that docs pushes work (owner 2026-12-01). What stops an agent is the deny list in `.claude/settings.json`: `gh pr merge`, its API and connector forms, and force-push. It holds for a full-access agent too (tested 2026-12-03).
- **Merge commit message:** Merge commits take the PR's title and body (repo setting `merge_commit_title: PR_TITLE`, `merge_commit_message: PR_BODY`).
- **"Delete branch after merge" stays off.** Deleting a merged branch, by hand or automatically, moves every open PR based on it onto the merged PR's base.

## Release

- **Prod deploy and local main:** The merge into `main` deploys prod. Local main catches up with `git pull --ff-only origin main`; a refusal means local main has commits of its own: stop and look, never let it merge.

## Catch up

`/finish-merge <PR>` (`.claude/skills/finish-merge/SKILL.md`) does this step: run by the lane's agent when its session is still open, otherwise by the next session on that lane as its first step.

- **Shipping doesn't end the lane:** a lane may ship when it is good enough and keep going (bug hunting, the next part); its branch and worktree stay.
- **Base into branch:** right after a PR merges, while its head branch still exists, merge its base into that branch (`git merge origin/main`, or the epic branch for a plan PR, or "Update branch" on its next PR), so the next PR shows only new work. After a merge-commit checkpoint this is a fast-forward.
- **Settle the issues:** `docs/agents/issue-tracker.md` (What each step writes, Catch up), including reopening an epic the merge closed.
- **A plain lane that ships and continues:** its agent opens a new PR.
- **After a checkpoint:** the next draft checkpoint PR opens with the first plan PR that merges into the epic branch (PR, above).
- **End:** the session ends when its PR merges. New work, including more work in the same worktree, starts a new session, not a compacted old one.
- **Deleting a branch and its worktree:** A branch and its worktree are deleted by hand, only when the lane or epic is finished. Never `git worktree remove --force`: a dirty-tree refusal means stop and ask, and a broad "clean up" never covers a lane's worktree. Deleting a worktree in Orca deletes its branch too, so never do it to a live lane.

## Learn

- **Retro:** `/retro` (Oliver); each finding becomes a guard or a `chore` issue.
- **Handoff:** `session-capture` at session end: it writes the lane's handoff on its issue (`docs/agents/issue-tracker.md`, Handoff).
- **Orient:** `/orient <tracker>` at any time checks a tracker against the tree and git and rewrites its status block. It is a utility, not a step.

## One skill per job

- **The skills:** Shaping = `/grill-with-docs`. A plan = its tracker file (an epic's plans are its sub-issues). Build = `/implement`. Debugging = `mattpocock-skills:diagnosing-bugs`. Review = `mattpocock-skills:code-review`, the one review skill. Shipping a lane = `/ship-lane`. After a merge = `/finish-merge`. `/stress-test-plan` sends its conventions lens to the `convention-auditor` agent.
- **Not used:** The built-in `/code-review` and `/implement-spec` are not used: one review skill, and epics ship plan by plan. The built-in `/ship` and `/steward` are not used: the built-in ship skills write no `Merge with:` line, and `/ship-lane` and `/finish-merge` replace them. The superpowers plugin is off (owner 2026-12-01).

## Scenarios

The owner's rulings on how each kind of work runs (locked 2026-11-24, moved here from the SDLC board 2026-12-01). They are defaults, shaped to fit each case: "we're favoring flexibility."

- **A UI bug** with no database involved: a small one starts its own lane; anything bigger waits for Oliver's yes. His touches are the report and the preview check.
- **A data bug** touches business logic or the schema: a lane with its own Neon copy, and every database change, planned or done, is shown to Oliver and recorded.
- **A new feature** always starts as an issue, and for now is always an epic sliced into plans. Oliver approves the slicing before any lane starts.
- **A tweak to an existing feature:** a new plan in the relevant open epic; with none open, an epic or a plan by its size.
- **A business ask from Sean:** nothing he asks for starts a lane without Oliver's yes.
- **Scope creep mid-build** has four outcomes: it reshapes the current plan, the epic's requirements, or the future plans, or it becomes a new plan under the epic. New work is a new issue.
- **Blocked** on a decision or another lane: the lane says what it waits on; a decision that is Oliver's is put to him.
- **A plan too big** for one lane or one review sitting splits into plans in the same epic. The agent proposes the split and Oliver approves it before work continues.
- **A schema change picked up partway through:** the PR's `Schema change:` line flips to yes and the schema rules above apply from then on.
- **Parked or dropped:** Oliver's decision. Nothing is undone: the PR, the worktree and any Neon copy stay. "It's very rare for us that a plan that was started will not get finished."

The scenarios' intake (an in-app report button, a triage Action, a WhatsApp alert) and their prod migration job are not built and have no issue yet. Today intake is the issue forms and `/triage`, and the prod schema step is the one under PR.

## Changes that take no lane

- **What goes on main (WF16, owner 2026-11-24, widened 2026-11-29 and 2026-11-30):** docs and anything not critical to the codebase or to real-world infrastructure: anything under `docs/`, `CLAUDE.md`, `GLOSSARY.md`, skills under `.claude/skills/` (prose, scripts, page sources, tests), issue forms under `.github/ISSUE_TEMPLATE/`, and `.github/pull_request_template.md`. No branch, worktree or PR.
- **Every tracker lives on `main` (owner 2026-12-01)**, an epic's and a plan's: one copy, never edited on a lane branch, and the issue links `main`'s copy. A lane's session edits and commits the tracker in the main checkout, by explicit path; the lane's own worktree receives it through catch-up.
- **The issue's type says which it is (owner 2026-12-01):** `Docs` is work that all goes on `main`, tooling code included; `Plan` and `Bug` take a lane; mixed work is a `Plan` (`docs/agents/issue-tracker.md`, Issue types). A `Docs` issue is still claimed and still moves through Status, by hand, and closes by a `Closes #<n>` in a commit once Oliver accepts it.
- **What takes a lane:** app code, config, real-world infrastructure such as GitHub Actions, and a dangerous script (one that writes to a database or changes the schema), however small. A lane is a worktree; never a branch in the main checkout.
- **`package.json` alone is not a reason for a lane (owner 2026-12-01):** a straightforward edit, such as removing or renaming a script entry, goes on main. It takes a lane when it comes with something that does: app code, a dependency change, or a dangerous script.
- **Scripts and hooks (owner 2026-11-30):** `.claude/hooks/` go on main. A script under `scripts/` that only reads, or does nothing dangerous, goes on main too; only a dangerous one takes a lane.
- **How:** commit on `main` by explicit path, `git push origin main`, then `bash scripts/catch-up-worktrees.sh`: it merges `origin/main` into every branch checked out under `.worktrees/`, skips `review` (detached), any worktree mid-merge or mid-rebase, and any that is parked with `git worktree lock --reason "<why>" <path>` (no session works in a locked worktree until Oliver hands it one; `git worktree unlock` ends it), aborts a conflict, skips a worktree whose uncommitted edits are in the way (never stash), and lists each one it could not merge; tell Oliver about those. An epic branch with no checkout catches up through "Update branch" on its open checkpoint PR, or when its next PR opens.
- **Keeping lanes current:** Keeping lanes current is this script's job, never Oliver's and never an ad-hoc sweep.
- **Known gap:** the script merges `origin/main` straight into a plan branch whose base is an epic branch, so that plan's PR shows `main`'s commits. The ruled order is `main` into the epic branch, then the epic branch into its plans (owner 2026-12-01); #378 changes the script.
- **The commit gate:** The commit gate checks a docs commit only for names that do not exist (Verify, above).
- **Main checkout busy:** When the main checkout is on another branch or holds someone's edits, build the commit from `origin/main` with a temporary index and `git commit-tree`, push it to `main`, then `git fetch origin main:main`.
- **Local main** mirrors prod and moves only by `git pull --ff-only origin main` or a docs push. Code is never committed in the main checkout. That is a habit, not a guard: the owner refused a hook that blocks commits on `main`.
