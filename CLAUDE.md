# CLAUDE.md

Auto-loaded every session. Address book + commands. Keep it short.

## Working principles (non-negotiable)

**The code is the source of truth.** Read the implementation, not a description of it. Prose about how the code works drifts. Do not write new `DOCS.md` files or convention docs; encode rules in schemas, guards and helpers. A plan or spec is deleted once it ships (git history keeps it); the docs it alone depended on go with it. Executed plans were pruned 2026-09-23 after a per-file audit; what remains under `docs/` is live, pending, or still cited by pending work.

**Trust but verify.** Before quoting any rule from a doc, memory, or comment, check the code still matches. If it doesn't, STOP and tell the user: "⚠️ Stale ref — `<doc>:<line>` says `X`, but code at `<path>` does `Y`." Favor the code; propose the doc fix. Never silently work around drift.

**Comments say why, never what.** No file banners, no restating the adjacent code, no citations of plans, specs, tasks, or docs from code. A comment earns its place only for a non-obvious reason, an external constraint (API quirk, statute, browser bug), or a trap.

## Commands

```bash
pnpm dev              # Dev server behind a router: stops after DEV_IDLE_MIN idle (5), wakes on the next request, restarts above DEV_MEM_LIMIT_GB (6). Use the PORT URL; the :PORT+1000 line in Next output is internal.
pnpm review <branch|folder>   # Point the review slot (.worktrees/review, :3001) at a lane's latest commit; Oliver's dev server there shows it. Run it from the main checkout
pnpm dev:mobile       # Dev + ngrok tunnel + QR (mobile testing)
pnpm tunnel           # ngrok tunnel only
pnpm lint             # ESLint
pnpm tsc              # Type-check (NEVER pnpm build unless explicitly asked)
pnpm db:push:dev      # Push schema to dev DB (prod = explicit db:push:prod, only when asked)
pnpm db:reset:dev / db:seed:dev
pnpm db:refresh:dev [--dry-run]   # dev DB ← Neon reset from parent + scrub (no children allowed on the dev branch)
# Scripts target the prod DB ONLY via DRIZZLE_TARGET=prod — never NODE_ENV (see src/shared/config/server-env.ts).
pnpm push:test --to <email> --title "..." [--body "..."] [--navigate /path]
```

**Only Oliver starts a dev server.** No session or subagent runs `pnpm dev`, `pnpm dev:mobile` or `next dev`. If a task needs the server and the port does not answer (`ss -ltnp`), stop and ask Oliver to start it. `permissions.deny` in `~/.claude/settings.json` blocks the commands.

Package manager: **pnpm**. Path alias: `@/` → `src/`.

## Where to find things

**Engineering (kept only where code cannot carry it, or pending work still cites it)**
- `docs/adr/` — why: 0001 entity actions · 0002 entity server system · 0003 service/provider tiers · 0004 proposal/contract independence · 0005 JSONB vs column vs child table · 0006 dev on Turbopack, server SDKs unbundled, realtime only in the meeting flow · 0007 plans and specs stay files, their issues point at them
- `docs/codebase-conventions/` — cross-cutting rules that pending plans still cite. Verify each against the code before asserting it; delete a file when the plan that cites it ships.
- `src/**/DOCS.md` — business-rule notes that survive only where a pending spec or plan cites them (proposals core, meetings, customers, applications, projects, construction, media, notion, meta, trpc, proposal-flow, funnels, lead-sources, file-optimization, twilio). Same rule: verify against code, delete when the citing work ships, never add one.
- `GLOSSARY.md` and `docs/ubiquitous-language.md` — domain terms (two glossaries today; merge pending)
- `DESIGN.md` (root: tokens, ladder, states) · `PRODUCT.md` (audiences) · `docs/design-system/` (app-wide constitution, anti-slop checklist, `theme-conventions.md`: which token to use, with examples and a self-check; read before any colour, surface, edge or state work)
- `docs/ui-design-playbook.md` + `docs/how-to/ui-exploration.md` — the UI process behind `/ui-exploration`

**Business content (not engineering)**
- `docs/README.md` — index of `docs/sales/`, `docs/proposal/`, `docs/company/`, `docs/customer/`, `docs/programs/`, `docs/marketing/` (`showcase-offer.md` is THE Showcase offer), `docs/seo/`

**Planning**
- `docs/plans/` — live epic trackers, standing contracts and ledgers, research that open work cites, and the VoIP epics. `docs/superpowers/specs|plans/` — pending, partial, or in-progress designs and plans only. Delete a plan when it ships.
- `/orient <path|words>` — verified orientation on a plan or epic tracker (tasks vs tree, plan vs git, requirements vs delta), a briefing on the lane's board page, and the structured status block written back; `session-capture` writes the same block at session end so `/orient <path>` is a fresh session's whole prompt.

