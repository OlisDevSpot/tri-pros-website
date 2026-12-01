# Orient reference

The shapes, commands and rules `SKILL.md` cites. Section names are stable; the skill links them by heading.

## Status block

Every tracker and every plan carries this block directly under its title, replacing the old `> **Status:**` paragraph the first time `/orient` or `session-capture` touches the file. The `> **Goal:**` and `> **Design:**` lines beside it stay. Files not yet touched keep their paragraph; there is no migration sweep.

```md
> **Status**
> - Stage: plan · stress-tested 2026-10-22
> - Built on: `feat/proposal-energy-impact` · Verified at: `feat/proposal-energy-impact@abc1234` (2026-11-03) · issue #123
> - Done: EI0 lift; customer_utility_bills table
> - Next: EI1 sliders → EI2 chapter shell (EI1 first: EI2 reads its hook)
> - Open: Q-L (owner) · EI0 cool-roof fold (scenes branch)
> - Blocked: EI0 on feat/trade-scenes-foundation
```

Field rules, one line each, no sentence longer than a line, IDs over prose:

| Field | Value |
|---|---|
| `Stage` | one of the eight stage words in `GLOSSARY.md` (Stage): `idea · spec · plan · build · review · preview · ready · shipped`, then an optional qualifier and date (`stress-tested 2026-10-22`, `awaiting iPad check`). A block still using the six older words is rewritten by `brainstorm` → `idea`, `building` → `build`, `built` → `review` |
| `Built on` | the ref the work lives on; `main` when it is on local main |
| `Verified at` | `ref@sha (date)` of the last `/orient` run; the next run's baseline. Only `/orient` writes `Verified at`; `session-capture` writes `Verified at: —` so a hot session's `Done` line is never mistaken for verified state |
| the issue | `issue #N`, the plan or epic this file is the tracker of, when it has one. An existing `page:` link is left as it is |
| `Done` | task or phase IDs that are `done`, in order |
| `Next` | the ordered next steps, with the dependency in brackets when one step must precede another |
| `Open` | question IDs and blockers waiting on the owner or another plan |
| `Blocked` | what cannot move and on what, or `none` |

Which block is the checkpoint: the tracker's block for epic altitude, the plan's own block for plan altitude. A plan-altitude run never rewrites the tracker's `Verified at`; it rewrites the tracker's `Done`, `Next`, `Open` and `Blocked` only when the run changed them through rulings. The block is written to the tracker on `main`, its one copy, in the main checkout, and only when `git diff --quiet -- <file>` is clean there.

Stage meanings are the glossary's. From the checks: every task `done` on the named ref but not on `origin/main` is `review` or later; reachable from `origin/main` is `shipped`.

## Checks

