import assert from 'node:assert/strict'

import { SCENE_MOTION } from '@/shared/components/scene/constants/scene-motion'
import { applyRingWidths } from '@/shared/components/scene/lib/apply-ring-widths'
import { buildUnitTube, RIBBON_RADIAL_SEGMENTS } from '@/shared/components/scene/lib/build-unit-tube'
import { dampValue, easeStepSeconds, isSettled } from '@/shared/components/scene/lib/damp-value'
import { mixValue } from '@/shared/components/scene/lib/mix-value'
import { samplePalette } from '@/shared/components/scene/lib/sample-palette'
import { sampleProfile } from '@/shared/components/scene/lib/sample-profile'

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

// A tween mixes from where the value was toward the target by the curve's progress, per component.
assert.equal(mixValue(2, 4, 0.25), 2.5)
assert.deepEqual(mixValue([0, 10, -4] as const, [1, 10, 0] as const, 0.5), [0.5, 10, -2])
assert.deepEqual(mixValue([0.3, 0.1, 0] as const, [0, 0.1, 0] as const, 1), [0, 0.1, 0], 'progress 1 lands on the target')

const stops = [[0, 0, 0], [0.25, 0, 0], [0.5, 0, 0], [0.75, 0, 0], [1, 0, 0]] as const
assert.deepEqual(samplePalette(stops, 0), [0, 0, 0], 'cold end')
assert.deepEqual(samplePalette(stops, 1), [1, 0, 0], 'hot end')
assert.deepEqual(samplePalette(stops, 0.5), [0.5, 0, 0], 'middle stop')
assert.ok(Math.abs(samplePalette(stops, 0.125)[0] - 0.125) < 1e-9, 'blends between stops')
assert.deepEqual(samplePalette(stops, 2), [1, 0, 0], 'clamped above 1')
assert.deepEqual(samplePalette(stops, -1), [0, 0, 0], 'clamped below 0')

assert.equal(sampleProfile([1, 0.5, 0], 0), 1)
assert.equal(sampleProfile([1, 0.5, 0], 0.5), 0.5)
assert.equal(sampleProfile([1, 0.5, 0], 0.75), 0.25)
assert.equal(sampleProfile([1, 0.5, 0], 1.5), 0, 'clamped')
assert.equal(sampleProfile([0.3], 0.7), 0.3, 'a single width is constant')

assert.equal(sampleProfile([], 0.5), 0, 'an empty profile is zero, not NaN')

// The tube's ring radius follows the width profile: wide at the start, a trickle at the end.
const segments = 8
const { geometry: tube, centres } = buildUnitTube([[0, 0, 0], [0, -1, 0], [0, -2, 0]], segments)
const positions = tube.getAttribute('position')
const normals = tube.getAttribute('normal')
const ringWidths = Array.from({ length: segments + 1 }, (_, ring) => sampleProfile([0.4, 0.04], ring / segments))
applyRingWidths(positions.array as Float32Array, centres, normals.array as Float32Array, ringWidths, RIBBON_RADIAL_SEGMENTS)
const radialVertices = RIBBON_RADIAL_SEGMENTS + 1
const radiusAt = (ring: number) => Math.hypot(positions.getX(ring * radialVertices), positions.getZ(ring * radialVertices))
assert.ok(Math.abs(radiusAt(0) - 0.2) < 1e-6, `start radius = width/2, got ${radiusAt(0)}`)
assert.ok(Math.abs(radiusAt(8) - 0.02) < 1e-6, `end radius = width/2, got ${radiusAt(8)}`)
assert.ok(Math.abs(radiusAt(4) - 0.11) < 1e-6, `mid radius = mean width/2, got ${radiusAt(4)}`)
applyRingWidths(positions.array as Float32Array, centres, normals.array as Float32Array, ringWidths.map(() => 2), RIBBON_RADIAL_SEGMENTS)
assert.ok(Math.abs(radiusAt(4) - 1) < 1e-6, 'widths re-apply from the unit tube, not cumulatively')
tube.dispose()

console.log('✓ scene primitives')
