# Office TV mode: design

Status: draft for the owner's review (2026-11-03), amended after the stress test the same day. Nothing here is built. Delete this spec once it ships.

## Why

Tri Pros is putting a 65" Hisense Google TV (65M7SG) on the wall of the admin room, arriving 2026-11-09. It shows the company's high-level numbers (sales, meetings, leads) through the working day. The owner's ruling: **do not build new dashboards; the Office TV shows the app's existing dashboard pages.** The first screen is the existing `/dashboard/analytics`. The owner already knows it is not the final view; the real layout gets worked out once the TV is mounted, so this spec builds the plumbing and leaves the view to be tuned on the wall.

The TV runs our own kiosk app, which lives in a separate repo: `~/olis-v3/android/tri-pros-display` (private GitHub `OlisDevSpot/tri-pros-display`). It is a full-screen Android WebView that loads one URL, starts at power-on, and reloads after crashes, network drops and every night at 3:30. It knows nothing about the app; everything the TV shows comes from this website over normal HTTPS. This spec covers the website side only.

## Vocabulary (owner, 2026-11-03)

"Office TV" is the term. One stem everywhere: `office-tv` in URLs and the role, `officeTv` in code. These go into `CONTEXT.md` in the same change as this spec.

| Term | Meaning | Code |
|---|---|---|
| **Office TV** | A wall TV running our kiosk app and showing a dashboard page | — |
| **Office TV account** | The one shared, read-only user every Office TV signs in as | role `office-tv`; email `OFFICE_TV_EMAIL` |
| **TV mode** | The dashboard shell without staff chrome, refreshing itself | the `office_tv` cookie |
| **TV home** | The page an Office TV shows | `OFFICE_TV_HOME` |
| **Pair / Unpair** | Sign an Office TV in with a code / sign it out from Settings | Settings → Office TVs |
| **Main admin account** | The `info@` system user. It was called "the office account"; owner ruling 2026-11-03 renames it | `SYSTEM_OWNER_EMAIL` |

The main admin account rename also covers three code comments that say "office account": `src/trpc/routers/meetings.router/reads.router.ts:45`, `src/shared/entities/meetings/dal/server/crud.ts:79` and `src/shared/services/notification.service.ts` (the visit-message alert comment). Old plans and specs keep their wording; they are history.

## What success looks like

- The owner plugs the TV in. It shows a short code. The owner types the code into Settings on a phone, and within a few seconds the TV shows the analytics page, full screen, with no sidebar, no install prompt and no sign-in screen.
- It stays up to date on its own: during office hours the numbers refresh every minute, and a deploy reaches the TV without anyone touching it.
- It stays signed in for months. If it is unplugged for longer than a week, or unpaired from Settings, it ends up back on the pairing code, never on a Google sign-in button it cannot use.
- The Office TV account can read the analytics report and nothing else. A stolen TV, or someone poking at its browser, gets the numbers on the screen and no customer records.

## Goals

1. One shared, read-only **Office TV account** that any number of TVs sign in as.
2. **Pairing** with a code shown on the TV and approved by a super-admin, because Google sign-in does not work inside an Android WebView (`disallowed_useragent`).
3. **Settings → Office TVs**, where a super-admin pairs a TV, sees the paired TVs, and unpairs one.
4. **TV mode**: the dashboard shell without its chrome, refreshing itself in office hours, picking up deploys, and showing how fresh the numbers are.
5. The analytics page and its two queries are readable by the Office TV account.

## Non-goals

- New dashboards or a TV-specific analytics layout. The view is tuned on the wall later as its own work.
- Several screens with different content, or naming TVs. One TV now. A second TV is a later change.
- Remote control of the TV from the app (changing its page from Settings). Changing what the TV shows is a website deploy for now.
- Any change to the Kotlin app other than setting its start URL (already supported by `scripts/set-url.sh`). One follow-up belongs in the kiosk repo, not here: the nightly reload should load the start URL instead of reloading the current page.
- A QR code on the pairing screen. It would need a new dependency; typing eight characters is fine for one TV.
- Converting `user_role` from a pgEnum to text (owner, 2026-11-03: append the value now; an exception to `enum-standardization.md#legacy-pgenum-conversion`).

