# Filter rules core and builder (FR4 + FR5) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every field-list data view is filtered by one filter rule tree (field · is / is not · values, AND / OR, one level of filter groups) that the server gates per role, edited in the existing Filters popover and phone sheet with a quick-filter row on top.

**Architecture:** The model, its URL codec, per-rule validation and the tree edits are pure isomorphic code in `src/shared/dal/lib/query/`. The server compiles the tree and the flat filters through one gated `conditionFor` inside `defineFieldSql`. `useDataViewQuery` keeps one URL key per view (`${prefix}_f`) and exposes a `mode: 'rules'` filter-sort, and the toolbar renders a builder from existing `Select` / `SingleFilterControl` / `ToggleGroup` / `FilterChip` parts. Proposals and campaign leads stay on `mode: 'flat'` until DV8 / DV9.

**Tech Stack:** Next.js 15, tRPC, Drizzle (`and` / `or` / `sql`, `PgDialect().sqlToQuery` in tests), zod 4, nuqs 2 (`createParser`, `createSerializer`, `createLoader` from `nuqs/server`), CASL abilities, Radix Popover / Sheet, shadcn `Select` / `MultiSelect` / `ToggleGroup`, node:test via `tsx`.

**Spec:** `docs/superpowers/specs/2026-10-21-data-view-filter-rules-design.md` (§5–§9; §4 as revised by O15). Tracker: `docs/plans/2026-10-21-data-view-filter-rules-epic.md` (FR4, FR5, FR6).

## Global Constraints

