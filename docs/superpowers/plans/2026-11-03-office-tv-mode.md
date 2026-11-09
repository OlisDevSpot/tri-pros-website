# Office TV mode Implementation Plan

> **Status**
> - Stage: plan · build approved 2026-11-09, subagent-driven
> - Built on: `feat/office-tv-mode` (not created yet) · Verified at: `origin/main@c985aea0b` (2026-11-09) · page: https://claude.ai/artifact/SbEbmatn6QSMFqcKVAmfun
> - Done: none
> - Next: T0 worktree → T1 → T2 → T3 (hand SQL, D39) → T4 → T5 → T6 → T7 → T8 → T9 (owner pairing)
> - Open: TV IP for `adb` (no device connected 2026-11-09) · owner starts the worktree dev server after T0, restarts it for T8 Step 8.5 · D30 viewport · a `db:push:dev` from local main offers to drop `device_code` until this ships
> - Blocked: none

## Rulings

| # | Ruling | Date |
|---|---|---|
| D37 | "We already set up the TV and it's ready to be worked on. So lets build and make sure we know how to connect to it" | 2026-11-09 |
| D38 | Build method: subagent-driven. | 2026-11-09 |
| D39 | Dev database, replacing Task 3 Step 5's push: "Run 2 staements by hand, making sure they are the same statements that would be added by drizzle and making sure we \"backfill\" the drizzle schema in code after the statements ran so that we don't accidentally drop them at a later date" | 2026-11-09 |

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An Office TV pairs with a code approved in Settings, signs in as one shared read-only Office TV account, and shows `/dashboard/analytics` full screen in TV mode, refreshing itself during office hours.

**Architecture:** A new `office-tv` role holds one grant, `read AnalyticsReport`, which the analytics page and its two queries accept. better-auth's `deviceAuthorization` plugin issues the code and the session. Our super-admin `officeTvs.pair` approves the code for the Office TV account; the plugin's own approve routes are disabled. An `office_tv` cookie switches the dashboard layout into TV mode: no staff chrome, no service worker, a client runtime that refetches, picks up deploys and bounces a signed-out TV to `/office-tv`.

**Tech Stack:** Next.js 15 App Router, React 19, tRPC v11, TanStack Query 5, Drizzle on Neon, better-auth 1.6.9 (`deviceAuthorization`, `deviceAuthorizationClient`), CASL, Tailwind v4, `input-otp`, date-fns 4, Playwright (local scripts).

