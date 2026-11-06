import type { ArrowLane, BoxSpec, CutawayFaceSystemId, HomeHeat, SystemPartId, Vec3 } from '@/features/trade-scenes/types'
import type { ResolvedPart, Season } from '@/shared/modules/construction/core/types'

import { HOUSE, WINDOW_FRAMES } from '@/features/trade-scenes/constants/home-geometry'
import { CUTAWAY_FACE_FLOW_KEY, faceBounceTo, OPEN_LANE_REACH, wallPoint } from '@/features/trade-scenes/constants/home-heat-lanes'
import { LOOK_INSIDE_WALL, LOOK_INSIDE_WINDOW, STEP_DEPTHS } from '@/features/trade-scenes/constants/look-inside'
import { heatLaneFlows } from '@/features/trade-scenes/lib/heat-lane-flows'
import { faceLegs } from '@/features/trade-scenes/lib/home-heat-lanes'
import { wallStepBoxes } from '@/features/trade-scenes/lib/wall-step-boxes'
import { windowPieceBoxes } from '@/features/trade-scenes/lib/window-piece-boxes'

// The wall's lane crosses its patch this share of the way up from the sill. A working number, settled by screenshot.
const WALL_LANE_RISE = 0.5
// Floating-point room for two bands that meet at one depth.
const DEPTH_TOLERANCE = 1e-9

// Each face's opening up close, the height its lane crosses it at, and the part that turns the sun back: the window's at
// its middle, where the whole home's window lane runs, and the wall's on its patch.
const FACES = {
  windows: { look: LOOK_INSIDE_WINDOW, rise: 0.5, turns: 'low-e' },
  walls: { look: LOOK_INSIDE_WALL, rise: WALL_LANE_RISE, turns: 'paint' },
} as const satisfies Record<CutawayFaceSystemId, { look: typeof LOOK_INSIDE_WALL | typeof LOOK_INSIDE_WINDOW, rise: number, turns: SystemPartId }>

// The window's or the wall's lanes for the home's heat, counted from the same table as the whole home's face so the
// arrows agree with it, and drawn by the same legs: from the yard onto the outer piece, on through every shown piece into
// the room, crossing each along the wall's outward normal at the strip its step shows, so the arrows ride the steps apart.
// In summer the Low-E coating or the paint, where it is shown, turns the face's bounce back out from its own step; single
// pane glass lets it all through. Winter runs the same legs out, with nothing to bounce.
export function cutawayFaceHeatLanes(system: CutawayFaceSystemId, parts: readonly ResolvedPart[], heat: HomeHeat, season: Season, steps: { shown: ReadonlySet<SystemPartId>, peel: number }): ArrowLane[] {
  const { look: { wall, opening }, rise, turns } = FACES[system]
  const { shown, peel } = steps
  // Unknown glazing draws as single, as the house draws it.
  const double = parts.find(part => part.id === 'glazing')?.material === 'double-pane'
  const pieces: readonly { id: SystemPartId, boxes: BoxSpec[], to: number }[] = system === 'windows'
    ? windowPieceBoxes(WINDOW_FRAMES[double ? 'double' : 'single'], shown, peel)
    : wallStepBoxes(shown, peel)
  const strip = STEP_DEPTHS[system] * Math.min(Math.max(peel, 0), 1)
  const across = wall.run === 'z' ? 0 : 2
  const y = HOUSE.floorY + opening.sill + (opening.head - opening.sill) * rise
  // Each piece crossed through its depth at the middle of its strip, its outside face first. The studs share the cavity's
  // depth with the insulation between them, so a piece whose depth the lane has already crossed is passed over: the cavity
  // is crossed once, at the first of them shown, and the lane never turns back toward the yard.
  const crossings: { id: SystemPartId, along: number, outer: Vec3, inner: Vec3 }[] = []
  let reached = Infinity
  for (const { id, boxes: [box], to } of pieces) {
    const out = (box.position[across] - wall.line) * wall.outward
    const half = box.size[across] / 2
    if (out + half > reached + DEPTH_TOLERANCE) {
      continue
    }
    const along = to - strip / 2
    crossings.push({ id, along, outer: wallPoint(wall, along, y, out + half), inner: wallPoint(wall, along, y, out - half) })
    reached = out - half
  }
  const first = crossings[0]
  const last = crossings.at(-1)!
  const turning = crossings.find(crossing => crossing.id === turns)
  const flows = heatLaneFlows(heat)
  const key = CUTAWAY_FACE_FLOW_KEY[system]
  const lanes = faceLegs({
    outside: [wallPoint(wall, first.along, y, OPEN_LANE_REACH), first.outer],
    // A piece's inside face is the next one's outside face while the steps are shut; the arrows pass over the zero-length leg.
    inside: [...crossings.flatMap(crossing => [crossing.outer, crossing.inner]), wallPoint(wall, last.along, y, -OPEN_LANE_REACH)],
    bounce: turning === undefined ? null : [turning.outer, faceBounceTo(wall, turning.along, y)],
  }, flows[key], flows[`${key}Bounce`], season)
  return lanes.filter(lane => lane.count > 0)
}