## Anti-goals (a failure even if it works)

- The Office TV account gains anything beyond the analytics report: customer names, phones, addresses, proposals, meetings or money on any other surface.
- The Office TV account shows up anywhere people are picked or listed: participant pickers, setter pickers, closer rows, the team page, notification fan-outs.
- A signed-out TV shows the Google sign-in button.
- TV mode leaks onto a staff member's browser, or a browser gets stuck in it.
- The TV keeps the database awake overnight.

## Constraints from the code (verified 2026-11-03)

- **Roles.** `userRoles` in `src/shared/constants/enums/user.ts` backs the `user_role` pgEnum in `src/shared/db/schema/meta.ts`, the better-auth `role` field and the permissions router's zod enum. `rulesForUser` in `src/shared/domains/permissions/abilities.ts` switches on the role with no default, so `pnpm tsc` forces a case for a new role; `assertRules` throws for a role with no rules. No role-keyed label map or role picker exists.
- **Why the Office TV account does NOT get `access Dashboard`.** `agentProcedure` (`src/trpc/init.ts`) only checks `access Dashboard`, and it appears 107 times under `src/trpc` (79 direct procedure uses plus the procedures built on it). Many rely on that check alone. Granting it would make "read-only" depend on every one of them. So the account holds a single grant, `read AnalyticsReport`, and the analytics surfaces ask for exactly that. `superAdminProcedure` is built on `agentProcedure`, so the new gate builds on `protectedProcedure`.
- **The analytics page reads closer names from a meetings query.** `useAnalyticsLabels` and the page's prefetch call `meetingsRouter.reads.getInternalUsers`, which needs `assign Meeting`. The closer names move into the analytics query (below).
- **The Spend tab writes.** `AnalyticsView` mounts `SpendGrid`, backed by `leadSourcesRouter.spend.grid` and `.set` (super-admin). Those stay super-admin, and the TV never sees the tab.
- **The page gate.** `src/app/(frontend)/dashboard/analytics/page.tsx` redirects anyone who `cannot('manage','all')`. `protectDashboardPage()` sends anyone who `cannot('access','Dashboard')` to `/`.
- **The dashboard layout never waits on the database.** `src/app/(frontend)/dashboard/layout.tsx` decides from cookies and reads the session inside Suspense slots (memory: PWA startup). It always mounts `GlobalDialogs`, `PwaInstallPrompt`, `PwaLaunchReady` and `ServiceWorkerRegistrar`; with a session cookie it adds `MeetingSplashMount`, the sidebar, mobile nav and overlays. `DashboardSessionContent` mounts the push banner. Without a session, the layout or `DashboardSessionContent` shows `DashboardSignIn`. `<html>` belongs to `src/app/(frontend)/layout.tsx`, which reads no cookies.
- **better-auth 1.6.9** ships the `deviceAuthorization` plugin and its client, `deviceAuthorizationClient`. Routes: `POST /device/code`, `POST /device/token`, `GET /device`, `POST /device/approve`, `POST /device/deny`. Defaults: a 30-minute code, a 5-second poll interval with `slow_down` on faster polls, 8-character user codes from a no-look-alike charset, stored upper-case with no dash. Its own lookup only strips dashes and is case-sensitive.
  - `/device/approve` approves for **the signed-in approver** (`userId: session.user.id`). That is the wrong account for us.
  - `/device/token` creates a session, calls `ctx.context.setNewSession`, deletes the code row and returns `access_token`. It **does not set the session cookie**, and nothing in better-auth turns `newSession` into a cookie on that route.
  - `verificationUri` is resolved against each request's base URL when it is relative.
  - `disabledPaths` in the better-auth options answers listed routes with 404.
