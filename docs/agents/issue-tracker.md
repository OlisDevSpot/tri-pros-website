# Issue tracker: GitHub

GitHub issues on `OlisDevSpot/tri-pros-website` are the record of all work: every epic, plan, bug and lane. An issue's spec and tracker are committed files its body links to (ADR-0007). Use the `gh` CLI.

## Where state lives

| Fact | Home |
|---|---|
| Kind, and the vehicle it takes | Issue type (owner 2026-12-01), one per issue; see **Issue types** below |
| Order between issues | Native "blocked by" links, nothing else. An order written only in a tracker's prose does not exist for a session or a loop |
| Readiness before work (needs-triage … ready-for-human) | Triage labels, see `docs/agents/triage-labels.md` |
| Claimed | Assignee. Assign first, before any work, so other sessions skip it |
| In flight | Project 3 Status, the one home of flight (owner 2026-12-01): `In Progress` = a worktree exists (a `Docs` issue: it is claimed and being worked on `main`) · `In Review` = a PR is waiting on the owner (a `Docs` issue: it is built and waiting on his read) · `Done` = on prod. An epic has no Status |
| Done | Issue closed: the PR merged into `main` closes it, and Project 3 sets `Done` by itself |
| Rejected | Closed as not planned. No label is needed |
| Area | `area:*` labels |
| Priority | The `Priority` issue field (`P0`–`P3`), set by the owner at triage or when approving a breakdown, never invented. An issue is not `ready-for-agent` without one. The `P0`–`P3` labels were retired 2026-12-01, after their values were copied into the field on every issue, open and closed |
| Touches schema | The `Touches Schema` issue field (Yes / No). Yes means a lane with its own Neon copy, never a hotfix |
| Plan confidence | The `Confidence` issue field (1–10), beside the `**Confidence: N/10**` line and its reason in the plan body |
| Link to another issue | Sub-issue and blocked-by links, never a field: a field holds a value, not an issue |

Project 3 Status has no Backlog or Ready: an open issue with no Status is not in flight. Never write readiness into Status or flight into labels.

## Issue types

The type says what kind of work an issue is and which vehicle it takes, so a session knows before it claims one (owner 2026-12-01). Set it with `gh issue edit <n> --type "<name>"`.

| Type | What it is | Vehicle |
|---|---|---|
| `Epic` | Long-running active work split into plans, its sub-issues | None: an epic is never worked |
| `Plan` | A piece of work any part of which needs a lane. Mixed work is a `Plan` | A lane: worktree, PR, Oliver's merge |
| `Docs` | Work that all goes straight to `main`: docs, trackers, skills, hooks, safe scripts, the ship board's source, GitHub settings. Tooling code counts | `main`: no worktree, no PR, no preview (`docs/agents/shipping.md`, Changes that take no lane) |
| `Bug` | Something is broken | A lane, as a small fix or a hotfix |
| `Feature Request` | A captured idea not yet thought through, kept so good ideas have a home. It becomes an `Epic`, `Plan` or `Docs` issue when it is picked up and shaped | None until shaped |

A plan under an epic is `Plan` or `Docs`, never untyped. A `Docs` issue found to need a lane partway through is retyped `Plan` before the lane opens.

## Conventions

