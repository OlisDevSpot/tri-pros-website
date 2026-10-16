import assert from 'node:assert/strict'

import { SCENE_MOTION } from '@/shared/components/scene/constants/scene-motion'
import { dampValue, easeStepSeconds, isSettled } from '@/shared/components/scene/lib/damp-value'
import { samplePalette } from '@/shared/components/scene/lib/sample-palette'

// One 60 fps frame covers about 9.5% of the way at damping 6.
const step = dampValue(0, 1, 1 / 60)
assert.ok(step > 0.09 && step < 0.1, `one frame moves ~9.5%, got ${step}`)

// The DOM transition and the 3D ease land together: after the DOM duration the value is ~95% there.
let value = 0
for (let frame = 0; frame < 30; frame++) value = dampValue(value, 1, 1 / 60)
assert.ok(value > 0.94 && value < 0.96, `after ${SCENE_MOTION.transition.duration}s ~95%, got ${value}`)

// A backgrounded tab returns with a huge delta; the step is clamped so nothing snaps.
assert.equal(dampValue(0, 1, 5), dampValue(0, 1, SCENE_MOTION.maxFrameSeconds), 'delta is clamped')

// Vectors and colours ease per component.
const vector = dampValue([0, 10, -4] as const, [1, 10, 0] as const, 1 / 60)
assert.equal(vector.length, 3)
assert.equal(vector[1], 10, 'a settled component stays put')
assert.ok(vector[2] > -4 && vector[2] < 0, 'each component moves toward its own target')

assert.equal(isSettled(1, 1 + SCENE_MOTION.settled / 2), true)
assert.equal(isSettled([0, 0], [0, 0.01]), false)

// The first frame after idle carries a long raw delta; it must read as one 60 fps frame, not the 0.1 s clamp.
assert.equal(easeStepSeconds(true, 3), SCENE_MOTION.restFrameSeconds)
assert.equal(easeStepSeconds(false, 0.05), 0.05)
assert.ok(dampValue(0, 1, easeStepSeconds(true, 3)) < 0.1, 'first frame from rest stays under 10%')

const stops = [[0, 0, 0], [0.25, 0, 0], [0.5, 0, 0], [0.75, 0, 0], [1, 0, 0]] as const
assert.deepEqual(samplePalette(stops, 0), [0, 0, 0], 'cold end')
assert.deepEqual(samplePalette(stops, 1), [1, 0, 0], 'hot end')
assert.deepEqual(samplePalette(stops, 0.5), [0.5, 0, 0], 'middle stop')
assert.ok(Math.abs(samplePalette(stops, 0.125)[0] - 0.125) < 1e-9, 'blends between stops')
assert.deepEqual(samplePalette(stops, 2), [1, 0, 0], 'clamped above 1')
assert.deepEqual(samplePalette(stops, -1), [0, 0, 0], 'clamped below 0')

console.log('✓ scene primitives')
