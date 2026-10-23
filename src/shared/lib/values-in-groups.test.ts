import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- tests run on node:test via tsx; vitest is not installed
import { describe, it } from 'node:test'
import {
  MEETING_OUTCOME_SIT,
  meetingOutcomes,
  meetingSits,
  PROJECT_STAGE_BUCKET,
  projectPipelineStages,
  projectStatusBuckets,
} from '@/shared/constants/enums'
import { valuesInGroups } from './values-in-groups'

describe('valuesInGroups', () => {
  it('returns the keys whose group is picked, in map order', () => {
    assert.deepEqual(valuesInGroups({ a: 'x', b: 'y', c: 'x' }, ['x']), ['a', 'c'])
  })

  it('returns nothing for no groups', () => {
    assert.deepEqual(valuesInGroups(MEETING_OUTCOME_SIT, []), [])
  })

  it('splits the project stages across the status buckets, each once', () => {
    const stages = projectStatusBuckets.flatMap(bucket => valuesInGroups(PROJECT_STAGE_BUCKET, [bucket]))
    assert.deepEqual(stages.sort(), [...projectPipelineStages].sort())
  })

  it('splits the meeting outcomes across the sit groups, each once', () => {
    const outcomes = meetingSits.flatMap(sit => valuesInGroups(MEETING_OUTCOME_SIT, [sit]))
    assert.deepEqual(outcomes.sort(), [...meetingOutcomes].sort())
  })
})