Always all three, never deeper. One named ref per plan checked (an epic uses each child's): the block's `Built on`, else the branch the tracker names for that plan, else the current worktree's HEAD. Confirm it with `git rev-parse --verify <ref>`; a ref that no longer exists (squash-merged and deleted under the ship flow) falls through to `origin/main`, the closing line says so, and names found there make the stage `shipped`. No checkout; another session's worktree is never entered.

**Baseline**, first that applies: the block's `Verified at` sha · the tracker's `Baseline` line · the plan file's first commit (`git log --diff-filter=A --format=%h -- <plan>`) · for an untracked plan, the oldest commit touching any named file on or after the date in the plan's filename: `git log --reverse --format='%h %cs' <ref> -- <files>` and take the first row whose date is on or after that date (`--since` stops at an older interleaved commit and mis-reports). A baseline sha that is not an ancestor of the ref (`git merge-base --is-ancestor <sha> <ref>` fails; a squash merge happened) falls through to the next rung, and `evidence` says so.

### 1. Tasks against the tree

For each task heading (`grep -nE '^#{2,3} Task'`; plans here use both `##` and `###`), take the paths under **Files** and the names under **Interfaces › Produces** (tables, columns, DAL functions, procedures, hooks, components, constants). A plan or spec with no task headings gets no rows: check 1 reports "no task list", the stage is at most `spec`, and `evidence` says so instead of inventing tasks from prose.

```sh
git ls-tree -r --name-only <ref> -- <path>            # exists on the ref?
git grep -n -e '<name>' <ref> -- <path-or-dir>         # export present?
git grep -n -e '<name>' <ref> -- src                   # path gone: did the work land elsewhere?
```

| Verdict | When |
|---|---|
| `done` | every path exists and every name is found |
| `partial` | some paths or names found |
| `not started` | none found |
| `done · path stale` | the path is gone but the names are found elsewhere on the ref; add a `⚠️ Stale ref` line naming the real path |
| `not started · path gone` | the path is gone and the names are nowhere on the ref |

Evidence: `path` · `file:line` of the grep hit · `sha`. Checkboxes in the plan are read, never trusted.

### 2. Plan against git

```sh
git log --oneline <baseline>..<ref> -- <every file the plan names>
git diff --stat <baseline>..<ref> -- <files>            # only when a commit needs a closer look
```

Group the commits: made by this plan's tasks (message or files match a task) · made by something else. The second group is the **divergence list**; each entry keeps its sha and a five-word summary. `shipped` and `built` come from `git merge-base --is-ancestor <sha> origin/main`.

**PRs the block names.** For every `#N` the status block calls open or draft, run `gh pr view N --json state,mergedAt`. If GitHub says it's merged or closed, the block is stale: add a `⚠️ Stale ref` watch line naming the PR and its merge date, and write the regenerated block from GitHub's state. Example: the lean-cut plan's block said "draft PR #292 open" for days after #292 merged on 2026-11-21.

### 3. Requirements against the delta

For each spec decision or requirement ID (D1, K7, EI-D12, M3 …) and each ruling in the tracker's table:

| Verdict | Meaning |
|---|---|
| `still holds` | nothing in the divergence list or the rulings contradicts it |
| `holds, path stale` | the requirement stands but the plan's tasks to reach it no longer match the tree |
| `invalidated` | a newer ruling (tracker, memory) or a shipped change contradicts it; cite which |

Judge from the divergence list's diffs and the rulings, not from re-reading the named files.

**Tags.** Every verdict in all three checks is `verified` (a path, grep hit or commit was seen in this run) or `inferred` (judged from names, messages or status lines). A verdict the run cannot verify inside the budget is tagged `inferred`, not researched further.

## Speed discipline

- Read: the target's status block; the plan; the spec's decision list (not the whole spec); the tracker's status block, rulings table and open questions (not the whole tracker); the one memory `project-*` file the `MEMORY.md` index marks "READ before" for this area.
- Diffs, not files: `git log`, `git show --stat`, `git diff --stat`, and `git diff <baseline>..<ref> -- <file>` only for a divergence entry whose effect on a requirement is unclear. Never read a named file in full unless no verdict is possible otherwise.
- Big plans are read by their skeleton: for a plan over about 30 KB, read the header, the Global Constraints, and each task's title, **Files** and **Interfaces** blocks only (`grep -n '^### Task\|^- Create:\|^- Modify:\|^- Produces:'` then `sed -n` around the hits); step bodies are read only for a task whose verdict is `partial`.
- The checkpoint makes repeats cheap: when `Verified at` holds a sha (never `—`) and `git rev-parse <ref>` equals it, skip checks 1 and 2 and run check 3 against new rulings only. A block with `Verified at: —` was written by `session-capture`; its `Done` line is a claim, and all three checks run.
- Subagents only above about twelve tasks, at most three in parallel, read-only, each owning a slice of the task list and returning its rows of the task table in the shape above.
- Budget: about two minutes of wall time for the checks on a plan, longer for an epic with several planned children. When the budget is spent, the remaining verdicts are `inferred` and the report says which.

## Cold-start ranking

A plan under `docs/superpowers/plans/` or `docs/plans/` is a candidate when any of: its status block's stage is before `shipped` · it has no status block · the newest commit touching a file it names is newer than the newest commit touching the plan file itself.

```sh
git log -1 --format=%cs -- <plan>                       # last plan edit; untracked → stat -c %y <plan>
git log -1 --format=%cs <ref> -- <named files>          # last code movement under it
```

Rank by the gap between the two dates, largest first; cap ten. Show each as `path · stage · last plan edit · last code movement`. Header reads and dates only; this list verifies nothing. A time hint from the owner ("last week") narrows the list to files that moved in that window before ranking.

## Write-back

1. **Status block.** Regenerated from the verified state, in the shape of the Status block section, in the plan (plan altitude) or the tracker (epic altitude). It is the only thing this skill writes.
2. Nothing is committed unless the owner asks, and then only by explicit path, on `main`.