- **Order:** builds only on a local `main` that holds DV3 + DV3a + DV4 and FR0 (`valuesInGroups`, `meetingSits`, `meetingOutcomeSentiments`). FR4 and FR5 ship in one release (spec §9).
- **Stress-test first (O5):** this plan goes through `/stress-test-plan`, and the owner rules on its findings, before Task 1 starts.
- **Gates:** `pnpm tsc` and `pnpm lint` only, each under `flock /home/olis-solutions/olis-v3/nextjs/tri-pros-website/.superpowers/heavy.lock`. Never `pnpm build`.
- **Tests:** node:test via `pnpm exec tsx --test <file>` (vitest is not installed). Any test that imports a `server-only` module runs with `NODE_OPTIONS="--conditions=react-server"`. Every test file carries the repo's `// eslint-disable-next-line test/no-import-node-test -- tests run on node:test via tsx; vitest is not installed` line directly above `import { describe, it } from 'node:test'`.
- **Names (O8):** filter rule, filter group, filter rule tree, quick filter; code `FilterRule`, `FilterGroup`, `FilterRuleTree`, `filterRuleTreeSchema`, `filterRules` / `setFilterRules` / `filterRulesKey`, `addFilterRule` … Every other new name in this plan is listed under "New names" and goes to the owner with the stress test.
- **Copy:** Title Case option labels (O13). The quick-filter labels are exactly `Sits` · `Didn't Sit` · `Positive` · `Neutral` · `Negative` (O16).
- **No typed value lists:** a quick filter's values come from `valuesInGroups(MEETING_OUTCOME_SIT | MEETING_OUTCOME_SENTIMENT, …)` and `isProjectMeeting`, never a literal list. "Not Set" (`not_set`) is in no preset.
- **Old flat links are dropped (O9):** no parser reads `${prefix}_${fieldId}` after Task 6, and there is no compatibility layer.
- **Comments say why, never what**, and never cite this plan, the spec or a task.
- **Git:** work in a worktree. Before each commit, run `git diff --cached --name-only` and confirm it is empty. `git add` new files by explicit path, then commit with `git commit -F - -- <paths>`, a heredoc message ending `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, and a Bash timeout of at least 300 s (the pre-commit hook takes ~110 s). Never use `git add -A`, stash, reset, checkout, restore or `--amend`. After any scripted edit, run `git diff --shortstat`. Never push.
- **Browser checks (O20):** sign in only through `/api/dev/playwright-session?secret=…&as=<email>&redirect=…`, reading the secret from `.env.local` without printing it. Never pass `role=`: it creates or rewrites a `dev+<role>` user (`src/app/api/dev/playwright-session/route.ts:78-90`). Super-admin = no `as` param, agent = `as=oliver@triprosremodeling.com`, dispatcher = `as=d_ahiga@triprosremodeling.com`. No DB writes.

## Owner rulings this plan adds (2026-10-23)

- **O16. First quick filters:** meetings `Sits`, `Didn't Sit`, `Positive`, `Neutral`, `Negative`.
- **O17. `Didn't Sit` leaves project meetings out**, like `Sits` (O7).
- **O18. Quick filters combine:** any set can be on at once, ANDed (`Sits` + `Didn't Sit` gives zero rows, by design).
- **O19 (plan stress test). No development check on pins:** neither config pins nor callsite pins are checked against the role gate; the server gate still ignores a pin the viewer may not use. (DV4's super-admin lead-source pane pins `leadSource` from its component.)
- **O20 (plan stress test). Browser checks sign in as real accounts** through `as=`: agent `oliver@triprosremodeling.com`, dispatcher `d_ahiga@triprosremodeling.com`; super-admin is the default session.
- **O21 (plan stress test). Names:** `filterableIds` / `canFilter` stay the role gate (filter and sort, O11); the fields a view's picker offers (offered here ∩ allowed for this viewer) are `filterFields`. CONTEXT "Filterable field" = a field the viewer's role may filter and sort by.
- **O22 (plan stress test). Renames taken:** `FilterJoin` (not `FilterOp`), `FILTER_JOIN_LABELS`, `ToolbarQuickFilter` (not `QuickFilterControl`), `enableOptionReads` (not `loadOptions`), and the pure toggle is `withQuickFilterToggled`.

## Rulings this plan makes (check while reading)

- **R1. Half-built rule:** `FilterRule.value` is optional. An absent value is a half-built rule (spec §5.4), so the URL, the client tree and the builder all keep it, and the read never sends it.
- **R2. Stale static values drop per value:** a static multi-select rule drops unknown members before its schema check, so `outcome: ['pns','bogus']` keeps `['pns']`, as today's per-item URL parsing does.
- **R3. Toggling a preset:** turning a quick filter off removes only the rules of that preset that no other active preset also holds. `Sits` and `Didn't Sit` share "Meeting type is not Project".
- **R4. Preset on an OR root with a group:** a quick filter is disabled while the root is OR and holds a filter group, because wrapping that root would nest groups two deep. It is also disabled when applying it would pass a cap.
- **R5. Rules the viewer may not filter by stay in the tree:** the client tree keeps every rule on a field this view offers. The builder and the chips skip a rule whose field is not in `filterFields`, and every edit addresses the full tree, so those rules survive edits. This matters while the ability loads: `AbilityProvider` builds an empty ability first (`permissions/client.tsx:75`), which still allows every ungated field, so dropping gated rules then would wipe a super-admin's Rep rule on their first edit. The server ignores a gated rule anyway.
- **R6. (dropped by O19.)** No pin check; spec §6.1's "check that no config fixes a gated field" is withdrawn.
- **R7. Kanban hand-typed gated sort:** the kanban falls back to the customers default order, not each pipeline's own natural order. Only a hand-typed URL reaches this case.
- **R8. Popover width:** `w-[36rem] max-w-[calc(100vw-2rem)]`. This is wider than any popover today, because a rule row holds four controls.
- **R9. Value control while options load:** the control renders with placeholder `Loading…` and no choices. The rule keeps applying and its chip reads "N selected".
- **R10. `FilterControlField` stays** for the `mode: 'flat'` bodies until DV8 / DV9. The rules bodies never use it.
- **R11. `docs/codebase-conventions/query-toolkit.md` is updated, not deleted:** the lint message in `eslint.config.js:170` links its `#shared-table-config` anchor. Task 7 re-reads it after DV4 (DV4 Task 5 edits it) and fixes the rules this plan makes wrong: reserved keys (`:107-113`), the URL column of the filter-registry rule (`:79-87`), and the anti-pattern line (`:160`). Its legacy `usePaginatedQuery` rules stay for proposals and campaign leads.
- **R12. Operator labels:** number-range reads "is between" / "is not between" (the spec names only multi-select, date-range and boolean).
- **R13. `OPTION_SOURCE_READS.canRead` is deleted:** the hook reads `OPTION_SOURCE_GATES` directly, instead of keeping `canRead` as a field that only forwards to the gate (spec §6.3 kept it).
- **R14. One active-value check for both sides:** `isActive` moves from the `server-only` `field-sql.ts` into `filter-parser-registry.ts` as `isActiveFilterValue`, so the client's active-rule counting, chips and page reset use the same check as the server (`value: []` is not active).
- **R15. One tree shape:** a loose zod schema of the tree's shape lives in `filter-rule-tree.ts`; the URL codec (after expanding short keys, item by item) and `filterRuleTreeSchema` (strict, plus caps and sanitize) both use it.
- **R16. Chip clear labels:** `Remove rule: <field> <is|is not> <values>` and `Remove group: <All|Any> of N rules`, so two Outcome chips never share an accessible name.

## New names (to the owner with the stress test)

Taken from the owner's O21 / O22 rulings where marked.

- `src/shared/dal/lib/query/`: `FilterJoin` (O22), `EMPTY_FILTER_RULE_TREE`, `isFilterGroup`, `filterRuleTreeShapeSchema`, `sanitizeFilterRuleTree`, `activeFilterRules`, `countFilterItems`, `QuickFilter`, `QuickFilters`, `filterRuleTreeParser`, `FILTER_RULE_CAPS`, `FILTER_RULES_KEYS`, `FilterRulesKey`, `OPTION_SOURCE_GATES`, `filterableIds` (O21), `isActiveFilterValue` (moved `isActive`), `optionSourceOf`, `sortIdsOf` (now exported), `toolbarFilterIdsOf`, `FilterItemPath`, `newFilterRule`, `sameFilterRule`, `isQuickFilterActive`, `canApplyQuickFilter`, `withQuickFilterToggled` (O22), `offeredFilterIds` (replaces `dataViewToolbar`), `dataViewHref`.
- Client: `DataViewFilterRules` / `DataViewFlatFilters` (the two arms of `DataViewFilterSort`), `ToolbarQuickFilter` (O22), `enableOptionReads` (O22), `sortable`, `filterFields` (O21).
- Toolbar parts: `FilterRulesBuilder`, `FilterRuleRow`, `FilterGroupBlock`, `QuickFilterRow`, `filterItemChip`, `FILTER_OPERATOR_LABELS`, `FILTER_JOIN_LABELS` (O22); `ToolbarFilter.optionsLoading` replaces `hidden`.
- Meetings: `MEETING_QUICK_FILTERS` in `src/shared/modules/meetings/core/constants/meeting-quick-filters.ts`, with keys `sits`, `didNotSit`, `positive`, `neutral`, `negative`.
- Copy: `Where` · `And` · `Or` · `Add rule` · `Add group` · `Remove rule` · `Remove group` · `Remove rule: …` / `Remove group: …` (chip clear labels, R16) · `All of N rules` / `Any of N rules` · `Any of:` · `No filters applied.` · `Loading…`.
- Glossary: `CONTEXT.md` gains **Filterable field** (O21).

## Review Focus

1. **The ability loads late on the client.** When the client's user differs from the server's, `AbilityProvider` builds an empty ability until its rules query lands (`permissions/client.tsx:64-75`). That ability still allows every ungated field, so the builder shows a partial picker. An edit then must not drop the super-admin's Rep rule (R5), and the query key must not change when the ability arrives (derive takes no ability). Test: Task 6 `the tree keeps a rule on a field the viewer may not filter by`, `the server loader and the derive agree`, and Step 9 check 7.
2. **A link made before an outcome was reclassified or removed.** The rule keeps its valid outcomes and drops only the unknown one (R2). Test: Task 1 `drops unknown members of a static multi-select and keeps the rest`.
3. **A hand-typed gated rule inside an OR root or a filter group,** for an agent or a dispatcher. The server skips it, and a group with only gated children adds no SQL (never `or()` of nothing, never `false`). Test: Task 3 `a group whose children are all gated adds nothing`.
4. **Two active presets share a rule.** Turning `Sits` off while `Didn't Sit` is on keeps "Meeting type is not Project" (R3). Test: Task 4 `turning a preset off keeps a rule another active preset holds`.
5. **A half-built row in the URL at first load.** The server prefetch and the client derive the same input, the half-built rule is not sent, and the key equals the unfiltered key. Test: Task 6 `a half-built rule stays in the tree and is not sent`, and `the server loader and the derive agree`.

---

### Task 0: Preconditions and inventory

**Files:** none changed; the ledger (`.superpowers/sdd/2026-10-23-filter-rules-core-and-builder/progress.md`) records the inventory.

- [ ] **Step 1: Check the base.** Run `git -C /home/olis-solutions/olis-v3/nextjs/tri-pros-website log --oneline -1 main`, then `git -C /home/olis-solutions/olis-v3/nextjs/tri-pros-website merge-base --is-ancestor 792e0839c main && echo FR0-merged`. Find DV4's commits in `docs/plans/2026-10-12-data-views-epic.md` (its DV4 row) and check each with `merge-base --is-ancestor` too.
Expected: `FR0-merged`, and DV4 marked built on main. If either is missing, **stop and ask the owner**: building before DV4 edits files DV4 rewrites (spec §9).

- [ ] **Step 2: Create the worktree.** Run `git worktree add .worktrees/filter-rules -b feat/filter-rules main` from the main checkout. Copy `next-env.d.ts` and every `.env*` from the main checkout. In the worktree's `.env.local`, set a `PORT` that `ss -ltnp` shows is free. Run `pnpm install --frozen-lockfile`.

- [ ] **Step 3: Baseline.** Run both gates and the existing `values-in-groups` test.
Expected: `pnpm tsc` exits 0, `pnpm lint` reports 0 errors, and the test passes 4/4.

- [ ] **Step 4: Inventory the call sites DV4 may have moved.** Run each of these and write the output into the ledger as `Task 0: inventory`:
  - `grep -rln "toolbar:" src --include=*.ts`: every `DataViewQueryConfig`.
  - `grep -rn "_FIELD_SQL\.\(where\|orderBy\)(" src`: the read sites.
  - `grep -rln "useEntityColumns(" src`: the direct column callers.
  - `grep -rn "defineFieldList(" src`: the field lists.
  - `grep -rn "fixed[:?]\|fixed)" src --include=*.ts --include=*.tsx`: the pins, config and callsite.
  - `grep -rn "DataViewQueryResult<\|EntityTableView<" src`: the `T` generic's consumers.

Expected as of `1f7542e2b`, before DV4:
  - 14 configs in 7 files: 6 dashboard, kanban `cp`, records `pm` / `pj`, `pc`, lead-sources `src` / `all`, schedule `s` meetings / activities.
  - 10 read-site lines: meetings `queries.ts:109/111`, customers `queries.ts:182/200`, `pipeline-items.ts:72/74`, activities `queries.ts:37/50`, projects `queries.ts:197/199`.
  - 4 direct `useEntityColumns` callers: `customers-table.tsx`, `lead-source-customers-section.tsx`, `all-customers-section.tsx`, proposal-flow's table.
  - `T` consumers beyond the toolkit: `features/campaigns-admin/ui/components/leads/leads-filter-bar.tsx:10`, `data-view/core/lib/context.ts:10`, `records-page-header.tsx:15`.

Expected after DV4 (its plan, `docs/superpowers/plans/2026-10-05-customers-entity-table-and-fixed-filters-part-2.md`):
  - `ALL_CUSTOMERS_TABLE_QUERY_CONFIG` and `LEAD_SOURCE_CUSTOMERS_TABLE_QUERY_CONFIG` are gone; `customers-records-table-view.ts`, `all-customers-table-view.ts` and `lead-source-customers-table-view.ts` replace them and `customers-table-query-config.ts`.
  - `leadSourcesRouter.getCustomers` is gone; `CUSTOMER_FIELDS.sourceId` and `.segment` are deleted.
  - `useCustomersTable` (on `useEntityTable`) is the one customers caller of `useDataViewQuery`; the lead-source pane passes `fixed: { leadSource: [leadSourceId] }` (allowed, O19).
  - The only direct `useEntityColumns` caller left is proposal-flow's table (`mode: 'flat'`, untouched).
  - `records-page-header.tsx` may be deleted.

Every later task that names a customers or lead-sources path uses the paths in this inventory. Record each difference from the after-DV4 list as `Task 0: Ruling: <expected> → <found>`.

---

### Task 1: Filter rule model, per-rule validation and the URL codec

**Files:**
- Create: `src/shared/dal/lib/query/filter-rule-tree.ts`
- Create: `src/shared/dal/lib/query/filter-rule-tree-codec.ts`
- Modify: `src/shared/dal/lib/query/constants.ts` (caps, filter rules keys, reserved suffixes)
- Modify: `src/shared/dal/lib/query/filter-parser-registry.ts` (gains `isActiveFilterValue`, R14), `src/shared/dal/server/lib/query/field-sql.ts` (imports it; its private `isActive` goes)
- Modify: `src/shared/dal/lib/query/field-list.ts` (gains `optionSourceOf`, `sortIdsOf`, `toolbarFilterIdsOf`), `src/shared/dal/lib/query/derive-data-view-input.ts` (its private `sortIdsOf` goes; imports the export), `src/shared/dal/client/hooks/use-data-view-query.ts:36-43` and `src/shared/components/data-view/query-toolbar/lib/to-toolbar-filters.ts:34` (use `optionSourceOf`)
- Test: `src/shared/dal/lib/query/filter-rule-tree.test.ts`, `src/shared/dal/lib/query/filter-rule-tree-codec.test.ts`

**Interfaces:**
- Produces (in `filter-rule-tree.ts`):
  ```ts
  export type FilterJoin = 'and' | 'or'
  export type FilterRule<F extends FieldList> = { [K in ToolbarFilterId<F>]: { field: K, not?: true, value?: FilterValue<F, K> } }[ToolbarFilterId<F>]
  export interface FilterGroup<F extends FieldList> { op: FilterJoin, rules: FilterRule<F>[] }
  export interface FilterRuleTree<F extends FieldList> { op: FilterJoin, items: (FilterRule<F> | FilterGroup<F>)[] }
  export const EMPTY_FILTER_RULE_TREE: FilterRuleTree<FieldList>   // { op: 'and', items: [] }
  /** The tree's shape only (field: string, not?: true, value?: unknown); the codec and the server schema both build on it (R15). */
  export const filterRuleTreeShapeSchema: z.ZodType<FilterRuleTree<FieldList>, FilterRuleTree<FieldList>>
  export function isFilterGroup<F extends FieldList>(item: FilterRule<F> | FilterGroup<F>): item is FilterGroup<F>
  export function countFilterItems<F extends FieldList>(tree: FilterRuleTree<F>): { rules: number, groups: number }
  export function sanitizeFilterRuleTree<F extends FieldList>(tree: FilterRuleTree<FieldList>, fields: F, offered: ReadonlySet<string>): FilterRuleTree<F>
  export function activeFilterRules<F extends FieldList>(tree: FilterRuleTree<F>, fields: F): FilterRuleTree<F> | undefined
  export interface QuickFilter<F extends FieldList> { label: string, rules: readonly FilterRule<F>[] }
  export type QuickFilters<F extends FieldList> = Readonly<Record<string, QuickFilter<F>>>
  ```
- Produces (in `filter-rule-tree-codec.ts`): `export const filterRuleTreeParser`, a nuqs `createParser<FilterRuleTree<FieldList>>({ parse, serialize, eq })` from `nuqs/server`.
- Produces (in `constants.ts`): `FILTER_RULE_CAPS = { rules: 20, groups: 10 } as const`; `FILTER_RULES_KEYS = ['f', 'af'] as const`, with `export type FilterRulesKey`; and `RESERVED_URL_SUFFIXES = ['p', 'q', 'sort', 'dir', 'ps', 'd', 'v', ...FILTER_RULES_KEYS] as const`.
- Produces (in `filter-parser-registry.ts`): `export function isActiveFilterValue(field: FieldDefinition | undefined, value: unknown): boolean`, today's `isActive` body moved as is (R14).
- Produces (in `field-list.ts`): `export function optionSourceOf(filter: FilterSpec): OptionSource | undefined` (the runtime source of a select or multi-select, else `undefined`); `export function sortIdsOf<F extends FieldList>(fields: F): SortId<F>[]` (moved from `derive-data-view-input.ts:22`); `export function toolbarFilterIdsOf<F extends FieldList>(fields: F): ToolbarFilterId<F>[]` (declaration order).

- [ ] **Step 1: Write the failing tests.** Both files use `MEETING_FIELDS` and `const offered = new Set(['outcome', 'rep', 'meetingType', 'trade'])`.

`filter-rule-tree.test.ts`:
```ts
describe('sanitizeFilterRuleTree', () => {
  it('keeps valid rules and drops a rule whose value fails its schema', () => {
    const tree = { op: 'and', items: [{ field: 'outcome', value: ['pns'] }, { field: 'rep', value: [''] }] }
    assert.deepEqual(sanitizeFilterRuleTree(tree, MEETING_FIELDS, offered), { op: 'and', items: [{ field: 'outcome', value: ['pns'] }] })
  })
  it('drops a rule on a field not offered, or not a field', () => {
    const tree = { op: 'and', items: [{ field: 'setter', value: ['u1'] }, { field: 'nope', value: ['x'] }, { field: 'outcome', value: ['pns'] }] }
    assert.deepEqual(sanitizeFilterRuleTree(tree, MEETING_FIELDS, offered).items, [{ field: 'outcome', value: ['pns'] }])
  })
  it('keeps a rule with no value as a half-built rule', () => {
    assert.deepEqual(sanitizeFilterRuleTree({ op: 'or', items: [{ field: 'outcome' }] }, MEETING_FIELDS, offered), { op: 'or', items: [{ field: 'outcome' }] })
  })
  it('drops unknown members of a static multi-select and keeps the rest', () => {
    const tree = { op: 'and', items: [{ field: 'outcome', not: true, value: ['pns', 'bogus'] }] }
    assert.deepEqual(sanitizeFilterRuleTree(tree, MEETING_FIELDS, offered).items, [{ field: 'outcome', not: true, value: ['pns'] }])
  })
  it('drops a group left empty', () => {
    const tree = { op: 'and', items: [{ op: 'or', rules: [{ field: 'setter', value: ['u1'] }] }] }
    assert.deepEqual(sanitizeFilterRuleTree(tree, MEETING_FIELDS, offered).items, [])
  })
  it('truncates past 20 rules and 10 groups', () => {
    const rule = { field: 'outcome', value: ['pns'] }
    const groups = Array.from({ length: 12 }, () => ({ op: 'or', rules: [rule, rule] }))
    const result = sanitizeFilterRuleTree({ op: 'and', items: groups }, MEETING_FIELDS, offered)
    assert.equal(result.items.length, 10)
    assert.equal(result.items.flatMap(item => ('rules' in item ? item.rules : [item])).length, 20)
  })
})

describe('countFilterItems', () => {
  it('counts rules inside groups and the groups', () => {
    assert.deepEqual(countFilterItems({ op: 'and', items: [{ field: 'outcome' }, { op: 'or', rules: [{ field: 'rep' }, { field: 'trade' }] }] }), { rules: 3, groups: 1 })
  })
})

describe('activeFilterRules', () => {
  it('strips half-built rules and groups left with none', () => {
    const tree = { op: 'and', items: [{ field: 'outcome' }, { op: 'or', rules: [{ field: 'rep' }] }, { field: 'meetingType', value: ['Fresh'] }] }
    assert.deepEqual(activeFilterRules(tree, MEETING_FIELDS), { op: 'and', items: [{ field: 'meetingType', value: ['Fresh'] }] })
  })
  it('is undefined when nothing is active', () => {
    assert.equal(activeFilterRules({ op: 'and', items: [{ field: 'outcome', value: [] }] }, MEETING_FIELDS), undefined)
  })
})
```

`filter-rule-tree-codec.test.ts`:
```ts
const tree = { op: 'and', items: [{ field: 'outcome', value: ['pns'] }, { field: 'setter', not: true, value: ['u1'] }, { op: 'or', rules: [{ field: 'trade', value: ['t1'] }, { field: 'rep' }] }] }
const short = '{"o":"and","i":[{"f":"outcome","v":["pns"]},{"f":"setter","n":1,"v":["u1"]},{"o":"or","r":[{"f":"trade","v":["t1"]},{"f":"rep"}]}]}'

it('serializes to short keys', () => assert.equal(filterRuleTreeParser.serialize(tree), short))
it('round-trips', () => assert.deepEqual(filterRuleTreeParser.parse(short), tree))
it('parses garbage to null', () => {
  for (const raw of ['not json', '[]', '1', '{"o":"xor","i":[]}', '{"o":"and"}', '{"o":"and","i":{}}']) {
    assert.equal(filterRuleTreeParser.parse(raw), null, raw)
  }
})
it('drops a malformed item and keeps the rest', () => {
  assert.deepEqual(filterRuleTreeParser.parse('{"o":"or","i":[{"v":[1]},{"f":"outcome","v":["pns"]},{"o":"and","r":"x"}]}'), { op: 'or', items: [{ field: 'outcome', value: ['pns'] }] })
})
it('reads any "n" other than 1 as is', () => {
  assert.deepEqual(filterRuleTreeParser.parse('{"o":"and","i":[{"f":"outcome","n":0,"v":["pns"]}]}'), { op: 'and', items: [{ field: 'outcome', value: ['pns'] }] })
})
```
Cast the literal trees in the tests with `as never` where the generic narrows.

- [ ] **Step 2: Run the tests and see them fail.**
Run: `pnpm exec tsx --test src/shared/dal/lib/query/filter-rule-tree.test.ts src/shared/dal/lib/query/filter-rule-tree-codec.test.ts`
Expected: FAIL, because the modules do not exist.

- [ ] **Step 3: Implement the constants and `filter-rule-tree.ts`.** `sanitizeFilterRuleTree` processes each rule in this order:
  1. Drop the rule unless its field is in `offered` and has a toolbar-kind filter.
  2. Keep it with no value if its value is `undefined`.
  3. For a static multi-select (options without `source`), filter an array value to the known option values.
  4. Run `filter.schema.safeParse`: a failure drops the rule.
  5. `isActiveFilterValue(field, parsed)`: false keeps a half-built rule (no value), true keeps the rule with the parsed value.

  Groups keep their sanitized rules and are dropped when none are left. Caps apply last, in item order: a rule beyond `FILTER_RULE_CAPS.rules` is dropped (rules inside groups count), a group beyond `FILTER_RULE_CAPS.groups` is dropped, and so is a group whose rules all fell past the cap. `not` is kept only as `true`.

  `activeFilterRules` drops rules for which `isActiveFilterValue` is false, then groups left with none, and returns `undefined` for an empty root. Move `isActive` into `filter-parser-registry.ts` as `isActiveFilterValue` and point `field-sql.ts` at it; add `optionSourceOf`, `sortIdsOf` and `toolbarFilterIdsOf` and switch their three existing call sites over.

- [ ] **Step 4: Implement the codec.** Keys: root `{o, i}`, rule `{f, n?: 1, v?}`, group `{o, r}`.
  - `parse` returns `null` when the JSON throws or the root is not `{o: 'and' | 'or', i: array}`.
  - Inside a valid root, each item's short keys are expanded and the item is checked against the item arm of `filterRuleTreeShapeSchema` (R15); a failing item is dropped. Inside a group, only items passing the rule arm are kept.
  - `serialize` omits `n` for "is" and `v` when undefined.
  - `eq` compares serialized strings.

- [ ] **Step 5: Run the tests and see them pass.** Same command as Step 2.
Expected: PASS, 9/9 and 5/5. Then run the whole suite (`NODE_OPTIONS="--conditions=react-server" pnpm exec tsx --test $(git ls-files '*.test.ts')`): the `isActive` move must keep it green.

- [ ] **Step 6: Gates and commit.** Run `pnpm tsc` and `pnpm lint` under flock: both must be clean. `RESERVED_URL_SUFFIXES` grows, and `defineFieldList`'s `NoReservedIds` now also rejects ids `f` / `af` (none exist). Then commit (the new files by explicit `git add`): `feat(query): filter rule tree model, per-rule validation and URL codec (FR4)`.

---

### Task 2: The per-field gate

**Files:**
- Modify: `src/shared/dal/lib/query/constants.ts` (`OPTION_SOURCE_GATES`)
- Modify: `src/shared/dal/lib/query/field-list.ts` (`canFilter` on the non-fixed `FieldDefinition` arm)
- Create: `src/shared/dal/lib/query/filterable-ids.ts`
- Modify: `src/shared/entities/meetings/dal/meeting-fields.ts` (`proposalStatus.canFilter`)
- Modify: `src/shared/dal/client/constants/option-source-reads.ts` (drop `canRead`), `src/shared/dal/client/hooks/use-data-view-query.ts:137` (`enabled: OPTION_SOURCE_GATES[source](ability)`)
- Test: `src/shared/dal/lib/query/filterable-ids.test.ts`

**Interfaces:**
- Produces: `OPTION_SOURCE_GATES: Record<OptionSource, (ability: AppAbility) => boolean>` with `trades: () => true`, `reps` and `setters`: `ability.can('assign', 'Meeting')`, `leadSources`: `ability.can('manage', 'all')`. Import `AppAbility` as a type only. The doc comment says the gates mirror the option reads' own server guards.
- Produces: `FieldDefinition`'s first arm gains `canFilter?: (ability: AppAbility) => boolean`.
- Produces: `export function filterableIds<F extends FieldList>(fields: F, ability: AppAbility): ReadonlySet<keyof F & string>`, the role gate (O21). It holds every field id, in declaration order, whose `canFilter` passes. A field with no `canFilter` and a runtime option source (`optionSourceOf`, Task 1) inherits that source's gate, and every other field is open. One set covers filtering and sorting (O11), so it includes sort-only fields. It is not the picker list: that is `filterFields` (Task 6).

- [ ] **Step 1: Write the failing test** (it uses real abilities, so it needs the react-server condition):
```ts
const as = (role: 'super-admin' | 'agent' | 'dispatcher') => defineAbilitiesFor({ id: 'u1', role })

it('gives super-admin every meetings field', () => {
  assert.deepEqual([...filterableIds(MEETING_FIELDS, as('super-admin'))], Object.keys(MEETING_FIELDS))
})
it('takes Rep, Setter and Lead source from an agent', () => {
  assert.deepEqual([...filterableIds(MEETING_FIELDS, as('agent'))], ['meetingType', 'proposalStatus', 'trade', 'createdAt', 'scheduledFor', 'outcome', 'customerName', 'pipeline'])
})
it('also takes Proposal status from a dispatcher', () => {
  assert.deepEqual([...filterableIds(MEETING_FIELDS, as('dispatcher'))], ['meetingType', 'trade', 'createdAt', 'scheduledFor', 'outcome', 'customerName', 'pipeline'])
})
it('takes Rep and Lead source from an agent on customers', () => {
  assert.deepEqual([...filterableIds(CUSTOMER_FIELDS, as('agent'))], ['pipeline', 'createdAt', 'name', 'email'])
})
it('takes Owner from an agent on activities', () => {
  assert.deepEqual([...filterableIds(ACTIVITY_FIELDS, as('agent'))], ['type', 'entityType', 'scheduledFor', 'title', 'dueAt', 'createdAt'])
})
```
Import `CUSTOMER_FIELDS` and `ACTIVITY_FIELDS` from the Task 0 inventory paths. The customers list is the after-DV4 one (DV4 deletes `sourceId` and `segment`); if Task 0 found them still there, stop: the base is wrong.

- [ ] **Step 2: Run the test and see it fail.**
Run: `NODE_OPTIONS="--conditions=react-server" pnpm exec tsx --test src/shared/dal/lib/query/filterable-ids.test.ts`
Expected: FAIL, because `filterableIds` does not exist.

- [ ] **Step 3: Implement it.** Add the gates, `canFilter`, `filterableIds`, and `proposalStatus: { …, canFilter: ability => ability.can('read', 'Proposal') }`. Delete `OptionSourceRead.canRead` and every `canRead` entry, and point the hook's `enabled` at `OPTION_SOURCE_GATES`.

- [ ] **Step 4: Run the test and see it pass.** Same command as Step 2.
Expected: PASS, 5/5.

- [ ] **Step 5: Gates and commit.** Run `grep -rn "canRead" src/shared/dal`, which should print nothing. Then tsc and lint, and commit: `feat(query): one per-field filter gate, OPTION_SOURCE_GATES + canFilter + filterableIds (FR4)`.

---

### Task 3: The server compiles filter rules through the gate

**Files:**
- Modify: `src/shared/dal/server/lib/query/field-sql.ts`
- Create: `src/shared/dal/server/lib/query/filter-rule-tree-schema.ts`
- Modify: `src/shared/dal/server/lib/query/field-list-input.ts` (adds `filterRules`)
- Modify the read sites from the Task 0 inventory (as of `1f7542e2b`):
  - `src/shared/entities/meetings/dal/server/queries.ts:102-111`: delete the `proposalStatus` strip (`:104-105`) and its comment.
  - `src/shared/entities/customers/dal/server/queries.ts:182,200`
  - `src/shared/entities/customers/dal/server/pipeline-items.ts:72,74`
  - `src/shared/entities/activities/dal/server/queries.ts:37,50`
  - `src/shared/modules/projects/core/dal/server/queries.ts:197,199`
- Test: `src/shared/dal/server/lib/query/field-sql.test.ts`, `src/shared/dal/server/lib/query/filter-rule-tree-schema.test.ts`

**Interfaces:**
- Consumes: `FilterRuleTree`, `isFilterGroup`, `filterRuleTreeShapeSchema`, `countFilterItems`, `sanitizeFilterRuleTree`, `toolbarFilterIdsOf`, `isActiveFilterValue`, `FILTER_RULE_CAPS` (Task 1), and `filterableIds` (Task 2).
- Produces: `FieldSql<F>.where: (input: { filters?: FilterValues<F>, filterRules?: FilterRuleTree<F> }, ability: AppAbility) => SQL | undefined` and `FieldSql<F>.orderBy: (sort: SortState<F> | undefined, ability: AppAbility) => SQL[]`.
- Produces: `export function filterRuleTreeSchema<F extends FieldList>(fields: F)`, a zod schema.
  - It is `filterRuleTreeShapeSchema` (strict on shape, R15) with a `.refine` on `countFilterItems` against `FILTER_RULE_CAPS`, giving `BAD_REQUEST` at the procedure when there are more than 20 rules or 10 groups.
  - Its output is `FilterRuleTree<F>`: it transforms with `sanitizeFilterRuleTree(tree, fields, new Set(toolbarFilterIdsOf(fields)))`, so unknown or invalid rules drop.
  - `fieldListInput` adds `filterRules: filterRuleTreeSchema(fields).optional()` to both the runtime shape and its `InputShape` type.

- [ ] **Step 1: Write the failing SQL tests.**
  - They use `MEETING_FIELD_SQL`, `const toSql = (s: SQL | undefined) => (s ? new PgDialect().sqlToQuery(s).sql : undefined)`, and real abilities (`as(role)`, as in Task 2).
  - `tree(...items)` builds `{ op: 'and', items }`, and `orTree(...items)` builds `{ op: 'or', items }`.
```ts
it('compiles is to the field condition', () => {
  assert.equal(toSql(MEETING_FIELD_SQL.where({ filterRules: tree({ field: 'outcome', value: ['pns'] }) }, as('super-admin'))), '"meetings"."meeting_outcome" in ($1)')
})
it('compiles is not NULL-safe', () => {
  assert.equal(toSql(MEETING_FIELD_SQL.where({ filterRules: tree({ field: 'setter', not: true, value: ['u1'] }) }, as('super-admin'))), 'not coalesce("meetings"."set_by" in ($1), false)')
})
it('negates a to-many field as none match', () => {
  assert.match(toSql(MEETING_FIELD_SQL.where({ filterRules: tree({ field: 'rep', not: true, value: ['u1'] }) }, as('super-admin')))!, /^not coalesce\(EXISTS \(SELECT 1 FROM "meeting_participants"/)
})
it('joins an OR root with or', () => {
  assert.match(toSql(MEETING_FIELD_SQL.where({ filterRules: orTree({ field: 'outcome', value: ['pns'] }, { field: 'meetingType', value: ['Fresh'] }) }, as('super-admin')))!, /^\(.+ or .+\)$/)
})
it('nests a group one level', () => {
  const where = MEETING_FIELD_SQL.where({ filterRules: tree({ field: 'outcome', value: ['pns'] }, { op: 'or', rules: [{ field: 'meetingType', value: ['Fresh'] }, { field: 'trade', value: ['t1'] }] }) }, as('super-admin'))
  assert.match(toSql(where)!, /^\(.+ and \(.+ or .+\)\)$/)
})
it('drops a gated field from flat filters, rules and sort', () => {
  assert.equal(MEETING_FIELD_SQL.where({ filters: { setter: ['u1'] }, filterRules: tree({ field: 'rep', value: ['u1'] }) }, as('agent')), undefined)
  assert.deepEqual(MEETING_FIELD_SQL.orderBy({ sortBy: 'setter', sortDir: 'asc' }, as('agent')).map(toSql), MEETING_FIELD_SQL.orderBy(undefined, as('agent')).map(toSql))
})
it('a group whose children are all gated adds nothing', () => {
  const where = MEETING_FIELD_SQL.where({ filterRules: tree({ op: 'or', rules: [{ field: 'proposalStatus', value: ['approved'] }] }, { field: 'outcome', value: ['pns'] }) }, as('dispatcher'))
  assert.equal(toSql(where), '"meetings"."meeting_outcome" in ($1)')
})
it('skips half-built rules and empty groups', () => {
  assert.equal(MEETING_FIELD_SQL.where({ filterRules: tree({ field: 'outcome' }, { op: 'and', rules: [] }) }, as('super-admin')), undefined)
})
it('ANDs flat filters with the tree', () => {
  assert.match(toSql(MEETING_FIELD_SQL.where({ filters: { scheduledFor: { from: '2026-10-01T00:00:00.000Z' } }, filterRules: tree({ field: 'outcome', value: ['pns'] }) }, as('agent')))!, /"scheduled_for" >= .+ and .*"meeting_outcome" in/)
})
it('an undefined positive adds nothing, for is and is not', () => {
  const fields = defineFieldList({ x: { label: 'X', filter: multiSelect({ values: ['a'] }) } })
  const fieldSql = defineFieldSql(fields, { filter: { x: () => undefined }, sort: {} }, { defaultOrder: [], tieBreaker: meetings.id })
  assert.equal(fieldSql.where({ filterRules: { op: 'and', items: [{ field: 'x', not: true, value: ['a'] }, { field: 'x', value: ['a'] }] } }, as('super-admin')), undefined)
})
```
Schema tests (`filter-rule-tree-schema.test.ts`, plain tsx, no server-only import):
```ts
const schema = filterRuleTreeSchema(MEETING_FIELDS)
it('rejects more than 20 rules', () => {
  assert.equal(schema.safeParse({ op: 'and', items: Array.from({ length: 21 }, () => ({ field: 'outcome', value: ['pns'] })) }).success, false)
})
it('rejects more than 10 groups', () => {
  assert.equal(schema.safeParse({ op: 'and', items: Array.from({ length: 11 }, () => ({ op: 'or', rules: [{ field: 'outcome', value: ['pns'] }] })) }).success, false)
})
it('drops an unknown field and an invalid value and keeps the rest', () => {
  assert.deepEqual(schema.parse({ op: 'and', items: [{ field: 'gone', value: ['x'] }, { field: 'rep', value: [''] }, { field: 'outcome', value: ['pns'] }] }), { op: 'and', items: [{ field: 'outcome', value: ['pns'] }] })
})
it('rejects a bad shape', () => assert.equal(schema.safeParse({ op: 'xor', items: [] }).success, false))
it('a read input keeps filterRules', () => {
  const filterRules = { op: 'and', items: [{ field: 'outcome', value: ['pns'] }] }
  assert.deepEqual(fieldListInput(MEETING_FIELDS, { pagination: true }).parse({ filterRules }).filterRules, filterRules)
})
```

- [ ] **Step 2: Run the tests and see them fail.**
Run: `NODE_OPTIONS="--conditions=react-server" pnpm exec tsx --test src/shared/dal/server/lib/query/field-sql.test.ts src/shared/dal/server/lib/query/filter-rule-tree-schema.test.ts`
Expected: FAIL. `where` takes the old argument, and `filterRuleTreeSchema` does not exist.

- [ ] **Step 3: Implement the compiler.**
  - One private `conditionFor(id, value, filterable)` returns `undefined` when:
    - the id is not in the `filterableIds(fields, ability)` set computed once per call,
    - the field has no condition,
    - `isActiveFilterValue` is false,
    - or the positive is `undefined`.
  - Otherwise it returns the positive.
  - A rule with `not` wraps a defined positive as ``sql`not coalesce(${positive}, false)` ``.
  - A group compiles to `and(...)` / `or(...)` of its compiled rules, skipping undefined ones; drizzle returns `undefined` for no arguments.
  - The root does the same over its items.
  - `where` returns `and(...flatConditions, rootCondition)`.
  - `orderBy` keeps its throw for an id with no sort target. It treats a sort id not in the filterable set as no sort.

- [ ] **Step 4: Implement the schema and add it to `fieldListInput`.**

- [ ] **Step 5: Move every read site.**
  - Change `FIELD_SQL.where(input.filters)` (the meetings site's local `filters`) to `FIELD_SQL.where(input, ctx.actor.ability)`.
  - Change `orderBy(input.sort)` to `orderBy(input.sort, ctx.actor.ability)`.
  - Delete the meetings strip and its `filters` const.
  - `pipeline-items.ts` keeps its `input.sort ? … : undefined` (R7).
  - The input objects already carry `filterRules` (Step 4).

- [ ] **Step 6: Run the tests and see them pass.** Same command as Step 2.
Expected: PASS, 10/10 and 5/5.

- [ ] **Step 7: Gates and commit.** tsc and lint, then commit: `feat(query): the server compiles filter rules through one per-field gate; the proposal-status strip goes (FR4)`.

---

### Task 4: Tree edits and the meetings quick filters

**Files:**
- Create: `src/shared/dal/lib/query/filter-rule-tree-edits.ts`
- Create: `src/shared/modules/meetings/core/constants/meeting-quick-filters.ts`
- Modify: `src/shared/dal/client/lib/types.ts` (adds `ToolbarQuickFilter`; no consumer changes yet)
- Test: `src/shared/dal/lib/query/filter-rule-tree-edits.test.ts`, `src/shared/modules/meetings/core/constants/meeting-quick-filters.test.ts`

**Interfaces:**
- Consumes: Task 1 types, `countFilterItems` and `FILTER_RULE_CAPS`.
- Produces (all pure, never mutating their input):
  ```ts
  export interface FilterItemPath { item: number, rule?: number }
  export function addFilterRule<F extends FieldList>(tree: FilterRuleTree<F>, rule: FilterRule<F>, group?: number): FilterRuleTree<F>
  export function updateFilterRule<F extends FieldList>(tree: FilterRuleTree<F>, path: FilterItemPath, rule: FilterRule<F>): FilterRuleTree<F>
  export function removeFilterItem<F extends FieldList>(tree: FilterRuleTree<F>, path: FilterItemPath): FilterRuleTree<F>   // a group's last rule takes the group with it
  export function addFilterGroup<F extends FieldList>(tree: FilterRuleTree<F>, rule: FilterRule<F>): FilterRuleTree<F>        // appends { op: 'and', rules: [rule] }
  export function newFilterRule<F extends FieldList>(tree: FilterRuleTree<F>, filterFields: readonly ToolbarFilterId<F>[]): FilterRule<F> | undefined  // first filter field no rule uses, else the first; is; no value
  export function sameFilterRule<F extends FieldList>(a: FilterRule<F>, b: FilterRule<F>): boolean  // same field and not; values compared as JSON.stringify, array values sorted first (the repo has no deep-equal helper)
  export function isQuickFilterActive<F extends FieldList>(tree: FilterRuleTree<F>, quick: QuickFilter<F>): boolean  // AND root holding each of its rules
  export function canApplyQuickFilter<F extends FieldList>(tree: FilterRuleTree<F>, quick: QuickFilter<F>): boolean
  export function withQuickFilterToggled<F extends FieldList>(tree: FilterRuleTree<F>, quick: QuickFilter<F>, otherActive: readonly QuickFilter<F>[]): FilterRuleTree<F>  // O22: never shadows the hook's toggleQuickFilter(id)
  ```
- Produces (`types.ts`): `export interface ToolbarQuickFilter { id: string, label: string, active: boolean, disabled: boolean }` (O22; a descriptor like `ToolbarFilter`, not a component).
- Produces: `MEETING_QUICK_FILTERS`. It is `as const satisfies QuickFilters<typeof MEETING_FIELDS>` and has no identity wrapper. Its keys and rules:
  - `sits`: Outcome is `valuesInGroups(MEETING_OUTCOME_SIT, ['sat'])`.
  - `didNotSit`: Outcome is `valuesInGroups(MEETING_OUTCOME_SIT, ['not_sat'])`.
  - `positive`, `neutral` and `negative`: Outcome is `valuesInGroups(MEETING_OUTCOME_SENTIMENT, [<key>])`.
  - `sits` and `didNotSit` also hold one shared module-local rule: `{ field: 'meetingType', not: true, value: meetingTypes.filter(meetingType => isProjectMeeting({ meetingType })) }`. The only comment is the "why" on that rule: a project visit is a sit of that meeting, but not a sales sit. The comment cites no ruling, plan or spec.
  - The labels are as in Global Constraints.

- [ ] **Step 1: Write the failing tests.**

`filter-rule-tree-edits.test.ts` uses `MEETING_FIELDS` and these fixtures:
```ts
const pns = { field: 'outcome', value: ['pns'] } as const
const fresh = { field: 'meetingType', value: ['Fresh'] } as const
const sitsLike = { label: 'A', rules: [{ field: 'outcome', value: ['pns', 'npns'] }, { field: 'meetingType', not: true, value: ['Project'] }] }
const didNotSitLike = { label: 'B', rules: [{ field: 'outcome', value: ['no_show'] }, { field: 'meetingType', not: true, value: ['Project'] }] }
```
Tests:
- `adds, updates and removes a rule`:
  - `addFilterRule(EMPTY, pns)` gives `{ op:'and', items:[pns] }`.
  - `updateFilterRule(that, { item: 0 }, fresh)` gives `items: [fresh]`.
  - `removeFilterItem(that, { item: 0 })` gives `items: []`.
- `removing a group's last rule removes the group`: `removeFilterItem({ op:'and', items:[{ op:'or', rules:[pns] }] }, { item: 0, rule: 0 }).items` deep-equals `[]`.
- `adds a rule inside a group`: `addFilterRule(tree, fresh, 0)` appends to `items[0].rules`.
- `newFilterRule picks the first filter field no rule uses`: `newFilterRule({ op:'and', items:[pns] }, ['outcome','meetingType'])` deep-equals `{ field: 'meetingType' }`.
- `turns a preset on at an AND root and reads it active`: after `withQuickFilterToggled(EMPTY, sitsLike, [])`, `isQuickFilterActive(result, sitsLike)` is true and `result.items.length === 2`.
- `turns a preset off`: toggling the result again gives `items: []`.
- `wraps an OR root so what was there keeps its meaning`: `withQuickFilterToggled({ op:'or', items:[pns, fresh] }, sitsLike, [])` deep-equals `{ op:'and', items:[{ op:'or', rules:[pns, fresh] }, ...sitsLike.rules] }`.
- `an OR root holding a group cannot take a preset`: `canApplyQuickFilter({ op:'or', items:[pns, { op:'and', rules:[fresh] }] }, sitsLike)` is false.
- `a preset that would pass the rule cap cannot be applied`: true for a tree with 18 rules, false with 19.
- `turning a preset off keeps a rule another active preset holds`: start from `{ op: 'and', items: [sitsLike.rules[0], sitsLike.rules[1], didNotSitLike.rules[0]] }` (what turning `sitsLike` then `didNotSitLike` on builds), toggle `sitsLike` off with `otherActive = [didNotSitLike]`. The result's items deep-equal `[sitsLike.rules[1], didNotSitLike.rules[0]]`, and `isQuickFilterActive(result, didNotSitLike)` is true.
- `active ignores value order`: `isQuickFilterActive({ op:'and', items:[{ field:'outcome', value:['npns','pns'] }, sitsLike.rules[1]] }, sitsLike)` is true.

`meeting-quick-filters.test.ts`:
```ts
const outcomesOf = (key: keyof typeof MEETING_QUICK_FILTERS) => MEETING_QUICK_FILTERS[key].rules.find(rule => rule.field === 'outcome')!.value as readonly string[]
it('Sits is every sat outcome', () => assert.deepEqual([...outcomesOf('sits')].sort(), meetingOutcomes.filter(isSit).sort()))
it("Didn't Sit is every not-sat outcome", () => assert.deepEqual([...outcomesOf('didNotSit')].sort(), meetingOutcomes.filter(o => MEETING_OUTCOME_SIT[o] === 'not_sat').sort()))
it('Positive, Neutral and Negative split every decided outcome, each once', () => {
  assert.deepEqual([...outcomesOf('positive'), ...outcomesOf('neutral'), ...outcomesOf('negative')].sort(), meetingOutcomes.filter(o => o !== 'not_set').sort())
})
it('no preset holds Not Set', () => {
  for (const key of getTypedKeys(MEETING_QUICK_FILTERS)) { // getTypedKeys from '@/shared/types'
    assert.ok(!outcomesOf(key).includes('not_set'), key)
  }
})
it('the sit presets leave project meetings out', () => {
  for (const key of ['sits', 'didNotSit'] as const) {
    assert.deepEqual(MEETING_QUICK_FILTERS[key].rules.find(rule => rule.field === 'meetingType'), { field: 'meetingType', not: true, value: ['Project'] })
  }
})
```

- [ ] **Step 2: Run the tests and see them fail.**
Run: `pnpm exec tsx --test src/shared/dal/lib/query/filter-rule-tree-edits.test.ts src/shared/modules/meetings/core/constants/meeting-quick-filters.test.ts`
Expected: FAIL, because the modules do not exist.

- [ ] **Step 3: Implement the edits and the constant.**
  - `withQuickFilterToggled` when the preset is off:
    - an OR root with more than one item first becomes `{ op: 'and', items: [{ op: 'or', rules: <items> }] }`;
    - an OR root with one item or none becomes AND;
    - then each preset rule with no `sameFilterRule` match at the root is appended.
  - When the preset is on, it removes the root rules that match one of the preset's rules and match no rule of any preset in `otherActive`.
  - `canApplyQuickFilter` is false when the root is OR and holds a group, or when the rules or groups after applying would pass `FILTER_RULE_CAPS`.

- [ ] **Step 4: Run the tests and see them pass.** Same command as Step 2.
Expected: PASS, 11/11 and 5/5.

- [ ] **Step 5: Gates and commit.** tsc and lint, then commit: `feat(query): filter rule tree edits and the meetings quick filters (Sits, Didn't Sit, Positive, Neutral, Negative) (FR4)`.

---

### Task 5: The builder parts

**Files** (all under `src/shared/components/data-view/query-toolbar/`, one component per file):
- Create: `constants/filter-operators.ts`. It holds `FILTER_OPERATOR_LABELS: Record<FilterDefinition['type'], { is: string, not: string }>`:
  - `select`, `multi-select` and `boolean`: `is` / `is not`;
  - `date-range`: `is within` / `is not within`;
  - `number-range`: `is between` / `is not between` (R12).

  It also holds `FILTER_JOIN_LABELS: Record<FilterJoin, string>` = `{ and: 'And', or: 'Or' }` (O22).
- Create: `ui/quick-filter-row.tsx`, `ui/filter-rule-row.tsx`, `ui/filter-group-block.tsx`, `ui/filter-rules-builder.tsx`

**Interfaces:**
- Consumes: Task 1 types and `countFilterItems`, Task 4 edits and `ToolbarQuickFilter`, and the existing `ToolbarFilter` (`lib/to-toolbar-filters.ts`; its `hidden` → `optionsLoading` rename lands in Task 6, so these parts read only `definition` here). Also `SingleFilterControl`, `Select` (`@/shared/components/ui/select`), `ToggleGroup` / `ToggleGroupItem`, and `Button`.
- Produces:
  ```ts
  interface FilterRulesBuilderProps {
    tree: FilterRuleTree<FieldList>
    onChange: (tree: FilterRuleTree<FieldList>) => void
    /** The view's filterFields (O21), in picker order; a rule on any other field is skipped, never dropped (R5). */
    filters: readonly ToolbarFilter[]
    quickFilters: readonly ToolbarQuickFilter[]
    onToggleQuickFilter: (id: string) => void
    layout: 'popover' | 'sheet'
  }
  export function FilterRulesBuilder(props: FilterRulesBuilderProps)
  export function QuickFilterRow({ quickFilters, onToggle }: { quickFilters: readonly ToolbarQuickFilter[], onToggle: (id: string) => void })
  // `index` is the row's position among the SHOWN items (it sets the lead); edits go through the item's full-tree path.
  export function FilterRuleRow(props: { rule: FilterRule<FieldList>, index: number, op: FilterJoin, onOpChange: (op: FilterJoin) => void, filters: readonly ToolbarFilter[], onChange: (rule: FilterRule<FieldList>) => void, onRemove: () => void, layout: 'popover' | 'sheet' })
  export function FilterGroupBlock(props: { group: FilterGroup<FieldList>, index: number, rootOp: FilterJoin, onRootOpChange: (op: FilterJoin) => void, filters: readonly ToolbarFilter[], onChange: (group: FilterGroup<FieldList>) => void, onRemove: () => void, canAddRule: boolean, layout: 'popover' | 'sheet' })
  ```

- [ ] **Step 1: `QuickFilterRow`.**
  - It renders nothing when `quickFilters` is empty.
  - Otherwise it renders `<ToggleGroup type="multiple" variant="outline" size="sm" aria-label="Quick filters">` whose `value` is the active ids. The toggled id is the symmetric difference of the old and new value arrays, and the row calls `onToggle(id)` with it.
  - One `ToggleGroupItem` per control, `disabled` from the control, with the label as its text.
  - The row sits in an `overflow-x-auto touch-pan-x [scrollbar-width:none]` wrapper so five labels never wrap at 390px.

- [ ] **Step 2: `FilterRuleRow`.**
  - **Lead.** `index === 0` → the text `Where`. `index === 1` → a `Select` of `FILTER_JOIN_LABELS` bound to `op` / `onOpChange`. Later rows → the text of `FILTER_JOIN_LABELS[op]`.
  - **Field `Select`.** One item per filter, the label of `definition.label`. Picking a field keeps `not` and clears `value`.
  - **Operator `Select`.** Values `is` / `not`, labels from `FILTER_OPERATOR_LABELS[definition.type]`.
  - **Value.** `SingleFilterControl` with the field's definition, `value={rule.value}`, and `onChange={value => onChange({ ...rule, value })}`.
  - **Remove.** A ghost icon `Button` with `XIcon` and `aria-label="Remove rule"`.
  - **Layout `popover`.** One `grid grid-cols-[3.5rem_9rem_7.5rem_minmax(0,1fr)_auto] items-center gap-2` row.
  - **Layout `sheet`.** Lead + field + operator + remove on one row, value control full width below. Controls `h-11` below lg, as the toolbar's other sheet controls are.
  - **Edge case.** The builder never renders a rule whose field is missing from `filters` (a field this viewer may not filter by, or the ability still loading), and never removes it either (R5).

- [ ] **Step 3: `FilterGroupBlock`.**
  - Its lead, by `index` against the root, follows the same rule as a row's.
  - Its body is a `rounded-md border border-border bg-(--card) p-2` inset with its own rows. They use `group.op` for their own And / Or.
  - Its own `Add rule` ghost button is disabled unless `canAddRule`.
  - A remove button has `aria-label="Remove group"`.
  - At 390px the inset stays inside the 16px gutter: no negative margins and no fixed widths.

- [ ] **Step 4: `FilterRulesBuilder`.**
  - Order: `QuickFilterRow`, then the shown root items (`FilterRuleRow` or `FilterGroupBlock`, by `isFilterGroup`), then a footer with `Add rule` and `Add group`. An item is shown when it is a rule on a field in `filters`, or a group holding at least one such rule; a group shows only those rules. Each shown row keeps its full-tree `FilterItemPath`, so an edit or a remove never touches a skipped rule. Leads come from shown positions.
  - Footer buttons are ghost with `PlusIcon`. Both are disabled when `newFilterRule` returns `undefined` or `countFilterItems` is at `FILTER_RULE_CAPS`; `Add group` also when the groups cap is reached.
  - No shown item → the muted line `No filters applied.`.
  - Every edit calls `onChange` with the Task 4 edit's result. New rules come from `newFilterRule(tree, filters.map(f => f.definition.id))`.

- [ ] **Step 5: Gates and commit.** Run tsc and lint; both must be clean. The parts have no consumer until Task 6, which verifies them in the browser. Commit: `feat(query-toolbar): filter rules builder parts, quick-filter row, rule row and group block (FR5)`.

---

### Task 6: The client moves to filter rules

**Files** (use the Task 0 inventory for customers and lead-sources paths):
- Modify: `src/shared/dal/lib/query/data-view-query-config.ts`
  - The `T` param and `toolbar` go.
  - It gains `filters?: false`, `omit?: readonly ToolbarFilterId<F>[]`, `quickFilters?: QuickFilters<F>` and `filterRulesKey?: FilterRulesKey`.
  - `DataViewInput` gains `filterRules?: FilterRuleTree<F>`.
  - `FilterSortState` swaps `filters` for `filterRules: FilterRuleTree<F>`.
- Modify: `src/shared/dal/lib/query/derive-data-view-input.ts`
  - `dataViewUrlKeys(paramPrefix, filterRulesKey = 'f')` adds `filterRulesKey`.
  - `offeredFilterIds(config, fixed): ToolbarFilterId<F>[]` replaces `dataViewToolbar`. It returns toolbar-kind ids in declaration order, minus the pins, the date-window field and `omit`; `[]` when `filters === false`.
  - `makeDataViewParsers` drops the flat filter parsers and `toolbarFilterParser`, and adds `[keys.filterRulesKey]: filterRuleTreeParser.withDefault(EMPTY_FILTER_RULE_TREE)` unless `filters === false`.
  - `deriveFilterSortState` returns `filterRules: sanitizeFilterRuleTree(raw, fields, new Set(offeredFilterIds(...)))`.
  - `toDataViewInput` emits `filterRules: activeFilterRules(...)`, and `filters` from the pins and the window only.
  - `assertPinsApply` keeps today's two checks and gains no gate check (O19).
- Modify: `src/shared/dal/lib/query/url-state.ts`: import `RESERVED_URL_SUFFIXES` and delete its own list.
- Modify: `src/shared/dal/client/lib/types.ts`
  - `DataViewFilterSort<F>` becomes `DataViewFilterRules<F> | DataViewFlatFilters<F>` over a shared base (see Interfaces).
  - `T` leaves `DataViewQueryResult`.
- Modify: `src/shared/dal/client/hooks/use-data-view-query.ts`
- Modify: `src/shared/dal/client/lib/from-paginated-query.ts` (`mode: 'flat'`, `sortable: []`)
- Modify the configs from the Task 0 inventory:
  - `toolbar` is deleted everywhere.
  - The six dashboard configs get `filters: false`.
  - `CUSTOMER_PIPELINE_QUERY` gets `omit: ['pipeline']`.
  - `MEETINGS_RECORDS_TABLE_VIEW.query` and `SCHEDULE_MEETINGS_QUERY` get `quickFilters: MEETING_QUICK_FILTERS`.
  - `SCHEDULE_ACTIVITIES_QUERY` gets `filterRulesKey: 'af'`. Its `satisfies Exclude<…>` check and the `ToolbarFilterId` import go, and its comment becomes the why for `af`.
- Modify: `src/shared/components/data-view/query-toolbar/lib/context.ts`, `lib/to-toolbar-filters.ts` (`hidden` → `optionsLoading`, placeholder `Loading…` while loading, `toSortOptions(fields, sortable)`), `ui/root.tsx`, `ui/filter-trigger.tsx`, `ui/filter-popover-body.tsx`, `ui/filter-sheet-body.tsx`, `ui/chip-rail.tsx`, `ui/filter-chip.tsx`, `ui/filter-control-field.tsx` (flat only, R10)
- Create: `src/shared/components/data-view/query-toolbar/lib/filter-item-chip.ts`
- Modify (`T` removal and the sort gate):
  - `src/shared/components/data-view/table/lib/use-entity-columns.tsx` gains `sortable?: readonly string[]`. When set, a column whose `sort` is not listed gets a plain header and no `sortId`.
  - `table/lib/use-entity-table.ts` passes `sortable: query.filterSort.sortable`.
  - `T` leaves `table/lib/to-data-table-sorting.ts`, `table/lib/to-data-table-pagination.ts`, `table/types/entity-table-view.ts`, `table/types/entity-table-result.ts`, `table/ui/entity-records-table.tsx`, `data-view/core/ui/root.tsx` and `data-view/core/lib/context.ts:10`, and also `src/features/campaigns-admin/ui/components/leads/leads-filter-bar.tsx:10` (its `'page'` shifts out of the `T` slot; a type-only edit to a file the spec does not name, so the plan names it here) and `src/shared/components/records-page-header.tsx:15` if DV4 has not deleted it.
  - Every direct `useEntityColumns` caller on a `useDataViewQuery` read (customers, lead-sources; see the inventory) passes `sortable: query.filterSort.sortable`.
- Test: `src/shared/dal/lib/query/derive-data-view-input.test.ts`, `src/shared/components/data-view/query-toolbar/lib/filter-item-chip.test.ts`

**Interfaces:**
- Consumes: Tasks 1–5.
- Produces (`types.ts`):
  ```ts
  interface DataViewFilterSortBase<F extends FieldList> {
    fields: F
    /** Active filter rules on fields this viewer may filter by (rules), or active flat values (flat). */
    activeFilterCount: number
    clearFilters: () => void
    search: string
    setSearch: (value: string) => void
    sortBy: SortId<F> | undefined
    sortDir: SortDir | undefined
    setSort: (sortBy: SortId<F> | undefined, sortDir?: SortDir) => void
    /** Sort ids this viewer may sort by. */
    sortable: readonly SortId<F>[]
  }
  export interface DataViewFilterRules<F extends FieldList> extends DataViewFilterSortBase<F> {
    mode: 'rules'
    /** The picker's fields (O21): offered by this view and allowed for this viewer (`filterableIds`), in declaration order. */
    filterFields: readonly ToolbarFilterId<F>[]
    /** The URL tree on this view's offered fields, half-built rules and rules this viewer may not filter by included (R5). */
    filterRules: FilterRuleTree<F>
    /** One `replace` write; resets the page only when the active rules change. */
    setFilterRules: (tree: FilterRuleTree<F>) => void
    quickFilters: readonly ToolbarQuickFilter[]
    toggleQuickFilter: (id: string) => void
    options: { [K in RuntimeOptionId<F>]?: readonly FilterOption[] }
    /** Turns on the option reads of every filter field; the toolbar calls it when the builder opens (O22). */
    enableOptionReads: () => void
  }
  export interface DataViewFlatFilters<F extends FieldList> extends DataViewFilterSortBase<F> {
    mode: 'flat'
    toolbar: readonly string[]
    filters: Record<string, FilterValue>
    options: Record<string, never>
    setFilter: (id: string, value: FilterValue) => void
  }
  export type DataViewFilterSort<F extends FieldList> = DataViewFilterRules<F> | DataViewFlatFilters<F>
  ```
- Produces: `filterItemChip(item: FilterRule<FieldList> | FilterGroup<FieldList>, filtersById: ReadonlyMap<string, ToolbarFilter>): { label: string, text: string } | undefined`.
  - Rule: `undefined` when the rule has no value or its field is not in the map. Otherwise `{ label: '<field label> <is|is not label>', text: formatChipValue(...) }`.
  - Group: its active rules on mapped fields counted as n. `undefined` when n is 0. Otherwise `{ label: 'All of' | 'Any of', text: '<n> rule' | '<n> rules' }`.
- Produces: `FilterChip({ label, text, clearLabel, onClear, onClick? })`. The label is muted and the text medium. The clear button's `aria-label` is `clearLabel`: `Remove rule: <label> <text>` or `Remove group: <label> <text>` in rules mode (R16), `Clear <label>` in flat mode. `onClick`, when set, turns the text into a button that opens the builder.

- [ ] **Step 1: Write the failing derive tests.**
  - The configs are local: `meetingsConfig = { fields: MEETING_FIELDS, paramPrefix: 'pm', defaultSort: { sortBy: 'scheduledFor', sortDir: 'desc' }, window: { kind: 'page', pageSize: 20, pageSizeOptions: [20] } }`.
  - `const url = (tree: unknown, key = 'pm_f') => ({ [key]: filterRuleTreeParser.serialize(tree as never) })`.
  - `const derive = (config, search, fixed?) => deriveFilterSortState(createLoader(makeDataViewParsers(config, fixed) as never)(search) as Record<string, unknown>, config, fixed)`.
```ts
it('keeps the valid rules and drops one with a bad value', () => {
  const state = derive(meetingsConfig, url({ op: 'and', items: [{ field: 'outcome', value: ['pns'] }, { field: 'rep', value: [''] }] }))
  assert.deepEqual(state.filterRules, { op: 'and', items: [{ field: 'outcome', value: ['pns'] }] })
})
it('drops rules on omitted, pinned and window fields', () => {
  const config = { ...meetingsConfig, omit: ['pipeline'], fixed: { meetingType: ['Fresh'] }, window: { kind: 'date', field: 'scheduledFor', cap: 500, views: ['week'] } }
  const tree = { op: 'and', items: ['pipeline', 'meetingType', 'scheduledFor'].map(field => ({ field })).concat({ field: 'outcome', value: ['pns'] } as never) }
  assert.deepEqual(derive(config, url(tree)).filterRules.items, [{ field: 'outcome', value: ['pns'] }])
})
it('parses no rules when filters is false', () => {
  assert.deepEqual(derive({ ...meetingsConfig, filters: false }, url({ op: 'and', items: [{ field: 'outcome', value: ['pns'] }] })).filterRules, EMPTY_FILTER_RULE_TREE)
})
it('ignores an old flat filter key', () => {
  assert.deepEqual(derive(meetingsConfig, { pm_outcome: 'pns' }).filterRules, EMPTY_FILTER_RULE_TREE)
})
it('a half-built rule stays in the tree and is not sent', () => {
  const search = url({ op: 'and', items: [{ field: 'outcome' }] })
  const state = derive(meetingsConfig, search)
  assert.deepEqual(state.filterRules.items, [{ field: 'outcome' }])
  const input = deriveDataViewInput(createLoader(makeDataViewParsers(meetingsConfig) as never)(search) as Record<string, unknown>, meetingsConfig)
  assert.deepEqual(input, staticDataViewInput(meetingsConfig))
})
it('the server loader and the derive agree', async () => {
  const search = url({ op: 'or', items: [{ field: 'outcome', value: ['pns'] }, { field: 'setter', not: true, value: ['u1'] }] })
  const loaded = await loadDataViewQueryInput(search, meetingsConfig)
  assert.deepEqual(loaded.filterRules, { op: 'or', items: [{ field: 'outcome', value: ['pns'] }, { field: 'setter', not: true, value: ['u1'] }] })
  assert.deepEqual(loaded, deriveDataViewInput(createLoader(makeDataViewParsers(meetingsConfig) as never)(search) as Record<string, unknown>, meetingsConfig))
})
it('two configs on one prefix read their own key', () => {
  const activities = { fields: ACTIVITY_FIELDS, paramPrefix: 's', filterRulesKey: 'af', window: { kind: 'date', field: 'scheduledFor', cap: 500, views: ['week'] } } as const
  assert.deepEqual(derive(activities, url({ op: 'and', items: [{ field: 'type', value: ['note'] }] }, 's_f')).filterRules, EMPTY_FILTER_RULE_TREE)
})
it('the tree keeps a rule on a field the viewer may not filter by', () => {
  // Parsing takes no ability, so a super-admin's Rep rule survives an empty ability while it loads (R5).
  assert.deepEqual(derive(meetingsConfig, url({ op: 'and', items: [{ field: 'rep', value: ['u1'] }] })).filterRules.items, [{ field: 'rep', value: ['u1'] }])
})
```
The parity test imports the server loader, so this file runs with the react-server condition. Cast configs with `as const satisfies DataViewQueryConfig<…>`.

`filter-item-chip.test.ts` builds `filtersById` from `toToolbarFilters(MEETING_FIELDS, ['outcome', 'meetingType'], {})`:
- `reads a rule as field, operator and values`: `{ field:'outcome', not:true, value:['pns'] }` gives `{ label: 'Outcome is not', text: 'PNS' }`.
- `has no chip for a half-built rule or a field not offered`: `{ field:'outcome' }` and `{ field:'setter', value:['u1'] }` both give `undefined`.
- `counts a group's active rules`: `{ op:'or', rules:[outcome pns, meetingType Fresh, { field:'outcome' }] }` gives `{ label: 'Any of', text: '2 rules' }`, and its `and` twin gives `All of`.

- [ ] **Step 2: Run the tests and see them fail.**
Run: `NODE_OPTIONS="--conditions=react-server" pnpm exec tsx --test src/shared/dal/lib/query/derive-data-view-input.test.ts src/shared/components/data-view/query-toolbar/lib/filter-item-chip.test.ts`
Expected: FAIL, because `filterRules` does not exist on the derived state and `filterItemChip` does not exist.

- [ ] **Step 3: Config and derive.** Implement the config and `derive-data-view-input.ts` changes listed under Files. A state with no tree key (a static view's `{}`) derives `EMPTY_FILTER_RULE_TREE`. Then update every config from the inventory as listed.

- [ ] **Step 4: The hook.**
  - **The ability-free input.** `useDataViewQuery` builds its parsers and input from `offeredFilterIds`, so the input takes no ability.
  - **Gate sets.** From `useAbility()` it computes:
    - `filterFields` = offered ∩ `filterableIds(fields, ability)` (O21);
    - `sortable` = `sortIdsOf(fields)` ∩ the same `filterableIds` set;
    - `filterRules` = the derived tree as is: it already holds only offered fields, and it keeps rules this viewer may not filter by (R5). Never sanitize it against `filterFields`.
  - **`setFilterRules(tree)`.** It writes `tree` (or `null` when it has no items) under `keys.filterRulesKey` with `history: 'replace'`. It adds `{ [keys.pageKey]: null }` on page windows only when `filterRuleTreeParser.eq` says `activeFilterRules(prev) ?? EMPTY_FILTER_RULE_TREE` and `activeFilterRules(next) ?? EMPTY_FILTER_RULE_TREE` differ.
  - **`clearFilters`.** It clears the tree key, search and sort (and the page on page windows).
  - **`activeFilterCount`.** `countFilterItems(activeFilterRules(sanitizeFilterRuleTree(filterRules, fields, new Set(filterFields))) ?? EMPTY_FILTER_RULE_TREE).rules`: active rules on fields this viewer may filter by.
  - **Quick filters.** `quickFilters` lists `config.quickFilters` entries whose rule fields are all in `filterFields`, in declaration order, as `ToolbarQuickFilter`s `{ id, label, active: isQuickFilterActive, disabled: !active && !canApplyQuickFilter }`, read on the full `filterRules`. `toggleQuickFilter(id)` calls `setFilterRules(withQuickFilterToggled(filterRules, quick, <the other active presets>))`.
  - **Option reads (spec §7.6).** `runtimeOptionFields` reads the runtime-source fields (`optionSourceOf`) of `filterFields` used by a rule in `filterRules`, or all of `filterFields` once `enableOptionReads()` has been called. `enableOptionReads` sets a `useState(false)` flag, which stays true for the hook's life.
  - **The result.** The hook returns the `mode: 'rules'` arm.

- [ ] **Step 5: Legacy views.** `fromPaginatedQuery` returns the `mode: 'flat'` arm with `sortable: []` and `options: {}`. Its comment lists proposals and campaign leads only.

- [ ] **Step 6: The toolbar.**
  - **Root.**
    - It builds `filters` from `filterFields` (rules) or `toolbar` (flat) through `toToolbarFilters`, and `sortOptions` through `toSortOptions(fields, sortable)`. Date windows still get `[]`.
    - Its internal `setFilterOpen` calls `query.filterSort.enableOptionReads()` before opening in rules mode. The `F` shortcut goes through it too.
  - **Trigger.** It renders when `filters.length > 0`, or below lg when there are sort options.
  - **Popover.**
    - Its content is `w-[36rem] max-w-[calc(100vw-2rem)] p-0` and keeps the FR0 max-height classes (R8).
    - `FilterPopoverBody` keeps its header. Rules mode then renders `<FilterRulesBuilder layout="popover" …>` fed from `filterSort`; flat mode renders today's `FilterControlField` list.
  - **Sheet.** `FilterSheetBody` makes the same switch inside its Filters section with `layout="sheet"`. Its Sort, Rows per page and footer stay.
  - **Chip rail, rules mode.**
    - One chip per root item whose `filterItemChip` is defined, with `filtersById` built from the toolbar's `filters` (the filter fields), so a rule this viewer may not filter by gets no chip and stays in the tree (R5).
    - Each chip's React key is its root index (`item-<index>`): one field can now hold several rules.
    - X calls `setFilterRules(removeFilterItem(tree, { item }))`, on the full tree's index.
    - A group chip's `onClick` opens the builder (`setFilterOpen(true)`).
    - When the root is OR and any chip shows, the rail leads with the muted text `Any of:` (spec §8).
  - **Chip rail, flat mode.** Today's chips, through the new `FilterChip` props (`label: '<label>:'`).
  - **`ToolbarFilter`.** `hidden` becomes `optionsLoading`. No chip or control is hidden for loading any more.

- [ ] **Step 7: The rest of the `T` removal and the sort gate.** Make the table, data-view and column changes listed under Files. Then run `grep -rn "ToolbarFilterValues\|dataViewToolbar\|toolbar: \[\|canRead\|QuickFilterControl\|loadOptions" src --include=*.ts --include=*.tsx` and `grep -rn "\.hidden\b" src/shared/components/data-view/query-toolbar`.
Expected: no match outside the legacy `use-paginated-query.ts` / `derive-paginated-query-state.ts`, which this plan does not touch.

- [ ] **Step 8: Run the tests and see them pass.** Run the Step 2 command, then the whole suite, tracked and new: `NODE_OPTIONS="--conditions=react-server" pnpm exec tsx --test $(git ls-files -co --exclude-standard '*.test.ts')`.
Expected: PASS, 8/8 and 3/3, and the suite all green.

- [ ] **Step 9: Gates and a browser smoke.**
  - Run tsc and lint.
  - Start the worktree's dev server on its port in the background. Then run a playwright script from the scratchpad: super-admin (no `as` param), 1440×900, `/dashboard/meetings`.
  - The script's checks:
    1. Open Filters: the quick-filter row shows 5 items.
    2. Tap `Sits`: the URL gains `pm_f`, and the Outcome rule row lists the sat outcomes.
    3. The rows change. Reload: the same rows, and the console has no prefetch-guard or hydration-parity line.
    4. Add an Outcome `is not` rule with No Show: the rows narrow.
    5. Tap `Sits` off: its rules go, and the is-not rule stays.
    6. Open `/dashboard/meetings?pm_outcome=pns`: unfiltered.
    7. Add a Rep rule, then sign in as the agent (`as=oliver@triprosremodeling.com`) on the same URL: no Rep chip or row, the rows equal the unfiltered agent view, and after an Outcome edit the URL still holds the Rep rule (R5).
  - Record each result in the ledger.

- [ ] **Step 10: Commit.** Commit every file above by explicit path: `feat(data-view): every field-list view filters by one filter rule tree, with the builder, quick filters and gated sort (FR4, FR5)`.

---

### Task 7: Links built in code, and the docs

**Files:**
- Create: `src/shared/dal/lib/query/data-view-href.ts`
- Modify: `src/features/analytics/lib/hygiene-links.ts` (`meetingsWithoutOutcome` only; the `pp_*` links stay until DV8)
- Modify: `docs/codebase-conventions/query-toolkit.md` (R11)
- Modify: `CONTEXT.md` (Data view terms), `docs/plans/2026-10-21-data-view-filter-rules-epic.md`, `docs/superpowers/specs/2026-10-21-data-view-filter-rules-design.md`
- Test: `src/shared/dal/lib/query/data-view-href.test.ts`, `src/features/analytics/lib/hygiene-links.test.ts`

**Interfaces:**
- Produces: `export function dataViewHref<F extends FieldList>(config: DataViewQueryConfig<F>, path: string, tree: FilterRuleTree<F>): string`. It returns `createSerializer(makeDataViewParsers(config))(path, { [dataViewUrlKeys(config.paramPrefix, config.filterRulesKey).filterRulesKey]: tree })`, with `createSerializer` from `nuqs/server`.

- [ ] **Step 1: Write the failing tests.**
  - `data-view-href.test.ts` uses a local `as const satisfies DataViewQueryConfig<typeof MEETING_FIELDS>` config with `paramPrefix: 'pm'` (a shared test never imports a feature). It takes a tree from `dataViewHref`, parses `new URL(href, 'http://x').searchParams` back through `createLoader(makeDataViewParsers(config))` and `deriveFilterSortState`, and asserts the same tree comes back. It also asserts the href starts with `/dashboard/meetings?pm_f=`.
  - `hygiene-links.test.ts` takes `hygieneHref('meetingsWithoutOutcome', '2026-10-23T07:00:00.000Z')`. Parsed the same way, it gives `{ op: 'and', items: [{ field: 'outcome', value: ['not_set'] }, { field: 'scheduledFor', value: { to: '2026-10-23T07:00:00.000Z' } }] }`.

- [ ] **Step 2: Run the tests and see them fail.**
Run: `pnpm exec tsx --test src/shared/dal/lib/query/data-view-href.test.ts src/features/analytics/lib/hygiene-links.test.ts`
Expected: FAIL. `dataViewHref` does not exist, and the hygiene link still writes `pm_outcome`.

- [ ] **Step 3: Implement both.** `hygieneHref` imports `MEETINGS_RECORDS_TABLE_VIEW` and `ROOTS.dashboard.meetings.root()`, and its doc comment keeps its "why".

- [ ] **Step 4: Run the tests and see them pass.** Same command as Step 2.
Expected: PASS.

- [ ] **Step 5: Docs.**
  - **`query-toolkit.md`** (R11). Re-read it first: DV4 Task 5 edits it.
    - Rule `reserved-url-key-suffixes` (`:107-113`): the suffixes are `RESERVED_URL_SUFFIXES` in `src/shared/dal/lib/query/constants.ts`.
    - Rule `filter-types-via-registry` (`:77-93`): its URL column (`?key=a,b,c`) describes the `mode: 'flat'` views only; data views keep every viewer filter in one filter rule tree key, `${prefix}_f` (`af` for the schedule's activities).
    - The anti-pattern line (`:160`) names the constant instead of listing keys.
    - If `:43-48` still names `customers-table.tsx` as the `usePaginatedQuery` reference after DV4, point it at a table still on `usePaginatedQuery` (proposals).
  - **`CONTEXT.md`.**
    - Drop "Planned (filter rules epic FR4)" from Filter rule.
    - Filter rule tree: "in one URL key `${prefix}_f`" gains "(`${prefix}_af` for the schedule's activities)".
    - Quick filter names the five meetings presets.
    - **Filterable field** (added with the stress test, O21): check it still matches the built names.
  - **The spec.**
    - The status line says FR4 + FR5 are built.
    - §5.1 marks `value` optional (R1); §6.3 says `canRead` is deleted (R13); §5.1's operator labels add number-range (R12); §1 and §4.2 name the presets as O16 does ("Sits", not "Sat").
  - **The tracker.**
    - FR4 / FR5 rows: built, unmerged, with the commit range.
    - FR3 row: plan stress-tested.

- [ ] **Step 6: Gates and commit.** tsc and lint, then commit: `feat(analytics): the meetings hygiene link opens a filter rule tree; dataViewHref; docs for filter rules (FR4)`.

---

### Task 8: Verification per view (FR6)

**Files:** none changed unless a check fails (a failure goes through systematic debugging and a test that fails first). Screenshots go to `.superpowers/sdd/2026-10-23-filter-rules-core-and-builder/shots/`.

- [ ] **Step 1: Per-view pass criteria.** Use a playwright script from the scratchpad, signing in through `/api/dev/playwright-session` as **super-admin** (no `as`), **agent** (`as=oliver@triprosremodeling.com`) and **dispatcher** (`as=d_ahiga@triprosremodeling.com`) (O20). Never `role=`. First read each session's role (`/api/auth/get-session`) and stop if an account's role is not the one named. On each view below:
  - one is-rule and one is-not rule each change the rows;
  - the console has no prefetch-guard or hydration-parity line after a reload;
  - a hand-typed gated rule (for example `pm_f={"o":"and","i":[{"f":"setter","v":["<id>"]}]}` as agent) changes nothing and shows no chip.

  The views:
  - **Records:** `pm` (quick filters present; agent sees no Rep / Setter / Lead source in the field picker or as sortable headers), `pj`, `pc` (agent sees no Rep / Lead source).
  - **Lead sources:** `src`, `all` (super-admin only).
  - **Kanban:** `cp` (no Pipeline in the picker).
  - **Schedule:** meetings `s_f` and activities `s_af`. Switching Show keeps each entity's rules apart, and the week window is untouched by rules.
  - **Dashboard home:** the four meetings lists and two projects lists show no Filters control, and `?dmt_f=…` changes nothing.

- [ ] **Step 2: Screenshots.** Name each file `<view>-<role>-<width>-<scheme>.png`.
  - At 1440×900 and 390×844, light and dark, as super-admin and as agent, for `pm` and the schedule: the popover / sheet with `Sits` on plus one group, and the chip rail with an OR root.
  - At 390px, check that no group inset crosses the 16px gutter and that the quick-filter row scrolls instead of wrapping.
  - Read every shot.

- [ ] **Step 3: Final whole-branch review.** Run the executing skill's final review against `git merge-base main HEAD..HEAD`, with this plan's Review Focus verbatim and the ledger's `Ruling:` lines.
