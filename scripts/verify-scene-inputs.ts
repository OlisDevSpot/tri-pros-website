import assert from 'node:assert/strict'

import { SCENE_BURST } from '@/shared/components/scene/constants/scene-burst'
import { burstProgress } from '@/shared/components/scene/lib/burst-progress'
import { createSceneInputs } from '@/shared/components/scene/lib/create-scene-inputs'
import { normalizeOnScale } from '@/shared/components/scene/lib/normalize-on-scale'

const first = createSceneInputs({ a: 1 })
const second = createSceneInputs({ a: 1 })
first.setState({ a: 2 })
assert.equal(first.getState().a, 2, 'setState is readable through getState')
assert.equal(second.getState().a, 1, 'two open scenes do not share inputs')

assert.equal(SCENE_BURST.seconds, 10)

assert.equal(burstProgress(3, 3), 0, 'burst starts at 0')
assert.equal(burstProgress(3, 8), 0.5, 'half-way at 5 s')
assert.equal(burstProgress(3, 13), 1, 'done at 10 s')
assert.equal(burstProgress(3, 500), 1, 'clamped at 1')
assert.equal(burstProgress(3, 1), 0, 'clamped at 0')

assert.equal(normalizeOnScale(20, { min: 20, max: 180 }), 0, 'scale min is 0')
assert.equal(normalizeOnScale(180, { min: 20, max: 180 }), 1, 'scale max is 1')
assert.equal(normalizeOnScale(200, { min: 20, max: 180 }), 1, 'above the scale clamps to 1')

console.log('verify-scene-inputs: ok')
