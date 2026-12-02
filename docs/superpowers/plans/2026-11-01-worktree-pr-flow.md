# Worktree → PR Flow Implementation Plan

> **Status**
> - Stage: building · T1 done 2026-11-23 (Step 2 moved to T3 and the cut kept to dev by WF14; Step 6 dropped, WF15) · WF8 and WF14 updated in place on #311 · T12, T13, T14 partly done · WF16 (2026-11-24): docs go straight to `main` · SC2–SC4 (2026-11-30): checkpoint PRs merge with a merge commit, the ship steps live in `docs/agents/shipping.md` · CI's `next build` ran out of memory 2026-11-24: Build gets a 6 GB heap (#343, PR #344)
> - Built on: `origin/main` (no lane branch) · Verified at: `origin/main@295154357` (2026-11-23) · page: https://claude.ai/artifact/7D8kgccA7iy6f8ATWzLdqS#lane-dev-flow
> - Done: T0 (#289) · T1 (prod protected; `NEON_PROD_ENDPOINT_ID` in `.env` + Vercel Preview/Production; dev's `neondb_owner` password cut and the new address in `.env`, every worktree `.env`, Vercel Preview `DATABASE_URL`, the Actions secret `DATABASE_URL`) · T12 Steps 1–3 (#293, #294; no vercel.app wildcard) · T13 port claim · T14 per-checkout pre-commit gate, pre-ship retired, lane rules in CLAUDE.md (#295, #296)
> - Next (WF9, order updated 2026-11-24):
>   1. T5: the prod-endpoint guard, and the eight scripts that open `DATABASE_URL` themselves move onto `@/shared/db`. This closes a live risk: every local `.env` holds prod, with the full owner login, under `DATABASE_URL`.
>   2. Then T7 (prod-script Action) and T7a (one `.env`, one rotation command, loud CI DB check).
>   3. Then T7b: the WF8 rename in one change.
>   4. Then T9 → T2–T3 → T3a → T4, T6 → T8 → T10 → T12 rest → T15 → T16.
>
>   The lane-linking plan (WF13) is not written yet.
> - Open: the four `wt/*` copies still log in with prod's password until T3a (WF14, accepted) · `trade-scenes` `.env` still holds the R2 pair main used before RF0 (2026-10-20), which `R2_TOKEN` no longer derives; main's pair is current (owner to confirm in Cloudflare; T7a Step 1 links it) · WF12 Vercel token home (blocks the lane-linking plan's `link`) · T10's removal of four non-`db:*` prod scripts not in the spec (owner OK) · Lane copy / Review slot not in `GLOSSARY.md` (owner to agree the terms; Lane is defined)
> - Blocked: none

## Rulings

WF = Worktree Flow: the owner's rulings on this plan. Each one is a `Ruling WF<n>:` comment on [#311](https://github.com/OlisDevSpot/tri-pros-website/issues/311), their one home; a new ruling is a new comment there. A ruling the owner changes is edited in place: the new text takes the ruling's place under the same id, and the old text stays below it, struck through and marked **Deprecated <date>** (owner 2026-11-23).

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One idea = one Orca worktree (own port, own scrubbed Neon branch) = one PR with a signed-in Vercel preview; `main` mirrors prod; no full prod credentials on any local machine, and no copy can reach real people or live files.

**Architecture:** Neon branch lifecycle moves from `scripts/dispatch.sh` into a small TypeScript CLI (`pnpm wt:db`); the lane-linking plan (WF13) calls it from lane creation and Orca's archive hook. Production is a protected Neon branch, so every copy gets its own password. Schema changes become Drizzle migrations applied by a `vercel-build` script under an advisory lock (prod on production deploys; previews on their lane copy arrive with the lane-linking plan). Prod is reached in full only by Vercel production and an owner-approved `workflow_dispatch` Action; locally `DRIZZLE_TARGET=prod` reaches prod only as the `photos_writer` login. Sign-in on any host goes through better-auth's `oAuthProxy` via the one registered prod callback.

**Tech Stack:** Next.js 15 on Vercel, Neon API v2 (Launch plan), drizzle-kit 0.31.8 / drizzle-orm 0.45.1, better-auth 1.6.9, GitHub Actions, Orca (`orca.yaml`), tsx scripts with `node:assert`.

**Spec:** `docs/superpowers/specs/2026-11-01-worktree-pr-flow-design.md` (amended 2026-11-02 after `/stress-test-plan`)

## Global Constraints

- Package manager `pnpm`; path alias `@/` → `src/`. Never `pnpm build` locally. Verify with `pnpm lint && pnpm tsc`, plus `pnpm exec eslint <each new or edited file under scripts/ or at the repo root>`: `pnpm lint` is `next lint`, which never lints `scripts/` or `drizzle.config.ts`.
- Tests follow the repo idiom: `scripts/verify-*.ts` using `node:assert/strict`, run with `pnpm tsx scripts/verify-<name>.ts`, printing one `✅ …` line on success.
- Scripts import `./lib/load-env` FIRST, inside the reasoned `perfectionist/sort-imports` disable block (memory `feedback-scripts-load-env.md`).
- Comments say why, never what. No new `DOCS.md` files.
- Stage and commit by explicit path only (`git add -- <paths>`; `git commit -- <paths>`); never `git add -A`, `stash`, `reset --hard`, `checkout .`, `--amend`. `drizzle.config.ts` is CRLF: edit it with the Edit tool and check `git diff --shortstat` stays small. The Claude pre-commit hook takes ~110 s of a 120 s budget: batch commits.
- Every outward action (GitHub settings, repo visibility, Vercel settings, Google Cloud, Neon console, running the prod-script Action) is confirmed with the owner first, each time. Every step that creates, resets or deletes a Neon branch, or runs SQL against any database, runs only after the owner says "run" for that step ("go ahead" on the plan is not that). Resetting the owner's dev data (`db:refresh:dev`) needs its own explicit OK: their hand-edited dev fixtures go with it.
- Each phase ships as its own branch + PR off `origin/main`. Scripts, CI and docs tasks (T2–T4, T7, T9, T10, T15) branch in the main checkout with `git switch -c <type>/<slug>`, no worktree (memory `feedback-no-worktree-for-non-app-work`); app tasks (T5, T6) take a worktree via Orca. Merge `origin/main` into the branch, never rebase or force-push.
- Agents never merge a PR and never push code to `main`; the owner merges with the method on the PR's `Merge with:` line (`docs/agents/shipping.md`, PR; ~~the owner squash-merges~~ Deprecated 2026-11-30 (ruling SC2, `docs/plans/2026-11-29-ai-native-sdlc-epic.md`)). Docs-only changes go straight to `main` and are merged into every worktree (WF16). Only Oliver starts a dev server: any step that needs one names him as the actor. No DB writes for visual testing.
- App tasks pass the preview Playwright check in `docs/agents/shipping.md` (Verify) before they reach the owner.
- Full prod writes only from: Vercel production deploys (migrations) and the prod-script Action. Locally `DRIZZLE_TARGET=prod` reaches prod only as `photos_writer`. Unset never means prod.
- Neon branch names: lane copies `wt/<slug>`. Migrations, scrubs and the advisory lock use the unpooled URL (`unpooledUrl`, Task 2); the pooled URL is only for the running app.
- Scrub is fail-closed: a branch whose scrub fails is deleted and the command exits non-zero.
- Migrations run through `migrateDb(url)` (Task 9), never `drizzle-kit migrate`: `drizzle.config.ts` loads `.env.local` with `override: true`, which beats any URL passed in.

## Review Focus

1. **Scrub fails partway** (bad statement, dropped connection) → branch deleted, `wt:db create` exits 1, no `DATABASE_URL` written, and the app in that worktree refuses to boot. Test in Tasks 3 and 7b.
2. **Setup re-run on a half-made copy** (setup killed after the fork, before the scrub) → the copy has no scrub marker, so it is deleted and forked again; a clean copy is reused and still migrated; a lane whose `.env.local` already names a live copy keeps it. Test in Task 3.
3. **A database with no baseline** (prod before T9 Step 5, a hand-made copy) → `migrateDb` refuses with a plain message and runs no SQL file. Test in Task 9.
4. **Two PRs' migrations merged out of order** (an added journal entry older than `main`'s newest) → CI fails with a plain message; nothing reaches prod. Test in Task 10.
5. **Odd git branch names** (`feat/Filters_Grouping`, `feat/a_b` vs `feat/a-b`, 80+ chars, detached HEAD) → distinct, valid Neon names; an empty name is refused. Test in Task 2.
6. **CI with the prod-endpoint guard on** (no `VERCEL_ENV`; `.env.ci` carries `NEON_PROD_ENDPOINT_ID`; the `DATABASE_URL` secret is development) → the PR Checks build stays green. Check in Tasks 5 and 7b.
7. **The laptop fallback onto prod** (no `DATABASE_DEV_URL`, `.env`'s `DATABASE_URL` on prod, `DRIZZLE_TARGET` unset) → refused before any connection opens. Test in Task 5.

---

### Task 0: Transition — drain local main (owner-led)

**Files:** none created; working tree only.

- [ ] **Step 1:** Run `/pre-ship` on the 177 local commits plus the dirty tree. Owner decides per item: ships, moves to a branch, or is dropped. Dirty today: `.claude/agents/knowledge/convention-auditor-ledger.md`, `.claude/settings.json`, `.claude/skills/pre-ship/*`, `CLAUDE.md`, `docs/adr/0006-…`, two modified plans/epics, `scope-phase-list.tsx`, and untracked `orca.yaml`, `.worktreeinclude`, four specs/plans (this spec and plan included).
- [ ] **Step 2:** Push the approved result to `origin/main` (owner confirms the push). Verify `git rev-list --count origin/main..main` → `0` and `git status --short` is empty (or holds only items the owner moved aside).
- [ ] **Step 3:** For each existing worktree (`edit-proposal-layout`, `filter-grouping-fields`, `issue-285`, `trade-scenes`, `perf-baseline`, `perf-profile`, `stress-prod`, `prod`, `media-before`, `perf-tools`), print branch (or "detached"), commits ahead of `origin/main`, last commit date, and Neon branch if any. Owner picks: open PR / push and park / delete. Execute the picks.
- [ ] **Step 4:** Verify `git worktree list` shows only the kept worktrees, and `pnpm dispatch neon-prune` (still present) reports no orphans.

### Task 1: Lock the doors (console steps, owner-confirmed)

**Files:** owner's local `.env` (not committed). Record findings in the PR body of Task 2.

- [x] **Step 1: Neon.** Plan is Launch (verified 2026-11-02). Mark `production` **protected**. Set the project default suspend timeout so non-prod computes scale to zero. Verify via Neon API `GET /branches` → production `"protected": true`. _Done 2026-11-23: `protected: true` read back; the project default suspend is Neon's default and every compute suspends._
- [ ] ~~**Step 2: Prove copies get new passwords.** In the Neon console, create a throwaway child of production, copy its connection string, and try that password against the prod host. **Expected: authentication fails.** Delete the child. If it connects, stop and tell the owner (Tasks 2 and 11 assume new passwords).~~ **Dropped (WF14, owner 2026-11-24):** a protected branch's children get their own password from Neon; nothing re-checks it.
- [x] **Step 2a: Cut the shared password (WF14).** Reset `neondb_owner` on `development` only (prod untouched). The new address goes into the `DATABASE_DEV_URL` line of the main `.env` and every `.worktrees/*/.env`, Vercel Preview's `DATABASE_URL` (Sensitive) and the Actions secret `DATABASE_URL` (`pr-checks.yml` build). The four `wt/*` copies keep prod's password until T3a. _Done 2026-11-23 by a local script that printed yes/no only: the new password logs in to dev and prod's host refuses it; 12 of 12 `.env` copies hold it; PR Checks green again on a re-run._
- [x] **Step 3: Prod endpoint id everywhere it is needed.** Owner adds `NEON_PROD_ENDPOINT_ID=<prod endpoint id>` to local `.env` and to Vercel Preview and Production. _Done 2026-11-23 (`ep-flat-wind-afvc0zla`); worktree `.env` copies lack it until T7a links them._
- [x] **Step 4: Vercel env audit, per scope (Production, Preview).** List which of these are set, and for DB URLs which Neon endpoint they point at: `DATABASE_URL`, `DATABASE_DEV_URL`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_BASE_URL`, `NGROK_URL`, `EMAIL_DEV_OVERRIDE`, `VOIP_DEV_OVERRIDE_NUMBER`, `META_TEST_EVENT_CODE`, `QSTASH_*`, `ABLY_*`, `R2_*`, `ZOHO_*`. **Report to the owner immediately if any Preview DB URL points at the prod endpoint.** If `EMAIL_DEV_OVERRIDE` or `VOIP_DEV_OVERRIDE_NUMBER` is missing in Preview, add them (owner supplies values).
- [x] **Step 5: Canonical prod host.** `curl -sI https://triprosremodeling.com https://www.triprosremodeling.com` → note which one answers 200 without redirecting; compare with the redirect URI registered on the Google OAuth client. Record it; Task 12 uses it as `productionURL`.
- [ ] ~~**Step 6: Repo private.** Before flipping, list what depends on the repo being public (Vercel Git integration access, public links to the repo, Actions minutes). Then the owner upgrades to GitHub Pro and sets `OlisDevSpot/tri-pros-website` private. Verify `gh repo view --json visibility` → `PRIVATE`, and Vercel still deploys (push an empty commit on a scratch branch, see a preview build start).~~ **Dropped (WF15).**
- [x] **Step 7: Preview protection.** Enable Vercel Deployment Protection → Vercel Authentication for Preview, plus **Protection Bypass for Automation** (QStash/Twilio callbacks). Verify a preview URL in a logged-out browser shows the Vercel login.

### Task 2: Neon client additions and branch naming

**Files:**
- Modify: `scripts/lib/neon-api.ts` (add methods to `NeonClient`; rewrite the "(dispatch uses the same two)" comment at line 27)
- Modify: `scripts/lib/neon-refresh.ts` (add `updated_at: string` to `NeonBranch`; add `unpooledUrl`; `endpointIdFromUrl` itself moved to `src/shared/config/database-url.ts` in T5)
- Create: `scripts/lib/neon-worktree.ts`
- Test: `scripts/verify-neon-worktree.ts`

**Interfaces:**
- Produces (`neon-api.ts`, on `NeonClient`; reuse `waitForOperations`):
  - `createBranch(name: string, parentId: string): Promise<{ branch: NeonBranch, operations: NeonOperation[] }>` — `POST /branches` with `{ branch: { name, parent_id }, endpoints: [{ type: 'read_write' }] }`
  - `deleteBranch(branchId: string): Promise<NeonOperation[]>` — treats 404 as `[]`
  - `connectionUri(branchId: string, opts: { pooled: boolean, prodBranchId: string }): Promise<string>` — refuses `Refusing: <id> is the production branch` when `branchId === prodBranchId`, BEFORE any request (spec Residual risks: the scripts never fetch prod's address); then `GET /connection_uri?branch_id=…&database_name=neondb&role_name=neondb_owner&pooled=…`
- Produces (`neon-refresh.ts`, pure): `unpooledUrl(url: string): string` — strips `-pooler` from the host; migrations and the advisory lock need a session connection, which Neon's pooler (PgBouncer, transaction mode) does not hold.
- Produces (`neon-worktree.ts`, pure):
  - `neonBranchName(gitBranch: string): string` — throws on an empty or whitespace name; `wt/` + `slugify(gitBranch, { maxLen })` (`src/shared/lib/slugify.ts:5`, no parallel slug rule); appends `-<6-char hash of the raw name>` only when the slug differs from `gitBranch.toLowerCase().replaceAll('/', '-')` (so `feat/a_b` and `feat/a-b` part ways) or was truncated
  - `prodBranchId(endpoints: NeonEndpoint[], prodEndpointId: string): string` — throws if not found
  - `assertNotProdEndpoint` is not made here: Task 3 imports T5's, from `src/shared/config/database-url.ts`; its cases are tested in T5's `verify-database-url.ts`
  - `prunePlan(input: { branches: NeonBranch[], liveBranchIds: string[], now: Date, idleDays: number }): { orphans: NeonBranch[], idle: NeonBranch[] }` — only `wt/*` branches considered; liveness by Neon branch id (read from each worktree's `.env.local`)

- [ ] **Step 1: Write the failing test** `scripts/verify-neon-worktree.ts`:

```ts
assert.equal(neonBranchName('feat/filters-grouping'), 'wt/feat-filters-grouping')
assert.match(neonBranchName('feat/Filters_Grouping/'), /^wt\/feat-filters-grouping-[a-z0-9]{6}$/)
assert.notEqual(neonBranchName('feat/a_b'), neonBranchName('feat/a-b'))
assert.equal(neonBranchName(`feat/${'x'.repeat(100)}`).length <= 63, true)
assert.notEqual(neonBranchName(`feat/${'x'.repeat(100)}a`), neonBranchName(`feat/${'x'.repeat(100)}b`))
assert.throws(() => neonBranchName(''), /branch name/)
assert.equal(prodBranchId([{ id: 'ep-prod-123', host: 'h', branch_id: 'br-prod' }], 'ep-prod-123'), 'br-prod')
assert.equal(unpooledUrl('postgres://u:p@ep-dev-9-pooler.x.neon.tech/db?sslmode=require'), 'postgres://u:p@ep-dev-9.x.neon.tech/db?sslmode=require')
// connectionUri('br-prod', { pooled: false, prodBranchId: 'br-prod' }) rejects /production branch/ and the fake fetch saw no request
// prunePlan: wt/a live (id in liveBranchIds), wt/b orphan, preview/x ignored, wt/a idle when updated 20 days ago with idleDays 14
```

- [ ] **Step 2:** `pnpm tsx scripts/verify-neon-worktree.ts` → FAIL (module not found).
- [ ] **Step 3:** Implement the three `NeonClient` methods and the pure module.
- [ ] **Step 4:** Test → `✅ neon-worktree verified`. `pnpm tsc` and `pnpm exec eslint scripts/lib/neon-api.ts scripts/lib/neon-refresh.ts scripts/lib/neon-worktree.ts scripts/verify-neon-worktree.ts` clean.
- [ ] **Step 5:** Commit `feat(scripts): neon branch client and worktree naming`.

### Task 3: `pnpm wt:db` — create, delete, prune (fail-closed)

Runs after T9 Step 5 (WF9): prod carries the baseline row, so every fork inherits it and `migrateDb` applies only newer files.

**Files:**
- Create: `scripts/lib/scrub.ts` (move `scrub()` out of `refresh-dev-from-prod.ts`)
- Create: `scripts/lib/worktree-db.ts` (orchestration with injected deps)
- Create: `scripts/lib/env-file.ts` — `upsertEnvKeys(text, entries)` built from `slotEnvLocal`'s drop-and-append (`scripts/lib/review-slot.ts:83-88`, which then imports it); reads go through `dotenv.parse`, no new hand parser
- Create: `scripts/worktree-db.ts` (CLI)
- Modify: `scripts/lib/neon-refresh.ts` — audit `SCRUB_STATEMENTS`
- Modify: `scripts/refresh-dev-from-prod.ts` — import `scrub` from `scripts/lib/scrub.ts`
- Modify: `package.json` — `"wt:db": "tsx scripts/worktree-db.ts"`
- Test: `scripts/verify-worktree-db.ts`

**Interfaces:**
- Consumes: Task 2 `NeonClient` methods, `neonBranchName`, `prodBranchId`, `assertNotProdEndpoint`, `prunePlan`, `unpooledUrl`; Task 9 `migrateDb`.
- Produces:
  - `scrub(connectionString: string): Promise<void>` in `scripts/lib/scrub.ts` — runs `SCRUB_STATEMENTS` and, in the same transaction, creates `drizzle.__scrubbed (at timestamptz)` with one row. Prod never has this table.
  - `isScrubbed(connectionString: string): Promise<boolean>` — true when `drizzle.__scrubbed` exists
  - `createWorktreeDb(deps: WorktreeDbDeps, input: { gitBranch: string, knownBranchId?: string }): Promise<{ branchId: string, url: string, reused: boolean }>`
  - `deleteWorktreeDb(deps: WorktreeDbDeps, target: { branchId?: string, gitBranch?: string }): Promise<void>`
  - `WorktreeDbDeps = { neon: NeonClient, scrub: (url: string) => Promise<void>, isScrubbed: (url: string) => Promise<boolean>, migrate: (url: string) => Promise<unknown>, prodEndpointId: string }`. The lane-linking plan adds its Vercel dependency here; this plan builds no Vercel call (WF12).
  - CLI: `pnpm wt:db create` (git branch from `git branch --show-current`; `knownBranchId` from `NEON_BRANCH_ID` in `./.env.local`; writes `DATABASE_URL=` (pooled; T7b runs first) and `NEON_BRANCH_ID=` through `upsertEnvKeys`), `pnpm wt:db delete` (by `NEON_BRANCH_ID` from `.env.local`, falling back to the name; missing `NEON_API_KEY` or nothing to delete → prints why and exits 0, so an archive hook never blocks), `pnpm wt:db prune [--apply]` (lists orphans and copies idle 14+ days; `--apply` deletes orphans only, never an idle copy a live worktree names). Reads `NEON_PROD_ENDPOINT_ID` from env.

Create order: `knownBranchId` names a live Neon branch → reuse it (whatever its name), `migrate`. Else name → if `wt/<slug>` exists: `isScrubbed` (unpooled) → true: reuse, then `migrate` · false: delete it and continue as new. New: fork from the prod branch → wait → `connectionUri` (unpooled; refuses the prod branch before fetching) → `assertNotProdEndpoint` → `scrub` → `migrate` → return pooled URL. Any failure after the fork deletes the branch and rethrows.

- [ ] **Step 1: Write the failing test** with a fake `NeonClient` recording calls:

```ts
// scrub throws → deleteBranch called with the new id, createWorktreeDb rejects, migrate never called
// existing 'wt/feat-x' scrubbed → { reused: true }, createBranch not called, scrub not called, migrate called once
// existing 'wt/feat-x' NOT scrubbed → deleteBranch(old id), createBranch called, scrub called, { reused: false }
// knownBranchId of a live branch named 'wt/legacy' → { reused: true, branchId: that id }, createBranch not called
// knownBranchId Neon no longer has → falls through to the name path
// prune: orphan wt/a deleted with --apply; idle wt/b named by a live worktree listed, not deleted; preview/x and development untouched
// deleteWorktreeDb with an id Neon no longer has → resolves (404 path)
// deleteWorktreeDb with neither id nor matching name → resolves, deleteBranch not called
// connectionUri returning a prod-endpoint URL → rejects /production endpoint/, branch deleted
// prodEndpointId '' → rejects /not set/ before createBranch
```

- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. **Scrub audit:** check every table holding tokens, webhook secrets, device subscriptions or send triggers. `voip_dids` is the visit-SMS gate: check its FK closure (`pg_constraint`, `confrelid`) before choosing `DELETE` vs `UPDATE`; never `TRUNCATE … CASCADE`. List each addition in the PR body with its reason. Rewrite the docblock at `refresh-dev-from-prod.ts:7-24` (line 19 still describes `wt/issue-N ← development`) and move its `./lib/load-env` import to the top.
- [ ] **Step 4:** Test → `✅ worktree-db verified`. `pnpm tsc` and `pnpm exec eslint` on the new files clean.
- [ ] **Step 5 (owner says "run"; after T9 Step 5):** In a scratch worktree, `pnpm wt:db create` → branch `wt/<slug>` appears; `.env.local` has `DATABASE_URL` whose host ≠ prod and `NEON_BRANCH_ID`; `select count(*) from session` → 0; `select count(*) from drizzle.__scrubbed` → 1. Run `pnpm wt:db create` again → "reused". `pnpm wt:db delete` → branch gone; rerun delete → exits 0.
- [ ] **Step 6:** Commit `feat(scripts): wt:db creates, scrubs, migrates and deletes per-worktree Neon branches`.

### Task 3a: Re-fork the four lane copies (WF11)

**Files:** each lane's `src/shared/db/migrations/` (one generated migration per lane with schema changes) and its `.env.local` (not committed).

Lanes: `feat/data-views` (`wt/data-views`), `feat/proposal-page` (`wt/proposal-page`), `feat/home-visit-messages` (`wt/home-visit-messages`), `feat/office-tv-mode` (`wt/office-tv-mode`). All four fork `development` and carry schema pushed by hand; while they exist, `db:refresh:dev` refuses (`refresh-dev-from-prod.ts:83-93`). Their branch-scoped Vercel Preview entries (set 2026-11-21 as `DATABASE_DEV_URL`, renamed to `DATABASE_URL` in T7b Step 5) point at these copies.

- [ ] **Step 1:** In each lane, `git merge origin/main` (brings the baseline), then `pnpm db:generate --name <lane-slug>`: the generated file is the lane's schema on top of prod. Owner reads each migration's plain-English summary. Commit by path on the lane branch.
- [ ] **Step 2 (owner says "run", per lane):** `pnpm wt:db delete` in the lane (deletes the old copy by `NEON_BRANCH_ID`), then `pnpm wt:db create` → a new `wt/feat-<slug>` copy forked from prod, scrubbed, migrated with baseline + the lane migration. Verify `migrateDb` reported `applied: 1` (or 0 for a lane with no schema change) and the lane's own tables exist.
- [ ] **Step 3 (owner, console):** delete or repoint the lane's branch-scoped Preview `DATABASE_URL` in Vercel (the old copy is gone, so the preview would fail to connect). The lane-linking plan's `wt:db link` replaces this step for every later lane.
- [ ] **Step 4:** `pnpm wt:db prune` lists no orphans; `pnpm db:refresh:dev --dry-run` no longer reports children of `development`. Ask the owner before the real refresh (it resets their dev data), then T9 Step 5's dev half runs.

### Task 4: `db:refresh:dev` without prod's URL

**Files:**
- Modify: `scripts/refresh-dev-from-prod.ts`

**Interfaces:**
- Consumes: env `NEON_PROD_ENDPOINT_ID` (Task 1 Step 3), replacing `endpointIdFromUrl(<prod URL>)` as the `prodEndpointId` passed to `resolveTarget`.

- [ ] **Step 1:** Replace the prod URL read (`DATABASE_PROD_URL` after T7b) with `NEON_PROD_ENDPOINT_ID` (fail with a clear message if unset). Replace the `pnpm dispatch …` hints in the has-children error with `pnpm wt:db prune` / `pnpm wt:db delete`.
- [ ] **Step 2:** `pnpm db:refresh:dev --dry-run` with `DATABASE_URL` unset in the shell → prints target `development`, parent `production`, the scrub plan, touches nothing.
- [ ] **Step 3:** Commit `refactor(scripts): db:refresh:dev identifies prod by endpoint id, not its URL`.

### Task 5: Nothing off production opens the prod database (WF8 step 1, runs right after T1)

Rewritten 2026-11-24 for WF8 (one name per role); built under today's names, before T7. Every local `.env` holds prod, with the full owner login, under `DATABASE_URL`. `src/shared/db/index.ts:9-11` falls back to it whenever `DATABASE_DEV_URL` is missing. Eight scripts open their own connection on `DATABASE_URL`, and three of them say "Default: prod DB". The old gate on a missing `DATABASE_DEV_URL` had no teeth before T8; this guard does from its first commit.

**Files:**
- Create: `src/shared/config/database-url.ts`. Pure, with no imports, so `drizzle.config.ts` can import it by relative path and `data-target.ts`'s import of `server-env` causes no cycle. Holds `endpointIdFromUrl` (moved from `scripts/lib/neon-refresh.ts:21-27`; `scripts/refresh-dev-from-prod.ts:5` imports it from here, no second copy), `assertNotProdEndpoint` and `selectDatabaseUrl`.
- Modify: `src/shared/config/server-env.ts`: add `NEON_PROD_ENDPOINT_ID: z.string().optional()` to the schema.
- Modify: `src/shared/db/index.ts`, `drizzle.config.ts` (CRLF: Edit tool, then check that `git diff --shortstat` stays small), `src/shared/db/lib/db-reset.ts`, `src/shared/db/lib/db-seed.ts`. Each picks its URL through `selectDatabaseUrl`, so there is one rule in one place.
- Modify: `.env.ci`: add `NEON_PROD_ENDPOINT_ID=ep-flat-wind-afvc0zla`. It is an endpoint id, not a secret, and CI has no `VERCEL_ENV`, so the guard runs in PR Checks' build. The build's `DATABASE_URL` secret has been development since T1 Step 2a.
- Modify: move these scripts onto `db` from `@/shared/db`, which follows `isProductionData()`, so `DRIZZLE_TARGET=prod` still reaches prod: `dump-failed-sow.ts:8`, `match-before-after.ts:37`, `verify-long-path.ts:23,68`, `verify-short-path.ts:19,53,94`, `verify-sow-pdf-structure.ts:9`, `seed-lead-sources.ts:10-11`, `backfill-lead-source-fk.ts:8`, `migrate-notes-to-activities.ts:26` (all under `scripts/`).
  - Raw SQL stays as `db.$client.query(...)`, and `./lib/load-env` is imported first.
  - Each script's own `Pool`/`Client`, the `DRIZZLE_TARGET === 'dev'` branches and the "Default: prod" comments go.
  - The run lines that say `DRIZZLE_TARGET=prod DATABASE_URL=...` keep `DRIZZLE_TARGET=prod` and drop the inline URL.
- Test: `scripts/verify-database-url.ts`

**Interfaces:**
- Produces `endpointIdFromUrl(connectionString: string): string`, unchanged from `neon-refresh.ts`.
- Produces `assertNotProdEndpoint(url: string, prodEndpointId: string | undefined): void`. It throws `Refusing: NEON_PROD_ENDPOINT_ID is not set` when the id is empty (fail closed), and `Refusing: <endpoint id> is the production endpoint` on a pooled or direct match. It never prints the URL. Task 2 and the lane-linking plan reuse it.
- Produces `selectDatabaseUrl(input: { prod: boolean, env: { DATABASE_URL?: string, DATABASE_DEV_URL?: string, NEON_PROD_ENDPOINT_ID?: string } }): string`:
  - `prod` → `DATABASE_URL`.
  - Otherwise `DATABASE_DEV_URL ?? DATABASE_URL`, then `assertNotProdEndpoint`.
  - The guard runs before any `Pool` or `Client` exists, so a refusal opens no connection.
  - Callers pass `prod`: `isProductionData()` in `src/shared/db/index.ts`, and `DRIZZLE_TARGET === 'prod'` in `drizzle.config.ts`, `db-reset.ts:12` and `db-seed.ts:10` (their rule today, kept).
  - T7b changes only this function's body.
- Where it applies: Vercel Production skips the guard (`prod`). Vercel Preview runs it with `NEON_PROD_ENDPOINT_ID` from T1 Step 3. A local `DRIZZLE_TARGET=prod` run skips it; Postgres permissions guard that path after T8.

- [ ] **Step 1: Failing test.** Cases:
  - pooled prod host → throws `production endpoint`; direct prod host → throws;
  - id unset → throws `not set`; dev host → returns it;
  - a non-Neon host → throws `Not a Neon host`;
  - `prod: true` → returns `DATABASE_URL` with no check;
  - `prod: false`, no `DATABASE_DEV_URL`, `DATABASE_URL` on prod → throws (today's laptop fallback).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement; move the eight scripts onto `@/shared/db`.
- [ ] **Step 4 (owner OK): the id in every worktree.** Nine of the eleven `.worktrees/*/.env` files lack `NEON_PROD_ENDPOINT_ID`, so the guard would refuse them. Append the one line to each `.env` that is a regular file and lacks it. Print the folders changed, never a value. T7a's link makes this moot later.
- [ ] **Step 5: Verify.**
  - Test passes; `pnpm lint && pnpm tsc` clean; `CI=1 pnpm exec eslint` on the edited scripts and `drizzle.config.ts`.
  - In a scratch shell, `DATABASE_DEV_URL="$(grep '^DATABASE_URL=' .env | cut -d= -f2-)" pnpm tsx scripts/send-push.ts --help` → exits with the production-endpoint refusal. The URL comes from `.env` and is never echoed; the refusal comes before any connection.
  - With `NEON_PROD_ENDPOINT_ID=` empty in the shell → `not set`.
  - Oliver's dev server in the main checkout still boots on dev.
  - The PR's own PR Checks build is green.
- [ ] **Step 6:** Commit `feat(db): nothing off production opens the prod database`.

### Task 6: Copies never reach real people or live files

**Files:**
- Modify: `src/shared/services/providers/r2/client.ts` — `deleteObject` (`:103`) returns early with a warning unless `isProductionData()`; no wrapper function
- Modify: `src/shared/services/providers/zoho-sign/lib/documents/assemble-envelope.ts:197-200` — homeowner recipient through `applyDevRecipientOverride` (`resend/lib/dev-recipients.ts:13`), reading `env.EMAIL_DEV_OVERRIDE` and `env.VERCEL_ENV` directly (never `getResendConfig()`: providers are leaves)
- Create: `src/shared/modules/meetings/core/lib/meeting-channel.ts` — pure, no imports. Not under `providers/upstash/`: realtime there is Ably, `realtime-client.ts` is `'use client'` and opens a socket on import, `realtime.ts` pulls server config, and a channel name is meeting policy. Used by `src/trpc/routers/meeting-flow.router.ts:34`, `src/features/meeting-flow/ui/components/realtime/meeting-realtime-sync.tsx:20`, `src/features/meeting-flow/hooks/use-meeting-sync.ts:23`
- Test: `scripts/verify-side-effect-guards.ts`

**Interfaces:**
- Produces:
  - `deleteObject` skip: logs `Skipped R2 delete of <bucket>/<key>: not the production data target`
  - Zoho homeowner signer: `applyDevRecipientOverride({ to: customerEmail }, { isProduction: env.VERCEL_ENV === 'production', override: env.EMAIL_DEV_OVERRIDE }).to`; unset override throws the existing Resend wording
  - `meetingChannel(meetingId: string, env: { isProduction: boolean }): string` — `meeting:<id>` in production, `dev:meeting:<id>` otherwise; the server passes `VERCEL_ENV === 'production'`, the client `process.env.NEXT_PUBLIC_VERCEL_ENV === 'production'` (read nowhere today)

- [ ] **Step 1: Failing test:** `meetingChannel` both branches; the Zoho recipient both branches plus the unset-override throw.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement and wire the call sites.
- [ ] **Step 4:** Test passes; `pnpm lint && pnpm tsc` clean. On the PR's preview, the client bundle carries `NEXT_PUBLIC_VERCEL_ENV` (Playwright: subscribe on a preview meeting and see the `dev:` channel). If Vercel does not expose it, stop: server and client would name different channels and live sync dies without an error.
- [ ] **Step 5:** Commit `feat(providers): copies skip storage deletes, contract homeowners and live meeting channels`.

### Task 7: Prod-script Action and a real prod probe

**Files:**
- Create: `.github/workflows/prod-script.yml`
- Create: `scripts/prod-db-ping.ts`

**Interfaces:**
- Produces: `workflow_dispatch` with inputs `script` (path under `scripts/`, required) and `args` (string, optional). Job uses `environment: production`, checks out `main`, reuses the setup lines of `pr-checks.yml:12-23`, writes `${{ secrets.PROD_ENV_FILE }}` to `.env`, validates `script` matches `^scripts/[a-z0-9/_-]+\.ts$` and exists, passes `args` through `env:` (never interpolated into `run:`), runs `DRIZZLE_TARGET=prod NODE_OPTIONS="--conditions=react-server" pnpm tsx "$SCRIPT" $ARGS`.
- Produces: `scripts/prod-db-ping.ts` — read-only; starts from `describeTargetDb()` (`scripts/lib/describe-target-db.ts`) for the endpoint id, adds `current_user` and `select count(*) from drizzle.__drizzle_migrations` (or "no migrations table"). Runs before T9 (WF9), so its first output on prod is "no migrations table".

- [ ] **Step 1:** Write both.
- [ ] **Step 2 (owner, console):** Create GitHub environment `production`: required reviewer = owner, deployment branches = `main` only, secret `PROD_ENV_FILE` = Vercel Production's env (not the local `.env`: it carries `NGROK_URL` and a localhost base URL).
- [ ] **Step 3:** After merge, owner runs it with `scripts/verify-business-time.ts` (no DB) → approval → green. Then with `scripts/prod-db-ping.ts` → prints the prod endpoint id.
- [ ] **Step 4:** Commit `ci: owner-approved prod-script workflow and a read-only prod probe`.

### Task 7a: One `.env`, one rotation command, a loud CI check (owner 2026-11-23)

The 2026-11-23 dev password cut touched about 15 hand-made copies of one address (12 `.env` files, Vercel Preview, the Actions secret); the copies had already drifted (no worktree `.env` had `NEON_PROD_ENDPOINT_ID`, two had old R2 keys), and CI failed with a prerender stack trace that never named the secret. T8 and T3a rotate again.

**Files:**
- Modify: `.worktreeinclude` — drop `.env`, so no tool (Orca, `claude --worktree`) makes a copy
- Modify: `orca.yaml` — setup links `.env` to the main checkout's: `ln -sfn "$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")/.env" .env`
- Modify: `scripts/dev.mjs` and `scripts/lib/load-env.ts` — in a linked worktree: no `.env` → create that link; a regular-file `.env` → refuse with the one-line `ln -sfn …` fix (a lane's own values belong in `.env.local`). Covers `claude --worktree` and hand-made worktrees, which skip Orca's setup.
- Create: `scripts/db-rotate.ts` + `package.json` `"db:rotate"` — from the 2026-11-23 reset script: reset `neondb_owner` on one named non-prod branch through the Neon API (refuses the prod branch before any request), rewrite the one URL line in the main `.env`, `gh secret set DATABASE_URL` when the branch is `development`, check the new address logs in and prod's host refuses it; prints yes/no only. Vercel Preview stays a printed reminder ("update Preview `DATABASE_URL`, Sensitive, then redeploy") until WF12 names the token's home.
- Modify: `.github/workflows/pr-checks.yml` — a step before Build that connects with `DATABASE_URL` and, on `28P01`, fails with "the `DATABASE_URL` secret was rejected: update it to the development branch's address".
- Test: `scripts/verify-env-link.ts` (link created when missing, refusal on a regular file, main checkout untouched)

- [ ] **Step 1 (owner OK per worktree): link the existing worktrees.** For each `.worktrees/*/.env` that is a regular file, print the key names that differ from main's `.env` (no values). Where nothing differs but main's extra keys, replace the copy with the link. `trade-scenes` holds the pre-RF0 `R2_ACCESS_KEY_ID`/`R2_SECRET_ACCESS_KEY` (copied 2026-10-15, before main switched on 2026-10-20); main's pair is the one `R2_TOKEN` derives. Owner confirms in Cloudflare, then OKs the link.
- [ ] **Step 2:** Write the test, watch it fail, implement the link guard, `.worktreeinclude` and `orca.yaml`.
- [ ] **Step 3:** `db:rotate` and the CI step. `pnpm lint && pnpm tsc`; `pnpm exec eslint` on the new scripts.
- [ ] **Step 4:** A new Orca worktree and a `claude --worktree` session both end with `.env` → main's `.env` (`test -L .env`). Commit `chore(env): one shared .env per machine, a rotation command and a loud CI database check`.

### Task 7b: One name per role (WF8 step 2, after T7a)

The rename happens in one change, with no support left for the old name. After T7a every worktree's `.env` links to main's, so the env side is one `.env` plus each lane's `.env.local`.

**Files:**
- Modify: `src/shared/config/database-url.ts` (T5): only the body of `selectDatabaseUrl`.
- Modify: `src/shared/config/server-env.ts`:
  - `DATABASE_URL: z.string()` (the database this copy uses), `DATABASE_PROD_URL: z.string().optional()`; `DATABASE_DEV_URL` leaves the schema.
  - A new gate: a set `DATABASE_DEV_URL` refuses to boot with `DATABASE_DEV_URL was renamed: put this copy's database under DATABASE_URL`. Without it, a stale `.env.local` would silently fall through to `.env`'s shared dev.
- Modify every other reader of `DATABASE_DEV_URL` on `origin/main`:
  - `src/shared/db/index.ts`, `drizzle.config.ts` (CRLF), `src/shared/db/lib/db-reset.ts`, `db-seed.ts`;
  - `scripts/lib/describe-target-db.ts`, `scripts/lib/neon-refresh.ts`, `scripts/refresh-dev-from-prod.ts`, `scripts/lib/review-slot.ts` + `scripts/verify-review-slot.ts`, `scripts/lib/load-env.ts` (comment), `scripts/dispatch.sh`;
  - `backfill-media-bucket.ts`, `backfill-media-url-domain.ts`, `backfill-proposal-media-bucket.ts`, `migrate-optimize-images.ts`, `tmp-scan-r2-urls.ts`, and the comments in `normalize-customer-phones.ts` and `send-push.ts`.
  - Done when `git grep -n DATABASE_DEV_URL -- ':!docs' ':!.claude/agents/knowledge'` finds nothing outside the new gate.
- Create: `scripts/env-db-inventory.ts`. Read-only and offline:
  - For the main checkout and every `.worktrees/*/`, list each `.env*` file. Say whether it is a link, then each `DATABASE*` key and where it points: `prod` (matches `NEON_PROD_ENDPOINT_ID`), `shared dev`, `lane copy <wt/…>` (from `NEON_BRANCH_ID`) or `other`.
  - Never a value, never a connection.
  - Exits 1 on any `DATABASE_DEV_URL` key, and on any `DATABASE_URL` that points at prod.
- Test: extend `scripts/verify-database-url.ts`

**Interfaces:**
- `selectDatabaseUrl(input: { drizzleTarget?: string, vercelEnv?: string, env: { DATABASE_URL?: string, DATABASE_PROD_URL?: string, NEON_PROD_ENDPOINT_ID?: string } }): string`:
  - `drizzleTarget === 'prod'` → `DATABASE_PROD_URL`, or throws `DRIZZLE_TARGET=prod needs DATABASE_PROD_URL`.
  - Otherwise → `DATABASE_URL`, with no fallback. `assertNotProdEndpoint` runs unless `vercelEnv === 'production'`.
  - Vercel Production sets no `DRIZZLE_TARGET`, so it reads its own `DATABASE_URL` (prod), unchanged.
  - `isProductionData()` stays as it is: it still decides the data policies (calendar guests and similar), not the URL.

- [ ] **Step 1: Failing test.** Cases:
  - `prod` target with or without `DATABASE_PROD_URL`;
  - local `DATABASE_URL` on prod → throws; Vercel Production `DATABASE_URL` on prod → returned;
  - a set `DATABASE_DEV_URL` → the server-env gate message (check the gate's pure predicate);
  - the inventory script's classifier on fixture env text.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement across the reader list in one commit. `pnpm lint && pnpm tsc`; `CI=1 pnpm exec eslint` on the scripts and `drizzle.config.ts`; `pnpm tsx scripts/verify-review-slot.ts`.
- [ ] **Step 4 (owner, console, before the merge).** `PROD_ENV_FILE` (T7 Step 2) gains `DATABASE_PROD_URL`, equal to Production's address, because the Action runs `DRIZZLE_TARGET=prod`.
- [ ] **Step 5 (owner, console, before the merge): the first proof of branch override.** The four lane Preview `DATABASE_DEV_URL` entries (set 2026-11-21, `feat/home-visit-messages`, `feat/office-tv-mode`, `feat/proposal-page`, `feat/data-views`) become branch-scoped Preview `DATABASE_URL` entries: Sensitive, same values. The new gate would refuse the old key.
  - Redeploy one of those previews and check it reads its lane copy, not shared dev. That proves the branch value overrides the general Preview `DATABASE_URL`, which the lane-linking plan relies on.
  - Production and the general Preview `DATABASE_URL` are not touched.
- [ ] **Step 6 (owner says "run", same sitting as the merge): rename the keys, not the values.**
  - Main `.env`: `DATABASE_URL` → `DATABASE_PROD_URL`, then `DATABASE_DEV_URL` → `DATABASE_URL`, in that order.
  - Each `.worktrees/*/.env.local` that has it: `DATABASE_DEV_URL` → `DATABASE_URL`.
  - A key-only `sed` prints the file and the key names changed. Then `pnpm tsx scripts/env-db-inventory.ts` exits 0.
  - Oliver's dev server in the main checkout and one lane boot on the database the inventory names.
- [ ] **Step 7:** Commit `refactor(db): DATABASE_URL is the database this copy uses; prod for scripts is DATABASE_PROD_URL`.

### Task 8: Credentials leave the machine (owner-run, agent-guided)

**Files:**
- Create: `scripts/grant-photos-writer.ts` (run only through the prod-script Action)
- Owner's `.env` / `.env.local` (not committed)

**Interfaces:**
- Produces: `grant-photos-writer.ts` — idempotent SQL: `GRANT CONNECT`, `USAGE ON SCHEMA public`, and on exactly the tables the two photo workflows touch (read from `scripts/add-during-media.ts`, `scripts/portfolio-scraper/import-project.ts`, `projectMediaCrud`, `projectMediaStore`): `SELECT, INSERT, UPDATE` on `projects`, `x_project_scopes`, `project_media_files`, `SELECT` on the lookups they read, `USAGE` on their sequences. No `DELETE`, no other table, no DDL. `--dry-run` prints the statements.

- [ ] **Step 1: Rehearse on a copy (owner says "run").** In a scratch worktree, create role `photos_writer` on its copy (Neon console), run the grant script against the copy, then run each photo workflow's dry path as `photos_writer` against the copy → works; `select count(*) from customers` as `photos_writer` → permission denied. Also on the copy: create role `app_prod`, `GRANT neondb_owner TO app_prod`, connect as `app_prod`, run `migrateDb` with a no-op and one insert/delete on a scratch table → works. If Neon refuses the `GRANT neondb_owner` (the console role may lack admin on it), stop and tell the owner; the fallback is a planned quiet-hour window: reset, update Vercel, redeploy (a few minutes of prod DB errors).
- [ ] **Step 2 (owner, console + Action):** On production create roles `photos_writer` and `app_prod`; run the prod-script Action with `scripts/grant-photos-writer.ts` and with a one-line `GRANT neondb_owner TO app_prod` script (same file, `--app-prod` flag).
- [ ] **Step 3 (owner, console): switch the app, then rotate.** Set Vercel Production `DATABASE_URL` (type **Sensitive**, so no token can read it back; check its `type` afterwards) and `PROD_ENV_FILE` to the `app_prod` URL, set the GitHub secret `DATABASE_URL` (used by `pr-checks.yml:39`) to the development branch's URL, redeploy production, verify the site loads and `prod-db-ping` shows `current_user = app_prod`. Only then reset `neondb_owner`'s password on production (kills every old URL in `.worktrees/*/.env`, shell history and this session's transcript). Also rotate `NEON_API_KEY` (spec Residual risks).
- [ ] **Step 4 (owner): local env reshuffle.** In `.env`: `DATABASE_PROD_URL` = the `photos_writer` prod URL (WF8, T7b); move `EMAIL_DEV_OVERRIDE`, `VOIP_DEV_OVERRIDE_NUMBER`, `DEV_LOGIN_SECRET`, `VERCEL_AUTOMATION_BYPASS_SECRET` (the preview Playwright check needs it in every lane), `VOIP_WEBHOOK_BASE_URL`, `X_BEARER_TOKEN` from `.env.local` into `.env`; move `DATABASE_URL` (development branch) out of `.env` into the main checkout's `.env.local`, so a checkout with no database of its own fails the required `DATABASE_URL` and refuses to boot; new `NEON_API_KEY`. `VERCEL_TOKEN` stays out until WF12 is decided.
- [ ] **Step 4a (owner says "run"): re-sync the lanes.** After T7a every worktree's `.env` links to main's, so the new `.env` reaches them all; check `test -L` in each `.worktrees/*/` and that no `.env.local` still holds an old prod or shared-dev URL. A lane on shared dev gets `DATABASE_URL` (development) in its own `.env.local`. Rotations use `pnpm db:rotate` (T7a).
- [ ] **Step 5:** Verify: no prod `neondb_owner` or `app_prod` URL in `.env`, `.env.local`, `.worktrees/*/.env*` (grep the prod endpoint id, then check each hit's user is `photos_writer`); Oliver's `pnpm dev` in main works against dev; `DRIZZLE_TARGET=prod pnpm tsx scripts/prod-db-ping.ts` → `current_user = photos_writer`; `pnpm db:refresh:dev --dry-run` works.
- [ ] **Step 6:** Commit `feat(scripts): photos_writer grants for the local photo workflows`.

### Task 9: Migrations baseline (before `wt:db`, WF9)

Runs after T1 (production protected, so a copy gets its own password) and T7 (the prod-script Action). Prod has no `drizzle.__drizzle_migrations` today, so nothing may call drizzle's `migrate()` on a prod copy until this task's baseline row exists there.

**Files:**
- Delete: `src/shared/db/migrations/0000_*`, `0001_*`, `0002_*`, `meta/*` (FIRST, before generating; otherwise drizzle writes a `0003` diff)
- Create: `src/shared/db/migrations/0000_baseline.sql` + `meta/` (generated)
- Create: `scripts/lib/migrate-db.ts` (moved here from Task 3)
- Create: `scripts/record-migration-baseline.ts`
- Modify: `package.json` — keep `"db:generate": "drizzle-kit generate"`; add `"db:migrate:dev": "tsx scripts/migrate-dev.ts"` (calls `migrateDb(unpooledUrl(DATABASE_URL))` after `selectDatabaseUrl`, so never prod); remove `db:push:dev`
- Create: `scripts/migrate-dev.ts`
- Modify: `scripts/refresh-dev-from-prod.ts` — closing hint `pnpm db:push:dev` → `pnpm db:migrate:dev`
- Test: `scripts/verify-migrate-db.ts`

**Interfaces:**
- Consumes: the prod-script Action (Task 7).
- Produces: `migrateDb(connectionString: string): Promise<{ applied: number }>` in `scripts/lib/migrate-db.ts` — one `pg` client on the given (unpooled) URL; `select pg_advisory_lock(<fixed key>)`; refuses `No migration baseline recorded on <endpoint id>: run scripts/record-migration-baseline.ts first` when `drizzle.__drizzle_migrations` is missing or empty, before any SQL file runs; then drizzle-orm's `migrate()` from `drizzle-orm/node-postgres/migrator` with `migrationsFolder: './src/shared/db/migrations'`; `applied` = row count after minus before; unlock in `finally`.
- Produces: `record-migration-baseline.ts` — ensures schema `drizzle` and `drizzle.__drizzle_migrations (id serial primary key, hash text not null, created_at bigint)` exist, then inserts the baseline row (`hash` and `folderMillis` from drizzle's own `readMigrationFiles`, `drizzle-orm/migrator.js`, never a hand-rolled sha256) only if no row with that hash exists. Idempotent; `--dry-run` prints the row.

- [ ] **Step 1:** Delete the old files, then `pnpm db:generate --name baseline`. Expect exactly `0000_baseline.sql`, `meta/0000_snapshot.json`, `meta/_journal.json`. Write `migrate-db.ts` and its test (`verify-migrate-db.ts`: the refusal is a pure check on the row count, tested without a database).
- [ ] **Step 2: Prove it (owner says "run").** The owner makes a throwaway child of production in the Neon console (the "copy"); its URL goes only into a scratch shell variable, never into an app's env, and the copy is deleted at the end of this task.
  - (a) `pnpm drizzle-kit push --strict --verbose` against it (in a scratch worktree whose `.env.local` sets `DATABASE_URL` to the copy, `DRIZZLE_TARGET=dev`; never the main checkout's `.env.local`) → "No changes detected"; answer **No** to any prompt. Any planned statement is drift.
  - (b) Create a child of the copy, `drop schema public cascade; create schema public;` on the child only, `record-migration-baseline.ts` is NOT run there; instead apply `0000_baseline.sql` with drizzle's `migrate()` directly (the one place the no-baseline refusal is bypassed, on purpose, on an empty schema), then Neon Schema Diff (MCP `compare_database_schema`) child vs copy → no differences beyond column order and the `drizzle` schema; list any column-order-only lines in the PR body. Delete the child.
  - If prod has drift, prod wins: edit the Drizzle schema files, regenerate the baseline, repeat; list every drift item in the PR body.
- [ ] **Step 3:** On the copy: `migrateDb(<copy url>)` → refuses (no baseline); `record-migration-baseline.ts` → one row; `migrateDb(<copy url>)` → `{ applied: 0 }`. Owner deletes the copy.
- [ ] **Step 4:** Commit `feat(db): adopt drizzle migrations with a baseline proven equal to prod`. Open the PR; the owner squash-merges.
- [ ] **Step 5 (owner-approved):** Run the prod-script Action with `scripts/record-migration-baseline.ts`, then `scripts/prod-db-ping.ts` → count 1. Every fork from here inherits the row. Dev gets it through `pnpm db:refresh:dev` after Task 3a frees `development` of children (ask the owner first: it resets their dev data).

### Task 10: Migrations on production deploy + CI checks

**Files:**
- Create: `scripts/vercel-build.ts`
- Create: `scripts/verify-migration-order.ts` (run in CI, not a unit test)
- Modify: `package.json` — `"vercel-build": "tsx scripts/vercel-build.ts"`; remove `db:push:prod`, `db:reset:prod`, `db:seed:prod`, `backfill:phones`, `backfill:proposal-media`, `rebuild:gcal`, `gcal:cron:setup` (their scripts run through the prod-script Action by path)
- Modify: `.github/workflows/pr-checks.yml`
- Test: `scripts/verify-vercel-build.ts`

**Interfaces:**
- Produces: `buildPlan(env: { VERCEL_ENV?: string }): { migrate: 'prod' | 'none' }` — production → `prod`; anything else → `none` (previews arrive with the lane-linking plan, WF13). Then `migrateDb(<unpooled prod URL>)` for `prod`, then `next build`. Any failure exits non-zero, which cancels the deploy.
- Produces: `verify-migration-order.ts` — reads `src/shared/db/migrations/meta/_journal.json` and `git show origin/main:src/shared/db/migrations/meta/_journal.json`; fails when `idx` is not `0..n-1` in order, when `when` does not strictly increase, or when any entry the branch adds has `when` ≤ the newest on `main`. Message: `Migration <tag> is older than main's newest. Regenerate it (pnpm db:generate) instead of merging the journal by hand.`

- [ ] **Step 1: Failing tests:** `buildPlan` (production → prod; preview → none; unset → none) and `verify-migration-order` fixtures (in order → pass; hand-merged older entry → fail; duplicate idx → fail).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. Confirm the Vercel project has no Build Command override that would bypass `vercel-build`.
- [ ] **Step 4: CI.** In `pr-checks.yml` (keep Node 20): add `pnpm tsc`; add `pnpm drizzle-kit check`; add `pnpm tsx scripts/verify-migration-order.ts` (needs `fetch-depth: 0` or a fetch of `origin/main`); add `pnpm drizzle-kit generate --name ci-check` with `timeout-minutes: 3` followed by `test -z "$(git status --porcelain src/shared/db/migrations)"` (a rename prompt hangs and times out, which correctly fails the PR). The build keeps the `DATABASE_URL` secret, now the development branch (Task 8 Step 3). Backlog (owner 2026-11-23, not in this plan's scope): build CI against a throwaway Postgres service with the migrations applied, so CI holds no database secret and drops off the rotation list.
- [ ] **Step 5:** Tests pass; `pnpm lint && pnpm tsc`. Commit `feat(deploy): production migrations under a lock in vercel-build; CI checks tsc and migrations`.
- [ ] **Step 6:** After merge, the production deploy log shows `applied: 0` and the site works.

### Task 11: Moved to the lane-linking plan (WF13)

Previews on their lane copy (WF7, WF8) are built by the lane-linking plan. `buildPlan` keeps `preview → none` until then. Handed over as requirements, under "Handed to the lane-linking plan" at the end of this plan.

### Task 12: Google sign-in through the proxy (Steps 1–3 shipped in #293, #294)

Built differently from the original text: no `APP_HOSTS.preview` vercel.app pattern; previews are trusted through `VERCEL_URL`/`VERCEL_BRANCH_URL`, `APP_HOSTS.dev` is `['localhost:*', '*.localhost:*']` (`roots.ts:8-13`), `oAuthProxy` is at `server.ts:123`, the `OAUTH_PROXY_SECRET` gate at `server-env.ts:221`, and ngrok skips the relay by header (#294).

- [x] **Steps 1–3:** shipped (#293, #294).
- [ ] **Step 4:** Verify in a real browser (local Playwright script per memory, or the owner on the iPad): sign in on a protected preview → signed in on the preview; on `localhost:3007` and `kitchens.localhost:3007` → signed in; through the ngrok tunnel on the iPad → signed in; prod `session` table gained no rows from these sign-ins (`prod-db-ping`-style count through the prod-script Action).
- [ ] **Step 5 (owner, console):** Remove all `localhost` redirect URIs from the Google OAuth client. Re-verify one local port.
- [ ] **Step 6:** Commit `feat(auth): google sign-in on any local port and preview via oAuthProxy`.

### Task 13: Moved to the lane-linking plan (WF13)

Done here: the port claim in `orca.yaml` (setup = install + port). The rest (archive hook, `.worktreeinclude` dropping `.env.local`) is handed over below.

### Task 14: Agent git duties (gate and lane rules shipped in #295, #296)

Done here: the per-checkout pre-commit gate (`.claude/hooks/pre-commit-gate.sh`), `/pre-ship` retired, lane rules in CLAUDE.md. The ship skill is handed over below. Merge commits take the PR's title and body (SC4); ~~No repo setting change (WF3).~~ Deprecated 2026-11-30 (ruling SC2, `docs/plans/2026-11-29-ai-native-sdlc-epic.md`).

### Task 15: Retire the old system

**Files:**
- Delete: `scripts/dispatch.sh`, `docs/workflow.md` (stale: wildcard redirect URI, "PRs can't merge without green checks"). (`.worktrees/prod` is already gone.)
- Rewrite (WF4): `scripts/hotfix.sh` — `start <issue> <slug>` makes a `fix/<issue>-<slug>` worktree from `origin/main` (every lane has an issue) with deps and env files; `pr` runs `pnpm lint && pnpm tsc`, pushes and opens the PR. The workbench commands (`sync`, `backup`, `ship`, `.worktrees/prod`) go.
- Modify: `package.json` — remove `dispatch`
- Modify: `CLAUDE.md` — one edit for this plan's commands: `wt:db`, `db:generate`, `db:migrate:dev`, no `db:push:*`; line 25's "only via DRIZZLE_TARGET=prod" now true and naming `photos_writer`; the prod-script Action. Lane workflow lines belong to the lane-linking plan.
- Modify: `docs/codebase-conventions/environment.md` (line 19's gate list lacks `OAUTH_PROXY_SECRET`, `EMAIL_DEV_OVERRIDE` and Task 5's check; line 20's "scripts follow the same rule"; line 21's prod-prefixed package scripts; line 32 names a `client-env.ts` that does not exist), `drizzle.config.ts:7-14` comment (dispatch worktrees), the dispatch comments at `scripts/lib/load-env.ts:8` and `src/shared/config/server-env.ts:18`
- Modify: pending docs that gate on deleted commands — `docs/superpowers/plans/2026-10-21-proposal-energy-impact-foundation.md:36,48,713,767,925`, `docs/plans/2026-10-21-proposal-energy-impact-epic.md:44,162`, `docs/superpowers/specs/2026-09-24-proposal-applications-design.md:217`, `docs/superpowers/specs/2026-10-20-r2-storage-design.md:48-49` (Q-A database side superseded) → "migration in the PR" / prod-script Action
- Memory: rewrite `feedback-work-on-main`, `reference-dispatch-system`, `reference-git-workflow-playbook`, `reference-orca-ade`, `reference-neon-branching`, `reference-db-refresh`, `feedback-runtime-db-env` (drop `seed:bina-contacts`), `feedback-db-push-dev-only`, `feedback-db-push-wt`; add the prod-script Action as the only full prod path

- [ ] **Step 1:** `git grep -nE "pnpm dispatch|dispatch\.sh|db:(push|reset|seed):prod|db:push:dev|DRIZZLE_TARGET=prod" -- '*.md' '*.ts' '*.json' '*.sh' '*.yml'` (tracked files only: a recursive grep walks the 14 checkouts under `.worktrees/`) → fix or delete every hit except the expected keepers: `DRIZZLE_TARGET=prod` in `.github/workflows/prod-script.yml`, `CLAUDE.md`, `drizzle.config.ts`, `src/shared/config/data-target.ts`, and every `hotfix` mention (WF4 keeps it). The meeting "dispatcher" and `workflow_dispatch` are unrelated and not in this pattern.
- [ ] **Step 2:** `pnpm lint && pnpm tsc`. **Step 3:** Commit.

### Task 16: Branch protection on

- [ ] **Step 1 (owner-confirmed):** Ruleset on `main`: require PR, require the `check` job (PR Checks) to pass, block force-push and deletion, apply to admins. Merge buttons stay as they are: all three stay on, and each PR's `Merge with:` line names the method (SC2, SC3). ~~Merge buttons stay as they are (WF3: squash is a convention).~~ Deprecated 2026-11-30 (ruling SC2, `docs/plans/2026-11-29-ai-native-sdlc-epic.md`). Exception for WF16 (owner 2026-11-24): docs and docs-like changes (WF16's list, the ship board's source) are pushed straight to `main` without a PR, with the owner in the loop when relevant. A ruleset bypasses by actor, not by path, so the bypass is the repository admin role (the account agents push with), and a `push` workflow on `main` fails loudly when a commit that came from no PR touches anything outside those paths. PR Checks runs only on PRs into `main` (`pr-checks.yml:5`), so stacked slice PRs are checked when they reach `main`; widen the trigger only if the owner asks.
- [ ] **Step 2:** Verify with `gh api repos/OlisDevSpot/tri-pros-website/rulesets` (rules present, enforcement active, the admin bypass is the only bypass) and a PR that merges after checks pass. No test push to `main`.
- [ ] **Step 3:** Owner notes the break-glass: Settings → Rules → disable, push, re-enable.

---

## Handed to the lane-linking plan (WF13)

Requirements found by the 2026-11-22 stress test; the new plan must carry each one.

1. **Lane creation (WF10):** `/new-lane` skill + `pnpm lane`. Asks "own database or shared dev?"; makes the worktree (orca CLI); pushes the branch first (Vercel refuses a branch variable for a branch GitHub does not have); runs `wt:db create` + `wt:db link` when chosen; links or opens the GitHub issue; adds the board row. `pnpm wt:db create` in an existing lane also links.
2. **`wt:db link`:** `scripts/lib/vercel-api.ts` on the `createNeonClient` pattern (`request<T>`, errors), injected into `WorktreeDbDeps`. Port from `~/claude-archive/2026-11-21-lane-preview-db/set-lane-preview-db.mjs`: project-name check, refusal when `DRIZZLE_TARGET` is set on Preview; it writes a branch-scoped Preview `DATABASE_URL` (WF8) and refuses to touch Production or the general Preview `DATABASE_URL`, and refuses when that general value is on the prod endpoint (`assertNotProdEndpoint`, T5); protocol/password/`sslmode` checks, redaction of token, URL and both password forms, the 2xx-with-`failed` check, the re-read check (one entry, Sensitive, target `["preview"]`, nothing on Production). Replace its hardcoded endpoint lists with "the URL's endpoint is this copy's endpoint"; project and team ids from env; follow env-list pagination. **Update** the entry when the copy changes (Sensitive values cannot be read back, so a skip leaves a dead URL). Redeploy the preview after a change. `delete` and `prune --apply` remove the entry. Test with a fake Vercel client. Blocked on WF12 (token home).
3. **Preview build (old T11):** `buildPlan` migrates a preview only when its `DATABASE_URL`'s endpoint is neither prod nor shared dev (a branch-scoped value, WF8); otherwise it skips the migration and says why (a lane's first build, a hotfix branch from the main checkout and a shared-dev lane all resolve to shared dev, and must never apply an unmerged migration there). Migrate through `unpooledUrl`. No scrub in the build: a lane copy is scrubbed at `wt:db create`.
4. **Orca (old T13):** `scripts.archive: pnpm wt:db delete` (removes the Vercel entry too; exits 0 when there is nothing to do); `.worktreeinclude` drops `.env.local` only after T8 Step 4 has moved every shared secret (incl. `VERCEL_AUTOMATION_BYPASS_SECRET`) into `.env`. Steps that need a running app name Oliver as the actor.
5. **Ship skill (old T14 skill), named for lanes (`ship-lane`):** merge `origin/main` in, never rebase; on a `_journal.json` conflict regenerate this branch's migration, then `wt:db delete && wt:db create` (which re-links); `db:migrate:dev`; lint, tsc, `mattpocock-skills:code-review` (two axes: our standards, the issue's spec), `merge-risk` overlap report; push; PR with the migration's plain-English summary. After a merge the branch and worktree stay (WF6): merge the base into the branch before the next commit. The PR body opens with `Merge with:` and `Schema change:` lines (SC3, SC10). ~~After a squash-merge the branch and worktree stay (WF6): `git merge origin/main` into the branch before the next commit. No repo setting change (WF3).~~ Deprecated 2026-11-30 (ruling SC2, `docs/plans/2026-11-29-ai-native-sdlc-epic.md`). **Built as `/ship-lane`** (`.claude/skills/ship-lane/SKILL.md`, #374, 2026-12-01). It carries everything in this item except the `_journal.json` regeneration and the `wt:db` re-link, which join it once Tasks 9–10 land.
6. **Vocabulary:** Lane, Lane copy and Review slot go into `GLOSSARY.md` Planning terms once the owner agrees them (`GLOSSARY.md:155` lists "lane" under _Avoid_ for pipeline Stage only).
