# One AI-native SDLC for every project — design

Shaping, not built. A sub-topic of epic #315 (AI-native SDLC) until the owner decides where the shared work's own epic lives.

> **Status**
> - Stage: grilling (owner and the #315 home session, from 2026-12-06)
> - Done: the first round of rulings, GS1 to GS8 below · the flow as a decision tree, GS9 to GS13 (2026-12-18)
> - Next: the owner's answers to the open questions under "The flow as a decision tree"; then the step-by-step comparison of tri-pros-website and amended-path, written straight into node files: one merged set of requirements per step, with the Orca feature that carries each step
> - Open: where the shared source lives and how a project picks up a change (asked 2026-12-06 with a recommendation, never answered; it now blocks GS13); how the shared source's own changes are reviewed; where this work's epic lives; the migration of both projects and of #315's open issues

## What the owner asked for

1. **One flow for every project.** tri-pros-website, amended-path and every later project develop, review and ship software the same way, from one shared source. A change there reaches every project: it flows down, one source of truth.
2. **One language for the stack.** Nearly every app here is Neon, Drizzle, Postgres, Next.js and shadcn. The shared source carries a common vocabulary and conventions for that stack too.

The framing (owner, 2026-12-06): "not defensively". This formalizes the flow already designed, written down and about 85% built: compare the two projects' approach step by step (triage, shaping, planning, building, the review loop that proceeds or goes back to building on its gates, shipping), merge each step's requirements, and standardize running it through Orca.

## Why now

amended-path took a copy of tri-pros-website's flow on 2026-12-03, and in three days the two copies drifted both ways. Every one of the twelve files they share differs. amended-path built a four-reviewer `/pre-ship`, a push guard for `main`, a ready-queue script, a PR-check workflow and tests. tri-pros-website built the SDLC board, review flows, `pnpm review` and different Verify steps. The drift check (`scripts/check-flow-drift.mjs`) is the same code in both with different settings: the pattern this design generalizes.

## Rulings

| ID | Ruling | Decided |
|---|---|---|
| GS1 | **Reach.** The shared flow reaches every session that works a project: this laptop, cloud sessions, a remote Orca host, CI, and later another developer's machine. A repo brings its flow with it. `~/.claude` keeps only the owner's personal rules. | owner, 2026-12-06 |
| GS2 | **Propagation.** A project follows the latest shared flow by default; it may pin a version while it needs to (a launch, say). The drift check reports a project that is behind. | owner, 2026-12-06 |
| GS3 | **The split.** Shared: the steps, what each step writes to issues and PRs, triage labels, issue forms, the PR template's skeleton, the guards (commit gate, push guard for `main`, the lane-context hook, the deny list), the flow skills (`/ship-lane`, `/finish-merge`, `/orient`, `/stress-test-plan`, `/pre-ship`, `/add-lane`), the flow scripts (catch-up, ready queue, drift check), the Orca setup, and the SDLC vocabulary. Per project, as settings the shared flow reads: the repo and Project ids, the Verify list, extra hard-gate domains (patient information, outbound sends), project-only skills, business rules and the domain glossary. A project fills its settings and never edits a shared file; a rule that should change for everyone changes in the shared source. | owner, 2026-12-06 |
| GS4 | **One epic shape.** Each epic has a home worktree, `.worktrees/Epic-<name>` on its epic branch, the Orca parent of its plan lanes (amended-path's shape; tri-pros-website's R1.1 changed to it the same day). Whether a plan may go straight to `main` is a per-project setting: amended-path yes until launch, tri-pros-website no. | owner, 2026-12-06 |
| GS5 | **The review gate before the owner.** One shared `/pre-ship` (fresh read-only reviewers, findings back to the builder, rounds until all approve or the cap is reached), with each project naming its reviewer lenses. In tri-pros-website it replaces the plain `code-review` step. | owner, 2026-12-06 |
| GS6 | **The stack language carries only enforceable things,** in this order: a stack glossary (module, entity, service, DAL, provider, action config, data view), a shared ESLint config over `@antfu/eslint-config` with rules for the layering, then scaffolds. A shared helpers package and a version baseline come once a second project needs them. A convention file is deleted once its rule is enforced. Raw material: tri-pros-website's `docs/adr/` and `docs/codebase-conventions/`. | owner, 2026-12-06 |
| GS7 | **Order.** The SDLC part first, as its own epic. The stack language second, once tri-pros-website and amended-path run on the shared flow; it reuses the same home and propagation. | owner, 2026-12-06 |
| GS8 | **Not defensive.** The work formalizes the existing flow and standardizes it through Orca; it is not a hedge against drift. Mechanism choices serve that. | owner, 2026-12-06 |
| GS9 | **The flow is a tree.** Each step is a node, and each node is itself a small tree: its gates, its if-then branches, and the preconfigured thing each branch starts. A session at a node asks "Where are we? What are we doing? Is there some sort of filter or gate? What are we supposed to do here?" and the node answers; the session does not work it out from prose. | owner, 2026-12-18 |
| GS10 | **The tree's source is data.** One data file per node and per module is the source, and `shipping.md` is generated from them. Until the generator exists, `docs/agents/shipping.md` stays the one home of the steps in tri-pros-website (its rulings FU1 and FU6). | owner, 2026-12-18 |
| GS11 | **Modules, and five reviewer agents.** A module is a tree that any node or any skill calls by name, so a skill never restates it; the owner's first example is visuals: "we want to create or tap into/edit a Claude AI artifact and that should be a standard". Preconfigured agents are the five reviewers of tri-pros-website's R3.5 (security, performance, UI/UX, business rules, coding conventions), each with its own knowledge and memory, improving over time. Everything else (visuals, Verify, a decision put to the owner) is a module the working session runs itself, keeping its context. | owner, 2026-12-18 |
| GS12 | **The picture.** The tree is drawn as the SDLC board's Flow tab, as a board the owner pans around, in place of the list drawn from `shipping.md`. It is drawn from the node files and never edited on the board. | owner, 2026-12-18 |
| GS13 | **Global from the start.** The tree, the modules and the agents are built in the shared source, not in tri-pros-website first. Where that source lives is still open (GS1 rules out `~/.claude`). | owner, 2026-12-18 |

## What the mechanism must work with (checked 2026-12-06, Claude Code docs)

- A Claude Code plugin from a private GitHub marketplace carries skills, hooks (`SessionStart`, `PreToolUse` on Bash), agents, MCP servers and `bin/` executables. A plugin hook gets `CLAUDE_PLUGIN_ROOT` and `CLAUDE_PROJECT_DIR`, so shared code can read per-project settings.
- A plugin does not carry deny rules or always-loaded instructions; those stay in the repo (`.claude/settings.json`, `.claude/rules/`, or an `@` import in `CLAUDE.md`).
- A project cannot switch off one skill or hook of a plugin, only the whole plugin. A project's own skill sits beside a plugin's, under a different name.
- A project's `enabledPlugins` entry does not install the plugin by itself; each machine installs it once, or managed settings do. Auto-update for a private marketplace is off by default and can be turned on. No `version` in the plugin means projects follow the latest commit.

## The flow as a decision tree (2026-12-18)

What the owner asked for: the flow "as separate trees, essentially, where each node is a tree of logic, decision, and predictable nature for that step", with "if-then branching and the standardized approach for using repeatable AI flows for each branch and node"; "standardizing the different agents that we have so that their tasks are repeatable and predictable", each with "a preconfigured structure and knowledge base per agent, including memory and self-improvement over time". Rulings GS9 to GS13 above. Everything below is Claude's proposal, not ruled.

### Proposed shape

- **A node's fields:** `enter_when` (facts only: issue type, labels, fields, Status, PR state; tri-pros-website's EP3), `gate`, `run` (modules, agents, skills), `branches` (each an `if` and a `then`: another node, a module, or the owner), `writes` (what the step writes to issues and PRs), `exit_to`. A module has the same fields without `enter_when`.
- **Per-project slots:** a node names a slot where projects differ (the Verify commands, the hard-gate domains, the reviewer knowledge), and the project's settings file fills it (GS3).
- **Format:** JSON. The commit gate runs without `node_modules`, and Node reads JSON with no dependency; YAML would need one.
- **The first modules:** Visual (is the artifact tool on in this chat; find the existing artifact by its name and edit it, else create it; small mocks inline), Review (the five reviewers, the rounds, a fail back to Build), Verify, Ask the owner, Docs to `main`, Schema change.
- **An agent:** one definition file, one ledger, one fixed output (pass or fail with notes). `convention-auditor` in tri-pros-website is the pattern. A reviewer's method is shared; its knowledge of one project (the business rules above all) is a slot.
- **Self-improvement:** something the owner catches that a reviewer passed becomes a ledger entry at `/retro`, checked against the code before it is kept.
- **"Where are we":** the SessionStart hook, which already names a session's lane, also names its node and that node's gate, from the same facts as `enter_when`.