- **Sessions** use better-auth defaults (7-day expiry, renewed when more than a day old) with `cookieCache` at 300 s, so an unpair reaches a TV within about five minutes. **Trap, found in the stress test:** `getRequestActor` (`src/shared/domains/permissions/server/get-request-actor.ts:25`) calls `auth.api.getSession({ headers })` without `disableRefresh`, and the app has no `nextCookies()` plugin. Once a session is more than a day old, every server render and tRPC call renews the session row and throws away the renewed cookie. The browser's own `/api/auth/get-session` then finds nothing due and sends no cookie, so the browser's cookie runs out 7 days after it was last set. This signs the TV out weekly, and likely staff too.
- **Creating users.** No DAL creates users, and `user.id` has no database default. The one non-OAuth path, `src/app/api/dev/playwright-session/route.ts:84-90`, uses better-auth's `internalAdapter.findUserByEmail` and `createUser`, then sets the role. The corporate-domain create hook only touches `@triprosremodeling.com` addresses.
- **Query defaults** live in `src/trpc/query-client.ts`: 30 s staleTime, no retry on 4xx, superjson hydration. TanStack's `setDefaultOptions` **replaces** these instead of merging. There is no global tRPC error handler (`src/shared/components/providers/trpc-provider.tsx`).
- **Service worker.** `remove()` in `src/shared/domains/pwa/lib/register-service-worker.ts` is private and runs only through `isSwitchedOff()` (the env flag or the `PWA_SW_DISABLED_KEY` localStorage key) when `ServiceWorkerRegistrar` mounts. The push hook and the launch shell also register the worker.
- **Cost of a refresh.** `report` and `filterOptions` each call `loadAnalyticsFacts` (`src/features/analytics/dal/server/load-analytics-facts.ts`), a full read of the facts.
- **No deploy-version check exists today.** `VERCEL_GIT_COMMIT_SHA` is not in `src/shared/config/server-env.ts`.
- **Domains.** The apex `triprosremodeling.com` redirects to `www`; the session cookie is set on the request host. The kiosk allowlist accepts `www`.

## The design

### 1. The `office-tv` role and the `read AnalyticsReport` gate

- **D1.** Append `'office-tv'` to the end of `userRoles`. The pgEnum gains the value (`ALTER TYPE … ADD VALUE`), so `db:push:dev` now and `db:push:prod` at ship, run by the owner. It stays a pgEnum (owner, 2026-11-03).
- **D2.** Add an `AnalyticsReport: 'read'` feature gate to `SubjectsWithoutSpec`. It is named for the report, not "Analytics", so that the July engine in `src/shared/domains/analytics/` is never handed to the TV by a later gate.
- **D3.** New `officeTvRules()` in `rules/office-tv.ts` grants only `can('read', 'AnalyticsReport')`, wired into `rulesForUser`. Super-admin already passes through `manage all`.
- **D4.** An `analyticsReportProcedure` built on `protectedProcedure` (shaped like `visitMessagesProcedure` in `src/trpc/routers/meetings.router/procedures.ts`) checks `can('read','AnalyticsReport')`. The analytics router's `report` and `filterOptions` use it instead of `superAdminProcedure`. It is never built on `agentProcedure`.
- **D5.** The analytics page lets in anyone who `can('read','AnalyticsReport')`. Everyone else keeps today's behaviour. The page does not route the Office TV account through the `access Dashboard` check in `protectDashboardPage`; whether that function gains an option or the page uses its own guard is the builder's call.
- **D6.** Closer names move into `filterOptions`. `getAnalyticsFilterOptions` also returns `closers: { id, name }[]`, built from `listUsersByRoles(PARTICIPANT_ROLES)` (`src/shared/entities/users/dal/server/queries.ts`) and mapped to `{ id, name }` only, so staff emails and photos never reach the TV. `useAnalyticsLabels` uses that list, and the page's `getInternalUsers` prefetch goes away. For super-admins nothing visible changes.
- **D7.** The Spend tab (and the Projects placeholder next to it) shows only to super-admins: both its trigger and its content sit inside `<Can permission={['manage','all']}>`. The Office TV account sees the four report tabs.
- **D8.** The sidebar's Analytics link stays where it is (`manage all`). The TV has no sidebar.
- **D9.** One helper in `src/shared/domains/permissions/lib/` says whether an actor is an Office TV: `cannot('access','Dashboard') && can('read','AnalyticsReport')`. Code asks it rather than comparing role strings.
- **D10.** **An Office TV anywhere else in the dashboard goes to `/office-tv`, never to `/`.** `protectDashboardPage` uses the D9 helper for this. That covers stale URLs, redirects to the dashboard root, and the analytics page's data-to-fix links into the record lists. The loop guard (settled in the plan, 2026-11-03): a page cannot read its own path, so `/office-tv` sets a 30-second `office_tv_sent` cookie just before it sends the TV to TV home. When `protectDashboardPage` refuses an Office TV while that cookie is present, TV home itself refused it, so it redirects to `/office-tv?error=home`, which shows a plain error ("This TV can't open its home page") instead of looping. **TV home must be a page the `read AnalyticsReport` grant admits.** Showing any other page on the TV means granting it first.

