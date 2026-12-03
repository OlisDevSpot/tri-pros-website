# Flow untangle

Spec for the AI-native SDLC epic (#315): one home for every fact of the AI-native SDLC, the old flow removed, and the missing tools named.

- **Written 2026-12-01** from a grilling session with Oliver (51 answers) and ten read-only audits run the same day.
- **Sources, on this machine:** `~/claude-archive/2026-12-01-flow-untangle/`. `answers.md` holds Oliver's answers in his order; reports `01` to `10` hold the evidence with file and line. A code in brackets below, such as (Q7), is the answer's number in `answers.md`.
- **Sliced 2026-12-01 into four plans under #315** (see **Plans** under Further Notes). The six pieces under **Solution** are the work in the order Oliver set (Q49); they are tasks inside those plans, not plans themselves.
- **`main` moved during the audits.** Another session was fixing flow docs the same day (the `CLAUDE.md` stage list, the glossary's tracker entry, the epic tracker standard, #375). Every plan re-reads the live files before it edits; a finding already fixed is skipped.

## Problem Statement

Oliver has made a large number of decisions about how work goes from an issue to prod. He can no longer trust that a session acts on the current ones:

- **A ruling has no propagation step.** Of 92 rulings checked, 29 are implemented and consistent everywhere. 20 are recorded but not built, 14 are updated in one place and stale in another, 12 were overruled while the old text or behaviour survives, and 7 contradict another live ruling. Oliver asked sessions to "update every stale copy" eight times in a week.
- **The same fact has several homes.** Lane status is held in four places (board stage, Project 3 Status, the tracker's status block, the readiness label) and they disagree today on four issues. Rulings sit in seven places. Questions for Oliver sit in three queues. Priority is a label and a field.
- **Docs describe the intended flow as if it were built.** `/ship-lane` and `/after-merge` are written as present fact and do not exist. "Main is protected" is written and `main` has no protection. The Flow tab is said to draw `shipping.md` and draws its own database.
- **The old flow was never removed.** `pnpm dispatch` still force-removes worktrees and starts a dev server. `pnpm hotfix ship` still pushes straight to `main`. `docs/workflow.md` and several memories present both as current.
- **Memory misleads.** Of 62 flow memories, 17 are fully current. 27 are stale, and 21 owner decisions exist only in memory, in no repo file.
- **GitHub does not match its rules.** 116 open issues are `needs-triage`, 110 of them opened between March and August. 155 of 171 open issues have no type. Five epics break the epic body contract. Issue #304 (heating and cooling) is open and `Done`.
- **Plan files are mostly unlinked.** About 380 files sit under `docs/plans/` and `docs/superpowers/`; 56 are linked from an issue. 17 live trackers have no issue. About 45 shipped files were never deleted.
- **Oliver's own asks went unrecorded.** 16 statements from the last three weeks are written nowhere. He asked for a fresh-session handoff 24 times and the handoff has no fixed home.

## Solution

One rule, six pieces of work, and two pieces that run alongside.

**The rule.** Each kind of fact has one home. Every other place points at it and never restates it (Q1). A rule found in two places loses one copy; the copies are not synchronised.

| Fact | Its one home |
|---|---|
| The steps of the flow | `docs/agents/shipping.md` |
| What each stage writes to GitHub | `docs/agents/issue-tracker.md` |
| What work exists, and its readiness | GitHub issues: type, triage label, fields, links |
| What is in flight | Project 3 Status |
| What binds an epic's plans | The requirements in the epic's tracker, on `main` |
| A plan's tasks and status | The plan's tracker, on `main` |
| A lane's handoff | The lane's issue |
| Terms | `GLOSSARY.md` |
| Why a rule exists, when the code and docs cannot carry it | Memory: the reason and a pointer, never the steps |
| How to find all of the above | `CLAUDE.md`, as a pointer |

The board is not in this table. It is Oliver's view of the table, and it stores no fact that exists nowhere else.

**The six pieces, in order.**

1. **Docs truth pass.** Straight to `main`. Single homes, overruled text removed, the AI-native SDLC tracker in the new shape, memories corrected, skills renamed.
2. **GitHub cleanup.** Types, labels, fields, the triage backlog, epics that break the contract, Project 3 automations.
3. **Tools cleanup.** Straight to `main`. The retired scripts, the `package.json` prune, the lane hook, the catch-up fix, the drift check, the deny list.
4. **The board.** Lanes drawn live, epics and their plans as the centre, a copy command that continues a plan or an epic, the Flow tab from `shipping.md`.
5. **Skills.** `/add-lane`, `/ship-lane`, `/finish-merge`, `/sync-lane`, and thin wrappers that carry the repo's rules into Matt Pocock's stage skills.
6. **Plan-file cull.** Shipped files deleted, each proven shipped first; every live tracker gets an issue.

**Alongside.** The masked golden database branch, and the three missing guards outside production. Both are safety work and do not wait for the six pieces.

## User Stories

### Oliver, deciding

1. As Oliver, I want a ruling to be finished only when every copy of the old rule is gone, so that I never have to say "update all stale refs" again.
2. As Oliver, I want an overruled rule removed from every operative document, so that no session can act on it.
3. As Oliver, I want each kind of fact to have one home, so that two places can never disagree.
4. As Oliver, I want decisions put to me in the lane's own session and recorded on the lane's issue, so that there is one queue of questions and one record of answers.
5. As Oliver, I want the docs to describe only what exists, so that "run `/ship-lane`" is never an instruction for a skill that was never built.
6. As Oliver, I want a session to explain the benefit, compare approaches and defend its pick before each setup task, so that I understand each step of my own flow.

### Oliver, seeing and steering

7. As Oliver, I want the board to show each epic with the plans inside it, so that I can see where an epic stands at a glance.
8. As Oliver, I want lane status on the board to be read live from GitHub and git, so that the board cannot drift from reality.
9. As Oliver, I want a copy command on every plan and every epic, so that I can continue it in a new session with one paste.
10. As Oliver, I want board and briefing pages to lead with pictures and data, so that I am not reading paragraphs to find a state.
11. As Oliver, I want to mark a review flow Works, Not right or Skip on the iPad, so that I can review a preview with no terminal.
12. As Oliver, I want board work to count as done only once it is republished and I can see it, so that "done" means visible.
13. As Oliver, I want `In Progress` to mean a worktree exists, `In Review` to mean a PR is waiting on me, and `Done` to mean on prod, so that one glance at Project 3 is true.
14. As Oliver, I want an epic to carry no Status and no assignee, so that only real work shows as in flight.

### Oliver, resuming

15. As Oliver, I want a lane's handoff to live on its issue, so that "resume issue #N" is a whole prompt for a fresh session.
16. As Oliver, I want a resumed session to re-check the repo and GitHub before it tells me what is left, so that the answer is never from a stale summary.
17. As Oliver, I want no loose handoff files, so that a handoff cannot be lost to a scratch folder being wiped.

### A session, working a lane

18. As a session, I want one file that holds the steps of the flow, so that I never choose between two documents.
19. As a session, I want every skill, script, label, field and file a doc names to exist, so that I do not follow an instruction into nothing.
20. As a session, I want a commit to fail when a flow doc names something that does not exist, so that drift is caught when it is written.
21. As a session, I want memory to hold the reason for a rule and a pointer to its home, so that I never act on a memory's stale copy of the steps.
22. As a session, I want a lane to be one worktree, one branch and one PR carrying plans of one epic, so that I know what a PR may close.
23. As a session, I want catch-up to merge `main` into the epic branch and the epic branch into its plans, so that a plan PR never carries `main`'s commits into its epic.
24. As a session, I want one Verify list that the commit gate and CI both follow, so that passing locally means passing in CI.
25. As a session, I want the lane hook to tell me the rules on `main` as well as in a worktree, so that docs work on `main` starts with the same context.
26. As a session, I want `/add-lane` to open a lane in one step, so that naming, worktree, Status and the issue link are never done from memory.
27. As a session, I want `/to-spec`, `/to-tickets`, `/triage` and `/implement` to apply this repo's rules, so that `ready-for-agent` is never set without a priority.
28. As a session, I want the retired scripts gone, so that I cannot run a command that force-removes a worktree or pushes to `main`.

### Oliver, keeping data safe

29. As Oliver, I want every dev and lane database to hold masked customer data, so that a laptop, an agent or a preview never holds a real name, phone or address.
30. As Oliver, I want no lane database to be a direct child of prod, so that nothing a lane touches can reach prod.
31. As Oliver, I want a dev environment to be unable to dial a customer, email a customer an envelope or delete a prod file, so that testing cannot reach a real person.
32. As Oliver, I want proof a file shipped before it is deleted, so that a cull loses nothing.

### Oliver, on GitHub

33. As Oliver, I want the triage queue to hold only issues that are waiting on triage, so that the queue means something.
34. As Oliver, I want priority held in one place, so that a label and a field cannot disagree.
35. As Oliver, I want every epic to follow the epic body contract with its plans as sub-issues, so that every epic reads the same way.
36. As Oliver, I want every live tracker to have an issue, so that GitHub really is the record of all work.

## Implementation Decisions

### The model

- **Epic tracker (Q7).** It holds current requirements only. A ruling becomes a requirement; the log holds events; override history lives in git. The glossary entry and #375 (epic tracker standard) already say this. The AI-native SDLC tracker's 22 ruling rows and the worktree-flow rulings posted as comments on issue #311 are rewritten as requirements. This also ends the hand-back between #315 and #336 over who moves them.
- **Plan tracker (Q41).** One copy, on `main`, like an epic's. ADR-0007 is amended: the sentence that gives each lane branch its own copy goes, and so does the rule that switches the issue's link to the lane branch.
- **Epic (Q8).** Never worked. No Status, no assignee, no lane. Epic issues #347 (proposal editor) and #302 (trade scenes) lose `In Progress`.
- **Lane (Q9).** One worktree, one branch, one PR, carrying one or more plans of the same epic and never plans of two epics. "One lane carries one issue" leaves the glossary and `CLAUDE.md`. PR #298 (proposal page as a story) drops its close of issue #307, which belongs to another epic.
- **Epic shape (Q36, changed by the owner 2026-12-03).** One shape: an epic branch with no checkout, and a folder `.worktrees/e<epic N>-<epic slug>/` holding one worktree per plan, stacked on the epic branch. Rule: `docs/agents/shipping.md`, Open the lane.
- **Flight (Q10).** Project 3 Status is its one home, with the three meanings in story 13. The "PR merged sets Done" automation is turned off, so a plan merged into an epic branch is not `Done`. Oliver's 14 November board answer "live status lives on this board" is overridden in place.
- **Orchestrator (Q45).** The glossary defines the main orchestrator as one per epic. Oliver is the top-level orchestrator and the board is his view.
- **Stage and step (Q44).** One set of stage names, the board's eight. The twelve sections of `shipping.md` are steps.
- **Words (Q15).** "Plan" and "epic", never "plan issue" or "epic issue".
- **Existing lanes (Q46).** Keep their names. The naming rule applies from the next lane.

### Piece 1: docs truth pass

- **`shipping.md` states only what exists (Q12).** Where a skill is not built, the step is written as done by hand. "Main is protected" and "the Flow tab draws this file" are removed until true.
- **Build order override (Q12).** The "skills after tasks 1 to 16" requirement (R7.3) is overridden in place: ship skills come first.
- **`CLAUDE.md` (Q34).** The workflow section becomes a short pointer at `shipping.md`. The one-skill-per-job paragraph and the board line move to `shipping.md` or go.
- **Rules that move into `shipping.md` or `issue-tracker.md`, one line each (Q21):**
  - never force-remove a worktree, and "cleanup" never covers a lane;
  - "go ahead" is not approval to build;
  - scope is the spec, and a one-off job never enters `package.json`;
  - prove a doc shipped before proposing its deletion;
  - re-read live before a shared write, and before answering "what is left" (Q23);
  - subagents in a shared tree use no stash, commit by explicit path, and never amend;
  - review-flow steps that write data are Oliver's;
  - lane catch-up is a script's job;
  - skills are not tracked as issues;
  - Vercel Authentication stays on previews;
  - Oliver refused a hook that blocks commits on `main`.
- **Rules from the board that move into `shipping.md` (Q18):** the hard gate, approach comparison, approach rejected, and the scenarios. Merge order is dropped.
- **Verify (Q26, Q44).** Lint, tsc, visual smoke tests and the lane's scripts. The app has no test suite and none is added. `mattpocock-skills:tdd` leaves the Build step (Q31). `pnpm review` gets one line under Review.
- **Reversals recorded as Oliver said them (Q39):**
  - a lane's `.env` is a symlink, not a copy;
  - the commit gate's `node_modules` rule is removed (issue #335);
  - a review step by a second agent is allowed, and "no AI reviewer for now" (R3.3) is reworded;
  - closing as not planned needs no `wontfix` label.
- **New requirements in the AI-native SDLC tracker (Q40):** stories 6, 10 and 12, plus "a bug found in review becomes an issue attached to the PR that ships it".
- **Sessions stay in step by re-reading (Q23).** An epic's orchestrator and its own workers message each other through Orca; no other session-to-session messaging is built (owner 2026-12-03, overriding "no session-to-session messaging").
- **Memory (Q21).** Each stale flow memory is corrected or deleted. A memory that restates steps is rewritten to the reason and a pointer. The 34 KB AI-native SDLC memory becomes a short pointer once its memory-only decisions are in the repo. The dispatch and git-playbook memories go (Q11).
- **Skill names are verb first.** `/add-lane`, `/ship-lane`, `/finish-merge`, `/sync-lane` (Q43, Q51). The rename lands in `shipping.md`, the PR template, the ship checkpoints spec and plan (#374) and the board's skill cards.
- **Stale facts fixed in passing:** the `gh` version line in `issue-tracker.md`; the sdlc-board skill's Rollback section, which names a backup that would erase a week of content (a current backup is at `~/claude-archive/2026-12-01-board-backup/`).

### Piece 2: GitHub cleanup

- **Types (Q15).** All four stay: `Epic`, `Feature Request`, `Bug`, `Plan`. A plan under an epic is type `Plan`. Creating or deleting a type or a field is Oliver's, in GitHub settings.
- **Labels (Q15, Q29).** `P0` to `P3`, `epic` and all four category labels (`bug`, `enhancement`, `refactor`, `chore`) are deleted, and so is `wontfix`; the Priority field and the types cover them (owner 2026-12-01: the type has overtaken the category). A category label goes only after every open issue has a type. The issue forms stop applying the deleted labels.
- **Fields (Q15).** `Effort`, `Start date` and `Target date` are deleted. `issue-tracker.md` says they already are; the audit found them present with no values, so check live.
- **Triage backlog (Q16).** In one pass, the 110 old `needs-triage` issues leave the queue: closed where an epic supersedes them, otherwise typed `Feature Request` with no state label. Issues #210, #223 and #222 are triaged now.
- **Ready queue (Q17, Q50).** `ready-for-agent` stays on issues #55, #161, #234, #272 and #279. Issue #279 (proposals façade follow-ups) gets priority P2.
- **Epics off-contract (Q38).** Epic issues #3 (Meta ads in-house), #248 (provider boundaries) and #256 are rewritten to the epic body contract with their plans as sub-issues. Issue #316 (SDLC board UI) moves from a 49 KB body back into a spec file the issue links.
- **Impossible states fixed:** issue #304 (heating and cooling), open and `Done`; issue #309 (filter rules core), `needs-info` and `In Progress`; issue #285 (CASL scope compiler phase 0), back to the backlog with its links repaired (Q24).
- **Trade scenes (Q37).** PR #291 (trade-scene release 3) merges with a merge commit. The checkpoint PR for the trade scenes epic branch opens after it.

### Piece 3: tools cleanup

- **No lane.** A `package.json` edit alone is not a reason for a lane (owner 2026-12-01; `docs/agents/shipping.md`, Changes that take no lane), and nothing else here needs one.
- **Retired (Q11).** The dispatch script, the hotfix script, `docs/workflow.md` and their `package.json` entries. Legacy one-off commands are pruned from `package.json` in the same change (Q40).
- **Lane hook (Q33).** Moves from the home folder into the repo. It stops writing board rows. On `main` it states the docs-straight-to-main rule.
- **Catch-up (Q35).** `origin/main` into each epic branch first, then each epic branch into its plans. Never `main` straight into a plan under an epic.
- **Drift check (Q13).** A script that reads the flow docs, the project skills and the memory index, and verifies that every skill, script, `package.json` command, label, issue field, file path and issue link they name exists. It runs in the commit gate for commits that touch those files. It does not judge whether two docs agree in words; single homes handle that.
- **Deny list (Q27).** `gh pr merge` and force-push are denied. The dispatch and hotfix `dev` commands leave with their scripts. `main` stays unprotected, because docs go straight to `main` under Oliver's credentials and a ruleset cannot tell a docs push from a code push.
- **Commit gate.** Follows the single Verify list (Q44) and loses its `node_modules` rule (Q39).

### Piece 4: the board

- **Purpose.** The human side of the AI-native SDLC: Oliver sees epics and the plans inside them, and acts on them. The approved epic overview spec (`docs/superpowers/specs/2026-11-30-epic-overview-design.md`) and its artifact, option A, are the reference for how an epic looks.
- **Mostly read-only.** The board stores no fact that exists nowhere else (Q2). Its actions start work elsewhere:
  - **Copy to continue.** Every plan and every epic has a copy command that continues it in a new session. Because the handoff lives on the issue (Q14), the copied text can be as short as "resume issue #N".
  - **Review flows.** Works, Not right, Skip and a note. This is the board's one stored write (Q28).
  - Other quality-of-life actions for Oliver's part of the cycle are in scope as they are asked for.
- **Lanes are drawn, not stored (Q18).** From GitHub issues, Project 3 Status, PRs and branches. The stored lane rows go.
- **Decisions (Q28).** Asked in the lane's session and recorded on the lane's issue. The board shows what is waiting on Oliver and links to it. The 36 migration stubs and the finished rows are deleted; the 1 December backup holds them.
- **Flow tab.** Reads `shipping.md`. This is already in the ship checkpoints spec (#374) and is built there, not twice.
- **What the database keeps.** Briefs, review flows, and nothing else that has a home elsewhere.
- **Other artifacts (Q19).** The roadmap artifact is frozen and dropped from `/orient`. Its answers are exported to one archive file; its 315 open questions are dropped and re-asked when their epic is picked up.

### Piece 5: skills

- **Lane skills.** `/ship-lane` and `/finish-merge` first; they are specified in the ship checkpoints spec (#374) under the old name `/after-merge`. Then `/add-lane`. Then `/sync-lane`, which is the sync skill (issue #321) and the proposed `/lane-sync` as one skill that writes a lane's brief (Q42).
- **Wrappers (Q32).** A thin project skill for each of `/to-spec`, `/to-tickets`, `/triage` and `/implement`. Each runs the plugin's skill and then applies the repo's steps from `shipping.md` and `issue-tracker.md`: the spec as a file, priority before `ready-for-agent`, the draft PR at the first working screen, the PR template lines. The plugin's copies are not edited.
- **`/orient` (Q42).** One job: verify a tracker against the tree and git, and write the status block.
- **Handoff (Q14).** `session-capture` writes the lane's handoff to its issue. `/handoff` leaves the flow.
- **Removed from the machine (Q25).** The April copies of `grill-with-docs` and `grill-me`; the superpowers plugin is disabled. `mattpocock-skills:code-review` is the one review skill; `ponytail-review` and `merge-risk` go. `convention-auditor` stays, because `/stress-test-plan` uses it, and the docs stop calling it replaced.
- **Not built.** `/collisions`, `/control-tower`, `/review-queue` and `/compound` are filed as `Feature Request` or dropped (Q42). Phone mode is filed as a `Feature Request` (Q40).

### Piece 6: plan-file cull

- **Order (Q20).** Shipped files first, each proven shipped by a merged PR or a closed issue. Then handoff files older than 30 days. Then an `Epic` issue for each of the 17 live trackers that has none. Then a per-file call from Oliver on what remains.
- **Dead links.** The 14 open issues that link 11 missing files are repaired or have the link removed.
- **`CLAUDE.md`'s dated prune claim** is replaced by the delete-on-ship rule it already states.
- **Old worktrees (Q24).** Oliver reviews the 17 uncommitted docs edits in the superseded trade scenes worktree, then removes it and the scene layout lab worktree himself. No session removes either.

### Alongside: the database

- **Option B (Q22).** A masked golden branch: a child of prod, scrubbed and masked by SQL kept in the repo. `development` and every lane database fork from it. No lane database is a direct child of prod, and refresh no longer refuses because `development` has children.
- **Masking is added to the existing scrub now.** Today's scrub removes sessions and tokens and masks no customer data.
- **A lane's copy is Oliver's choice** and can be added after the lane opens.
- **Synthetic scenarios** are added gradually beside the masked copy.
- **Open before the plan is written:** the Neon plan's branch limits and cost; what the three JSON columns hold; whether rows from before masking stay reachable through Neon's history window. The research is report `10`.
- **This is its own plan under #315**, with `Touches Schema` judged when it is written.

### Alongside: the three guards

Outside production, a phone call dials the real customer number when the dev override is unset, an e-signature envelope goes to the real customer email, and a storage delete has no environment check (Q47). Each line was read and does what is described; the callers were not traced. Each is traced first, then filed as a `Bug` with a priority from Oliver.

## Testing Decisions

The app has no test suite and this work adds none (Q26). A good check here proves an outcome a reader can see: a name resolves, a page draws, a query returns the expected set. It does not test how a script is written.

- **The drift check is the main seam.** It is its own proof: after piece 1 it passes on `main`, and before piece 1 it fails on the findings in reports `01`, `02` and `05`. Its first run is recorded as the baseline of what was fixed.
- **The board** keeps its existing seams, named in the ship checkpoints spec: unit tests on its core functions, the page harness on a mock store, and a live look after republish. Board work is done only when Oliver can see it (story 12).
- **GitHub cleanup** is proven by read queries run before and after: counts of issues by type, by state label and by Status; the ready queue; the list of epics with no sub-issues.
- **Scripts** (catch-up, the hook) are proven by a dry run that prints what they would do, read against the rule in `shipping.md`.
- **Skills** are proven by a live run on a real lane, as the ship checkpoints spec does with the data views checkpoint.
- **Deletions** are proven before, not after: a merged PR or closed issue per file (story 32).
- **Lint and tsc** run on any change that touches code or config.

## Out of Scope

- A test runner or test suite for the app.
- Branch protection or a ruleset on `main`.
- Messaging between sessions that are not an orchestrator and its own worker (owner 2026-12-03).
- Phone mode, and the four proposed skills in **Not built**.
- Renaming existing lanes and branches.
- Migrating the roadmap artifact's open questions.
- Options C to F for the database (Neon anonymized branches, schema-only with synthetic seed, the hybrid, a separate Neon project). Option F is the only one that removes prod reach from the laptop's Neon key; it was weighed and not chosen.
- Any product feature. This spec changes how work ships, not what ships.

## Further Notes

- **What was done on 1 December, before this spec.** Three branches that existed only on the laptop were pushed (`feat/home-visit-messages`, `feat/office-tv-mode`, `feat/filter-rules`; 96 commits). The board's database and published files were backed up. Nothing else was changed.
- **Owed by Oliver.** Whether the office TV branch push stands (an earlier session recorded that he had declined to push it). Priorities for the three guard bugs once they are filed. The type and field deletions in GitHub settings.
- **Plans.** Oliver's rule (2026-12-01): an epic gets a handful of plans, with related work folded together, because each plan pays the whole cycle. The work is four new plans under #315, with the rest folded into open issues:
  - **#376, the flow's records are true:** pieces 1 and the drift check, gate, handoff and machine cleanup. Straight to `main`.
  - **#377, GitHub matches the rules:** piece 2, less the off-contract epics.
  - **#378, lane tools:** piece 3's scripts and catch-up fix, `/add-lane` and the stage-skill wrappers. Straight to `main`.
  - **#379, dev can't reach real customers:** the masked golden branch and the three guards. Needs its own grilling.
  - **#316 (board UI)** takes all of piece 4. **#374** builds `/ship-lane`, `/finish-merge` and the Flow tab. **#321** is `/sync-lane`. **#375** moves trackers to the new shape. **#336** (move live work onto issues) takes piece 6 and the off-contract epics. **#335** (pre-commit gate) closes with the first plan.
- **Counts in this spec are from 1 December** and will have moved. The reports give each count's query.