The Review node as an example:

```json
{
  "id": "review",
  "enter_when": ["verify passed", "pr open", "builder's own code review done"],
  "gate": "all five reviewers pass",
  "run": [{ "module": "review" }],
  "branches": [
    { "if": "a reviewer fails", "then": "build", "with": "that reviewer's notes" },
    { "if": "all pass", "then": "owner", "writes": "Status: In Review" },
    { "if": "the PR touches the schema or business logic", "then": "owner", "with": "a deeper look at what changed there" }
  ],
  "exit_to": "merge"
}
```

### Proposed order

1. The node and module format, and the generator that writes `shipping.md` from it; the twelve steps moved in with no rule changed, the tri-pros-website and amended-path differences as slots.
2. The Visual module, and the Flow tab drawn as the tree.
3. The Review module and the four reviewers not yet built.
4. The node in the SessionStart hook, and the retro-to-ledger loop.

### Open, for the owner

- **The home of the shared source.** Asked on 2026-12-06 and not answered: one private repo whose files are copied into each project (recommended then: one mechanism, works in Orca, the cloud and CI), or a Claude Code plugin plus a sync command for what a plugin cannot carry. Nothing global can be built before this.
- **The review loop and GS5.** Whether the Review module is the shared `/pre-ship` of GS5 (rounds until all approve, amended-path caps them at three), with the five reviewers as the shared default and a project adding its own (patient information for amended-path).
- **The Flow tab and other projects.** The SDLC board exists only in tri-pros-website. Whether the tree's picture is that board's tab showing one project, or a page every project gets.
- **Who writes a ledger.** The agent as it works (as `convention-auditor` does today), or only `/retro`.