The `office-tv` role has no `own` or `create` on Meeting, so the `rolesWithAbility` lists keep the Office TV account out of the participant and setter pickers, `PARTICIPANT_ROLES` (and so the closers list), and the dispatch fan-out. The team page is a placeholder with no user list. The builder re-runs the grep for user lists and pickers at build time.

### 2. The shared Office TV account

- **D11.** One user row with role `office-tv`, name "Office TV", and `OFFICE_TV_EMAIL`, an address on a `.invalid` domain that no Google account can own, so pairing is the only way in. The constant sits beside `SYSTEM_OWNER_EMAIL` in `src/shared/constants/system-users.ts`.
- **D12.** It is created on first approval through better-auth, the way the playwright-session route does: `internalAdapter.findUserByEmail(OFFICE_TV_EMAIL)`, else `createUser({ email, name: 'Office TV', emailVerified: false })` followed by setting the role. If two approvals race, the loser's unique-email error is caught and the user is read again. No script and no manual prod step.
- **D13.** Every paired TV is one session row of this account. Unpairing deletes that session row.

### 3. Pairing with better-auth's device authorization

**Server (`src/shared/domains/auth/server.ts`):**
- **D14.** Add `deviceAuthorization()` to `plugins`:
  - `verificationUri: ROOTS.dashboard.settings()`, a relative path, so prod, preview and the tunnel each resolve to their own host;
  - `validateClient` accepts only `OFFICE_TV_CLIENT_ID` (`'tpr-office-tv'`);
  - the other options stay at their defaults.
- **D15.** Add the table to `src/shared/db/schema/auth.ts`, hand-written next to the other better-auth tables (the CLI generator would overwrite the hand-kept file). The export key is `deviceCode` (the adapter looks tables up by export name), the table name is `device_code`, and the columns match `node_modules/better-auth/dist/plugins/device-authorization/schema.mjs` (id, deviceCode, userCode, userId, expiresAt, status, lastPolledAt, pollingInterval, clientId, scope). Timestamps are Date-mode like the rest of `auth.ts`, never `mode: 'string'`: the plugin compares `expiresAt` to `new Date()`. `user_id` references `user.id` with cascade delete. There is a unique index on `device_code` and one on `user_code`.
- **D16.** An **after-hook on `/device/token`** sets the session cookie from `ctx.context.newSession` with better-auth's `setSessionCookie` (`better-auth/cookies`). The TV's own polling request then leaves it signed in with a normal cookie, exactly as a staff browser is. The builder confirms on dev that a successful poll answers with the `Set-Cookie` and that the next page load is signed in as the Office TV account.
- **D17.** `disabledPaths: ['/device', '/device/approve', '/device/deny']`. Approval only goes through our action, so no one can pair a device to their own staff account, and the open `GET /device` stops telling anyone whether a code exists.
- **D18.** Server-side session reads stop renewing: `getRequestActor` passes `query: { disableRefresh: true }`. Only `/api/auth/get-session`, which can set cookies, renews a session. **This applies to everyone (owner, 2026-11-03)**, and it fixes the weekly sign-out for staff as well as for the TV.

