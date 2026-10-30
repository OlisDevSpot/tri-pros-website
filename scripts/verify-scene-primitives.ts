import type { PointerSample, WheelSample } from '@/shared/components/scene/types'
import assert from 'node:assert/strict'

import { Box3, Vector3 } from 'three'
import { SCENE_GESTURES } from '@/shared/components/scene/constants/scene-gestures'
import { SCENE_MOTION } from '@/shared/components/scene/constants/scene-motion'
import { applyRingWidths } from '@/shared/components/scene/lib/apply-ring-widths'
import { buildUnitTube, RIBBON_RADIAL_SEGMENTS } from '@/shared/components/scene/lib/build-unit-tube'
import { clampOrbitToBox } from '@/shared/components/scene/lib/clamp-orbit-to-box'
import { classifyWheelStream } from '@/shared/components/scene/lib/classify-wheel-stream'
import { createTapTracker } from '@/shared/components/scene/lib/create-tap-tracker'
import { dampValue, easeStepSeconds, isSettled } from '@/shared/components/scene/lib/damp-value'
import { doubleTapFraming } from '@/shared/components/scene/lib/double-tap-framing'
import { mixValue } from '@/shared/components/scene/lib/mix-value'
import { panOffset } from '@/shared/components/scene/lib/pan-offset'
import { panSpeedFor, worldPerPixel } from '@/shared/components/scene/lib/pan-scale'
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

assert.equal(panSpeedFor(0), 1)
assert.ok(Math.abs(panSpeedFor(0.46) - 1 / 0.54) < 1e-9, 'a bottom card speeds the pan by the hidden share')
assert.ok(Number.isFinite(panSpeedFor(1)), 'a fully covered canvas never divides by zero')
assert.ok(Math.abs(worldPerPixel(10, 90, 500) - 0.04) < 1e-9)

const box = new Box3(new Vector3(-1, 0, -1), new Vector3(1, 2, 1))
const t = new Vector3(3, 1, 0)
const p = new Vector3(3, 1, 5)
assert.equal(clampOrbitToBox(t, p, box), true)
assert.deepEqual(t.toArray(), [1, 1, 0])
assert.deepEqual(p.toArray(), [1, 1, 5], 'the camera moves by the same delta, so the orbit keeps its angle')
assert.equal(clampOrbitToBox(t, p, box), false, 'inside the box nothing moves')

const goal = doubleTapFraming({ point: new Vector3(0.5, 0.5, 0.5), position: new Vector3(0, 0, 20), target: new Vector3(0, 0, 0), box, maxDistance: 9 })
assert.deepEqual(goal.target, [0.5, 0.5, 0.5])
assert.ok(Math.abs(new Vector3(...goal.position).distanceTo(new Vector3(...goal.target)) - 9) < 1e-9, 'a far camera comes in to the double-tap distance')
const near = doubleTapFraming({ point: new Vector3(0, 0, 0), position: new Vector3(0, 0, 4), target: new Vector3(0, 0, 1), box, maxDistance: 9 })
assert.ok(Math.abs(near.position[2] - 3) < 1e-9, 'a camera nearer than the double-tap distance keeps its distance')
const outside = doubleTapFraming({ point: new Vector3(5, 5, 5), position: new Vector3(0, 0, 20), target: new Vector3(0, 0, 0), box, maxDistance: 9 })
assert.deepEqual(outside.target, [1, 2, 1], 'a point outside the box is clamped first')

// Dragging right moves the content right, so the camera and target move left (-right axis); dragging down moves them up.
const off = panOffset({ dxPx: 10, dyPx: 0, right: new Vector3(1, 0, 0), up: new Vector3(0, 1, 0), worldPerPx: 0.1 })
assert.deepEqual(off.toArray(), [-1, 0, 0])
assert.deepEqual(panOffset({ dxPx: 0, dyPx: 10, right: new Vector3(1, 0, 0), up: new Vector3(0, 1, 0), worldPerPx: 0.1 }).toArray(), [0, 1, 0])

const s = (pointerId: number, pointerType: string, x: number, y: number, time: number): PointerSample => ({ pointerId, pointerType, x, y, time })
function tap(tr: ReturnType<typeof createTapTracker>, type: string, x: number, y: number, t0: number, t1: number, id = 1) {
  tr.down(s(id, type, x, y, t0))
  return tr.up(s(id, type, x, y, t1))
}

assert.equal(SCENE_GESTURES.pressTravelPx.touch, SCENE_MOTION.tapSlopPx, 'touch press travel is the roof-tap slop')

