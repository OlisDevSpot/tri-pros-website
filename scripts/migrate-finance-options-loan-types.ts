import type { LoanType } from '@/shared/constants/enums'
import type { Tx } from '@/shared/db'

import process from 'node:process'

import { sql } from 'drizzle-orm'
import { db } from '@/shared/db'

import { describeTargetDb } from './lib/describe-target-db'
/**
 * Reshapes `finance_options` for the two loan types: each term gets a loan type and a lowest and highest APR, the six
 * terms the company offers are written, and terms no longer offered are removed. A proposal that picked a removed term
 * is left with no term picked, which is why the script refuses to remove anything unless the link from proposals is
 * `ON DELETE SET NULL`.
 *
 * It does the schema change itself, in this order, so no step needs a table rewrite or a prompt: add the three columns
 * as nullable, write the rows, then set them NOT NULL and add the range check. While `interest_rate` still exists it is
 * kept filled (with the lowest APR), so code that still reads the old column keeps working until it is replaced.
 * `--drop-old-rate` removes that column; run it only once nothing reads it.
 *
 * Safe to run again: a second run finds nothing to do. Everything is one transaction.
 *
 * Target DB is chosen by DRIZZLE_TARGET; dry run unless `--apply` is passed. A dry run reads inside a READ ONLY
 * transaction, so the database itself refuses any write.
 *   dev :  pnpm tsx scripts/migrate-finance-options-loan-types.ts --dry-run            (preview)
 *          pnpm tsx scripts/migrate-finance-options-loan-types.ts --apply              (write dev)
 *   prod:  DRIZZLE_TARGET=prod pnpm tsx scripts/migrate-finance-options-loan-types.ts --dry-run    (preview)
 *          DRIZZLE_TARGET=prod pnpm tsx scripts/migrate-finance-options-loan-types.ts --apply      (write PROD)
 *   add `--drop-old-rate` to also drop `interest_rate`.
 */
import './lib/load-env'

const APPLY = process.argv.includes('--apply')
const DRY_RUN_FLAG = process.argv.includes('--dry-run')
const DROP_OLD_RATE = process.argv.includes('--drop-old-rate')

const NEW_COLUMNS = ['loan_type', 'apr_low', 'apr_high'] as const
const RANGE_CHECK = 'finance_options_apr_range_ck'

interface OfferedTerm {
  loanType: LoanType
  years: number
  /** Percent, as the owner gave them on 2026-12-17: 9.99 is 9.99% APR. */
  aprLow: number
  aprHigh: number
}

// In the order the page shows them, which is also their sort order.
const OFFERED_TERMS: OfferedTerm[] = [
  { loanType: 'unsecured', years: 5, aprLow: 9.99, aprHigh: 13.99 },
  { loanType: 'unsecured', years: 10, aprLow: 9.99, aprHigh: 13.99 },
  { loanType: 'unsecured', years: 15, aprLow: 10.99, aprHigh: 13.99 },
  { loanType: 'secured', years: 20, aprLow: 6.49, aprHigh: 9.49 },
  { loanType: 'secured', years: 25, aprLow: 6.49, aprHigh: 9.49 },
  { loanType: 'secured', years: 30, aprLow: 6.49, aprHigh: 9.49 },
]

interface ExistingRow extends Record<string, unknown> {
  id: number
  label: string
  accessor: string
  sort_order: number
  finance_provider: number
  term_in_months: number
  interest_rate?: number | null
  loan_type?: string | null
  apr_low?: number | null
  apr_high?: number | null
}

interface TargetRow {
  label: string
  accessor: string
  sortOrder: number
  termInMonths: number
  loanType: LoanType
  aprLow: number
  aprHigh: number
}

function toTarget(term: OfferedTerm, index: number): TargetRow {
  return {
    label: `${term.years} years`,
    accessor: `${term.loanType}-${term.years}-years`,
    sortOrder: index + 1,
    termInMonths: term.years * 12,
    loanType: term.loanType,
    // Stored as fractions: 0.0999 is 9.99%.
    aprLow: term.aprLow / 100,
    aprHigh: term.aprHigh / 100,
  }
}