**Session memory**
- `memory/MEMORY.md` — auto-loaded index; `reference-github-workflow.md` for ops details

## Mobile testing

`pnpm dev:mobile` runs dev + ngrok + QR. Static tunnel: `destined-emu-bold.ngrok-free.app`. Auth and OAuth work via `APP_HOSTS` in `src/shared/config/roots.ts` (single source of truth for valid hosts).

**One ngrok at a time** (free plan). **Webhooks** route to whichever worktree holds the tunnel.

Per-worktree port via `.env.local` (gitignored): `PORT=3001`. `pnpm dev` and `pnpm tunnel` honor it.

DevTools mobile viewport: Chrome `Cmd-Shift-M` / Safari Develop → Responsive Design Mode. When ngrok isn't enough, use Vercel Preview Deploys (real HTTPS per PR).

## GitHub workflow

One issue = one lane = one worktree branch = one PR. `main` is prod. GitHub issues are the record of all work. "(you)" = Oliver types the command.

**The steps live in `docs/agents/shipping.md`**: one section per stage below, the merge method per PR, what takes a lane and what goes straight to `main`. It wins over any older plan, spec or memory.
What each stage writes to issues and PRs: `docs/agents/issue-tracker.md`. The rulings behind both: `docs/plans/2026-11-29-dev-cycle-epic.md` (epic #315).
The board's Flow tab draws `shipping.md`; its Skills tab lists the skills in stage order.

1. **Capture and triage:** an issue form or `gh issue create`, then `/triage` (you).
2. **Shape:** `/grill-with-docs` then `/to-spec` (you); `/wayfinder` (you) for a foggy epic.
3. **Slice:** `/to-tickets` (you): plans as sub-issues, every order a blocked-by link, `ready-for-agent` only with an owner-set priority; `/stress-test-plan` checks the plan.
4. **Open the lane:** one issue from the ready queue (`docs/agents/issue-tracker.md`), a worktree and branch off `origin/main` (or the epic branch), Status `In Progress`, a board row.
5. **Build:** `/implement #N` (you); draft PR at the first working screen.
6. **Verify:** lint, tsc, tests, Playwright and review flows on the preview.
7. **PR:** the template's `Merge with:` and `Schema change:` lines; Status `In Review`.
8. **Review** and 9. **Merge:** Oliver, on the iPad preview, with the method on the PR's `Merge with:` line.
10. **Release** and 11. **Catch up:** prod deploys; merge the base into the branch; the lane keeps going or ends.
12. **Learn:** `/retro` (you). `session-capture` at session end; `/handoff` (you) at any stage.

**One skill per job.** Shaping = `/grill-with-docs`; plan = its tracker file (an epic's plans are its sub-issues); build = `/implement` with `mattpocock-skills:tdd`; debugging = `mattpocock-skills:diagnosing-bugs`; review = `mattpocock-skills:code-review`. In this flow they take the place of superpowers brainstorming, writing-plans, subagent-driven-development, executing-plans, test-driven-development and systematic-debugging, of `/grill-me`, `/ponytail-review`, the convention-auditor and the built-in `/code-review`. `/implement-spec` is unused: epics ship plan by plan.

- **Board / issues:** lane status lives on the lane board https://claude.ai/artifact/7D8kgccA7iy6f8ATWzLdqS (each session keeps its row current; the SessionStart hook says how) · issues: https://github.com/OlisDevSpot/tri-pros-website/issues, the record of all work (see Agent skills below) · in flight: https://github.com/users/OlisDevSpot/projects/3 · board IDs, automations: `memory/reference-github-workflow.md`

## Agent skills

### Issue tracker

GitHub issues are the record of all work; specs and trackers are committed files the issue body links to (ADR-0007), an epic is the `Epic` issue type, order is blocked-by links, readiness in labels, flight in Project 3 Status. See `docs/agents/issue-tracker.md`.

### Triage labels

Matt Pocock's five state labels plus `bug` / `enhancement` / `refactor` / `chore`; `area:*`. Priority, touches-schema and plan confidence are issue fields (`docs/agents/issue-tracker.md`, Issue fields); a priority is required before `ready-for-agent`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/`. See `docs/agents/domain.md`.

## Who we are

**Tri Pros Remodeling** — Southern California residential construction & remodeling. Small specialized team. Sales edge: human-psychology-driven approach to customer needs.

**Revenue model**: leads from telemarketing + social → in-home meeting → proposal → e-signature → project. Sales playbooks in `docs/sales/`; company overview in `docs/company/overview.md`.
