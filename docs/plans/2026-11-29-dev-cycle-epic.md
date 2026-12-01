# Dev cycle — Parallel Ship — Epic Tracker

Tracker for epic #315 (ADR-0007). The issue body is the contract; everything that changes as the work goes on lives here.

> **Status**
> - Stage: building, plan by plan (sub-issues of #315)
> - Built on: `main` · Verified at: — · page: https://claude.ai/artifact/7D8kgccA7iy6f8ATWzLdqS (row `issue-315`)
> - Done: tracker created from #315's old body, body brought to the epic contract (2026-11-29; #336 bucket 0) · ship checkpoints docs push: SC1–SC16 here, the ship steps in `docs/agents/shipping.md` (2026-11-30) · existing issues brought to EP1–EP3 (2026-12-01): 12 epics are type `Epic`, 13 blocked-by links written from prose, `Priority` copied from the label on all 122 open issues that had one, `Confidence` on 17 plans, `Touches Schema` on #366
> - Next: the owner opens the Epic and Feature forms once to confirm their `type:` line sets the type · owner calls left from the 2026-12-01 pass: the type of #345, #240, #233 and #222 (still `epic`-labelled, no type), seven doubtful blocked-by links, a priority for 39 issues with none (10 of them `ready-for-agent`), `Touches Schema` on every plan but #366, then retiring the `P0`–`P3` labels · the `epic` label stays until the board can read the type (the connector's `list_issues` does not return it) · #372 (review flows on the lane page) merges, then the ship checkpoints chore lane (#374) to `/to-spec` · #373 (run the flow as loops) to `/triage`
> - Open: whether a plan that can ship alone goes straight to `main` instead of through an epic branch (EP5, for the `/retro` after #302's first checkpoint PR) · `Ruling <ID>:` comments on #315 (DC1) stay until #336 moves them
> - Blocked: —

## Context

- **The flow:** the 12 stages and their steps in `docs/agents/shipping.md` (listed in `CLAUDE.md`, GitHub workflow), and what each stage writes to GitHub in `docs/agents/issue-tracker.md`.
- **Where an epic's facts live** (ADR-0007, owner 2026-11-24): the epic and each plan are GitHub issues, an epic's plans are its sub-issues, blocking is GitHub's native "blocked by" links. Tasks, the status block, requirements and rulings live in committed tracker files like this one. This replaced the owner's 2026-11-23 shape (requirements in the body, rulings as comments, no trackers), reversed the next day.
- **Plans:** the sub-issues of #315 on GitHub are the list; this file does not copy it. The sync skill that keeps GitHub issues and the board in step (#321) comes before the board UI build (#316) (owner order, 2026-11-21).
- **Board:** v7 is live (#295); its next design is the board UI sub-issue (#316).

## Requirements

**R0 How it should feel** (agreed 2026-11-17, updated 2026-11-17): You start an idea and it runs on its own, never tangled with the others. When you sit down to review (2–3 times a week, mostly end of day) you see every lane waiting on you, look at each one working, and leave notes or merge. You never ask "where was this?": any session, yours or an agent's, knows its lane from its first message. Nothing you merge surprises prod.

### R1 Lanes stay out of each other's way

| ID | Requirement | Status | Lean cut | Source | Agreed on | Updated |
|---|---|---|---|---|---|---|
| 1.1 | Trial (owner 25 Nov, piloted on #302's next plans): an epic is a folder `.worktrees/e<N>-<slug>/`, not a worktree (for the trial this replaces R1.4's "its branch is the epic's main worktree"). Each plan is a worktree inside it, deleted once its PR merges into the epic branch. The epic branch has no checkout; one checkpoint PR per release, the next opening when the first plan PR merges into the epic branch (ruling SC1). ~~The epic branch has no checkout and keeps its draft checkpoint PR into main open.~~ Deprecated 2026-11-30 (SC1) Issues outside an epic stay flat at `.worktrees/<N>-<slug>`. Only a plan that changes the schema gets a Neon copy, forked from `development`; the epic gets none. Full rule: `docs/agents/shipping.md`, Open the lane. Settles B3 if it wins; judged at the `/retro` after #302's first checkpoint PR. | trial | PR Checks on PRs into epic branches and the ship board's nested lane path are a follow-up chore lane | you, 25 Nov (grilled) | 2026-11-17 | 2026-11-25 |
| 1.2 | A lane that changes the schema gets its own database copy, and no copy can reach real customers, live files or prod. | agreed | not in the cut: parent plan Tasks 2–11 (K1's audit checks Preview never points at prod) | plan | 2026-11-17 | 2026-11-21 |
| 1.3 | Collisions between lanes show before merge, including ones git can't see (merges clean, fails the type-check). | agreed | not in the cut | proposed, from the 13 Nov evidence | 2026-11-17 | 2026-11-21 |
| 1.4 | An epic is one parent lane. Its epic issue is the lane's home and its branch is the epic's main worktree. Each plan under that epic issue is a child lane whose branch and PR stack on the epic's branch, so several plans move in parallel on the same feature. The epic branch reaches main in checkpoint merges (merge commits) and keeps going after each one. Example: the dev cycle is one epic lane; the git-flow change, the self-updating board and working from anywhere are plans stacked on it. Settles the stacking half of 1.1. | agreed |  | you, 21 Nov | 2026-11-17 | 2026-11-21 |

### R2 Seeing a lane's progress

| ID | Requirement | Status | Lean cut | Source | Agreed on | Updated |
|---|---|---|---|---|---|---|
| 2.1 | A draft PR opens at the first working screen; every push rebuilds its preview. | agreed | K2 habit | ruled 14 Nov | 2026-11-17 | 2026-11-18 |
| 2.2 | One local dev server at a time by default, the rest on previews, without blocking several when you want them. Each lane's preview has a stable address where Google sign-in, QStash, Twilio, Resend and calendar links all work. How: brainstorm B2. | open | partly: K4 Google sign-in on previews, F1 review slot; the rest of B2 waits | your port point 15 Nov; ruled 18 Nov | 2026-11-17 | 2026-11-18 |
| 2.3 | Dev servers are started only by you; lanes run none unless you start one. | agreed | F1 review slot + F2 idle 5 min | brief + ruled 18 Nov | 2026-11-17 | 2026-11-18 |

### R3 Review

| ID | Requirement | Status | Lean cut | Source | Agreed on | Updated |
|---|---|---|---|---|---|---|
| 3.1 | Review sittings 2–3 times a week, mostly at the end of the day. | agreed | F1 review slot | ruled 14 Nov (note) | 2026-11-17 | 2026-11-18 |
| 3.2 | Your notes go on the preview as comments; the lane's agent picks them up. | agreed | K1 previews + K2 habit (no tooling) | ruled 14 Nov | 2026-11-17 | 2026-11-18 |
| 3.3 | No AI reviewer for now. An AI adversarial review with back-and-forth comes back as its own item after the plan. | agreed | obeyed (no AI reviewer) | ruled 14 Nov (note) | 2026-11-17 | 2026-11-18 |
| 3.4 | A lane reaches you only after its agent verified it: type-check, lint, tests, and a Playwright check on its preview. | agreed | K1 | brief | 2026-11-17 | 2026-11-18 |

### R4 One place for status

| ID | Requirement | Status | Lean cut | Source | Agreed on | Updated |
|---|---|---|---|---|---|---|
| 4.1 | Anything active is tracked on this board; GitHub issues are the backlog; rulings are rows in the rulings table of the tracker file the issue links (ADR-0007). ~~Anything active is tracked on this board; GitHub issues are the backlog; rulings are `Ruling <ID>:` comments on their issues.~~ Deprecated 2026-11-24 (ADR-0007) | agreed | K3 | ruled 14 Nov (note); ADR-0007, you 24 Nov | 2026-11-17 | 2026-11-24 |
| 4.2 | The board opens on a map of lanes in flight (stage, whose move, what each waits on and why), then "waiting on you"; one tap opens a lane's full overview. | agreed | deferred (F6) | brief | 2026-11-17 | 2026-11-18 |
| 4.3 | Every session links itself to its lane and keeps the row current; nobody updates the board by hand. | agreed | K3 (stage/next/move only; no session stamp) | brief | 2026-11-17 | 2026-11-18 |
| 4.4 | Live PR, check and preview state on the board through your connectors (after GitHub is connected). | agreed | deferred (F6, GitHub connector) | brief | 2026-11-17 | 2026-11-18 |

### R5 Shipping

| ID | Requirement | Status | Lean cut | Source | Agreed on | Updated |
|---|---|---|---|---|---|---|
| 5.1 | Main mirrors prod and is protected. A checkpoint PR (epic branch into `main`) merges with a merge commit; a plan PR (into its epic branch), a plain lane and a hotfix merge by squash (ruling SC2, ship checkpoints handoff). ~~Squash-merge only; main mirrors prod and is protected.~~ Deprecated 2026-11-26 (SC2) | agreed | K2 habit (squash-merge); protection is parent Task 16 | plan; SC2, you 26 Nov | 2026-11-17 | 2026-11-26 |
| 5.2 | Schema changes ship as migrations that run on deploy, never by hand. | agreed | not in the cut: parent Tasks 9–10 | plan | 2026-11-17 | 2026-11-18 |
| 5.3 | Unchecked work does not merge behind a switch unless you say so for that lane. No size budget. | agreed | K2 habit | ruled 14 Nov (note: default no) | 2026-11-17 | 2026-11-18 |

### R6 Safety and environment

| ID | Requirement | Status | Lean cut | Source | Agreed on | Updated |
|---|---|---|---|---|---|---|
| 6.1 | No full prod credentials on the laptop. | agreed | not in the cut: parent Task 8 | plan | 2026-11-17 | 2026-11-18 |
| 6.2 | Every console change, Neon step or outward push waits for your word. | agreed | every K1/K4 console step asks first | standing rule | 2026-11-17 | 2026-11-18 |
| 6.3 | Shared env variables live in Doppler and sync to Vercel; each worktree pulls its env from Doppler instead of copying .env files. What Doppler holds per environment is still to be designed. | open | deferred (F7, B4) | you, 17 Nov | 2026-11-17 | 2026-11-18 |

### R7 Measured, and it gets better

| ID | Requirement | Status | Lean cut | Source | Agreed on | Updated |
|---|---|---|---|---|---|---|
| 7.1 | Time from built to ready drops from 6–29 days to within the next review sitting. | agreed | the whole cut aims here; measured after 1–2 weeks | proposed | 2026-11-17 | 2026-11-18 |
| 7.2 | Each flow change is logged on this board with its reason. | agreed | flow_changes row 2026-11-18-lean-cut | proposed | 2026-11-17 | 2026-11-18 |
| 7.3 | The parallel-lane skills come after plan Tasks 1–16, each with its own brainstorm and requirements first. | agreed | obeyed | ruled 14 Nov (note) | 2026-11-17 | 2026-11-18 |

### R8 Working from anywhere

You run the parallel ship flow from the iPad or phone as well as the laptop: see every lane, open its preview, decide, merge, and keep agents moving while you're away from the desk.

| ID | Requirement | Status | Source | Builds on | Agreed on | Updated |
|---|---|---|---|---|---|---|
| 8.1 | The board works fully by touch on iPad and phone. The first screen answers "what's waiting on me, and is anything broken" without scrolling; every action on it works with a tap. | agreed | you, 21 Nov |  | 2026-11-21 | 2026-11-21 |
| 8.2 | Each lane shows its preview one tap away: the branch's lasting address (not a per-push link), with build state (building, ready, failed) and when it last rebuilt. | agreed | you, 21 Nov |  | 2026-11-21 | 2026-11-21 |
| 8.3 | A preview opened from the board lands signed in, or one tap from it, on any device. Ties to 2.2. | agreed | you, 21 Nov |  | 2026-11-21 | 2026-11-21 |
| 8.4 | What's waiting on you reaches you: a phone notification with a link to the lane when a preview is ready for a look, a decision is asked, or a PR is ready to merge. | agreed | proposed 21 Nov, you agreed |  | 2026-11-21 | 2026-11-21 |
| 8.5 | Notes left from any device, on the preview or on the board, reach the lane's agent with no laptop step. Extends 3.2. | agreed | proposed 21 Nov, you agreed |  | 2026-11-21 | 2026-11-21 |
| 8.6 | Merging on the iPad is a complete step: the board, local main and the other lanes catch up without anyone at the laptop. Ties to 4.3. | agreed | proposed 21 Nov, you agreed |  | 2026-11-21 | 2026-11-21 |
| 8.7 | From the phone you see which agents are working, waiting on you or idle, answer them, and start a new lane from an idea. | agreed | proposed 21 Nov, you agreed | Earlier work to start from: DCO ai-shed (always-on box on the tailnet), Tailscale access in docs/superpowers/specs/2026-11-03-inngest-worker-vps-design.md (C2, C16), DCOs claude-code-projects (Remote Control, 'Waiting on you'), claude-code-desktop-wsl (phone dispatch), t3-code. | 2026-11-21 | 2026-11-21 |
| 8.8 | Lanes keep going with the laptop closed, at least those that need no local dev server or laptop-only data. | agreed | proposed 21 Nov, you agreed | Same earlier work as 8.7: the AI shed is the always-on machine; the VPS spec's hardening and Tailscale-only access are the pattern. | 2026-11-21 | 2026-11-21 |
| 8.9 | Nothing reachable from a phone loosens the safety rules: no prod credentials, and no bypass tokens or other secrets in board rows or links. Extends R6. | agreed | proposed 21 Nov, you agreed |  | 2026-11-21 | 2026-11-21 |

## Rulings

| ID | Ruling | Date |
|---|---|---|
| EP1 | An epic stays a GitHub issue, as the `Epic` issue type in place of the `epic` label. It groups its plans the way an epic folder groups their worktrees and is never worked or dispatched itself. Owner: "do all four", on the four changes proposed from the 2026-11-30 research (GitHub has no other container that holds a contract, a progress rollup and blocker links; the loop systems surveyed read only readiness and blocking links, never hierarchy). Rule: `docs/agents/issue-tracker.md`, Epics and sub-issues. | 2026-11-30 |
| EP2 | Every order between two issues is a native blocked-by link; an order written only in prose does not exist. Same owner word as EP1. | 2026-11-30 |
| EP3 | Every plan and standalone issue has a priority, set by the owner, before it is `ready-for-agent`, and it lives in the `Priority` issue field. Issue fields hold the facts a loop reads: `Priority` (P0–P3), `Touches Schema` (Yes / No), `Confidence` (1–10). Owner: "I do want the issue fields". Readiness stays a triage label; a link between issues stays a sub-issue or blocked-by link. Checked first: the API filters issues by field value; `gh` has no field support; creating a field needs the `user` scope, so the owner creates them in settings. Rule: `docs/agents/issue-tracker.md`, Issue fields. ~~Every plan and standalone issue carries one of `P0`–`P3`, set by the owner, before it is `ready-for-agent`. The labels stay; GitHub's new Priority issue field is not adopted (the repo has no issue fields, and `gh issue list --label` already reads the labels). Same owner word as EP1.~~ Deprecated 2026-12-01 | 2026-12-01 |
| EP4 | `gh` moves from 2.67 to 2.94 or later (`--parent`, `--blocked-by`, `--type`). Same owner word as EP1. Until the owner upgrades it, the `gh api` forms in `docs/agents/issue-tracker.md` stay. Done 2026-12-01: 2.106 installed on the owner's word ("Do the gh upgrade already"); the doc's commands moved to the flags. | 2026-11-30 |
| EP5 | "epic branch goes to the retro": whether a plan that can ship alone goes straight to `main` is judged at the `/retro` after #302's first checkpoint PR, with the epic folders trial (R1.1). R1.4 stands until then. | 2026-11-30 |
| EP6 | Issue types say how far along an idea is. `Feature Request` (the renamed `Feature` type): "the start of a captured idea that didn't get too much thought", kept so good ideas have a home. `Epic`: "long-running active work that is split into multiple sub-issues (plans)". An issue can start as a `Feature Request` and become an `Epic` once it is picked up and broken into its plans. Rule: `docs/agents/issue-tracker.md`, Where state lives. | 2026-12-01 |
| SC1 | An epic ships to `main` as many times as needed. One checkpoint PR per release: it merges and closes, and the next draft checkpoint PR opens from the same epic branch when the first plan PR merges into it after the checkpoint (owner 2026-11-30). Right after a merge-commit checkpoint the epic branch equals `main`, and GitHub refuses a PR with no commits; no empty marker commits. GLOSSARY "Checkpoint PR" changes to match. The epic-folders line "stays open" goes, and so does #315's R1.1 "keeps its draft checkpoint PR into main open". (ship checkpoints grilling) | 2026-11-26, amended 2026-11-30 |
| SC2 | Merge methods: checkpoint PR (epic → `main`) = **Create a merge commit**. Plan PR (plan → epic branch) = **Squash**. Plain lane or hotfix → `main` = **Squash**. A plan PR that goes straight into `main` while its epic branch already carries its commits = **Create a merge commit**, so the epic's next checkpoint merges cleanly (owner 2026-11-30; live case: PR #291, trade-scene release 3, whose commits are all on `feat/302-trade-scenes`). (ship checkpoints grilling) | 2026-11-26, amended 2026-11-30 |
| SC3 | Every PR body opens with `Merge with: Squash` or `Merge with: Merge commit`, and the lane's board page shows the same line. GitHub's merge button defaults to the method used last, and no ruleset can tell an epic branch from a plain lane (both are `feat/<N>-…`). (ship checkpoints grilling) | 2026-11-26 |
| SC4 | Repo setting: merge commits take the PR's title and body (`merge_commit_title: PR_TITLE`, `merge_commit_message: PR_BODY`). Owner said yes; apply it in step 1. (ship checkpoints grilling) | 2026-11-26 |
| SC5 | "Delete branch after merge" stays **off** (it is off today). A branch is deleted by hand when its lane or epic is finished. Deleting a merged branch, by hand or automatically, makes GitHub move every open PR based on it onto `main`. (ship checkpoints grilling) | 2026-11-26 |
| SC6 | One CI step, the same for every PR: when a PR merges and its head branch still exists, CI merges the base into that branch. No label, and CI opens no PRs. A conflict leaves a failed run for the agent. After a merge-commit checkpoint, this sync is a fast-forward. (ship checkpoints grilling) | 2026-11-26 |
| SC7 | A lane worktree merges `origin/<branch>` before its next commit, because CI may have added a commit on GitHub. Never force-push. (ship checkpoints grilling) | 2026-11-26 |
| SC8 | Plan PRs carry `Refs #<plan>`. The checkpoint PR carries `Closes #<plan>` for every plan it ships, one keyword per issue (`Closes #308, closes #356, closes #357`; GitHub links only the number right after a keyword), plus `Refs #<epic>`. Closed means on prod, with no step done by hand. This replaces `docs/agents/issue-tracker.md` line 113 (plans closed by hand on merge into the epic branch). (ship checkpoints grilling) | 2026-11-26, amended 2026-11-30 |
| SC9 | The skill that ships a checkpoint handles it (owner 2026-12-01): `/ship-lane` scans every commit message a PR into `main` brings in, and the PR body, and puts a warning on the PR and the lane's board page when a closing keyword names an open epic; `/after-merge` reopens an epic the merge closed and comments which commit did it. No CI check. A merge commit carries every epic commit message, and GitHub closes any issue those messages name with a closing keyword. ~~Every merge into `main` scans the commit messages it brings in. A closing keyword naming an open epic is flagged before the merge.~~ Deprecated 2026-12-01 (ship checkpoints tooling spec, #374) (ship checkpoints grilling) | 2026-11-26, amended 2026-12-01 |
| SC10 | The issue's `Touches Schema` field is the one source (owner 2026-12-01). Every PR body still carries a `Schema change: yes / no` line, because issue fields exist on issues only and Oliver reads the PR when he merges. `/ship-lane` writes the line from the field (a checkpoint PR: yes when any of its plans is Yes), checks it against the PR's schema and migration diff, and stops on a mismatch or an empty field. On "yes", the prod schema step is the owner's, before merging; agents never run it. Today that step is `db:push:prod`; once #311's Tasks 9–10 land it is the migration in the PR, running on deploy (#315 R5.2), and `shipping.md` says so. The PR template counts as docs. ~~The PR template gets a required `Schema change: yes / no` line. On "yes", the prod schema step is the owner's, before merging; agents never run it. Today that step is `db:push:prod`; once #311's Tasks 9–10 land it is the migration in the PR, running on deploy (#315 R5.2), and `shipping.md` says so. The PR template counts as docs: add `.github/pull_request_template.md` to the docs-only list.~~ Deprecated 2026-12-01 (ship checkpoints tooling spec, #374) (ship checkpoints grilling) | 2026-11-26, amended 2026-11-30, 2026-12-01 |
| SC11 | No new skill. The board's two **proposed** skills cover shipping, each with an epic case (the issue carries the `epic` label). `/ship-lane` (stage 6) adds the `Merge with` line, the SC8 `Closes` list of plans merged since the last checkpoint, and the SC9 scan. `/after-merge` (stage 10) confirms the SC6 sync ran or redoes it, opens the next draft checkpoint PR when a plan PR is the first to merge into its epic branch since the last checkpoint (SC1), and updates the board row through ship-board's code. Both write PR bodies with Matt's `pr` format. A plain lane that ships and continues needs one line in `shipping.md`: its agent opens a new PR. The name `epic-ship-checkpoint` is dropped. (ship checkpoints grilling) | 2026-11-26 |
| SC12 | Review flows stay where #365 put them: the lane's board page. `/ship-lane` writes them and runs each with Playwright on the preview, with a screenshot, before the lane reaches the owner. They replace `/ship-lane`'s "3–5 item what to check" list. The PR and the issue link to the lane page and hold no copy. (ship checkpoints grilling) | 2026-11-26 |
| SC13 | Single source of truth: `docs/agents/shipping.md` holds the ship steps. `CLAUDE.md` keeps a three-line pointer. `issue-tracker.md` covers only what goes into issue and PR bodies. `GLOSSARY.md` covers only definitions. The memories keep only the *why* plus a pointer to `shipping.md`. (ship checkpoints grilling) | 2026-11-26 |
| SC14 | The board's Flow tab reads `shipping.md` live from `main` on GitHub (precedent: the Map tab, #341) and draws it. The enforced, practiced and aspired ratings stay in the board database, attached to the bullet they rate. A ship-board test fails if `shipping.md`'s shape changes in a way the page can't read. Rule wording changes go through board decisions, and the agent edits `shipping.md`. The wording in `flow_nodes` is folded into `shipping.md` or dropped, and the field goes. (ship checkpoints grilling) | 2026-11-26 |
| SC15 | The board's "Stack on the branch" card drops "Needs 'delete branch after merge' on" (SC5). (ship checkpoints grilling) | 2026-11-26 |
| SC16 | Order: (1) docs push. (2) #372 merges. (3) The ship checkpoints tooling (#374): the SC6 base-into-branch workflow is real-world infrastructure and ships in its own chore lane; `/ship-lane`, `/after-merge`, the SC14 Flow tab and the SC15 card go straight to `main` (WF16); then the data views migration brings epic #354 onto the new system (owner 2026-12-01). (4) `/ship-lane` takes #297 to the owner. (5) The owner merges #297 with a merge commit, and `/after-merge` runs as its first live test. #297 waits for the tools; data views and filter rules wait one lane longer. ~~(3) One chore lane: SC6 CI sync, `/ship-lane`, `/after-merge`, SC14 Flow tab, SC15 card.~~ Deprecated 2026-12-01 (ship checkpoints tooling spec, #374) (ship checkpoints grilling) | 2026-11-26, amended 2026-12-01 |

Rulings posted on #315 as `Ruling <ID>:` comments before ADR-0007 (DC1) stay there until #336 moves them.

## Log

- **2026-11-29** Tracker created: R0–R8 and the context moved here from #315's body (10,602 characters), which now holds only the epic contract (#336 bucket 0). R4.1 and R5.1 overridden in place (ADR-0007, SC2). #373 opened under #315: run the parallel ship flow as loops.
- **2026-11-30** Research on how to model an epic and on issue-to-agent loops (GitHub docs, Linear, Jira; Symphony, Beads, Sandcastle, `claude-code-action`). Rulings EP1–EP5. The ready queue is written in `docs/agents/issue-tracker.md`; it is the pick rule #373 builds on. The stale fragment under **Context** (requirements in the body, rulings as comments) deleted. Not done here: the `Epic` type itself (the shell's token lacks the `user` scope) and the `gh` upgrade.
- **2026-11-30** Ship checkpoints docs push (handoff step 1): SC1–SC16 added to Rulings (SC1, SC2, SC8, SC10 amended by the owner after `/stress-test-plan`); R1.1 overridden in place (SC1); the ship steps moved from `CLAUDE.md` into `docs/agents/shipping.md`; WF3 on #311 deprecated; repo merge commits take the PR's title and body (SC4); #304 reopened (SC8); the chore lane opened as #374.
- **2026-12-01** EP3 overridden in place: priority moves to an issue field, with `Touches schema` and `Confidence` beside it. The two sessions started from the 2026-11-30 handoffs were told.
- **2026-12-01** Existing issues brought to EP1–EP3, each write dry-run first and read back after. Owner created the `Epic` type and the `Priority` (P0–P3), `Touches Schema` and `Confidence` fields, and ruled EP6. `updateIssueIssueType` and `setIssueFieldValue` both work with the shell's token (tried on #315 and #272 first); the working commands are in `docs/agents/issue-tracker.md`. Type `Epic` on #3, #248, #256, #265, #302, #305, #313, #315, #336, #347, #354, #355. Links: #267←#266, #268←#267, #269←#268, #271←#269, #273←#269, #309←#356, #309←#357, #361←#357, #255←#249/#250/#252/#253/#254. Read-back: field and label agree on all 122 issues; no label removed. The Epic and Feature forms got a `type:` line, untested until the owner opens them. Board code unchanged: the connector's list payload carries no type. Ready queue after the pass: 6.
- **2026-12-01** `/to-spec` on #374 (ship checkpoints tooling): spec `docs/superpowers/specs/2026-12-01-ship-checkpoints-tooling-design.md`. SC9 overridden in place: the ship skill handles the epic scan, no CI check.
- **2026-12-01** `/stress-test-plan` on #374: SC10 and SC16 (3) overridden in place. The schema line comes from `Touches Schema`, checked against the diff; the workflow takes a lane and the rest goes on `main`; the data views migration runs before #297 reaches the owner. Priority P1, Confidence 7. The PR template's comments say the same.
- **2026-12-01** `gh` upgraded 2.67 → 2.106 (EP4); `docs/agents/issue-tracker.md` now uses `--type`, `--parent`, `--add-blocked-by` and carries the ready-queue command. Correction to the entry above: the connector's `search_issues` does return the issue type and filters on `type:Epic`, so the board can read it. Owner 2026-12-01: "we don't care for the epic label anymore"; removing it from every issue is part of this migration, after the board reads the type.