// The columns are 4-byte floats, so equality is judged in basis points.
function sameRate(stored: number | null | undefined, wanted: number): boolean {
  return stored != null && Math.round(stored * 10_000) === Math.round(wanted * 10_000)
}

function percent(fraction: number | null | undefined): string {
  return fraction == null ? '—' : `${(Math.round(fraction * 10_000) / 100).toFixed(2)}%`
}

function describeRates(row: ExistingRow, hasOldRate: boolean): string {
  if (row.apr_low != null && row.apr_high != null) {
    return `${row.loan_type ?? 'no loan type'} ${percent(row.apr_low)}–${percent(row.apr_high)}`
  }
  return hasOldRate ? `one rate ${percent(row.interest_rate)}` : 'no rate'
}

async function readState(tx: Tx) {
  const columns = await tx.execute<{ column_name: string, is_nullable: string }>(sql`
    select column_name, is_nullable from information_schema.columns
    where table_schema = current_schema() and table_name = 'finance_options'`)
  const checks = await tx.execute<{ conname: string }>(sql`
    select conname from pg_constraint
    where conrelid = 'finance_options'::regclass and contype = 'c' and conname = ${RANGE_CHECK}`)
  const links = await tx.execute<{ confdeltype: string }>(sql`
    select confdeltype from pg_constraint
    where conrelid = 'proposals'::regclass and confrelid = 'finance_options'::regclass and contype = 'f'`)
  const rows = await tx.execute<ExistingRow>(sql`select * from finance_options order by sort_order, id`)
  const picks = await tx.execute<{ finance_option_id: number, proposals: number }>(sql`
    select finance_option_id, count(*)::int as proposals from proposals
    where finance_option_id is not null group by finance_option_id`)
  const providers = await tx.execute<{ id: number, options: number }>(sql`
    select p.id, count(o.id)::int as options from finance_providers p
    left join finance_options o on o.finance_provider = p.id
    group by p.id order by count(o.id) desc, p.id`)
  return {
    columns: new Map(columns.rows.map(column => [column.column_name, column.is_nullable === 'YES'])),
    hasRangeCheck: checks.rows.length > 0,
    // 'n' is SET NULL in pg_constraint.confdeltype.
    linkSetsNull: links.rows.length > 0 && links.rows.every(link => link.confdeltype === 'n'),
    rows: rows.rows,
    picks: new Map(picks.rows.map(pick => [pick.finance_option_id, pick.proposals])),
    providerId: providers.rows[0]?.id ?? null,
  }
}

type State = Awaited<ReturnType<typeof readState>>

interface Plan {
  addColumns: string[]
  setNotNull: string[]
  addRangeCheck: boolean
  dropOldRate: boolean
  inserts: TargetRow[]
  updates: { row: ExistingRow, target: TargetRow }[]
  removals: ExistingRow[]
  table: Record<string, string | number>[]
}