- **Create**: `gh issue create --title "..." --body-file <file> --label needs-triage --label <bug|enhancement|refactor|chore>` (heredoc or file for multi-line bodies). Every new issue starts as `needs-triage` plus one category; an epic takes the `Epic` type (`--type Epic`, see **Epics and sub-issues**) instead of `needs-triage`; every other issue takes its type from **Issue types** once it is known. A plan opened under an epic adds `--parent <epic>`, and `--blocked-by <n>,<n>` for each order it has. On GitHub itself, the Bug and Feature issue forms apply the same labels; the Feature form sets type `Feature Request` and the Epic form sets type `Epic` and no label, so add the epic's category by hand.
- **Read**: `gh issue view <n> --json number,title,body,labels,assignees,comments,issueType,parent,subIssues,blockedBy`.
- **List**: `gh issue list --state open --json number,title,labels,assignees,issueType --limit 200` with `--label` and `--type` filters.
- **Comment**: `gh issue comment <n> --body-file <file>`.
- **Labels**: `gh issue edit <n> --add-label "..." --remove-label "..."`.
- **Close done**: `gh issue close <n> --comment "..."`. **Close rejected**: `gh issue close <n> --reason "not planned" --comment "..."`.
- **Claim**: `gh issue edit <n> --add-assignee @me`.
- **Re-read live before a shared write:** before editing an issue body, a ruling or a flow doc, read the live copy, compare it with the one you started from, and check whether another session is in it. The same before answering "what is left": read the issue and the tracker now, not from memory of them.
- **Dry-run a bulk or irreversible write:** before a write that touches many issues or cannot be undone (a label delete, a mass close, retype or field change), dump the current state of every affected issue and PR to `~/claude-archive/<date>-<slug>/` (`gh label delete` strips PRs and closed issues too), write the commands to a file there, show Oliver the counts and the list, apply only on his word, then read back and compare with the dump.
- **A skill is not an issue:** a skill is built as a task of the plan that needs it, never tracked as an issue of its own.
- **`gh` version**: these commands need 2.94 or later (2.106 installed 2026-12-01 at `~/.local/bin/gh`; the 2.67 binary is beside it as `gh-2.67.0.bak`). Issue fields still need `gh api` (see **Issue fields**).

## Specs and trackers live in files

An epic or a plan is a GitHub issue; its working detail stays in committed files (ADR-0007):

| File | Where | Holds |
|---|---|---|
| Spec | `docs/superpowers/specs/` | The settled design |
| Tracker | on `main`, one copy. An epic: `docs/plans/*-epic.md`; a plan: its file under `docs/superpowers/plans/` | An epic: the status block, `## Context`, `## Requirements` in the five groups and `## Log` of events; never order, plans or future work (`GLOSSARY.md`, Tracker, Requirement). A plan: its tasks, status block and rulings table |

