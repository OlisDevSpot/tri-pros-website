import type { BoxSpec, Vec3 } from '@/features/trade-scenes/types'
import type { Wear } from '@/shared/modules/construction/core/constants/enums'
import type { RoofForm } from '@/shared/modules/construction/core/constants/roof-forms'

import { ROOF_TRIM } from '@/features/trade-scenes/constants/home-details'
import { DOWNSPOUT_LOOK, DOWNSPOUTS, GUTTER_OUT, GUTTER_Y, HOUSE, LOW_SLOPE_DECK_Y, LOWEST_LAWN_Y } from '@/features/trade-scenes/constants/home-geometry'
import { groundTopAlong } from '@/features/trade-scenes/lib/ground-top-along'
import { gutterDropAt, gutterRunSpans } from '@/features/trade-scenes/lib/gutter-run'

type At = readonly [number, number]
interface Split { kept: BoxSpec[], complete: BoxSpec[] }

const MEMBRANE_Y = LOW_SLOPE_DECK_Y + HOUSE.deckThickness
const { halfDepth: D, wallThickness: T } = HOUSE
const { gooseneckDrop: GOOSENECK_DROP, footRise: FOOT_RISE, extension: EXTENSION, tornGap: TORN_GAP, sleeve: SLEEVE } = DOWNSPOUT_LOOK
const { outline: OUTLINE } = ROOF_TRIM.gutter.profile
const GUTTER_BOTTOM_UP = Math.min(...OUTLINE.map(([, up]) => up))
// The outlet is cut through the middle of the gutter's flat bottom.
const BOTTOM_OUTS = OUTLINE.filter(([, up]) => up === GUTTER_BOTTOM_UP).map(([out]) => out)
const OUTLET_OUT = (Math.min(...BOTTOM_OUTS) + Math.max(...BOTTOM_OUTS)) / 2
// Both forms hang the same pipe, so an outlet needs no form to find its end.
const PIPE = DOWNSPOUTS.pitched.section

const formKey = (form: RoofForm) => form === 'pitched' ? 'pitched' : 'lowSlope'
// Partly open takes the left front set off with the Complete house; the back sets stand at the same x and stay.
const inComplete = ([x, z]: At) => z > 0 && x < HOUSE.cutX

function vertical([x, z]: At, top: number): BoxSpec {
  return { size: [PIPE.across, top - LOWEST_LAWN_Y, PIPE.out], position: [x, (top + LOWEST_LAWN_Y) / 2, z] }
}

// An elbow pair under the outlet: a short drop, then back to the wall, where the downspout takes over.
function gableSet(at: At, gutterBottom: number): BoxSpec[] {
  const [x, z] = at
  const outlet = Math.sign(z) * (GUTTER_OUT + OUTLET_OUT)
  const elbow = gutterBottom - GOOSENECK_DROP
  return [
    { size: [PIPE.across, GOOSENECK_DROP - PIPE.out, PIPE.out], position: [x, gutterBottom - (GOOSENECK_DROP - PIPE.out) / 2, outlet] },
    { size: [PIPE.across, PIPE.out, Math.abs(outlet - z) + PIPE.out], position: [x, elbow + PIPE.out / 2, (outlet + z) / 2] },
    vertical(at, elbow),
  ]
}

function split(at: readonly At[], boxesOf: (at: At) => BoxSpec[]): Split {
  return {
    kept: at.filter(each => !inComplete(each)).flatMap(boxesOf),
    complete: at.filter(inComplete).flatMap(boxesOf),
  }
}

// House frame, every set whole. A gable's downspouts drop from its gutters; a flat roof's from a scupper through the back parapet.
export function downspoutBoxes(form: RoofForm): BoxSpec[] {
  if (form === 'pitched') {
    return DOWNSPOUTS.pitched.at.flatMap(at => gableSet(at, GUTTER_Y + GUTTER_BOTTOM_UP))
  }
  return DOWNSPOUTS.lowSlope.at.flatMap(at => [
    { size: [0.24, 0.12, T + 0.16], position: [at[0], MEMBRANE_Y + 0.08, -D + T / 2 - 0.04] } satisfies BoxSpec,
    vertical(at, MEMBRANE_Y),
  ])
}

// At Failing the pulled end has torn the downspout under it away from the gutter.
function torn(wear: Wear, [x, z]: At): boolean {
  const { pulled } = gutterRunSpans(wear)
  return pulled !== null && z > 0 && x >= pulled[0] && x <= pulled[1]
}

// House frame. Each gooseneck hangs from the gutter where it sags.
export function gableDownspouts(wear: Wear): Split {
  return split(DOWNSPOUTS.pitched.at, (at) => {
    const gutterBottom = GUTTER_Y - gutterDropAt(wear, at[1] > 0 ? 'front' : 'back', at[0]) + GUTTER_BOTTOM_UP
    return torn(wear, at) ? [vertical(at, gutterBottom - TORN_GAP)] : gableSet(at, gutterBottom)
  })
}

// The sets the gutter still drains into. A flat roof's scuppers take its water whatever its gutter's wear.
export function drainingDownspouts(form: RoofForm, wear: Wear): { kept: At[], complete: At[] } {
  const at = form === 'pitched' ? DOWNSPOUTS.pitched.at.filter(each => !torn(wear, each)) : DOWNSPOUTS.lowSlope.at
  return { kept: at.filter(each => !inComplete(each)), complete: at.filter(inComplete) }
}

// World frame. The extension leaves the foot elbow along its bottom, so no pipe stands below it, and lies on the highest
// ground along its run, so a bed's mulch never buries it.
function extensionEnds([x, z]: At): { start: Vec3, end: Vec3 } {
  const endZ = z + Math.sign(z) * EXTENSION
  const y = groundTopAlong(x, z, endZ) + PIPE.out / 2
  return { start: [x, y, z], end: [x, y, endZ] }
}

function foot(at: At): BoxSpec[] {
  const [x, z] = at
  const { start, end } = extensionEnds(at)
  const [rise, run] = [start[1] - end[1], end[2] - start[2]]
  return [
    { size: [PIPE.across + SLEEVE, FOOT_RISE, PIPE.out + SLEEVE], position: [x, groundTopAlong(x, z, z) + FOOT_RISE / 2, z] },
    {
      size: [PIPE.across, PIPE.out, Math.hypot(rise, run)],
      position: [x, (start[1] + end[1]) / 2, (start[2] + end[2]) / 2],
      rotation: [Math.atan2(rise, run), 0, 0],
    },
  ]
}

// World frame: the feet stand on the lawn whatever the floor is easing to, while the downspouts slide down inside them.
export function downspoutFeet(form: RoofForm): Split {
  return split(DOWNSPOUTS[formKey(form)].at, foot)
}

// World frame: the centre of the extension's open end, where the water leaves.
export function downspoutOutlet(at: At): Vec3 {
  return extensionEnds(at).end
}