function buildPlan(state: State): Plan {
  const hasOldRate = state.columns.has('interest_rate')
  const targets = OFFERED_TERMS.map(toTarget)
  const unclaimed = new Set(state.rows)
  const table: Plan['table'] = []
  const inserts: TargetRow[] = []
  const updates: Plan['updates'] = []

  // A row this script wrote before is found by its accessor. Before that, an unsecured term takes over the existing
  // row of the same length, so a proposal that picked "15 years" keeps its pick. A secured term never takes over an
  // old row: nobody who picked a 20-year term chose a loan against their home.
  const reuse = new Map<TargetRow, ExistingRow>()
  for (const target of targets) {
    const written = [...unclaimed].find(row => row.accessor === target.accessor)
    if (written) {
      reuse.set(target, written)
      unclaimed.delete(written)
    }
  }
  for (const target of targets.filter(target => target.loanType === 'unsecured' && !reuse.has(target))) {
    const sameLength = [...unclaimed].find(row => row.term_in_months === target.termInMonths)
    if (sameLength) {
      reuse.set(target, sameLength)
      unclaimed.delete(sameLength)
    }
  }

  for (const target of targets) {
    const reused = reuse.get(target)
    const to = `${target.loanType} ${percent(target.aprLow)}–${percent(target.aprHigh)}`
    if (!reused) {
      inserts.push(target)
      table.push({ action: 'ADD', id: '(new)', accessor: target.accessor, years: target.termInMonths / 12, from: '—', to, sortOrder: target.sortOrder, proposals: 0 })
      continue
    }
    const unchanged = reused.accessor === target.accessor
      && reused.label === target.label
      && reused.sort_order === target.sortOrder
      && reused.term_in_months === target.termInMonths
      && reused.loan_type === target.loanType
      && sameRate(reused.apr_low, target.aprLow)
      && sameRate(reused.apr_high, target.aprHigh)
      && (!hasOldRate || sameRate(reused.interest_rate, target.aprLow))
    if (!unchanged) {
      updates.push({ row: reused, target })
    }
    table.push({
      action: unchanged ? 'keep' : 'CHANGE',
      id: reused.id,
      accessor: reused.accessor === target.accessor ? target.accessor : `${reused.accessor} → ${target.accessor}`,
      years: target.termInMonths / 12,
      from: describeRates(reused, hasOldRate),
      to,
      sortOrder: reused.sort_order === target.sortOrder ? target.sortOrder : `${reused.sort_order} → ${target.sortOrder}`,
      proposals: state.picks.get(reused.id) ?? 0,
    })
  }

  const removals = [...unclaimed]
  for (const row of removals) {
    table.push({ action: 'REMOVE', id: row.id, accessor: row.accessor, years: row.term_in_months / 12, from: describeRates(row, hasOldRate), to: '(gone)', sortOrder: row.sort_order, proposals: state.picks.get(row.id) ?? 0 })
  }

  return {
    addColumns: NEW_COLUMNS.filter(column => !state.columns.has(column)),
    setNotNull: NEW_COLUMNS.filter(column => state.columns.get(column) !== false),
    addRangeCheck: !state.hasRangeCheck,
    dropOldRate: DROP_OLD_RATE && hasOldRate,
    inserts,
    updates,
    removals,
    table,
  }
}

function printPlan(plan: Plan, state: State) {
  const will = APPLY ? 'will' : 'would'
  const schemaSteps = [
    ...plan.addColumns.map(column => `add column ${column} (nullable until the rows are written)`),
    ...plan.setNotNull.map(column => `set ${column} NOT NULL`),
    ...(plan.addRangeCheck ? [`add check ${RANGE_CHECK} (apr_low <= apr_high)`] : []),
    ...(plan.dropOldRate ? ['drop column interest_rate'] : []),
  ]
  console.log(`\nSchema: ${schemaSteps.length === 0 ? 'nothing to change.' : `${will}:`}`)
  for (const step of schemaSteps) {
    console.log(`  - ${step}`)
  }
  if (state.columns.has('interest_rate') && !plan.dropOldRate) {
    console.log('  (interest_rate stays, filled with the lowest APR; pass --drop-old-rate once nothing reads it)')
  }
  console.log(`\nRows: ${plan.inserts.length} to add, ${plan.updates.length} to change, ${plan.removals.length} to remove, ${plan.table.length - plan.inserts.length - plan.updates.length - plan.removals.length} kept as they are.`)
  console.table(plan.table)
  const orphaned = plan.removals.reduce((sum, row) => sum + (state.picks.get(row.id) ?? 0), 0)
  if (plan.removals.length > 0) {
    console.log(`${orphaned} proposal(s) picked a term being removed; each ${will} be left with no term picked.`)
  }
}

