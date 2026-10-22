import type { HomeRoofForm } from '@/features/trade-scenes/constants/home-anchors'
import type { RoofHeatLane, Vec3, WallHeatLane } from '@/features/trade-scenes/types'

import { COVERING_BASE, HOUSE, LOW_SLOPE_ROOF_Y, RIDGE_Y, WALL_TOP_Y } from '@/features/trade-scenes/constants/home-geometry'

const add = (point: Vec3, by: Vec3): Vec3 => [point[0] + by[0], point[1] + by[1], point[2] + by[2]]

// Working numbers, tuned at the owner's review. The roof lanes come down through the back slope where the near slope is
// cut away, between the attic pin and the roof's own pin, so every arrow lands on roof the opening shows from inside; they
// meet the ceiling at its cut edge, where the insulation shows its depth, and carry on into the room in front of it.
const ROOF_LANE_XS = [0.5, 1.2, 1.9] as const
const ROOF_LANE_Z = -0.8
const SKY_ABOVE = 2.6
const ATTIC_FLOOR: { y: number, z: number } = { y: WALL_TOP_Y + 0.1, z: HOUSE.atticFrontZ - 0.25 }
const ROOM: { y: number, z: number } = { y: HOUSE.floorY + 1.1, z: 1.1 }
// The foil hangs just under the deck; drawn a little lower so its bounce reads apart from the covering's.
const BARRIER_BELOW_COVERING = 0.14
// Sunlight a cool covering turns back leaves up and away off the slope; the barrier sends its share back up at the deck.
const COVERING_BOUNCE: Vec3 = [0.3, 1.3, -0.9]
const BARRIER_BOUNCE: Vec3 = [-0.3, 0.75, -0.5]

const BACK_SLOPE_COVERING_Y = RIDGE_Y + ROOF_LANE_Z * Math.tan(HOUSE.pitch) + COVERING_BASE / Math.cos(HOUSE.pitch)

function roofLane(x: number, coveringY: number): RoofHeatLane {
  const covering: Vec3 = [x, coveringY, ROOF_LANE_Z]
  const barrier: Vec3 = [x, coveringY - BARRIER_BELOW_COVERING, ROOF_LANE_Z]
  return {
    sky: [x, coveringY + SKY_ABOVE, ROOF_LANE_Z],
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
  'pitched': ROOF_LANE_XS.map(x => roofLane(x, BACK_SLOPE_COVERING_Y)),
  'low-slope': ROOF_LANE_XS.map(x => roofLane(x, LOW_SLOPE_ROOF_Y)),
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