- **Epic body:** the contract in **Epic body** below.
- **Plan body:** its steps at a high level (`| Step | Solves | Notes |`, from the tracker's task headings) and a link to its tracker. No status in the body; rulings are linked, not copied.
- **Links** to a tracker or a spec always point at `main`: every tracker lives there in one copy (`docs/agents/shipping.md`, Changes that take no lane).
- **Rulings** are rows in a plan tracker's rulings table, in the owner's words with the date; in an epic tracker the same decision is a requirement row (#375: an epic tracker not yet moved keeps its rulings table until it is). An override edits its row in place: new text on top, the old struck through as deprecated. No ruling comments; those already posted stay until #336 moves them.
- **A small, clear issue** needs no files; its body is enough.
- **Shipped:** trackers and specs are deleted once their leftovers have a home and nothing points at them; git history keeps them. Before proposing a deletion, prove the work shipped: its status block, its issue, its merged PR, and what still cites the file. Judge each file on that evidence, never by its date. An untracked file is never deleted by an agent: it has no git history.

Skills that say "publish the spec to the issue tracker" write the spec file and the short body above. Skills that say "publish the tickets" on a plan write them as tasks in its tracker.

### Epic body

Every session and the board read an epic's body first, so it is a contract (owner 2026-11-24). It holds only what will still be true and needed when the epic is done, in this order:

1. A lead paragraph: what the epic solves or improves.
2. `## Done when`: a checkable list.
3. `## Out of scope` (optional): what this epic will not do.
4. `## Links`: tracker, spec, lane and branch, references.

Nothing else goes in the body, and it changes only when the scope does. Keep it under about 2,000 characters. Bodies opened from the Epic form carry these as `###` headings, which is fine.

What binds the epic's plans as the work goes on goes in its tracker: context, the requirements (its rulings included), open questions, the status block, and a log of its events. Build detail goes in the plan's tracker; future work becomes an issue: a plan sub-issue when the Done when names it, otherwise a `Feature Request` that refs the epic. Never fold an old body or a handoff into the body; the tracker keeps what is still live, and the issue's edit history keeps the rest. A comment on an epic is a short dated milestone note that links the commit or tracker section; what it reports is written in the tracker. A `/wayfinder` map is not an epic; its body follows `/wayfinder`.

## Epics and sub-issues

An epic is an issue of type `Epic` whose plans are native sub-issues (owner 2026-11-30). It holds the contract and the list, and is never claimed, worked or dispatched itself: an epic is not a lane, and has no assignee and no Status. Sub-issues stay one level: a plan's tasks live in its tracker, never as sub-issues.

```bash
gh issue edit <n> --type Epic          # set; --remove-type clears it
gh issue list --type Epic --state open  # every open epic
```

The `epic` label is retired (owner 2026-12-01; removed from every issue the same day): the type alone marks an epic, and the ship board finds epics by it (`isEpicIssue` in `.claude/skills/ship-board/lane-core.js`). The GitHub connector's `list_issues` returns no issue type and has no type filter; its `search_issues` does both (query `type:Epic is:open`, field `type`; checked 2026-12-01), and so does its single-issue read (`issue_read`, `issue_type`). Issue types are created in the account's settings (Planning → Issue types); the API needs the `user` token scope, which the shell's `gh` token does not have.

```bash
gh issue edit <child> --parent <parent>     # --remove-parent undoes it
gh issue view <parent> --json subIssues --jq '.subIssues.nodes[] | "#\(.number) \(.state) \(.title)"'
```

Never close or rewrite a parent when adding children.

## Blocking

Native issue dependencies, visible in GitHub's UI.

```bash
gh issue edit <blocked> --add-blocked-by <blocker>     # --remove-blocked-by undoes it
gh issue view <n> --json blockedBy --jq '[.blockedBy.nodes[] | select(.state=="OPEN") | .number]'   # open blockers
```

An issue is unblocked when it has no open blocker. Every order between two issues is one of these links: when a tracker or the owner says "A before B", write the link the same sitting. Sub-issue order under an epic is for reading, not for sequencing. Create every issue first, then wire edges in a second pass with real numbers: a placeholder `#<n>` links to an unrelated issue.

## Issue fields

Structured facts a session or a loop reads off an issue (owner 2026-12-01): `Priority`, `Touches Schema`, `Confidence`. Readiness stays a triage label and links stay links. These three are the only fields: GitHub's defaults `Effort`, `Start date` and `Target date` are removed (owner 2026-12-01) and are never set.

- **Defined** on the account, for every repo. Creating, renaming or deleting an issue field or an issue type is Oliver's, in GitHub settings → Planning: every such mutation needs the `user` token scope, which the shell's `gh` token does not have. Ask him; setting a type or a field value on an issue works with this token.
- **`gh` has no field support** in any version (checked to 2.106): no `--json` key, no edit flag. Use `gh api`.
- **Write:** GraphQL `setIssueFieldValue(issueId, issueFields: [{fieldId, singleSelectOptionId | numberValue}])`. It also takes `suggest`, `rationale` and `confidence`, for a value proposed for the owner to accept.
- **Read:** `issueFieldValues` on the issue. **Filter:** `repository.issues(filterBy: {issueFieldValues: [{fieldName, singleSelectOptionValue | numberValue}]})`; in GitHub's search box, `field.priority:P0`.
- **Issue forms** cannot set a field.
- **The GitHub connector** (`list_issues`) returns them as `field_values` and filters with `field_filters: [{field_name, value}]`.

Run 2026-12-01 with the shell's token. Field and option ids are looked up by name, never hard-coded:

```bash
R=OlisDevSpot/tri-pros-website
# ids: every field, with the options of the single-select ones
gh api graphql -f query='{repository(owner:"OlisDevSpot",name:"tri-pros-website"){issueFields(first:20){nodes{... on IssueFieldSingleSelect{id name options{id name}} ... on IssueFieldNumber{id name}}}}}'
node=$(gh api repos/$R/issues/<n> --jq .node_id)
# write a single-select value (Priority, Touches Schema)
gh api graphql -f query='mutation($i:ID!,$f:ID!,$o:ID){setIssueFieldValue(input:{issueId:$i,issueFields:[{fieldId:$f,singleSelectOptionId:$o}]}){issue{number}}}' -f i="$node" -f f="<field id>" -f o="<option id>"
# write a number (Confidence): -F, so it is sent as a number
gh api graphql -f query='mutation($i:ID!,$f:ID!,$n:Float){setIssueFieldValue(input:{issueId:$i,issueFields:[{fieldId:$f,numberValue:$n}]}){issue{number}}}' -f i="$node" -f f="<field id>" -F n=7
# filter
gh api graphql -f query='{repository(owner:"OlisDevSpot",name:"tri-pros-website"){issues(first:50,states:OPEN,filterBy:{issueFieldValues:[{fieldName:"Priority",singleSelectOptionValue:"P1"}]}){nodes{number title}}}}'
# read on an issue
gh api graphql -f query='{repository(owner:"OlisDevSpot",name:"tri-pros-website"){issue(number:<n>){issueFieldValues(first:10){nodes{... on IssueFieldSingleSelectValue{name field{... on IssueFieldSingleSelect{name}}} ... on IssueFieldNumberValue{value field{... on IssueFieldNumber{name}}}}}}}}'
```

## The ready queue

What a session or a loop may pick up next (owner 2026-11-30). An issue is ready when all of these hold:

- open, and not type `Epic` (nor a wayfinder map)
- labelled `ready-for-agent`
- no open blocker
- no assignee

```bash
bash scripts/ready-queue.sh          # pick order, one line per issue; --json for a loop
```

The script prints each issue's type: `Docs` means work on `main`, anything else means a lane. Ready issues are taken by `Priority` (`P0` first, none last), then oldest first. The claim is the first write: assignee, then Project 3 Status. A plan inside an epic is ready on its own terms; the epic's state never gates it.

## Plan readiness

`/to-tickets` labels every ticket `ready-for-agent` by default. Here each plan it opens under an epic is rated instead (owner 2026-11-23):

- The plan's body ends with `**Confidence: N/10**` and one line on why: how sure a fresh session can build it from what it has, against the epic.
- 8/10 or higher: `ready-for-agent`, once the owner has given it a priority. Below: `needs-info`, with the open questions under `## Open questions` in the body.
- A `needs-info` plan is shaped before its lane opens: `/grill-with-docs #n` against the epic, `/to-spec #n`, its tasks into its tracker, `/stress-test-plan`, then `ready-for-agent`.
- The owner can move any plan either way when approving the breakdown.

## Handoff

A lane's handoff lives on its issue (owner 2026-12-01), so the next session finds it where it finds the work.

- **One comment**, opening with `## Handoff`, written by `session-capture` at session end and edited in place by each later session: there is one current handoff, and GitHub keeps the comment's history. It says what is done, what is next, what is waiting on Oliver, and the branch with its last commit.
- **Work with no lane** (docs, skills and hooks on `main`) hands off through the status block of its tracker.
- No loose handoff file, and no handoff in an issue body.

```bash
id=$(gh api repos/OlisDevSpot/tri-pros-website/issues/<n>/comments --paginate --jq '[.[] | select(.body | startswith("## Handoff"))][0].id // empty')
[ -n "$id" ] && gh api -X PATCH repos/OlisDevSpot/tri-pros-website/issues/comments/$id -F body=@<file> --jq .html_url \
  || gh issue comment <n> --body-file <file>
```

## Project 3 Status (in flight only)

```bash
item=$(gh project item-add 3 --owner OlisDevSpot --url <issue-url> --format json --jq .id)
read -r field opt < <(gh project field-list 3 --owner OlisDevSpot --format json \
  --jq '.fields[] | select(.name=="Status") | "\(.id) \(.options[] | select(.name=="In Progress") | .id)"')
gh project item-edit --id "$item" --project-id PVT_kwHOCqZfGM4BSgDZ --field-id "$field" --single-select-option-id "$opt"
```

Look option ids up by name as above; don't hard-code them. `item-add` returns the existing item when the issue is already on the board.

- Claimed and its worktree exists: `In Progress`. The "Pull request linked to issue" automation also sets `In Progress`, so opening a draft PR leaves it there.
- PR ready for the owner: `In Review`, set by hand until `/ship-lane` (#374); nothing else moves it there.
- Merged into `main` with `Closes`: nothing to do; closing sets `Done`, and `Done` means on prod.
- **A `Docs` issue** has no PR, so every move is by hand: `In Progress` at the claim, `In Review` when it is built and waiting on Oliver's read, and once he accepts it, a `Closes #<n>` in a commit pushed to `main` closes it and sets `Done`.
- Merged with `Refs` (a lane that keeps going, or a plan PR into its epic branch): the work is not finished or not on prod, so set it back to `In Progress` by hand. The project's "pull request merged" automation sets `Done` on such a merge until #377 turns it off.

## Branches and PRs

- Branch names, and which changes take no branch: `docs/agents/shipping.md` (Open the lane, Changes that take no lane). The number in the branch is how a session finds its issue.
- A PR body opens with `Merge with: Squash` or `Merge with: Merge commit`, then `Schema change: yes / no` (`.github/pull_request_template.md`). Which method, and when a schema change needs Oliver's prod step: `docs/agents/shipping.md` (PR).
- PR body carries `Closes #<n>` for every issue it finishes, one keyword per issue (`Closes #308, closes #356`), so merging into `main` closes them. A PR that ships part of a lane that keeps going carries `Refs #<n>` instead, and the issue stays open.
- A plan PR into its epic branch carries `Refs #<plan>`: GitHub closes issues only on merges into the default branch. The epic's checkpoint PR carries `Closes #<plan>` for every plan it ships, plus `Refs #<epic>`, so a closed plan is on prod. Nobody closes a plan by hand.

## What each step writes

The flow's twelve steps are the sections of `docs/agents/shipping.md`. Each one keeps the issue in step:

| Step | GitHub write |
|---|---|
| Capture and triage | Issue created as `needs-triage` + category. `/triage` sets the readiness label; a small issue gets an agent brief comment |
| Shape | `/to-spec` writes the spec file and the short body that links to it. `/wayfinder` opens a map issue instead |
| Slice | On an epic, `/to-tickets` opens one sub-issue per plan with `blocked_by` links, rated as in **Plan readiness**. On a plan, the tasks go in its tracker and the plan becomes `ready-for-agent` |
| Open the lane | Assignee; Status `In Progress`; branch `{type}/{n}-{slug}`. Never on an epic |
| Build | Comments at milestones only. Draft PR with `Closes #n` or `Refs #n` |
| Verify, PR | Status `In Review`. The PR and the issue link to the lane's board page, where the review flows live; they hold no copy |
| Review | Each decision becomes a ruling or requirement row (**Specs and trackers live in files**, Rulings). A bug found in review: a new issue linked to the PR. Approach rejected: PR back to draft with a comment saying why |
| Merge | Automatic on merges into `main`: `Closes` closes the issue and sets `Done`. A plan PR into its epic branch closes nothing; its plan closes when the checkpoint PR merges |
| Catch up | Confirm the issue closed (after a `Refs` merge, Status back to `In Progress`); reopen an epic the merge closed; check the epic's sub-issue progress; report issues whose `blocked_by` reached 0 |
| Learn | Each `/retro` finding becomes a guard in the lane's PR or a `chore` issue labelled `needs-triage` |

## Pull requests as a triage surface

**PRs as a request surface: no.** _(Set to `yes` if this repo treats external PRs as feature requests; `/triage` reads this flag.)_

## When a skill says "publish to the issue tracker"

Create a GitHub issue as above, or write into the work's existing issue when one exists.

## When a skill says "fetch the relevant ticket"

Read it as in **Read** above.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a single issue with **child** issues as tickets.

- **Labels**: the `wayfinder:*` labels below are not in the repo yet (#377 creates them); `gh issue create --label` fails on a missing label.
- **Map**: one issue labelled `wayfinder:map`, holding Destination / Notes / Decisions so far / Not yet specified / Out of scope.
- **Child ticket**: a native sub-issue of the map (see **Epics and sub-issues**), labelled `wayfinder:<research|prototype|grilling|task>` and nothing else. Maps and their tickets carry no triage labels and no Project 3 Status.
- **Blocking**: native dependencies (see **Blocking**).
- **Frontier**: the map's open sub-issues with `blocked_by` 0 and no assignee; first in map order wins.
- **Claim**: `gh issue edit <n> --add-assignee @me`, the session's first write.
- **Resolve**: comment the answer, close the ticket, append a one-line gist + link to the map's Decisions so far.
