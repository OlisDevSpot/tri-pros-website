# Data Access Layer (DAL) Conventions

The DAL is the only layer that imports `db`. Everything that reads or writes Postgres flows through here — tRPC procedures, services, jobs, scripts, RSC. DAL functions are framework-agnostic: they receive a `ScopedContext` and return `DalReturn<T>`, never throwing on domain errors.

DAL pattern adapted from [WebDevSimplified/next-js-data-access-layer](https://github.com/WebDevSimplified/next-js-data-access-layer).

## Rules

### only-dal-imports-db

Only files under `src/shared/dal/`, `src/shared/entities/*/dal/`, or `src/shared/modules/*/*/dal/` import the `db` client from `@/shared/db`. tRPC procedures, services, and jobs always go through DAL.

**Why**: makes db access auditable, reusable, and visibility-scope-correct. Skipping DAL leaks the `isOmni`-or-predicate dance back across the codebase.
**Reference impl**: any file in `src/shared/modules/proposals/core/dal/server/`
**Enforced by**: convention (compliance sweep tracks violations — see compliance todo in this migration)

### dal-lives-under-entities-never-features

DAL modules live under `src/shared/entities/<entity>/dal/` (per-entity), `src/shared/modules/<module>/<unit>/dal/` (per-entity unit inside a module), or `src/shared/dal/` (shared machinery) — **never** under `src/features/*/dal/`. `features/*/dal/` is a **deprecated pattern**: DAL acts on *entities*, and orchestration (composing multiple DAL calls, cross-entity workflows, business gating) is the job of tRPC procedures and services, not a feature-scoped data layer. A feature that needs project data imports `modules/projects/core/dal/server/…`; it does not host its own DAL.

When you find a `features/*/dal/`, migrate it: pure entity reads/writes move into the owning entity's `dal/server/`; any orchestration logic that was tangled in moves up to the procedure or service layer. Feature folders keep their client concerns (`ui/`, `hooks/`, `lib/`, `constants/`) — they just don't own persistence.

**Why**: a feature is a UI/flow grouping, not an ownership boundary for data. Splitting an entity's persistence between `entities/<e>/dal/` and `features/<f>/dal/` creates split-brain DAL (two homes for the same table, one of them invisible to the entity server system) — exactly the drift the projects entity accumulated before its S8 migration.
**Reference impl**: `src/shared/modules/projects/core/dal/server/` (post-migration home; `features/project-management/dal/` was retired here, and the projects entity itself later moved from its old top-level entity location into this module unit — `docs/codebase-conventions/service-architecture.md#entities-vs-modules`)
**Enforced by**: convention

### dal-returns-dalreturn

Every exported DAL function returns `Promise<DalReturn<T>>`. Construct with `dalSuccess(data)` / `dalError({ type: 'not-found' })`. Never throw on domain errors (not-found, forbidden, etc.). Use `ThrowableDalError` inside a `dalDbOperation` block when a mid-query check needs to short-circuit.

```ts
export async function getById(
  ctx: ScopedContext,
  input: { id: string },
): Promise<DalReturn<Row<typeof proposals> | undefined>> {
  // ...
}
```

**Why**: callers (tRPC, services, jobs, RSC) need to decide error policy. tRPC maps errors to HTTP via `dalToTrpc()`. Services may retry or escalate. Jobs may log and continue. Throwing forces every caller into try/catch.
**Reference impl**: `src/shared/dal/server/types.ts` (definitions); `src/shared/modules/proposals/core/dal/server/queries.ts` (usage)
**Enforced by**: tsc (return type annotation is required)

### scoped-context-first-arg

Every DAL function takes `ctx: ScopedContext` as its first argument. `ctx.scope` is the visibility predicate (a Drizzle `SQL` fragment or `null`). DAL applies it to the WHERE clause for any query that should be visibility-scoped. The Customer family (Customer, CustomerNote) does not use it: its reach is `permit(ctx, action, spec)` (`src/shared/dal/server/lib/permissions/permit.ts`), compiled from the actor's rules, and `createCrudDal` applies it automatically.

**Why**: visibility scoping is enforced by the DAL itself, not the caller. Caller can't forget.
**Reference impl**: `src/shared/dal/server/lib/create-crud-dal.ts`
**Enforced by**: convention (no machine enforcement yet)

### two-entry-points-into-dal

Two pathways construct `ScopedContext`:

1. **Via tRPC** — per-entity `procedures.ts` files (e.g. `customers.router/procedures.ts`, `projects.router/procedures.ts`) define pre-scoped procedures that chain `agentProcedure.use(...)` and call `resolveVisibilityScope(spec, { userId, ability })` inline to set `ctx.scope`, forwarding the tRPC context (`BaseTRPCContext` / `HTTPTRPCContext` in `src/trpc/types.ts`, separate from `ScopedContext`) to the procedure body. Dual-credential (session-or-share-token) access goes through `shareableMiddleware`, used by `createCrudRouter` and the proposals share-token path.

2. **Via server-initiated work** (jobs, webhooks, cron, RSC) — caller passes `systemContext('<reason>')` (full access, the reason named on the rule; the Customer family's sites all do) or, for a family not yet classified, `SYSTEM_CONTEXT` (full access, scope = null), or builds a scoped context via a future `buildUserContext()` helper.

**Why**: a job or webhook receiving a payload from QStash needs the same DAL — but with different auth semantics. Same function, different ctx.
**Reference impl**: `src/shared/dal/server/lib/contexts.ts:systemContext`, `src/shared/dal/server/types.ts:SYSTEM_CONTEXT`; jobs in `src/shared/services/providers/upstash/jobs/`
**Enforced by**: convention

### explicit-return-types

Every exported DAL function has an explicit return type annotation. No `any`. Named types live above the function if the return type is a non-trivial composite.

```ts
export type ProposalFullView = { proposal: Row<typeof proposals>, customer: Row<typeof customers> }

export async function getFullView(
  ctx: ScopedContext,
  input: { id: string, token?: string },
): Promise<DalReturn<ProposalFullView | undefined>> {
  // ...
}
```

**Why**: explicit return types catch breaking changes at compile time and make IDE hovers useful.
**Reference impl**: `src/shared/modules/proposals/core/dal/server/queries.ts`
**Enforced by**: tsc (no implicit any)

### crud-vs-business

DAL is split into two kinds of functions:

- **CRUD DAL** — 5 single-row operations (`getById`, `create`, `update`, `delete`, `duplicate`). Always returns `Row<TTable>`. Generated by `createCrudDal(spec)`. List is NOT CRUD.
- **Business DAL** — entity-specific queries with custom return shapes (enriched reads, multi-table joins, aggregates, list queries with filters). Hand-written. Free-form return types.

Both live under `src/shared/entities/<entity>/dal/server/` or `src/shared/modules/<module>/<unit>/dal/server/` (or `src/shared/dal/server/<domain>/` for cross-entity DAL).

**Why**: CRUD is mechanical and benefits from a factory. Business queries are inherently entity-specific — forcing them into a generic single-table factory creates worse code.
**Reference impl**: `src/shared/modules/proposals/core/dal/server/queries.ts` (mix of CRUD via spec + business reads)
**Enforced by**: convention + ADR-0002

### one-to-one-child-tables

A 1:1 child table (Sub-Entity Standard — ADR-0005 amended 2026-07-14 +
`jsonb-columns.md#sub-entity-decision-tree`) is keyed **PK-as-FK**
(`parent_id uuid PRIMARY KEY REFERENCES parent(id) ON DELETE CASCADE`) — house
precedent `voip_campaign_contacts`, reference impl `customer_profiles`
(`src/shared/db/schema/customer-profiles.ts`).

**Writes**: lazy upsert via the shared `upsertOneToOne(ctx, spec, parentId,
set)` helper (`src/shared/dal/server/lib/upsert-one-to-one.ts`) — a
single-statement `INSERT … ON CONFLICT (parent_id) DO UPDATE`, filtering
`undefined` (untouched) but passing an explicit `null` through (a real clear).
`spec` is the child's own spec, declared with `defineSubEntitySpec` and a
`parent: { spec, fk, field }`. The helper itself:

1. Zod-validates the patch with the child spec's `schemas.update`
   (`createInsertSchema(child).omit({fk, timestamps}).partial()`),
2. loads the parent row through the parent's read reach and tests the parent's
   `update` on the part (`field`) and on each column written — the child has
   no subject of its own, so the parent's rules are the only gate,
3. writes on `ctx.tx ?? db`.

Not wired into `createCrudDal` — no entity/children registry exists yet.
Instead, a one-line **business-DAL mutation** wraps it per child table (e.g.
`upsertCustomerProfile` in `customers/dal/server/mutations.ts`).

Promote to a spec-level `children` registry on the CRUD factory only after the
rule-of-three (three hand-written child mutations following the same shape).

**Reads**: flattened-spread leftJoin in the owning entity's business DAL —
`leftJoin(child, eq(child.parentId, parent.id))` with a spread of the child's
own columns (minus FK + timestamps) into the select, producing a composed type
(e.g. `CustomerWithProfile`) exported from the DAL file.

**Hard type rule**: consumers accept the composed type or `ChildRow | null` —
**never** a `Partial<ChildFields>` spread lifted off the composed type. A
`Partial` spread compiles even when the join was never added at a new call
site, silently reading `undefined` where the row is actually `null` for every
un-joined row. Only the exported composed type or an explicit `| null` catches
the missing join at compile time.

**CRUD `duplicate` slot does NOT copy child rows** — `createCrudDal`'s
`duplicateImpl` only ever touches `spec.table` (the parent); a duplicated
parent row gets zero child rows unless a caller explicitly re-upserts one.
Document this per entity (a one-line comment on the entity's server spec is
enough) — don't assume `duplicate` silently propagates children.

**Reference impl**: `customer_profiles` (`customers` entity) — schema
`src/shared/db/schema/customer-profiles.ts`; upsert
`src/shared/entities/customers/dal/server/mutations.ts` (`upsertCustomerProfile`);
join `src/shared/entities/customers/dal/server/queries.ts` (`getCustomer`) +
`src/shared/entities/customers/lib/profile-select.ts` (`profileCols`).
**Enforced by**: convention + PR review; Zod on the child patch schema; tsc on
the hard type rule.

### no-barrel-files-in-dal

DAL directories (`dal/server/`, `dal/client/`) do not have `index.ts` barrel files. Imports use the full path: `import { listProposals } from '@/shared/modules/proposals/core/dal/server/queries'`.

**Why**: barrels create implicit re-exports that obscure where code lives. Full paths are greppable.
**Reference impl**: `src/shared/modules/proposals/core/dal/server/` (no index.ts)
**Enforced by**: convention

### client-dal-hook-when-reused

Client-side custom hook wrappers only when the query is reused in 2+ places. For one-off queries, use `useTRPC()` + `useQuery(trpc.x.y.queryOptions(...))` directly in the component.

**Why**: a one-call-site hook is just a rename — pure indirection.
**Reference impl**: `src/shared/dal/client/hooks/`
**Enforced by**: convention

## Lifecycle Hooks

The DAL layer is the hook execution engine for all entity lifecycle hooks. Both `before` and `after` hooks execute inside `createCrudDal` functions.

- Hooks can call other DAL functions (via `systemContext('<reason>')`, `SYSTEM_CONTEXT` in a family not yet classified, or the passed `ctx`)
- Never use naked `db` in hooks — always go through DAL
- `before` hooks return type: `Promise<T> | T` (sync enrichment still works)
- `after` hooks return type: `Promise<void>` (fire-and-forget decided by hook impl)
- All hooks receive `ScopedContext` — handle `ctx.session` being null for jobs/services

## Anti-patterns

- **Throwing in DAL** (`throw new Error('not found')`). Use `dalError({ type: 'not-found' })`.
- **Inline `db.select()` in a service or tRPC procedure.** Move to DAL.
- **Forgetting `ctx.scope` in a query.** Add `.where(ctx.scope ?? sql\`true\`)` or use `createCrudDal` which applies it automatically.
- **Returning `Promise<T>` without `DalReturn`.** Wrap in `dalSuccess`/`dalError`.
- **Adding `index.ts` to a DAL folder.** Import the file directly.

## See also

- ADR-0002 — Entity Server System (DAL is the foundational layer)
- `docs/codebase-conventions/trpc-procedures.md` — how procedures call DAL
- `src/shared/dal/server/types.ts` — canonical type definitions
- `src/trpc/lib/dal-to-trpc.ts` — DalReturn → TRPCError mapper
- `docs/codebase-conventions/jsonb-columns.md#never-shallow-merge-nested` — the `jsonbMergeColumns` mechanism was deleted in Wave 2 of epic #256; nested/dynamic-key data now goes through a 1:1 or dynamic-key child table instead (`#one-to-one-child-tables` above; reference impl `customer_enrichment` + `upsertFunnelEnrichment`, `src/shared/entities/customers/dal/server/mutations.ts`)
- ADR-0005 — JSONB vs column vs child table (storage-shape decision rule)
