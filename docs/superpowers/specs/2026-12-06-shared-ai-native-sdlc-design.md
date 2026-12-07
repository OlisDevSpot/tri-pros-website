# One AI-native SDLC for every project — design

Shaping, not built. A sub-topic of epic #315 (AI-native SDLC) until the owner decides where the shared work's own epic lives.

> **Status**
> - Stage: grilling (owner and the #315 home session, from 2026-12-06)
> - Done: the first round of rulings, GS1 to GS8 below
> - Next: the step-by-step comparison of tri-pros-website and amended-path, merged into one set of requirements per step, with the Orca feature that carries each step
> - Open: where the shared source lives and how a project picks up a change; how the shared source's own changes are reviewed; where this work's epic lives; the migration of both projects and of #315's open issues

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

## What the mechanism must work with (checked 2026-12-06, Claude Code docs)

- A Claude Code plugin from a private GitHub marketplace carries skills, hooks (`SessionStart`, `PreToolUse` on Bash), agents, MCP servers and `bin/` executables. A plugin hook gets `CLAUDE_PLUGIN_ROOT` and `CLAUDE_PROJECT_DIR`, so shared code can read per-project settings.
- A plugin does not carry deny rules or always-loaded instructions; those stay in the repo (`.claude/settings.json`, `.claude/rules/`, or an `@` import in `CLAUDE.md`).
- A project cannot switch off one skill or hook of a plugin, only the whole plugin. A project's own skill sits beside a plugin's, under a different name.
- A project's `enabledPlugins` entry does not install the plugin by itself; each machine installs it once, or managed settings do. Auto-update for a private marketplace is off by default and can be turned on. No `version` in the plugin means projects follow the latest commit.