**The `officeTvs` router** (`src/trpc/routers/office-tvs.router.ts`, registered in `src/trpc/routers/app.ts`, every procedure on `superAdminProcedure`):
- **D19. `pair`** takes a user code. It upper-cases it and drops spaces and dashes, then finds or creates the Office TV account (D12). In one conditional update (`… WHERE user_code = $1 AND status = 'pending' AND expires_at > now() RETURNING`), it sets `status: 'approved'` and `userId`, so approval never reads before it writes. A wrong, expired or used code gets one plain error. There is no deny action: an unapproved code expires on its own.
- **D20. `list`** returns the Office TV account's active sessions (`internalAdapter.listSessions(id, { onlyActiveSessions: true })`), newest first: `id`, user agent, IP address, created, updated. It never returns the session `token`.
- **D21. `unpair`** takes a session `id`. The server checks that the session belongs to the Office TV account, looks up its token and calls `internalAdapter.deleteSession(token)`.

DAL placement for the `device_code` update follows the users entity (`src/shared/entities/users/dal/server/`), returning `DalReturn`. The builder settles the exact file.

**The `/office-tv` page (`src/app/(frontend)/office-tv/`, `ROOTS.officeTv.root()`):** a public page outside the dashboard layout, built for a TV, and disallowed in `src/app/robots.ts`.
- **D22. No Office TV session:**
  - It asks for a code with `authClient.device.code({ client_id: OFFICE_TV_CLIENT_ID })` (`deviceAuthorizationClient` added to `src/shared/domains/auth/client.ts`). If that fails (cold start, no network), it retries with backoff and shows "Connecting…".
  - It shows the user code very large, formatted `ABCD-EFGH`, with one line: "On your phone: Settings → Office TVs → Pair a TV, then enter this code."
  - It polls `authClient.device.token` at the given interval plus a second, slowing down on `slow_down` and asking for a new code on `expired_token`. On a network error it keeps trying quietly.
  - On success it sets the TV cookie (§4) and goes to TV home.
- **D23. An Office TV session** (the D9 helper): it sets the TV cookie and goes straight to TV home, unless it arrived with `?error=home` (D10).
- **D24. A staff session** (anything else): it shows a plain notice ("This page is for the Office TVs. You're signed in as <name>.") with a link back to the dashboard. It starts no pairing and sets no cookie. Otherwise an approved code would swap that person's own session cookie for the Office TV account's.
- **D25. `/office-tv/leave` (`ROOTS.officeTv.leave()`):** clears the TV cookie; if the session is the Office TV account's, it also signs that session out; then it goes to `/dashboard`. This is the way out for a laptop used to test TV mode. Without the sign-out, `/dashboard` would send the Office TV account back to `/office-tv`, which would set the cookie again.
- **D26. TV home:** `OFFICE_TV_HOME = ROOTS.dashboard.analytics()` for now. It may carry search params to pin a tab or range once the view is tuned. Changing what the TV shows means changing this constant and deploying.

`eslint.config.js`'s `NAV_PATH_RE` gains `office-tv`, so a hand-written `'/office-tv'` fails lint like the other app paths.

**The kiosk app** points its start URL at `https://www.triprosremodeling.com/office-tv` (`scripts/set-url.sh <ip> <url>`), on `www` to skip the apex redirect. No APK code change.

**Settings → Office TVs (D27):** a card on the existing settings page (`SettingsView`), shown to super-admins only.
- **Pair a TV:** an 8-character code field built on `src/shared/components/ui/input-otp.tsx`, restricted to the plugin's charset, with a Pair button that calls `pair`. It opens on its own when the page is reached with `?user_code=` (the plugin's `verificationUriComplete`; nothing links there today, but it costs one line).
  - While pairing it shows the button's busy state.
  - On success it shows "Paired. The TV switches over within a few seconds," then polls `list` every 3 s for up to 30 s until the new session appears.