**Spec:** `docs/superpowers/specs/2026-11-03-office-tv-mode-design.md` (D1–D36). Read it before any task. Where this plan settles something the spec left to the builder, the spec has been amended to match (D10 loop guard, the `ROOTS.officeTv` shape, the constants' home, the TV-mode scale rule).

## Global Constraints

- Verify with `pnpm tsc` and `pnpm lint` only. Never `pnpm build`. There is no test runner; "tests" in this plan are tsc, lint, throwaway scripts in the session scratchpad (never committed), Playwright scripts, and the owner's pairing on dev.
- No DB writes for testing: no seeding, no `/api/dev/playwright-session?role=…`. `?as=<email>` (finds an existing user) is allowed. A pending `device_code` row from opening `/office-tv` is the feature itself, not test data.
- `pnpm db:push:dev` only. Answer **No** to every data-loss prompt. The only two statements this change adds: `ALTER TYPE user_role ADD VALUE 'office-tv'` and `CREATE TABLE device_code`. The owner runs `db:push:prod` before the squash-merge.
- Work in a worktree on `feat/office-tv-mode` off `origin/main`. Commit by explicit path. No stash, checkout or reset. After a scripted edit of a CRLF file, check `git diff --shortstat`. Agents never push to or merge into `main`.
- Scope is the spec's Files section plus the files this plan names. Anything else: stop and ask.
- Comments say why, never what. No new `DOCS.md`. Named exports, one component per file, constants in `constants/`, helpers in `lib/`.
- Terms are fixed (CONTEXT.md): Office TV, Office TV account, TV mode, TV home, Pair / Unpair, main admin account. Code stem `officeTv` / `office-tv`. Never "display", "kiosk account" or "office account" in new code or copy.
- Office hours: **Sunday to Friday, 8 AM to 8 PM Pacific. Saturday closed.**
- Exact values: client id `'tpr-office-tv'`; cookie `office_tv=1`, max age 400 days; TV home `ROOTS.dashboard.analytics()`; refresh every 60 s in hours; deploy check every 5 min in hours; session upkeep every 6 h at all hours; badge warns after 5 min without a successful refresh in hours.
- Copy fixed by the spec, verbatim:
  - pairing line: "On your phone: Settings → Office TVs → Pair a TV, then enter this code."
  - staff notice: "This page is for the Office TVs. You're signed in as <name>."
  - loop error: "This TV can't open its home page"
  - after pairing: "Paired. The TV switches over within a few seconds"
  - empty list: "No TVs paired yet"
  - off hours badge: "Paused until <open time>"
- UI uses tokens from `DESIGN.md` and `docs/design-system/theme-conventions.md` only. Screenshots in light and dark before any UI task is called done.

## Review Focus

1. **A code typed the way people type it** ("abcd efgh", "ABCD-EFGH", "abcdefgh ") pairs. Pinned in Task 4 (normalize check) and Task 6 (input accepts lowercase and the dash).
2. **A transient failure is not a sign-out.** Wi-Fi drops, a 5xx or a Neon cold start at 8 AM must leave the TV on TV home with the badge warning. Only `UNAUTHORIZED`, or `FORBIDDEN` from an analytics query, sends it to `/office-tv`. Pinned in Task 8 (offline check).
3. **Office-hours edges in Pacific time**, whatever the TV's own clock zone: 7:59 / 8:00 / 19:59 / 20:00, Saturday, and the DST weeks. Pinned in Task 8 (office-hours check).
4. **Playwright `?as=` sessions are Office TV sessions too.** They show up under Paired TVs. Every verification that signs in as the Office TV account unpairs its own session at the end. Pinned in Task 9 Step 5.
5. **A code that expires while the owner is typing** (30 min) gets a fresh code on the TV, and the stale code gets the plain error in Settings, not a crash. Pinned in Task 5 (expiry path) and Task 9 (owner tries a wrong code first).

---

### Task 0: Worktree and carried docs

**Files:**
- Create (in the worktree): `docs/superpowers/specs/2026-11-03-office-tv-mode-design.md`, `docs/superpowers/plans/2026-11-03-office-tv-mode.md` (copied from local main's working tree)
- Modify (in the worktree): `CONTEXT.md`, `docs/plans/2026-09-26-analytics-epic.md`

- [ ] **Step 1:** Create the worktree: `git worktree add ../tri-pros-website-office-tv -b feat/office-tv-mode origin/main` (or Orca). Copy `.env`, `.env.local` per `.worktreeinclude`, and set a free `PORT` in the worktree's `.env.local`.
- [ ] **Step 2:** Copy the spec and this plan into the worktree.
- [ ] **Step 3:** Carry **only the Office TV hunks** from local main's uncommitted `CONTEXT.md` (the new "## Accounts and Office TV terms" section and the setter row's "main admin account" wording) and the **C47 row** of the analytics epic. Read `git diff CONTEXT.md docs/plans/2026-09-26-analytics-epic.md` on local main and apply those hunks by hand. Those files carry other sessions' edits on local main, so never copy them whole. Leave local main's copies as they are.
- [ ] **Step 4:** `pnpm install`. Then `git diff --stat` shows exactly those four files.
- [ ] **Step 5: Commit**

```bash
git add docs/superpowers/specs/2026-11-03-office-tv-mode-design.md docs/superpowers/plans/2026-11-03-office-tv-mode.md CONTEXT.md docs/plans/2026-09-26-analytics-epic.md
git commit -m "docs(office-tv): spec, plan, vocabulary and analytics C47"
```

---

### Task 1: The `office-tv` role, the `read AnalyticsReport` gate, and the session-renewal fix

**Files:**
- Modify: `src/shared/constants/enums/user.ts`
- Modify: `src/shared/domains/permissions/types.ts` (`SubjectsWithoutSpec`)
- Create: `src/shared/domains/permissions/rules/office-tv.ts`
- Modify: `src/shared/domains/permissions/abilities.ts` (`rulesForUser`)
- Create: `src/shared/domains/permissions/lib/is-office-tv.ts`
- Modify: `src/shared/domains/permissions/server/get-request-actor.ts:25`

**Interfaces:**
- Produces:
  - `userRoles = ['user', 'homeowner', 'agent', 'super-admin', 'dispatcher', 'office-tv']`. Appended last; nothing else changes order.
  - `SubjectsWithoutSpec.AnalyticsReport: 'read'`, so `Permission` admits `['read', 'AnalyticsReport']`.
  - `officeTvRules(): PermissionRule[]`, built with `defineRules`, holding exactly `can('read', 'AnalyticsReport')`.
  - `isOfficeTv(actor: Pick<Actor, 'ability'>): boolean`, which is `actor.ability.cannot('access', 'Dashboard') && actor.ability.can('read', 'AnalyticsReport')`. It is pure, with no `server-only` import, so client code may use it.

- [ ] **Step 1:** Append `'office-tv'` to `userRoles`. `pnpm tsc` now fails in `rulesForUser` (the switch has no case). That failure is the check that the role reaches the permissions layer.
- [ ] **Step 2:** Add `AnalyticsReport: 'read'` to `SubjectsWithoutSpec`, with a one-line doc comment saying why it is named for the report: the July engine in `src/shared/domains/analytics/` must never ride along on this grant.
- [ ] **Step 3:** Create `officeTvRules()`, shaped like `rules/homeowner.ts`. Add `case 'office-tv': return officeTvRules()` to `rulesForUser`.
- [ ] **Step 4:** Create `isOfficeTv` in `lib/is-office-tv.ts`. Its doc comment says code asks this, never `role === 'office-tv'`.
- [ ] **Step 5:** In `getRequestActor`, call `auth.api.getSession({ headers: await headers(), query: { disableRefresh: true } })`. Add one comment on why: there is no `nextCookies()`, so a renewal here updates the row and drops the cookie, and only `/api/auth/get-session` can renew.
- [ ] **Step 6: Rule check.** Write a scratch script, `<scratchpad>/office-tv/rules-check.ts`, that imports `rulesForUser` and `packRules` (`@casl/ability/extra`). It prints `packRules(rulesForUser({ id: '00000000-0000-4000-8000-000000000000', role: 'office-tv' }))` and asserts the result deep-equals `[['read', 'AnalyticsReport']]`. Run it with `node --conditions=react-server --import tsx <script>` from the repo root, so `server-only` and `@/` resolve. Expected: it prints one rule and exits 0. Importing `abilities.ts` also runs `assertRules` for every role, so a clean exit covers that check. If the import chain cannot load outside Next, say so and rely on Step 7 plus the Task 2 page check.
- [ ] **Step 7:** `pnpm tsc && pnpm lint`. Expected: both clean.
- [ ] **Step 8: Session renewal (D18).** On the worktree's dev server, temporarily set `session: { updateAge: 60, … }` in `auth/server.ts`. This edit is never committed.
  1. Sign in with `/api/dev/playwright-session?secret=…` (default `info@`).
  2. Wait 70 s.
  3. Load `/dashboard` and call one tRPC query.
  4. Read the session row's `updated_at` with a read-only SQL `SELECT` (Neon MCP `run_sql`, dev branch). Expected: unchanged, and no `Set-Cookie` for the session token on the page or tRPC responses.
  5. Call `GET /api/auth/get-session`. Expected: a `Set-Cookie` for the session token, and `updated_at` moves.
  6. Revert `updateAge`, then check `git diff src/shared/domains/auth/server.ts` is empty.
- [ ] **Step 9: Commit**

```bash
git add src/shared/constants/enums/user.ts src/shared/domains/permissions/types.ts src/shared/domains/permissions/rules/office-tv.ts src/shared/domains/permissions/abilities.ts src/shared/domains/permissions/lib/is-office-tv.ts src/shared/domains/permissions/server/get-request-actor.ts
git commit -m "feat(permissions): office-tv role with read AnalyticsReport; server session reads stop renewing"
```

---

### Task 2: Office TV constants, routes, and the analytics surfaces open to `read AnalyticsReport`

**Files:**
- Create: `src/shared/domains/office-tv/constants/office-tv.ts`
- Modify: `src/shared/config/roots.ts` (new top-level `officeTv` key, beside `pwa`)
- Modify: `eslint.config.js:9` (`NAV_PATH_RE`)
- Modify: `src/shared/domains/permissions/lib/protect-dashboard-page.ts`
- Modify: `src/trpc/routers/analytics.router.ts`
- Modify: `src/app/(frontend)/dashboard/analytics/page.tsx`
- Modify: `src/features/analytics/dal/server/get-analytics-filter-options.ts`
- Modify: `src/features/analytics/hooks/use-analytics-labels.ts`
- Modify: `src/features/analytics/ui/views/analytics-view.tsx`, `src/features/analytics/ui/components/analytics-tabs-list.tsx`

**Interfaces:**
- Consumes: `isOfficeTv` and the `['read', 'AnalyticsReport']` permission (Task 1).
- Produces:
  - `ROOTS.officeTv = { root: () => '/office-tv', leave: () => '/office-tv/leave' }`.
  - In `constants/office-tv.ts`:
    - `OFFICE_TV_CLIENT_ID = 'tpr-office-tv'`
    - `OFFICE_TV_COOKIE = 'office_tv'`
    - `OFFICE_TV_COOKIE_MAX_AGE = 60 * 60 * 24 * 400`
    - `OFFICE_TV_SENT_COOKIE = 'office_tv_sent'`
    - `OFFICE_TV_SENT_COOKIE_MAX_AGE = 30`
    - `OFFICE_TV_HOME = ROOTS.dashboard.analytics()`
    - `OFFICE_TV_HOME_REFUSED_PARAM = 'error'` with the value `'home'`
    - `DEPLOY_VERSION_PATH = '/api/deploy-version'`
  - `protectDashboardPage(options?: { admit?: Permission }): Promise<DashboardAuthState>`.
  - `AnalyticsFilterOptions.closers: { id: string, name: string }[]`.
  - `useAnalyticsLabels()` keeps its return type exactly; `closers` now comes from `filterOptions`.

**D10, as settled here.** A page cannot read its own path, so the loop guard is a short-lived cookie instead of `?from=<path>`.
- `/office-tv` (Task 5) sets `office_tv_sent=1` (30 s) right before it sends the TV to TV home.
- When `protectDashboardPage` refuses an Office TV, it redirects to `/office-tv?error=home` if that cookie is present, and to plain `/office-tv` if not.
- A stray URL therefore lands on TV home. A TV home that refuses the TV ends on the error.

- [ ] **Step 1: Baseline.** With the dev server up, sign in as super-admin (`playwright-session`, default user). Screenshot `/dashboard/analytics` at 1440×900 in light and dark. Then screenshot the Leads and Spend tabs in light. Save the shots to `<scratchpad>/office-tv/before/`.
- [ ] **Step 2:** Create the constants file. Shape it like `table-preferences-cookie.ts`: each constant gets a one-line why where it is not obvious. One example is why the sent cookie lives only 30 s.
- [ ] **Step 3:** Add `ROOTS.officeTv`. Add `office-tv` to the alternation in `NAV_PATH_RE`. Then a hand-written `href="/office-tv"` fails lint.
- [ ] **Step 4:** Change `protectDashboardPage(options?)` for an actor who `cannot('access','Dashboard')`, checked in this order:
  1. `options?.admit` and `actor.ability.can(...options.admit)` → return `authenticated`.
  2. `isOfficeTv(actor)` → `redirect()` to `ROOTS.officeTv.root()`, adding `?error=home` when `(await cookies()).get(OFFICE_TV_SENT_COOKIE)` is present.
  3. Otherwise `redirect('/')`, as today.
- [ ] **Step 5:** In `analytics.router.ts`, define `analyticsReportProcedure` on `protectedProcedure`, shaped like `visitMessagesProcedure`. It throws `FORBIDDEN` when `ctx.actor.ability.cannot('read', 'AnalyticsReport')`. `report` and `filterOptions` use it. It is never built on `agentProcedure` or `superAdminProcedure`; its comment says why (the `access Dashboard` grant the Office TV account must not hold).
- [ ] **Step 6:** Analytics page:
  - call `protectDashboardPage({ admit: ['read', 'AnalyticsReport'] })`;
  - change the second guard to `cannot('read', 'AnalyticsReport')` → `redirect(ROOTS.dashboard.root)`;
  - delete the `getInternalUsers` prefetch;
  - update the guard comment (agents still bounce; super-admins and the Office TV account pass).
- [ ] **Step 7:** In `getAnalyticsFilterOptions`, add `listUsersByRoles(PARTICIPANT_ROLES)` to the `Promise.all`. Map it to `closers: rows.map(u => ({ id: u.id, name: u.name }))`, so no email or image leaves the server.
- [ ] **Step 8:** In `useAnalyticsLabels`, drop the `getInternalUsers` query. Use `options.data?.closers ?? []`, and key `closerName`'s "…" placeholder on `options.data`.
- [ ] **Step 9:** Spend and Projects for super-admins only:
  - In `AnalyticsTabsList`, the report triggers come from `REPORT_TAB_KEYS`. The separator, the Projects trigger and the Spend trigger sit inside one `<Can permission={['manage', 'all']}>`.
  - In `AnalyticsView`, the `projects` and `spend` `TabsContent` sit inside the same `Can`.
- [ ] **Step 10:** `pnpm tsc && pnpm lint`. Then `rg -n "getInternalUsers" src/features/analytics "src/app/(frontend)/dashboard/analytics"` returns nothing.
- [ ] **Step 11: Super-admin parity.** Repeat the Step 1 screenshots into `<scratchpad>/office-tv/after/`. They must match the baseline: closer names in the Appointments/Sales "closer" breakdowns, and Spend and Projects tabs present. Also check that an agent session (`?as=<an agent's email>`, a real agent the owner names, or skip) still bounces from `/dashboard/analytics` to `/dashboard`.
- [ ] **Step 12: Unguarded pages.** Run `find "src/app/(frontend)/dashboard" -name page.tsx | xargs grep -L protectDashboardPage` and report the list (today: `pipeline/page.tsx` and `pipelines/page.tsx`). Read each one. If it only redirects, note that. Otherwise report it to the owner; do not change it in this task.
- [ ] **Step 13: Commit**

```bash
git add src/shared/domains/office-tv/constants/office-tv.ts src/shared/config/roots.ts eslint.config.js src/shared/domains/permissions/lib/protect-dashboard-page.ts src/trpc/routers/analytics.router.ts "src/app/(frontend)/dashboard/analytics/page.tsx" src/features/analytics/dal/server/get-analytics-filter-options.ts src/features/analytics/hooks/use-analytics-labels.ts src/features/analytics/ui/views/analytics-view.tsx src/features/analytics/ui/components/analytics-tabs-list.tsx
git commit -m "feat(analytics): report readable with read AnalyticsReport; closers from filterOptions; Spend super-admin only"
```

---

### Task 3: `device_code` table and the better-auth device plugin

**Files:**
- Modify: `src/shared/db/schema/auth.ts`. `schema/index.ts` already has `export * from './auth'`.
- Modify: `src/shared/domains/auth/server.ts`
- Modify: `src/shared/domains/auth/client.ts`

**Interfaces:**
- Consumes: `OFFICE_TV_CLIENT_ID` (Task 2), `ROOTS.dashboard.settings()`.
- Produces:
  - Table `deviceCode`. The export name matters: the adapter finds it by that name.
  - Columns:
    - `id` text primary key
    - `deviceCode` (`device_code`, text, not null, unique)
    - `userCode` (`user_code`, text, not null, unique)
    - `userId` (`user_id`, text, references `user.id`, on delete cascade)
    - `expiresAt` (`expires_at`, timestamp, not null)
    - `status` (text, not null)
    - `lastPolledAt` (`last_polled_at`, timestamp)
    - `pollingInterval` (`polling_interval`, integer)
    - `clientId` (`client_id`, text)
    - `scope` (text)
  - Timestamps in Date mode, never `mode: 'string'`.
  - Client exports `device` and `getSession` from `createAuthClient`.

- [ ] **Step 1:** Add `deviceCode` to `auth.ts` beside `verification`. Match `node_modules/better-auth/dist/plugins/device-authorization/schema.mjs` field for field. One comment says why it is hand-written: the CLI generator would overwrite this hand-kept file.
- [ ] **Step 2:** In `auth/server.ts`, make three changes:
  - `plugins: [openAPI(), deviceAuthorization({ verificationUri: ROOTS.dashboard.settings(), validateClient: clientId => clientId === OFFICE_TV_CLIENT_ID })]`. One comment says why the URI is relative: it resolves per request host, so prod, preview and the tunnel each get their own.
  - `disabledPaths: ['/device', '/device/approve', '/device/deny']`. The comment says approval goes only through `officeTvs.pair`, so no one can pair a device to their own account, and `GET /device` would answer whether a code exists.
  - `hooks: { after: createAuthMiddleware(async (ctx) => { … }) }`. On `ctx.path === '/device/token'` with `ctx.context.newSession`, it calls `setSessionCookie(ctx, ctx.context.newSession)`. Imports: `createAuthMiddleware` from `better-auth/api`, `setSessionCookie` from `better-auth/cookies`. The comment says why: the plugin creates the session but sets no cookie on that route.
- [ ] **Step 3:** In `auth/client.ts`, add `deviceAuthorizationClient()` to `plugins`, and add `device` and `getSession` to the destructured exports.
- [ ] **Step 4:** `pnpm tsc && pnpm lint`.
- [ ] **Step 5:** `pnpm db:push:dev`. The prompt must show only the enum value and the new table. Answer **No** to any drop or data-loss prompt. If it offers drops, abort with No, say which objects it offered, and stop for the owner.
- [ ] **Step 6: Closed routes.** These calls write nothing. Run them against the dev server:
  - `curl -i localhost:$PORT/api/auth/device?user_code=X` → `404`;
  - `curl -i -X POST localhost:$PORT/api/auth/device/approve -H 'content-type: application/json' -d '{"userCode":"X"}'` → `404`;
  - `/device/deny` → `404`.
- [ ] **Step 7: Client check.** Run `curl -i -X POST localhost:$PORT/api/auth/device/code -H 'content-type: application/json' -d '{"client_id":"someone-else"}'`. Expected: a 4xx with `invalid_client`, and no row is written; confirm with a read-only `SELECT count(*) FROM device_code`.
- [ ] **Step 8: Commit**

```bash
git add src/shared/db/schema/auth.ts src/shared/domains/auth/server.ts src/shared/domains/auth/client.ts
git commit -m "feat(auth): device authorization for Office TVs; approve routes closed; token poll sets the session cookie"
```

---

### Task 4: The Office TV account and the `officeTvs` router

**Files:**
- Modify: `src/shared/constants/system-users.ts`
- Create: `src/shared/domains/office-tv/lib/normalize-user-code.ts`
- Create: `src/shared/entities/users/dal/server/office-tv.ts`
- Create: `src/trpc/routers/office-tvs.router.ts`
- Modify: `src/trpc/routers/app.ts`

**Interfaces:**
- Consumes: the `deviceCode` table (Task 3), `OFFICE_TV_CLIENT_ID` (Task 2), `auth.$context` (`internalAdapter`).
- Produces:
  - `OFFICE_TV_EMAIL = 'office-tv@triprosremodeling.invalid'`, with a comment saying why `.invalid`: no Google account can own it, so pairing is the only way in.
  - `normalizeUserCode(code: string): string`: upper-cases and removes whitespace and `-`.
  - In `office-tv.ts`, all returning `DalReturn`:
    - `findOfficeTvAccountId(): Promise<DalReturn<string | null>>`
    - `ensureOfficeTvAccountId(): Promise<DalReturn<string>>`
    - `approveOfficeTvDeviceCode(userCode: string, officeTvUserId: string): Promise<DalReturn<boolean>>`
    - `listOfficeTvSessions(officeTvUserId: string): Promise<DalReturn<OfficeTvSession[]>>`
    - `deleteOfficeTvSession(officeTvUserId: string, sessionId: string): Promise<DalReturn<boolean>>`
  - `export interface OfficeTvSession { id: string, userAgent: string | null, ipAddress: string | null, createdAt: Date, updatedAt: Date }`.
  - `officeTvsRouter`, registered in `app.ts` as `officeTvsRouter`. Every procedure is on `superAdminProcedure`:
    - `pair`: input `{ userCode: string }` (`z.string().min(1)`), returns `void`.
    - `list`: returns `OfficeTvSession[]`.
    - `unpair`: input `{ sessionId: string }`, returns `void`.

- [ ] **Step 1: Normalize check.** Create `normalizeUserCode`. Then write `<scratchpad>/office-tv/normalize-check.ts`. It asserts that `'abcd efgh'`, `'ABCD-EFGH'`, `' abcdefgh '` and `'AbCd-eFgH'` all give `'ABCDEFGH'`. Run it with `node --import tsx <script>`. Expected: exit 0.
- [ ] **Step 2: `findOfficeTvAccountId` / `ensureOfficeTvAccountId`.** Use `(await auth.$context).internalAdapter`.
  1. `findUserByEmail(OFFICE_TV_EMAIL)`. When found, return the id; if its role is not `'office-tv'`, call `updateUser(id, { role: 'office-tv' })` first.
  2. If not found (ensure only), `createUser({ email: OFFICE_TV_EMAIL, name: 'Office TV', emailVerified: false })`, then `updateUser(id, { role: 'office-tv' })`.
  3. On a unique-violation error from `createUser` (two pairs racing), call `findUserByEmail` again and use that row.
  The precedent is `src/app/api/dev/playwright-session/route.ts:84-90`. `find…` never creates.
- [ ] **Step 3: `approveOfficeTvDeviceCode`.** One Drizzle `update(deviceCode)`:
  - `.set({ status: 'approved', userId: officeTvUserId })`
  - `.where(and(eq(deviceCode.userCode, userCode), eq(deviceCode.status, 'pending'), gt(deviceCode.expiresAt, new Date()), eq(deviceCode.clientId, OFFICE_TV_CLIENT_ID)))`
  - `.returning({ id: deviceCode.id })`
  It returns `rows.length === 1`. No read before the write. The comment says why: the conditional update is the race guard.
- [ ] **Step 4: Sessions.**
  - `listOfficeTvSessions` calls `internalAdapter.listSessions(id, { onlyActiveSessions: true })`, sorts by `createdAt` descending, and maps to `OfficeTvSession`. The token is dropped in the map and never spread.
  - `deleteOfficeTvSession` finds the session among that list by `id`. It returns `false` when the session is absent, and otherwise calls `internalAdapter.deleteSession(found.token)` and returns `true`.
- [ ] **Step 5: Router.**
  - `pair`:
    1. `ensureOfficeTvAccountId()`.
    2. `approveOfficeTvDeviceCode(normalizeUserCode(input.userCode), id)`.
    3. On `false`, throw `TRPCError({ code: 'BAD_REQUEST', message: "That code didn't match a TV waiting to pair. Check the code on the TV and try again." })`.
  - `list`: `findOfficeTvAccountId()`, then `null → []`, else `listOfficeTvSessions`.
  - `unpair`: `findOfficeTvAccountId()`. Throw `NOT_FOUND` when it is null or the delete returns `false`.
  - Every DAL result goes through `dalToTrpc`.
- [ ] **Step 6:** Register `officeTvsRouter` in `app.ts`, keeping its alphabetical-ish order.
- [ ] **Step 7:** `pnpm tsc && pnpm lint`.
- [ ] **Step 8: Read-only router check.** As super-admin in Playwright, call `officeTvsRouter.list` through the page's tRPC client (or `GET /api/trpc/officeTvsRouter.list`). Expected: `[]` before the owner's first pairing, and no `user` row created; confirm with `SELECT count(*) FROM "user" WHERE email = 'office-tv@triprosremodeling.invalid'` → 0. Then call `unpair` with `sessionId: 'nope'`. Expected: `NOT_FOUND`. Do **not** call `pair` here. It creates the account, and the owner's pairing in Task 9 is the check.
- [ ] **Step 9: Commit**

```bash
git add src/shared/constants/system-users.ts src/shared/domains/office-tv/lib/normalize-user-code.ts src/shared/entities/users/dal/server/office-tv.ts src/trpc/routers/office-tvs.router.ts src/trpc/routers/app.ts
git commit -m "feat(office-tv): Office TV account and officeTvs pair, list, unpair"
```

---

### Task 5: The `/office-tv` page and `/office-tv/leave`

**Files:**
- Create: `src/app/(frontend)/office-tv/page.tsx`
- Create: `src/app/(frontend)/office-tv/leave/route.ts`
- Create: `src/shared/domains/office-tv/lib/tv-mode-cookies.ts`
- Create: `src/shared/domains/office-tv/lib/format-user-code.ts`
- Create: `src/shared/domains/office-tv/ui/office-tv-pairing.tsx`
- Create: `src/shared/domains/office-tv/ui/office-tv-enter.tsx`
- Create: `src/shared/domains/office-tv/ui/office-tv-message.tsx`
- Modify: `src/app/robots.ts`

**Interfaces:**
- Consumes:
  - `device` and `getSession` (Task 3)
  - `isOfficeTv` (Task 1)
  - from Task 2: `ROOTS.officeTv`, `OFFICE_TV_*`, `OFFICE_TV_HOME`, `OFFICE_TV_HOME_REFUSED_PARAM`
  - `getRequestActor`
- Produces:
  - `enterTvMode(): void`, client only. It writes `office_tv=1; path=/; max-age=OFFICE_TV_COOKIE_MAX_AGE; samesite=lax` and `office_tv_sent=1; path=/; max-age=30; samesite=lax`, then calls `window.location.replace(OFFICE_TV_HOME)`. A full load, so the layout reads the cookie.
  - `isTvModeDocument(): boolean`, client only. True when `document.cookie` holds `office_tv=1`; it is wrapped in try/catch and returns `false` on the server. Task 7 uses it.
  - `formatUserCode(code: string): string`. `'ABCDEFGH'` becomes `'ABCD-EFGH'`.
  - `<OfficeTvPairing />`, `<OfficeTvEnter />`, and `<OfficeTvMessage title body action? />`. The action is a `Link` to `ROOTS.dashboard.root`.

- [ ] **Step 1: The page.** It is a server component with `dynamic = 'force-dynamic'` and `metadata.robots = { index: false }`. It reads `getRequestActor()` and `searchParams`, then branches:
  - no session → `<OfficeTvPairing />` (D22)
  - `isOfficeTv(actor)` and `error === 'home'` → `<OfficeTvMessage title="This TV can't open its home page" …/>` (D10)
  - `isOfficeTv(actor)` → `<OfficeTvEnter />` (D23; on mount it calls `enterTvMode()`)
  - anything else → `<OfficeTvMessage>` with "This page is for the Office TVs. You're signed in as {session.user.name}." and a link back to the dashboard (D24). No cookie is set.
- [ ] **Step 2: `OfficeTvPairing`.** This state machine is the one part the signatures don't settle:

```
request: device.code({ client_id: OFFICE_TV_CLIENT_ID })
  failure → show "Connecting…", retry after 2s, 4s, 8s … capped at 30s
  success → show formatUserCode(user_code) + the spec's pairing line; interval = (interval ?? 5) + 1 seconds
poll every interval: device.token({ grant_type: 'urn:ietf:params:oauth:grant-type:device_code', device_code, client_id: OFFICE_TV_CLIENT_ID })
  data                      → enterTvMode()
  authorization_pending     → keep polling
  slow_down                 → interval += 5, keep polling
  expired_token | access_denied → back to request (new code)
  network error / 5xx       → keep polling quietly
```

  The OAuth error name is on the client error object. better-auth spreads the `APIError` body onto it, so read `error.error` and confirm it on dev with one pending poll. Clear the timers on unmount.
  The look follows the spec: tokens only, readable across the room, the code very large in `font-mono tabular-nums`, and nothing moving except a quiet waiting indicator.
- [ ] **Step 3:** `leave/route.ts` `GET`:
  1. Build `NextResponse.redirect(new URL(ROOTS.dashboard.root, request.url))`.
  2. Expire `office_tv` and `office_tv_sent` on it (`maxAge: 0`, `path: '/'`).
  3. If `isOfficeTv((await getRequestActor()).actor)`, call `auth.api.signOut({ headers: request.headers, asResponse: true })` and append each of its `set-cookie` headers to the redirect.
  4. Return it.
  The comment says why the sign-out is there: without it `/dashboard` would send the Office TV account straight back into TV mode.
- [ ] **Step 4:** Add `'/office-tv'` to `robots.ts`'s `disallow`.
- [ ] **Step 5:** `pnpm tsc && pnpm lint`.
- [ ] **Step 6: Playwright** (script in `<scratchpad>/office-tv/page-check.mjs`, dev server, 1440×900, light and dark):
  1. Signed out → `/office-tv` shows a code matching `/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/` and the pairing line. Over 15 s, the network shows `/api/auth/device/token` calls about 6 s apart, each answered `authorization_pending`. Screenshot.
  2. **Expiry path:** intercept `/api/auth/device/token` once to answer `400 {"error":"expired_token"}`. Expected: a new `/device/code` call and a different code on screen.
  3. **Connecting:** fail `/api/auth/device/code` twice with a network abort. Expected: "Connecting…", then a code.
  4. As super-admin (`playwright-session`) → `/office-tv` shows the staff notice with the user's name. Expected: no `office_tv` cookie in `context.cookies()`. Screenshot.
  5. As super-admin with `office_tv=1` added by hand → `/office-tv/leave` lands on `/dashboard`, still signed in, with no `office_tv` cookie.
- [ ] **Step 7: Commit**

```bash
git add "src/app/(frontend)/office-tv" src/shared/domains/office-tv/lib/tv-mode-cookies.ts src/shared/domains/office-tv/lib/format-user-code.ts src/shared/domains/office-tv/ui src/app/robots.ts
git commit -m "feat(office-tv): pairing page and leave route"
```

---

### Task 6: Settings → Office TVs

**Files:**
- Create: `src/features/agent-settings/ui/components/office-tvs-section.tsx`
- Create: `src/features/agent-settings/ui/components/pair-office-tv-form.tsx`
- Create: `src/features/agent-settings/ui/components/office-tv-row.tsx`
- Create: `src/features/agent-settings/lib/describe-tv-user-agent.ts`
- Create: `src/features/agent-settings/constants/office-tv-code.ts`
- Modify: `src/features/agent-settings/ui/views/settings-view.tsx`

**Interfaces:**
- Consumes: `officeTvsRouter.pair` / `list` / `unpair` (Task 4), `OfficeTvSession`, and `normalizeUserCode` (Task 4).
- Produces:
  - `describeTvUserAgent(userAgent: string | null): string`. For `Mozilla/5.0 (Linux; Android 14; 65M7SG Build/UP1A…; wv) …` it gives `'65M7SG'`: the text between `Android <n>; ` and ` Build/`. Otherwise it gives the raw UA, or `'Unknown device'` when the UA is null.
  - `OFFICE_TV_CODE_LENGTH = 8`, and `OFFICE_TV_CODE_PATTERN`, the plugin charset `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` as a regex that also accepts lowercase.

- [ ] **Step 1:** Write `describeTvUserAgent`, plus a scratch check that asserts it on:
  - the Hisense-style string above;
  - a desktop Chrome UA (returned raw);
  - `null` (`'Unknown device'`).
  Run it with `node --import tsx`.
- [ ] **Step 2: `PairOfficeTvForm`.**
  - An `InputOTP` (`src/shared/components/ui/input-otp.tsx`) with `maxLength={OFFICE_TV_CODE_LENGTH}`, `pattern` from the constant, and a visual 4 + 4 split. Pasting `ABCD-EFGH` works: pass `pasteTransformer={normalizeUserCode}`.
  - A Pair button showing the existing button busy state while the mutation runs.
  - `?user_code=` in the URL prefills the field and scrolls the card into view (the "opens" in the spec).
  - On success:
    - show "Paired. The TV switches over within a few seconds";
    - clear the field;
    - poll `list` every 3 s (`refetchInterval`) until a session newer than the pair click appears or 30 s pass.
  - The server's `BAD_REQUEST` message shows inline under the field.
- [ ] **Step 3: `OfficeTvRow`.** It shows `describeTvUserAgent`, "Paired" (`createdAt`, `formatBusinessDayTime`), "Last refreshed" (`updatedAt`, `formatDistanceToNow` with suffix), and the IP. Unpair is a destructive button that confirms first, using the app's existing confirm pattern; check how other destructive settings actions confirm and reuse it. After `unpair` it invalidates `list`. At 390 px the fields stack.
- [ ] **Step 4: `OfficeTvsSection`.** A `Card` like `IntegrationsSection`: title "Office TVs" and a one-line description, then the form, a `Separator`, and the list. The list has three states: a loading skeleton, the empty state "No TVs paired yet", and an error state with Retry.
- [ ] **Step 5:** In `SettingsView`, mount `<Can permission={['manage', 'all']}><OfficeTvsSection /></Can>` as a full-width row after the two-column grid.
- [ ] **Step 6:** `pnpm tsc && pnpm lint`.
- [ ] **Step 7: Screenshots** as super-admin on `/dashboard/settings`:
  - 1440×900 and 390×844, light and dark, with the empty state;
  - the busy button (intercept `pair` with a 3 s delay; the interception never reaches the server, so nothing is written);
  - the inline error (intercept `pair` to return the `BAD_REQUEST` shape);
  - `?user_code=abcdefgh` prefilled.
  Also screenshot `/dashboard/settings` as an agent, if the owner names one for `?as=`. The card must be absent.
- [ ] **Step 8: Commit**

```bash
git add src/features/agent-settings/ui/components/office-tvs-section.tsx src/features/agent-settings/ui/components/pair-office-tv-form.tsx src/features/agent-settings/ui/components/office-tv-row.tsx src/features/agent-settings/lib/describe-tv-user-agent.ts src/features/agent-settings/constants/office-tv-code.ts src/features/agent-settings/ui/views/settings-view.tsx
git commit -m "feat(settings): Office TVs card to pair and unpair"
```

---

### Task 7: TV-mode layout

**Files:**
- Modify: `src/app/(frontend)/dashboard/layout.tsx`
- Modify: `src/features/agent-dashboard/ui/components/dashboard-session-content.tsx`
- Modify: `src/shared/domains/pwa/lib/register-service-worker.ts` (`isSwitchedOff`)
- Modify: `src/app/(frontend)/globals.css`

**Interfaces:**
- Consumes: `OFFICE_TV_COOKIE`, `ROOTS.officeTv` (Task 2), `isTvModeDocument()` (Task 5).
- Produces:
  - `DashboardSessionContent({ children, tvMode }: { children: React.ReactNode, tvMode?: boolean })`.
  - A `data-tv` attribute on the content wrapper in TV mode. Task 8 mounts its runtime beside it.

- [ ] **Step 1:** In the layout, set `const tvMode = cookieStore.get(OFFICE_TV_COOKIE)?.value === '1'`.
  - `tvMode && !hasSessionCookie` → `redirect(ROOTS.officeTv.root())`, before any markup.
  - Keep the tree, including `SidebarProvider` and `SidebarInset`, because pages may read the sidebar context. Gate each of these with `!tvMode`: `MeetingSplashMount`, `GlobalDialogs`, `PwaInstallPrompt`, `PwaLaunchReady`, the sidebar boundary, `DashboardSessionMobileNav` and `DashboardSessionOverlays`.
  - `GlobalDialogs` goes because `rg "openModal|useModal" src/features/analytics` is empty. Re-run that grep, and keep it mounted if it is no longer empty.
  - `ServiceWorkerRegistrar` stays.
  - Pass `tvMode` to `DashboardSessionContent`.
  - Wrap the content `div` with `data-tv={tvMode ? '' : undefined}`.
- [ ] **Step 2:** In `DashboardSessionContent`, with no session: `tvMode` → `redirect(ROOTS.officeTv.root())`, otherwise `<DashboardSignIn />`. `PushSubscriptionBanner` renders only when `!tvMode`. Update the top comment's sentence about the sign-in screen.
- [ ] **Step 3:** `isSwitchedOff()` also returns `true` when `isTvModeDocument()`, with one comment on why: a kiosk gains nothing from offline caching, and a stale worker is what keeps a TV on an old deploy.
- [ ] **Step 4:** In `globals.css`, add `html:has([data-tv]) { font-size: 125%; }`. The comment says three things:
  - why it uses `html:has(...)`: Tailwind sizes are `rem`, so only the root font scales them, and the frontend layout's `<html>` must stay cookie-free;
  - the value is tuned on the wall after the D30 measurement;
  - breakpoints don't move, because media-query `rem` is the initial 16 px.
- [ ] **Step 5:** `pnpm tsc && pnpm lint`.
- [ ] **Step 6: Playwright** (super-admin plus a hand-set `office_tv=1`; the spec allows this for building TV mode):
  1. `/dashboard/analytics` at 1920×1080 and at 960×540, light and dark: no sidebar, no mobile nav, no install prompt, no push banner, text scaled. Screenshot each.
  2. `await page.evaluate(() => navigator.serviceWorker.getRegistrations().then(r => r.length))` → `0` after load.
  3. Clear the session cookies but keep `office_tv` → `/dashboard/analytics` ends on `/office-tv` showing a code, never `DashboardSignIn`.
  4. Without `office_tv` → `/dashboard/analytics` matches Task 2's "after" screenshots.
- [ ] **Step 7: Commit**

```bash
git add "src/app/(frontend)/dashboard/layout.tsx" src/features/agent-dashboard/ui/components/dashboard-session-content.tsx src/shared/domains/pwa/lib/register-service-worker.ts "src/app/(frontend)/globals.css"
git commit -m "feat(office-tv): TV mode drops staff chrome and the service worker; signed-out TVs go to /office-tv"
```

---

### Task 8: TV-mode runtime: office hours, refresh, deploys, sign-out and freshness

**Files:**
- Create: `src/shared/constants/company/office-hours.ts`; modify `src/shared/constants/company/index.ts` to export it
- Create: `src/shared/domains/office-tv/lib/office-hours.ts`
- Modify: `src/shared/config/server-env.ts` (`VERCEL_GIT_COMMIT_SHA: z.string().optional()`)
- Create: `src/app/api/deploy-version/route.ts`
- Create: `src/shared/domains/office-tv/hooks/use-office-hours.ts`, `use-office-hours-refresh.ts`, `use-deploy-reload.ts`, `use-signed-out-redirect.ts`, `use-session-upkeep.ts`
- Create: `src/shared/domains/office-tv/ui/office-tv-runtime.tsx`, `src/shared/domains/office-tv/ui/office-tv-freshness-badge.tsx`
- Modify: `src/app/(frontend)/dashboard/layout.tsx` (mount `<OfficeTvRuntime />` when `tvMode`)

**Interfaces:**
- Consumes:
  - `getSession` (Task 3)
  - `DEPLOY_VERSION_PATH` and `ROOTS.officeTv` (Task 2)
  - `businessDayKey`, `addCalendarDays`, `businessDateTime`, `businessHour` and `formatBusinessWeekdayTime` from `src/shared/lib/business-time.ts`
  - the layout's `tvMode` (Task 7)
- Produces:
  - `OFFICE_HOURS = { days: [0, 1, 2, 3, 4, 5], open: { hour: 8, minute: 0 }, close: { hour: 20, minute: 0 } } as const`. Days are 0 = Sunday, in Pacific time.
  - `isWithinOfficeHours(now: Date): boolean`. True on a listed day from open (inclusive) to close (exclusive).
  - `nextOfficeOpening(now: Date): Date`. The first opening instant strictly after `now`.
  - `useOfficeHours(): { open: boolean, nextOpening: Date }`, re-evaluated every minute.
  - `GET /api/deploy-version` returns `{ sha: string | null }` with `Cache-Control: no-store` and `dynamic = 'force-dynamic'`.
  - `<OfficeTvRuntime />`.

- [ ] **Step 1: Office-hours check.** Write `<scratchpad>/office-tv/hours-check.ts` with fixed instants, all in Pacific time. Each line asserts `isWithinOfficeHours`, and `nextOfficeOpening` where shown:
  - Sun 2026-11-08 07:59 → false; next is Sun 08:00.
  - Sun 2026-11-08 08:00 → true.
  - Fri 2026-11-13 19:59 → true.
  - Fri 2026-11-13 20:00 → false; next is **Sun 2026-11-15 08:00**.
  - Sat 2026-11-14 12:00 → false; next is Sun 2026-11-15 08:00.
  - Sun 2027-03-14 08:30 PDT (DST start) → true.
  - Sun 2026-11-01 08:30 PST (DST end) → true.
  Run it with `node --import tsx` and confirm it fails (functions missing).
- [ ] **Step 2:** Implement the constant and both functions:
  - `isWithinOfficeHours` takes the weekday from `businessDayKey(now)` (UTC weekday of that calendar day at noon) and compares minutes-of-day built from `businessHour` plus Pacific minutes.
  - `nextOfficeOpening` walks `addCalendarDays` over the next 8 days and returns the first `businessDateTime(day, 8, 0)` on a listed day that is after `now`.
  Run the check. Expected: exit 0.
- [ ] **Step 3:** Add `VERCEL_GIT_COMMIT_SHA` to `server-env.ts` as optional. Create the route.
- [ ] **Step 4: Hooks.** Each is one effect and clears its timers on unmount.
  - `useOfficeHoursRefresh()`: while `open`, `setInterval(() => queryClient.refetchQueries({ type: 'active' }), 60_000)`. It never calls `setDefaultOptions`; the comment says why (it replaces the app's defaults).
  - `useDeployReload()`: reads the build's SHA from `process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA` (Vercel inlines it for Next builds). While `open` and that SHA is set, it fetches `DEPLOY_VERSION_PATH` with `cache: 'no-store'` every 5 min. On a different non-null `sha` it calls `window.location.reload()`. A fetch failure does nothing.
  - `useSignedOutRedirect()`: `queryClient.getQueryCache().subscribe(event => …)`. On an `updated` event whose query is in `error`, it reads `error.data?.code`. `'UNAUTHORIZED'`, or `'FORBIDDEN'` where `matchQuery({ queryKey: trpc.analyticsRouter.pathKey() }, event.query)`, calls `window.location.replace(ROOTS.officeTv.root())`. Any other error does nothing.
  - `useSessionUpkeep()`: `getSession()` on mount and every 6 h, at all hours. The comment says why: since D18 it is the only request that renews the session and stores the cookie.
- [ ] **Step 5: `OfficeTvFreshnessBadge`.** Fixed in the bottom-right corner, small, on a card-surface token.
  - It reads the newest `state.dataUpdatedAt` across `queryClient.getQueryCache().findAll({ type: 'active' })` and re-renders every 30 s.
  - In hours it shows "Updated {formatDistanceToNow(…, { addSuffix: true })}". After 5 min without a newer success it switches to the warning token.
  - Out of hours it shows `Paused until ${formatBusinessWeekdayTime(nextOpening)}`.
- [ ] **Step 6:** `OfficeTvRuntime` calls the four hooks and renders the badge. The layout mounts it inside the `tvMode` branch, within the client providers.
- [ ] **Step 7:** `pnpm tsc && pnpm lint`.
- [ ] **Step 8: Playwright** (super-admin plus a hand-set `office_tv=1`, `/dashboard/analytics`):
  1. **Refresh:** `page.clock.install({ time: new Date('2026-11-09T10:00:00-08:00') })`. Then `page.clock.runFor(60_000)` three times. Expected: `analyticsRouter.report` and `filterOptions` are requested once per minute. List every other request in the log. Any call to a staff router (meetings, customers, proposals, push, voip, schedule, search) is a failure.
  2. **Paused:** install the clock at `2026-11-14T12:00:00-08:00` (Saturday) and run 3 minutes. Expected: no analytics requests, and the badge reads "Paused until Sun 8:00 AM". Screenshot.
  3. **Offline is not signed out** (Review Focus 2): in hours, `context.setOffline(true)` and run 6 minutes. Expected: still on `/dashboard/analytics`, badge in the warning state. Screenshot. Back online, the next minute clears the warning.
  4. **Signed out:** in hours, clear the session cookies (keep `office_tv`) and run until the next refetch, plus the cookie cache's 5 min if needed. Expected: the page ends on `/office-tv`.
  5. **Deploys:** restart dev with `NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA=aaa VERCEL_GIT_COMMIT_SHA=aaa`. Intercept `/api/deploy-version` to answer `{"sha":"bbb"}` and run 5 min in hours. Expected: one reload. Answer `{"sha":"aaa"}` and confirm there is no reload.
- [ ] **Step 9: Commit**

```bash
git add src/shared/constants/company/office-hours.ts src/shared/constants/company/index.ts src/shared/domains/office-tv/lib/office-hours.ts src/shared/config/server-env.ts src/app/api/deploy-version/route.ts src/shared/domains/office-tv/hooks src/shared/domains/office-tv/ui/office-tv-runtime.tsx src/shared/domains/office-tv/ui/office-tv-freshness-badge.tsx "src/app/(frontend)/dashboard/layout.tsx"
git commit -m "feat(office-tv): TV-mode runtime refreshes in office hours, reloads on deploy, bounces when signed out"
```

---

### Task 9: Renames, glossary, and the end-to-end pairing

**Files:**
- Modify: `src/trpc/routers/meetings.router/reads.router.ts:45`, `src/shared/entities/meetings/dal/server/crud.ts:79`, `src/shared/services/notification.service.ts:27` ("office account" → "main admin account")
- Modify: `docs/ubiquitous-language.md` (the "## User Roles" section near line 137 and the role list at line 291: add `dispatcher` and `office-tv`)

- [ ] **Step 1:** Make the three comment renames and the two glossary edits. Run `rg -n "office account" src` → nothing.
- [ ] **Step 2:** `pnpm tsc && pnpm lint`.
- [ ] **Step 3: Commit**

```bash
git add src/trpc/routers/meetings.router/reads.router.ts src/shared/entities/meetings/dal/server/crud.ts src/shared/services/notification.service.ts docs/ubiquitous-language.md
git commit -m "docs(office-tv): main admin account wording; office-tv and dispatcher in the role glossary"
```

- [ ] **Step 4: Owner pairing on dev (the real end-to-end).** The owner does this; the agent watches the dev log.
  1. Open `/office-tv` in a separate signed-out browser (or on the real TV through `pnpm tunnel`).
  2. In Settings, enter a wrong code first. Expected: the inline error, and the Office TV account gets created.
  3. Type the real code, in lower case with a space.
  4. Within about 6 s the TV lands on `/dashboard/analytics` in TV mode.
  5. The `/device/token` response carried a `Set-Cookie` for the session token.
  6. Settings lists one TV.
- [ ] **Step 5: Office TV account checks.** Use Playwright via `?as=office-tv@triprosremodeling.invalid` plus `office_tv=1`:
  - TV home screenshots at the D30 size if measured (else 960×540) and at 1920×1080, light and dark;
  - only the four report tabs;
  - `/dashboard/meetings` ends on TV home;
  - these all answer `FORBIDDEN`, `UNAUTHORIZED` or empty: `proposalsRouter` shareable `getById` with no token, the meetings list, the customers list, `meetingsRouter.reads.getInternalUsers`, `leadSourcesRouter.spend.grid`.
  - **Loop guard:** temporarily set `OFFICE_TV_HOME` to `ROOTS.dashboard.schedule()` (never committed) and load `/office-tv`. Expected: "This TV can't open its home page", with no loop. Then revert and check `git diff` is empty.
  - Finally, unpair the Playwright session from Settings (Review Focus 4).
- [ ] **Step 6: Unpair.** The owner unpairs the TV. Expected: the row leaves the list at once, and within about 5 min the TV shows a pairing code.
- [ ] **Step 7: Hand-off.** Report to the owner:
  1. the screenshots;
  2. the Task 2 Step 12 list;
  3. any deviations;
  4. the ship order: push the branch, open the PR, the owner runs `db:push:prod` (two statements), then Squash and merge, then `scripts/set-url.sh <tv-ip> https://www.triprosremodeling.com/office-tv` after the first prod pairing.
  Also draft, without filing, the kiosk-repo issue: "the nightly reload loads the start URL". The owner says when to file it.
