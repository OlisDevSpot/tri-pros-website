# Triage Labels

The skills speak in five canonical triage roles and two category roles. This maps them to the label strings on this repo.

## State roles (readiness before work)

| Role | Label | Meaning |
|---|---|---|
| `needs-triage` | `needs-triage` | Owner needs to evaluate it |
| `needs-info` | `needs-info` | Waiting on answers; a `## Triage Notes` comment lists them (a plan rated under 8/10: `## Open questions` in its body) |
| `ready-for-agent` | `ready-for-agent` | Fully specified; an agent can take it unattended |
| `ready-for-human` | `ready-for-human` | Specified, but needs the owner (judgement, external access, manual testing) |
| `wontfix` | `wontfix` | Will not be actioned; the issue is closed as not planned. The label is optional on such a close (owner 2026-12-01) |

Every open issue that isn't an epic (type `Epic`) or a wayfinder issue carries exactly one state label, except a parked idea of type `Feature Request`, which may carry none (#377 moves the old untriaged issues there). An epic carries a category and no state label. Once claimed, the state label stays as it is and Project 3 Status takes over (see `docs/agents/issue-tracker.md`).

## Category roles

| Role | Label | Meaning |
|---|---|---|
| `bug` | `bug` | Something is broken |
| `enhancement` | `enhancement` | New capability |
| `enhancement` | `refactor` | Restructure without behaviour change; counts as an enhancement for triage |
| `enhancement` | `chore` | Maintenance, deps, config; counts as an enhancement for triage |

Every triaged issue carries exactly one category label.

## Other labels (outside triage)

- `wayfinder:map`, `wayfinder:research|prototype|grilling|task`: `/wayfinder` only; no other labels. Not in the repo yet (#377 creates them).
- `area:*`: area, set at triage.
- Priority is not a label: it is the `Priority` issue field (`docs/agents/issue-tracker.md`, Issue fields). The `P0`–`P3` labels were deleted 2026-12-01. A priority is required before `ready-for-agent`: the ready queue orders by it.