- **Paired TVs:** one row per session from `list`. Each row shows:
  - the device model from the user agent (Android WebView user agents carry it), or the raw user agent;
  - paired on (session created);
  - last refreshed (session updated, which moves at most daily);
  - the IP address.
  - It shows a loading skeleton, an empty state ("No TVs paired yet") and an error state.
- **Unpair** on each row calls `unpair` and then refreshes `list`. The TV drops back to the pairing code within about five minutes.
- The card works at 390 px (rows stack) and in both schemes, using the existing settings card primitives.

"Last refreshed" is the session's last renewal, so it is accurate to the day, not the minute. **My call:** a per-minute heartbeat is not worth a table for one TV.

### 4. TV mode

**D28. Turning it on.** TV mode is switched on by a **TV cookie**, `office_tv=1` (`OFFICE_TV_COOKIE`, in a shared constants file shaped like `src/shared/components/data-view/table/constants/table-preferences-cookie.ts`):
- `/office-tv` sets it after pairing and on every visit with an Office TV session (max age 400 days);
- the dashboard layout reads it from the cookie store it already awaits, with no wait on the database.

**My call, and a change from what was discussed.** Earlier we said the role would switch TV mode on. The role still decides what the account can **read**. But the layout decides its chrome before the session is read, and a signed-out TV has no session at all. So the cookie decides how the page **looks**. `/office-tv` sets the cookie only for the Office TV account, so a staff browser never gets it from the app. A super-admin who sets it by hand in DevTools gets TV mode with admin data, which is handy for building TV mode on a laptop. `/office-tv/leave` removes it.

**D29. With the TV cookie, the dashboard layout:**
- does not mount the sidebar, the mobile nav, the session overlays, `PwaInstallPrompt`, `PwaLaunchReady`, `MeetingSplashMount` or the push banner (in `DashboardSessionContent`). These are the staff chrome and the parts that call staff-only endpoints. `GlobalDialogs` stays only if the analytics page needs it; the builder checks. The layout passes a `tvMode` prop down rather than having features import each other.
- keeps `ServiceWorkerRegistrar` mounted. `isSwitchedOff()` in `register-service-worker.ts` gains the TV cookie as one more reason, so the existing removal path unregisters any old worker and clears its caches. A kiosk gets nothing from offline caching, and a stale worker is the most likely cause of "the TV is still on the old version".
- sends a TV with no session, or with a dead one, to `/office-tv` instead of showing `DashboardSignIn`. That covers both places that show the sign-in screen: the layout without a session cookie, and `DashboardSessionContent` when the cookie no longer maps to a session.
- renders a TV-mode wrapper (`data-tv`), server-side, and `globals.css` scales the root font with `html:has([data-tv])`, so the first paint is already scaled. Tailwind sizes are `rem`, so only the root font scales them. The rule never touches `<html>`'s markup in the frontend layout, which would make every public page dynamic.

**D30. Screen size.** The TV's CSS viewport is measured on the real set before any tuning. A Google TV often renders its WebView at about 960×540 CSS px (1080p at density 2), which is below the `lg` breakpoint, but that is UNVERIFIED for this set. The kiosk's built-in probe page reports `innerWidth` and the device pixel ratio. Screenshots are taken at the measured size, and the actual sizes are tuned on the wall.

**D31. Office hours.** A constant `OFFICE_HOURS` in `src/shared/constants/company/` (days and open/close times in Pacific time, checked with the business-time helpers in `src/shared/lib/business-time.ts`). **Sunday to Friday, 8 AM to 8 PM Pacific (owner, 2026-11-03).** Saturday is closed.

