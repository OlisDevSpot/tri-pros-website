import type { SQL } from 'drizzle-orm'
import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- tests run on node:test via tsx; vitest is not installed
import { describe, it } from 'node:test'
import { PgDialect } from 'drizzle-orm/pg-core'
import { MEETING_FIELDS } from '@/shared/entities/meetings/dal/meeting-fields'
import { MEETING_FIELD_SQL } from './meeting-field-sql'

function render(filters: Parameters<typeof MEETING_FIELD_SQL.where>[0]) {
  return new PgDialect().sqlToQuery(MEETING_FIELD_SQL.where(filters) as SQL)
}

describe('meeting filter grouping fields', () => {
  it('Sit: Not Set matches only not_set', () => {
    const { sql, params } = render({ sit: ['unknown'] })
    assert.equal(sql, '"meetings"."meeting_outcome" in ($1)')
    assert.deepEqual(params, ['not_set'])
  })

  it('Sit: Sat covers sat outcomes and leaves out the rest', () => {
    const { params } = render({ sit: ['sat'] })
    for (const outcome of ['not_good', 'follow_up_needed', 'converted_to_project']) {
      assert.ok(params.includes(outcome), outcome)
    }
    for (const outcome of ['not_set', 'no_show', 'cancelled', 'rescheduled']) {
      assert.ok(!params.includes(outcome), outcome)
    }
  })

  it('Outcome type: Positive is the two revenue outcomes', () => {
    const { params } = render({ outcomeSentiment: ['positive'] })
    assert.deepEqual([...params].sort(), ['additional_work', 'converted_to_project'])
  })

  it('Outcome type: Not Set matches only not_set', () => {
    const { params } = render({ outcomeSentiment: ['unset'] })
    assert.deepEqual(params, ['not_set'])
  })

  it('ANDs a grouping field with Outcome', () => {
    const { sql, params } = render({ sit: ['sat'], outcome: ['no_show'] })
    assert.ok(sql.includes(' and '))
    assert.ok(params.includes('no_show'))
  })

  it('drops a value outside the groups', () => {
    assert.equal(MEETING_FIELDS.sit.filter.schema.safeParse(['sat', 'bogus']).success, false)
    assert.equal(MEETING_FIELDS.outcomeSentiment.filter.schema.safeParse(['great']).success, false)
  })
})
