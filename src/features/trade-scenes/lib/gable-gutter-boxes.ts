import type { BoxSpec, Vec3 } from '@/features/trade-scenes/types'
import type { Wear } from '@/shared/modules/construction/core/constants/enums'

import { ROOF_TRIM } from '@/features/trade-scenes/constants/home-details'
import { GUTTER_OUT, GUTTER_Y, HOUSE, ROOF_HALF_LENGTH } from '@/features/trade-scenes/constants/home-geometry'
import { WEAR_LOOKS } from '@/features/trade-scenes/constants/wear-looks'
import { downspoutBoxes } from '@/features/trade-scenes/lib/downspout-boxes'

const SIZE = ROOF_TRIM.gutter.size
const R = ROOF_HALF_LENGTH
const DOWNSPOUT_BOXES = downspoutBoxes('pitched')

// One length of gutter from one point on its centre line to another. Its size along x is the span it covers, not its slant
// length, so a run's segments tile the run exactly; the few millimetres a slant loses hide in the rounded ends.
function segment(from: Vec3, to: Vec3, roll = 0): BoxSpec {
  const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
  const box: BoxSpec = { size: [dx, SIZE, SIZE], position: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2] }
  if (dy === 0 && dz === 0 && roll === 0) {
    return box
  }
  return { ...box, rotation: [roll, dz === 0 ? 0 : -Math.atan2(dz, dx), dy === 0 ? 0 : Math.atan2(dy, Math.hypot(dx, dz))] }
}

const line = (x: number, drop = 0, out = 0): Vec3 => [x, GUTTER_Y - drop, GUTTER_OUT + out]

// Where along x the kept front run's wear sits: the lowered middle segment from Worn on, and the pulled rake end at Failing.
// The rain's drip and overflow follow these, so they stay where the gutter's boxes are.
export function gutterRunSpans(wear: Wear): { sag: readonly [number, number] | null, pulled: readonly [number, number] | null } {
  if (wear !== 'worn' && wear !== 'failing') {
    return { sag: null, pulled: null }
  }
  return wornRunSpans(wear)
}

function wornRunSpans(wear: 'worn' | 'failing'): { sag: readonly [number, number], pulled: readonly [number, number] | null } {
  const end = wear === 'failing' ? R - WEAR_LOOKS.gutter.pulled.length : R
  const third = (end - HOUSE.cutX) / 3
  return { sag: [HOUSE.cutX + third, HOUSE.cutX + third * 2], pulled: wear === 'failing' ? [end, R] : null }
}

// The front run, cut where the near slope is: the Complete house's part stays straight, and the kept part carries the wear,
// so Partly open still shows it. It sags in three, the middle lowered and the outer two slanting to meet it; at Failing the
// rake end has come away, and the third segment slants on down to it.
export function gutterFrontRun(wear: Wear): { kept: BoxSpec[], complete: BoxSpec[] } {
  const { sag: sags, pulled } = WEAR_LOOKS.gutter
  const complete = [segment(line(-R), line(HOUSE.cutX))]
  if (wear !== 'worn' && wear !== 'failing') {
    return { kept: [segment(line(HOUSE.cutX), line(R))], complete }
  }
  const sag = sags[wear]
  const { sag: [a, b], pulled: pulledSpan } = wornRunSpans(wear)
  const end = pulledSpan ? pulledSpan[0] : R
  const kept = [segment(line(HOUSE.cutX), line(a, sag)), segment(line(a, sag), line(b, sag))]
  if (wear === 'worn') {
    return { kept: [...kept, segment(line(b, sag), line(end))], complete }
  }
  return {
    kept: [...kept, segment(line(b, sag), line(end, pulled.drop, pulled.out)), segment(line(end, pulled.drop, pulled.out), line(R, pulled.drop, pulled.out), pulled.tilt)],
    complete,
  }
}

// The back gutter runs the whole eave; the front one splits where the near slope does.
export function gableGutterBoxes(wear: Wear): { kept: BoxSpec[], complete: BoxSpec[] } {
  const front = gutterFrontRun(wear)
  return {
    kept: [{ size: [R * 2, SIZE, SIZE], position: [0, GUTTER_Y, -GUTTER_OUT] }, ...front.kept, ...DOWNSPOUT_BOXES],
    complete: front.complete,
  }
}
