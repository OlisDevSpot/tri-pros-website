---
name: orient
description: Use when the owner says "/orient", "where are we with <plan>", "orient me on <epic>", "what did we leave half done", "recap this plan", "pick up <plan> again", "what's the state of <epic>", "what was this plan about", or before resuming any plan or epic tracker under docs/plans or docs/superpowers. Verifies the tracker against the tree and git and writes its status block back. A utility with one job.
---

# Orient

A plan's requirements usually outlive its tasks. `/orient` finds the **verified delta** between what a tracker says, what the tree and git show was done, and what moved underneath it since, reports it, and rewrites the tracker's status block to match. That is its whole job (owner 2026-12-01).

It does not write to the SDLC board, apply answers, read the roadmap artifact, write rulings or touch memory. It is read-only toward app code, never rewrites a plan or spec, and never ends with "proceed with task 4": the owner decides ordering, re-planning and what gets built. A lane's handoff is on its issue (`docs/agents/issue-tracker.md`, Handoff); read that first when the tracker belongs to a lane.

## Inputs

| Input | Behaviour |
|---|---|
| nothing | Cold start: list lost plans per [REFERENCE.md: Cold-start ranking](REFERENCE.md#cold-start-ranking), at most ten, and ask the owner to pick one. |
| a path to a tracker, spec or plan | Orient at the altitude the file implies: an epic's tracker = epic, a plan's tracker or a spec = plan. |
| words ("the energy impact thing") | Grep `docs/plans`, `docs/superpowers/specs`, `docs/superpowers/plans` and the memory index for the phrase. List the matches, trackers first, then standalone plans and specs, parked work last, each with its status line and last-moved date. A time hint ("last week") narrows the list. Ask for a pick. Never open one on your own, even when one match looks obvious. |

"Lost", "half done" and "what were we doing" mean **lost plan files**, not lost git objects. No reflog, no `fsck`, no stash archaeology, no worktree sweep.

## Workflow

1. **Resolve and confirm in one line:** `Orienting on <path> · <plan|epic> altitude · ref <ref>`. A wrong resolution must cost the owner one word, so nothing is read deeply before this line.
2. **Read the checkpoint and only the allowed sources** ([Speed discipline](REFERENCE.md#speed-discipline)): the tracker's status block, its tasks, the spec's decision list, the rulings or requirements, and the one memory file the index marks "READ before" for this area.
3. **Run the three checks** against the one named ref ([Checks](REFERENCE.md#checks)): tasks against the tree, plan against git since the baseline, requirements against the delta. Every verdict carries `verified` or `inferred`. Plan altitude runs all three; epic altitude reads the epic's sub-issues for its plans (`gh issue view <epic> --json subIssues`) and runs checks 1 and 2 on each plan that has a tracker, check 3 only where something diverged.
4. **Write the status block** ([Status block](REFERENCE.md#status-block)) in the tracker on `main`.
5. **Report in chat, briefly:** what is done, what is next, what diverged, each stale reference, and what only the owner can settle. Questions for the owner are asked here, in the session, never written to the board.

## Rules

- **Agent reasoning, ordinary tools:** `ls`, `grep`, `git log`, `git ls-tree`, `git grep <ref>`, `git diff --stat`, `gh` reads. No helper script.
- **One named ref per run**, through `git ls-tree` and `git grep <ref>`; no checkout. Another session's worktree is never entered. `shipped` means reachable from `origin/main`.
- **The edit allowlist is exactly** the status block of the tracker oriented on. Nothing else is touched or offered for commit.
- **Checkboxes and status lines are read, never trusted.** A task is `done` only with a path, grep hit or commit seen in this run.
- **Stale references are reported, never worked around:** `⚠️ Stale ref — <doc>:<line> says X, but code at <path> does Y`.
- **Budget:** about two minutes of wall time for a plan. A verdict the run cannot verify is tagged `inferred` rather than researched for five more minutes. Subagents only when a plan has more than about twelve tasks, then at most three in parallel, read-only.
- Never `pnpm build`, no database writes, never a commit of app code.
