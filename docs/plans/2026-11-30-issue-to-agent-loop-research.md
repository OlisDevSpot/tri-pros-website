# Issue queue to agent to PR: how others build it (research, 2026-11-30)

Research for issue #373 (run the AI-native SDLC as loops), under the AI-native SDLC epic (issue #315). It answers two questions: how an epic is modelled in systems that feed issues to agents, and what a loop reads to pick its next piece of work. The rulings it led to are EP1–EP5 in `docs/plans/2026-11-29-ai-native-sdlc-epic.md`; the pick rule is "The ready queue" in `docs/agents/issue-tracker.md`.

Marks: **[C]** confirmed in the primary source linked, **[S]** secondary source only, **[I]** inference.

## Conclusions

- **The scheduler ignores hierarchy.** In every system surveyed, the loop reads a readiness flag and the blocking links, never parent and child. A parent says nothing about order; only a blocking link does. [I, from Symphony, Beads, Sandcastle]
- **The epic exists for people and is never dispatched.** It is a parent item of the same kind (Beads, Matt Pocock's skills, GitHub sub-issues), a separate container (Gas Town convoys, Backlog.md milestones, BMAD epic files, spec-kit feature folders), or nothing at all (Symphony, Ralph, Sandcastle).
- **GitHub has no better container than a parent issue.** A milestone has a short description and no history. A Project has no number for branches or `Refs`. Only a parent issue holds the contract, the progress rollup and the blocker links, and can be read with `gh`. GitHub's planning docs and Jira use a typed parent issue; Linear and Shortcut use a separate container.
- **No surveyed system needed a store beyond issues plus files**, so ADR-0007 (plans and specs stay files) holds.

## What to borrow, ranked

| # | Practice | Source | Where we stand (2026-12-01) |
|---|---|---|---|
| 1 | Native blocked-by links are the only blocker encoding. Ready = open, readiness label, no open blocker, unassigned, ordered by priority then age. The epic is never dispatched | Symphony, Beads | Done: the blocked-by ruling (EP2), the priority ruling (EP3), the ready queue |
| 2 | One orchestrator owns claims: assignee, Project status, a deterministic branch name. Every tick it re-reads the issue and stops the worker if the label or state changed | Symphony | Claim order is written (assignee, then Project 3 Status). Nothing runs it |
| 3 | Auto-triage when an issue opens, with `claude-code-action`. Pass only the issue number, because title and body are attacker-controlled. Allow-list the labels. Land on `needs-triage` or `needs-info`; promotion to `ready-for-agent` stays with the owner | Anthropic's recipe | Not built |
| 4 | "Touches the same files" counts as a blocker when picking lanes to run in parallel | Sandcastle's planner | Not built |
| 5 | Stall timeout, capped exponential backoff and a concurrency cap before anything runs unattended | Symphony | Not built. The review-load cap in issue #373 is the same idea on the owner's side |
| 6 | Pull the human in with a label flip plus a comment of specific questions, never a silent wait | Matt Pocock's skills | The `needs-info` and `ready-for-human` labels exist |

## Anthropic

- **`claude-code-action`**: triggers are an @claude mention, issue assignment (`assignee_trigger`), a label applied to an issue (`label_trigger`), and explicit `prompt` automations. Default branch prefix `claude/`. [C] https://github.com/anthropics/claude-code-action/blob/main/docs/usage.md
- **Official auto-triage recipe**: runs on `issues: [opened]`; classifies, sets priority, labels, checks duplicates. It passes only the issue number to the prompt and restricts tools to two wrapper scripts. There is no official issue-to-PR recipe in that file. [C] https://github.com/anthropics/claude-code-action/blob/main/docs/solutions.md
- **Cloud scheduled tasks (formerly routines)**: research preview. Triggers are schedule, API and GitHub event, issue events included. Each event starts a fresh session and pushes to `claude/` branches. Limits: 100 scheduled runs per hour per account; GitHub events have hourly caps and events over the cap are dropped. [C] https://code.claude.com/docs/en/routines
- Not verified: label filters for issue events (the docs list filters for pull requests only), and any official guidance on a priority-ordered queue.

## GitHub

- **Copilot cloud agent**: one branch and one PR per task, a 59-minute session cap, and automations that start a session on a schedule or a repo event. [C] https://docs.github.com/en/copilot/concepts/agents/coding-agent/about-coding-agent
- Later issue comments are not read by the agent; feedback goes on the PR. [S]
- Not verified: that Copilot holds an issue until its blockers close, or walks sub-issues. No doc says so.
- **Native dependencies**: blocked by / blocking, readable as `gh issue view --json blockedBy,blocking`. [C] https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/creating-issue-dependencies
- **GitHub Agentic Workflows (`gh aw`)**: public preview. The agent job is read-only and every write goes through capped "safe outputs" (`add-labels` with an allow-list, `create-issue`, `link-sub-issue`, `assign-to-agent`, `update-project`, `create-pull-request`). Engines include Claude Code. [C] https://github.github.com/gh-aw/reference/safe-outputs/

## Community systems

| System | Unit of work | Grouping | "Ready next" | Spec lives | Human gate |
|---|---|---|---|---|---|
| Matt Pocock's skills | ticket = vertical slice sized to one context window | optional parent; sub-issue if the source was an issue | `ready-for-agent` label + native blocking link | issue | `/triage` is typed by a human; `needs-info`, `ready-for-human` |
| Sandcastle (Pocock) | issue, branch `sandcastle/issue-{id}` | none | a planner agent picks issues with no open blockers | issue | review templates |
| Ralph (Huntley) | one item per fresh-context loop | none | the agent picks "the most important thing" from `fix_plan.md` | `specs/` files | operator tunes the prompt |
| Beads (Yegge) | bead in a Dolt database | epic = parent bead | `bd ready` = no open blockers; atomic `--claim` | the bead | none built in |
| Gas Town (Yegge) | bead | convoy (bundle) | a Mayor agent assigns to workers | bead | escalation by severity; merge queue |
| Symphony (OpenAI) | tracker issue | none | active state + required labels + not claimed; priority, then oldest | `WORKFLOW.md` in the repo | tracker state changes |
| Backlog.md | markdown task file | milestones | a human names the task | task file | spec, plan and code approvals |
| spec-kit | feature spec to tasks | feature folder | fixed command sequence | files | review after each command |
| BMAD | story file | epic files + `sprint-status.yaml` | first story `ready-for-dev` | files | readiness gate, code review |

Sources:

- Matt Pocock's skills [C]: https://github.com/mattpocock/skills
- Sandcastle [C]: https://github.com/mattpocock/sandcastle (templates `simple-loop`, `sequential-reviewer`, `parallel-planner`, `parallel-planner-with-review`). Which label its list command filters on: not verified.
- Ralph [C]: https://ghuntley.com/ralph/. Huntley says he would not use it on an existing codebase.
- Beads [C]: https://github.com/steveyegge/beads · Gas Town [C]: https://github.com/steveyegge/gastown
- Symphony [C]: https://github.com/openai/symphony/blob/main/SPEC.md. Claim and running checks before dispatch; exponential backoff capped at 5 minutes; a stall timeout; every tick re-reads tracker state and kills workers whose issue left an active state. `blocked_by` is "best-effort", left to the adapter.
- Backlog.md [C]: https://github.com/MrLesk/Backlog.md · spec-kit [C, README only] · BMAD [S]

## Lessons that recur

- **An agent-ready issue** is one vertical slice that fits one context window, with checklist acceptance criteria, declared blockers and a brief. [C, Pocock]
- **Claims** take one of three forms: one orchestrator holding a claim map (Symphony), an atomic assignee-plus-in-progress write (Beads), or a deterministic branch name so planning twice is harmless (Sandcastle). [C] On GitHub the equivalent is assignee plus Project status. [I]
- **PR gates**: tests and types as backpressure (Ralph), a reviewer agent (Sandcastle), a merge queue (Gas Town). A human merges almost everywhere. [C / I]
- **Failure modes reported**: placeholder implementations, duplicate implementations and trees that do not compile (Huntley [C]); webhook events dropped over the caps (Anthropic [C]); tracker status and file status drifting apart (BMAD [S]); prompt injection through issue text (Anthropic and `gh aw` both design against it [C]).
