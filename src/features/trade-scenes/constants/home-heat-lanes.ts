import type { HomeRoofForm } from '@/features/trade-scenes/constants/home-anchors'
import type { CompleteRoofLane, CompleteWallLane, RoofHeatLane, Vec3, WallHeatLane } from '@/features/trade-scenes/types'

import { COVERING_BASE, HOUSE, LOW_SLOPE_ROOF_Y, RIDGE_Y, WALL_TOP_Y } from '@/features/trade-scenes/constants/home-geometry'

const add = (point: Vec3, by: Vec3): Vec3 => [point[0] + by[0], point[1] + by[1], point[2] + by[2]]

// Working numbers, tuned at the owner's review. The roof lanes come down through the back slope where the near slope is
// cut away, between the attic pin and the roof's own pin, so every arrow lands on roof the opening shows from inside; they
// meet the ceiling at its cut edge, where the insulation shows its depth, and carry on into the room in front of it.
const ROOF_LANE_XS = [0.5, 1.2, 1.9] as const
// A flat roof sits just over its ceiling, so its lanes cross it further back: the longer slant down to the cut edge keeps
// the arrows on it apart.
const ROOF_LANE_Z: Record<HomeRoofForm, number> = { 'pitched': -0.8, 'low-slope': -1.9 }
const SKY_ABOVE = 2.6
const ATTIC_FLOOR: { y: number, z: number } = { y: WALL_TOP_Y + 0.1, z: HOUSE.atticFrontZ - 0.25 }
const ROOM: { y: number, z: number } = { y: HOUSE.floorY + 1.1, z: 1.1 }
// The foil hangs just under the deck; drawn a little lower so its bounce reads apart from the covering's.
const BARRIER_BELOW_COVERING = 0.14
// Sunlight a cool covering turns back leaves up and away off the slope; the barrier sends its share back up at the deck.
const COVERING_BOUNCE: Vec3 = [0.3, 1.3, -0.9]
const BARRIER_BOUNCE: Vec3 = [-0.3, 0.75, -0.5]

// The covering's base over z. The gable falls away from the ridge on both sides, so either slope reads right off it.
const COVERING_Y: Record<HomeRoofForm, (z: number) => number> = {
  'pitched': z => RIDGE_Y - Math.abs(z) * Math.tan(HOUSE.pitch) + COVERING_BASE / Math.cos(HOUSE.pitch),
  'low-slope': () => LOW_SLOPE_ROOF_Y,
}

function roofLane(x: number, form: HomeRoofForm): RoofHeatLane {
  const z = ROOF_LANE_Z[form]
  const y = COVERING_Y[form](z)
  const covering: Vec3 = [x, y, z]
  const barrier: Vec3 = [x, y - BARRIER_BELOW_COVERING, z]
  return {
    sky: [x, y + SKY_ABOVE, z],
    covering,
    atticFloor: [x, ATTIC_FLOOR.y, ATTIC_FLOOR.z],
    room: [x, ROOM.y, ROOM.z],
    coveringBounceTo: add(covering, COVERING_BOUNCE),
    barrier,
    barrierBounceTo: add(barrier, BARRIER_BOUNCE),
  }
}

// The home's fixed roof lanes in world metres, drawn as for summer, outside in.
export const HOME_ROOF_HEAT_LANES: Record<HomeRoofForm, readonly RoofHeatLane[]> = {
  'pitched': ROOF_LANE_XS.map(x => roofLane(x, 'pitched')),
  'low-slope': ROOF_LANE_XS.map(x => roofLane(x, 'low-slope')),
}

// Working numbers, tuned at the owner's review. The sunny wall is the left one: its lanes run low on the stucco, behind its
// window and clear of the meter at the front and of the wall's pins, from just off the face into the bedroom. Starting at
// the face rather than out in the yard lets a cool paint's bounce leave from where the sun hits.
const WALL_LANE_ZS = [-1.3, -3] as const
const WALL_LANE_Y = HOUSE.floorY + 0.65
const WALL_OUTSIDE_X = -HOUSE.halfLength - 0.3
const WALL_INSIDE_X = -HOUSE.halfLength + HOUSE.wallThickness + 0.9
const WALL_BOUNCE: Vec3 = [-0.8, 0.9, 0.3]

// The sunny wall's fixed lanes in world metres, drawn as for summer, outside in.
export const HOME_WALL_HEAT_LANES: readonly WallHeatLane[] = WALL_LANE_ZS.map((z) => {
  const outside: Vec3 = [WALL_OUTSIDE_X, WALL_LANE_Y, z]
  return { outside, inside: [WALL_INSIDE_X, WALL_LANE_Y, z], bounceTo: add(outside, WALL_BOUNCE) }
})

// A window's lane runs this far either side of the glass's centre, square to the wall.
export const WINDOW_LANE_REACH = 0.9

// Outside legs stop this far off the face they strike, so the Complete house hides no arrowhead in itself. A working
// number, tuned by eye.
export const LANE_STANDOFF = 0.05

// Working numbers, tuned at the owner's review. How far above the covering's base a roof lane stops: shingles and shakes
// lie nearly flat, but a barrel tile's caps stand well proud, and an arrow ending under their crowns would be buried.
export const COVERING_STANDOFF: Readonly<Record<string, number>> = { 'wood-shake': 0.08, 'tile': 0.2 }
export const DEFAULT_COVERING_STANDOFF = 0.06

// From the yard the sun lands on the gable's near slope, so its lanes are the back slope's mirrored across the ridge. The
// flat roof's membrane is in sight already, so its lanes stay where they are.
const NEAR_SLOPE_Z = -ROOF_LANE_Z.pitched
// Working numbers, tuned by eye.
const NEAR_SLOPE_BOUNCE: Vec3 = [0.3, 1.3, 0.9]

function nearSlopeLane(x: number): CompleteRoofLane {
  const y = COVERING_Y.pitched(NEAR_SLOPE_Z)
  const covering: Vec3 = [x, y, NEAR_SLOPE_Z]
  return { sky: [x, y + SKY_ABOVE, NEAR_SLOPE_Z], covering, coveringBounceTo: add(covering, NEAR_SLOPE_BOUNCE) }
}

// The Complete house's roof lanes in world metres, drawn as for summer, outside in. The covering point is the pitched
// covering's base, or the flat roof's membrane top; the builder stands the lane off it by the covering laid there.
export const HOME_COMPLETE_ROOF_HEAT_LANES: Record<HomeRoofForm, readonly CompleteRoofLane[]> = {
  'pitched': ROOF_LANE_XS.map(nearSlopeLane),
  'low-slope': HOME_ROOF_HEAT_LANES['low-slope'].map(({ sky, covering, coveringBounceTo }) => ({ sky, covering, coveringBounceTo })),
}

// A working number, tuned at the owner's review. The Complete house's wall lanes start this far out in the yard: starting a
// hand's width off the wall, as the open house's do, they would be a flickering clump of arrows.
export const COMPLETE_WALL_LANE_REACH = 1.2

// The sunny wall's lanes on the Complete house, on the open house's lines, from the yard to the face; the bounce leaves
// from where the sun strikes.
export const HOME_COMPLETE_WALL_HEAT_LANES: readonly CompleteWallLane[] = HOME_WALL_HEAT_LANES.map(({ outside }) => {
  const face: Vec3 = [-HOUSE.halfLength - LANE_STANDOFF, outside[1], outside[2]]
  return { outside: [-HOUSE.halfLength - COMPLETE_WALL_LANE_REACH, outside[1], outside[2]], face, bounceTo: add(face, WALL_BOUNCE) }
})