**On the client in TV mode** (one TV-mode client component mounted by the layout):
- **D32. Refresh:** during office hours, every 60 s, it calls `queryClient.refetchQueries({ type: 'active' })`. Outside office hours it does nothing, so the database can sleep overnight. It never calls `setDefaultOptions`, which would wipe the app's query defaults. Any page shown on the TV later refreshes with no extra work.
- **D33. Deploys:** during office hours, every 5 minutes, it compares the deployed version with its own and reloads the page when they differ. The deployed version comes from a tiny no-cache route handler (`/api/deploy-version`) returning `VERCEL_GIT_COMMIT_SHA` (added as optional to `server-env.ts`). The page's own version is the same SHA inlined at build time; the builder picks the exact variable. A deploy made overnight reaches the TV at the first check of the day.
- **D34. Signed out:** it subscribes to the query cache. Any `UNAUTHORIZED`, or a `FORBIDDEN` from the analytics queries, reloads to `/office-tv`.
- **D35. Session upkeep:** it calls `authClient.getSession()` on load and every 6 hours, at all hours. With D18, that call is the one that renews the session and stores the renewed cookie, so a TV that never reloads stays signed in. The builder confirms on dev, with a short `session.updateAge`, that a session older than `updateAge` gets a renewed `Set-Cookie` from that call and from no other request.
- **D36. "Updated N min ago":** a small fixed badge in a corner, from the newest successful fetch time of the page's queries, worded with date-fns `formatDistanceToNow`. During office hours it turns warning-coloured after 5 minutes without a successful refresh. Outside office hours it reads "Paused until <open time>". It uses tokens from `DESIGN.md` and the theme conventions.

Whether TV mode uses the light or dark scheme follows the existing theme handling. Picking one for the wall is part of tuning the view.

## Analytics epic

This spec amends Spec F's "super-admin only" (F1) and how the page gets closer names. Per the epic's sync protocol, `docs/plans/2026-09-26-analytics-epic.md` §1 gains row **C47** (2026-11-03) in the same change: the report is readable with `read AnalyticsReport` (super-admins and the Office TV account), closer names come from `filterOptions`, and the Spend tab stays super-admin.

## Files

Named here so that "scope is the spec" holds. Anything else the builder needs to touch, they ask about first.

- **Permissions:**
  - `src/shared/constants/enums/user.ts`
  - `src/shared/domains/permissions/types.ts`, `abilities.ts`, `rules/office-tv.ts` (new) and a `lib/` helper (D9)
  - `src/shared/domains/permissions/lib/protect-dashboard-page.ts`
  - `src/shared/domains/permissions/server/get-request-actor.ts`
- **Auth:**
  - `src/shared/domains/auth/server.ts`, `client.ts`
  - `src/shared/db/schema/auth.ts`, plus `src/shared/db/schema/index.ts` if it needs the export
- **Users:**
  - `src/shared/constants/system-users.ts`
  - `src/shared/entities/users/dal/server/` (the device-code update)
- **tRPC:**
  - `src/trpc/routers/office-tvs.router.ts` (new), `src/trpc/routers/app.ts`
  - `src/trpc/routers/analytics.router.ts`, plus the D4 procedure beside it
- **Analytics:**
  - `src/app/(frontend)/dashboard/analytics/page.tsx`
  - `src/features/analytics/dal/server/get-analytics-filter-options.ts`
  - `src/features/analytics/hooks/use-analytics-labels.ts`
  - `src/features/analytics/ui/views/analytics-view.tsx`, `analytics-tabs-list.tsx`
- **Office TV pages:**
  - `src/app/(frontend)/office-tv/` (new: page and leave)
  - `src/app/robots.ts`
  - `src/shared/config/roots.ts` (`officeTv`, `officeTv.leave`)
  - the TV constants (cookie, client id, TV home), the pairing UI, lib and hooks: `src/shared/domains/office-tv/` (shared code, the auth server and the PWA registrar import them)
- **Settings:** `src/features/agent-settings/ui/views/settings-view.tsx` plus the new card.
- **TV mode:**
  - `src/app/(frontend)/dashboard/layout.tsx`
  - `DashboardSessionContent`
  - `src/shared/domains/pwa/lib/register-service-worker.ts`
  - the TV-mode client component
  - the version route handler
  - `src/shared/config/server-env.ts`
  - `src/app/globals.css` (TV-mode scale), wherever the repo's globals live