async function applyPlan(tx: Tx, plan: Plan, state: State) {
  const hasOldRate = state.columns.has('interest_rate')
  for (const column of plan.addColumns) {
    await tx.execute(sql.raw(`alter table finance_options add column ${column} ${column === 'loan_type' ? 'text' : 'real'}`))
  }
  // Removed first, so a retired row can never hold an accessor a new row needs.
  for (const row of plan.removals) {
    await tx.execute(sql`delete from finance_options where id = ${row.id}`)
  }
  // While the old column exists it is NOT NULL and old code reads it, so every written row carries the lowest APR there.
  const oldRateSet = (target: TargetRow) => (hasOldRate ? sql`, interest_rate = ${target.aprLow}` : sql``)
  // Parked on throwaway accessors first: the column is unique, and two rows may be trading names.
  for (const { row } of plan.updates) {
    await tx.execute(sql`update finance_options set accessor = ${`migrating-${row.id}`} where id = ${row.id}`)
  }
  for (const { row, target } of plan.updates) {
    await tx.execute(sql`
      update finance_options set label = ${target.label}, accessor = ${target.accessor}, sort_order = ${target.sortOrder},
        term_in_months = ${target.termInMonths}, loan_type = ${target.loanType}, apr_low = ${target.aprLow}, apr_high = ${target.aprHigh}${oldRateSet(target)}
      where id = ${row.id}`)
  }
  for (const target of plan.inserts) {
    await tx.execute(sql`
      insert into finance_options (label, accessor, sort_order, finance_provider, term_in_months, loan_type, apr_low, apr_high${hasOldRate ? sql`, interest_rate` : sql``})
      values (${target.label}, ${target.accessor}, ${target.sortOrder}, ${state.providerId}, ${target.termInMonths}, ${target.loanType}, ${target.aprLow}, ${target.aprHigh}${hasOldRate ? sql`, ${target.aprLow}` : sql``})`)
  }
  for (const column of plan.setNotNull) {
    await tx.execute(sql.raw(`alter table finance_options alter column ${column} set not null`))
  }
  if (plan.addRangeCheck) {
    await tx.execute(sql.raw(`alter table finance_options add constraint ${RANGE_CHECK} check (apr_low <= apr_high)`))
  }
  if (plan.dropOldRate) {
    await tx.execute(sql.raw('alter table finance_options drop column interest_rate'))
  }
}

function refusal(plan: Plan, state: State): string | null {
  if (plan.removals.length > 0 && !state.linkSetsNull) {
    return 'proposals.finance_option_id is not ON DELETE SET NULL here, so removing a term would delete the proposals that picked it. Ship the set-null fix to this database first.'
  }
  if (plan.inserts.length > 0 && state.providerId === null) {
    return 'finance_providers is empty, and a term needs a provider row. Add one first.'
  }
  return null
}

async function main() {
  if (APPLY && DRY_RUN_FLAG) {
    throw new Error('Pass --apply or --dry-run, not both.')
  }
  const target = describeTargetDb()
  console.log(`[migrate:finance-options-loan-types] target=${target.env === 'prod' ? 'PRODUCTION' : 'dev'} host=${target.host}${APPLY ? '' : ' (DRY RUN — read-only transaction, no writes; pass --apply to write)'}${DROP_OLD_RATE ? ' --drop-old-rate' : ''}`)

  if (!APPLY) {
    await db.transaction(async (tx) => {
      const state = await readState(tx)
      const plan = buildPlan(state)
      printPlan(plan, state)
      const blocked = refusal(plan, state)
      if (blocked) {
        console.log(`\nAn --apply run would REFUSE: ${blocked}`)
      }
    }, { accessMode: 'read only' })
    process.exit(0)
  }

  await db.transaction(async (tx) => {
    // Held until commit, so the rows planned against are the rows written; page reads wait a moment, nothing else.
    await tx.execute(sql`lock table finance_options in access exclusive mode`)
    const state = await readState(tx)
    const plan = buildPlan(state)
    printPlan(plan, state)
    const blocked = refusal(plan, state)
    if (blocked) {
      throw new Error(`Refused, nothing written: ${blocked}`)
    }
    await applyPlan(tx, plan, state)
    const after = buildPlan(await readState(tx))
    const left = after.addColumns.length + after.setNotNull.length + after.inserts.length + after.updates.length + after.removals.length + (after.addRangeCheck ? 1 : 0) + (after.dropOldRate ? 1 : 0)
    if (left > 0) {
      throw new Error('The table does not match the plan after writing; rolled back, nothing written.')
    }
  })
  console.log('\nApplied.')
  process.exit(0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