{
  const tr = createTapTracker()
  assert.equal(tap(tr, 'touch', 100, 100, 0, 80), null, 'single tap is not double')
}
{
  const tr = createTapTracker()
  tap(tr, 'touch', 100, 100, 0, 80)
  assert.equal(tap(tr, 'touch', 120, 100, 250, 320), 'double', 'double tap')
}
{
  const tr = createTapTracker()
  tap(tr, 'touch', 100, 100, 0, 80)
  assert.equal(tap(tr, 'touch', 100, 100, 80 + 301, 80 + 301 + 50), null, 'slow second tap')
}
{
  const tr = createTapTracker()
  tap(tr, 'touch', 100, 100, 0, 80)
  assert.equal(tap(tr, 'touch', 140, 100, 250, 320), null, 'far second tap')
}
{
  const tr = createTapTracker()
  assert.equal(tap(tr, 'touch', 100, 100, 0, 350), null, 'long press is no tap')
  assert.equal(tap(tr, 'touch', 100, 100, 400, 450), null, 'a tap after a long press is not double')
}
{
  const tr = createTapTracker()
  for (const base of [0, 200]) {
    tr.down(s(1, 'touch', 100, 100, base))
    tr.down(s(2, 'touch', 140, 100, base + 10))
    assert.equal(tr.up(s(1, 'touch', 100, 100, base + 60)), null)
    assert.equal(tr.up(s(2, 'touch', 140, 100, base + 70)), null, 'two pointers never tap')
  }
}
{
  const tr = createTapTracker()
  tr.down(s(1, 'touch', 100, 100, 0))
  assert.equal(tr.move(s(1, 'touch', 107, 100, 20)), 'moved', 'touch moved')
  assert.equal(tr.move(s(1, 'touch', 120, 100, 30)), null, 'moved reports once')
  assert.equal(tr.up(s(1, 'touch', 120, 100, 60)), null)
  assert.equal(tap(tr, 'touch', 120, 100, 100, 150), null, 'a moved press leaves no first tap')
}
{
  const tr = createTapTracker()
  tr.down(s(1, 'mouse', 100, 100, 0))
  assert.equal(tr.move(s(1, 'mouse', 105, 100, 10)), 'moved', 'mouse 5 px moves')
}
{
  const tr = createTapTracker()
  tr.down(s(1, 'mouse', 100, 100, 0))
  assert.equal(tr.move(s(1, 'mouse', 103, 100, 10)), null, 'mouse 3 px is not a move')
  tr.up(s(1, 'mouse', 103, 100, 50))
  assert.equal(tap(tr, 'mouse', 103, 100, 100, 150), 'double', 'and is still a tap')
}
{
  const tr = createTapTracker()
  for (const base of [0, 150]) {
    tr.down(s(1, 'touch', 100, 100, base))
    tr.move(s(1, 'touch', 108, 100, base + 20))
    assert.equal(tr.up(s(1, 'touch', 108, 100, base + 60)), null, 'drifting touch tap is no tap')
  }
}
{
  const tr = createTapTracker()
  tap(tr, 'mouse', 100, 100, 0, 50)
  assert.equal(tap(tr, 'touch', 100, 100, 100, 150), null, 'mixed types')
}

const w = (o: Partial<WheelSample>): WheelSample => ({ deltaX: 0, deltaY: 0, deltaMode: 0, shiftKey: false, timeStamp: 0, ...o })
assert.equal(classifyWheelStream([w({ deltaY: 8.000488281 })], null), 'mouse', 'a notch multiple is a mouse')
assert.equal(classifyWheelStream([w({ deltaX: 1.5, deltaY: 6 })], null), 'trackpad', 'horizontal delta is a trackpad')
assert.equal(classifyWheelStream([w({ deltaY: 2 })], null), 'trackpad', 'a small delta is a trackpad')
assert.equal(classifyWheelStream([w({ deltaY: 100, timeStamp: 0 })], null), null, 'one large sample is undecided')
assert.equal(classifyWheelStream([w({ deltaY: 100, timeStamp: 0 }), w({ deltaY: 100, timeStamp: 60 })], null), 'mouse', 'sparse cadence is a mouse')
assert.equal(classifyWheelStream([w({ deltaY: 9, timeStamp: 0 }), w({ deltaY: 9, timeStamp: 16 })], null), 'trackpad', 'dense cadence is a trackpad')
assert.equal(classifyWheelStream([w({ deltaX: 3, shiftKey: true })], null), null, 'shift turns deltaY into deltaX, which proves nothing')
assert.equal(classifyWheelStream([w({ deltaMode: 1, deltaY: 3 })], null), 'mouse', 'line mode is a mouse')

console.log('✓ scene primitives')