- **Company:** `src/shared/constants/company/` (`OFFICE_HOURS`).
- **Lint:** `eslint.config.js` (`NAV_PATH_RE`).
- **Rename (main admin account):** the three comments listed under Vocabulary.
- **Docs:**
  - `CONTEXT.md` (Vocabulary table)
  - `docs/plans/2026-09-26-analytics-epic.md` (C47)
  - `docs/ubiquitous-language.md:291` (the role list, missing `dispatcher` and now `office-tv`)

## Left to the builder

- Exact file names inside the folders above, and whether `protectDashboardPage` gains an option or the analytics page gets its own guard.
- How the `tvMode` flag reaches the client: a prop and context from the layout, or reading the `data-tv` wrapper.
- Copy on `/office-tv` and in the Settings card, written in the app's voice.
- The `/office-tv` page's look: tokens only, legible from across the room, no motion beyond a quiet "waiting" indicator.

## Verification

- `pnpm tsc` and `pnpm lint`, never `pnpm build`.
- `assertRules` passes, and the `office-tv` role's packed rules are exactly one rule: `read AnalyticsReport`.
- The super-admin's analytics page renders the same as before, closers named and Spend tab present, in light and dark (screenshots).
- No new test data is written; `/api/dev/playwright-session?role=…` creates users, so it is not used. Pairing on dev is done by the owner, and is the real end-to-end check:
  1. `/office-tv` on dev, or through the tunnel on the real TV;
  2. pair from Settings;
  3. the TV lands on analytics in TV mode.
- After that pairing, `/api/dev/playwright-session?as=<OFFICE_TV_EMAIL>` (finds the user, creates nothing) gives Playwright the Office TV account. With it, plus the TV cookie:
  - TV-mode screenshots at the measured TV viewport (D30) and at 1920×1080, in light and dark;
  - the Spend tab is absent;
  - another dashboard URL lands on TV home, and a deliberately broken TV home shows the error instead of looping (D10);
  - FORBIDDEN or empty answers from surfaces that do not go through `agentProcedure`: a shareable `getById` (proposals) with no token, the meetings and customers lists, and `meetingsRouter.reads.getInternalUsers`;
  - the network panel over 3 minutes shows the 60 s refresh, no calls to staff endpoints, and no service worker registered.
- Session renewal (D18, D35): on dev with a short `updateAge`, a server render or tRPC call no longer renews the row, and `get-session` returns the renewed `Set-Cookie`.
- Unpair: the row leaves the list right away, and within about five minutes the TV shows a pairing code again.
- `/office-tv/leave` on the laptop ends signed out and out of TV mode. A staff browser on `/office-tv` sees the notice and gets no cookie.

## Shipping notes

- Build in a worktree off `origin/main`, one PR. Commit by explicit path, no stash or reset, check `git diff --shortstat` after scripted edits of CRLF files, comments say why. Whichever of this branch and other in-flight branches touching the same files lands second merges `origin/main` into its branch. Those branches are `feat/trade-scene-ship` (`dashboard/layout.tsx`, `globals.css`, `roots.ts`) and the permissions epic #285 (subjects, procedures, rules).
- **Schema pushes.** Local main is ahead of `origin/main` with schema changes, and the worktree shares the dev database through `.env.local`. So `db:push` from this worktree may offer to drop tables or columns that only local main has: **answer No to every data-loss prompt**. Only two statements belong to this change: `ALTER TYPE user_role ADD VALUE 'office-tv'` and the `device_code` table.
- **Prod.** The owner runs `db:push:prod` for those two statements **before** the squash-merge, because the merge is the deploy and the code expects both.
- On the TV, after it is paired once on prod: `scripts/set-url.sh <tv-ip> https://www.triprosremodeling.com/office-tv`. The APK allowlist already accepts `www.triprosremodeling.com`.
- A plain HTTPS URL on the ngrok tunnel (`destined-emu-bold.ngrok-free.app`, also allowlisted) lets the real TV pair against a dev server before ship.
- Kiosk-repo follow-up (separate issue in `OlisDevSpot/tri-pros-display`): the nightly reload loads the start URL.
