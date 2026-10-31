import type { CompleteRoofLane, CompleteWallLane, HouseWall, RoofHeatLane, Vec3, WallHeatLane } from '@/features/trade-scenes/types'
import type { RoofForm } from '@/shared/modules/construction/core/constants/roof-forms'

import { COVERING_BASE, FRONT_WALL, HOUSE, HOUSE_WALLS, LOW_SLOPE_ROOF_Y, RIDGE_Y, WALL_TOP_Y } from '@/features/trade-scenes/constants/home-geometry'

const add = (point: Vec3, by: Vec3): Vec3 => [point[0] + by[0], point[1] + by[1], point[2] + by[2]]

// Working numbers, tuned at the owner's review. The roof lanes come down through the back slope where the near slope is
// cut away, between the attic pin and the roof's own pin, so every arrow lands on roof the opening shows from inside; they
// meet the ceiling at its cut edge, where the insulation shows its depth, and carry on into the room in front of it.
const ROOF_LANE_XS = [0.5, 1.2, 1.9] as const
// A flat roof sits just over its ceiling, so its lanes cross it further back: the longer slant down to the cut edge keeps
// the arrows on it apart.
const ROOF_LANE_Z: Record<RoofForm, number> = { 'pitched': -0.8, 'low-slope': -1.9 }
const SKY_ABOVE = 2.6
const ATTIC_FLOOR: { y: number, z: number } = { y: WALL_TOP_Y + 0.1, z: HOUSE.atticFrontZ - 0.25 }
const ROOM: { y: number, z: number } = { y: HOUSE.floorY + 1.1, z: 1.1 }
// The foil hangs just under the deck; drawn a little lower so its bounce reads apart from the covering's.
const BARRIER_BELOW_COVERING = 0.14
// Sunlight a cool covering turns back leaves up and away off the slope; the barrier sends its share back up at the deck.
const COVERING_BOUNCE: Vec3 = [0.3, 1.3, -0.9]
const BARRIER_BOUNCE: Vec3 = [-0.3, 0.75, -0.5]

// The covering's base over z. The gable falls away from the ridge on both sides, so either slope reads right off it.
const COVERING_Y: Record<RoofForm, (z: number) => number> = {
  'pitched': z => RIDGE_Y - Math.abs(z) * Math.tan(HOUSE.pitch) + COVERING_BASE / Math.cos(HOUSE.pitch),
  'low-slope': () => LOW_SLOPE_ROOF_Y,
}

function roofLane(x: number, form: RoofForm): RoofHeatLane {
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
export const HOME_ROOF_HEAT_LANES: Record<RoofForm, readonly RoofHeatLane[]> = {
  'pitched': ROOF_LANE_XS.map(x => roofLane(x, 'pitched')),
  'low-slope': ROOF_LANE_XS.map(x => roofLane(x, 'low-slope')),
}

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
export const HOME_COMPLETE_ROOF_HEAT_LANES: Record<RoofForm, readonly CompleteRoofLane[]> = {
  'pitched': ROOF_LANE_XS.map(nearSlopeLane),
  'low-slope': HOME_ROOF_HEAT_LANES['low-slope'].map(({ sky, covering, coveringBounceTo }) => ({ sky, covering, coveringBounceTo })),
}

// Working numbers, tuned at the owner's review. The wall lanes run low on the stucco, two to a wall, along its run: clear of
// its windows, of the front door and the steps up to it, and on the sunny left wall of the meter at the front.
const WALL_LANE_Y = HOUSE.floorY + 0.65
const WALL_LANE_ALONGS = { back: [-2, 2.4], left: [-1.3, -3], right: [-1.3, -3], front: [-1.6, 3.6] } as const
const LANE_WALLS = { ...HOUSE_WALLS, front: FRONT_WALL } as const

// A working number, tuned by eye. The open house's wall and window lanes reach this far out into the yard and in into the
// rooms from the wall's centre line: any shorter and a window's four arrows on its outside leg would crowd together.
export const OPEN_LANE_REACH = 1.3

// A working number, tuned at the owner's review. The Complete house's wall lanes start this far out in the yard: starting a
// hand's width off the wall, they would be a flickering clump of arrows.
const COMPLETE_WALL_LANE_REACH = 1.2

// Working numbers, tuned by eye. Sun a face turns back leaves it out into the yard, up, and a little along the wall, in the
// wall's own terms so every wall turns it back off its own outside.
const FACE_BOUNCE_OFFSET = { out: 0.8, up: 0.9, along: 0.3 } as const

const FACE_OUT = HOUSE.wallThickness / 2 + LANE_STANDOFF

// A point on a wall's lane, `out` metres from its centre line toward the outside, placed as the wall's boxes are.
function wallPoint(wall: HouseWall, along: number, y: number, out: number): Vec3 {
  const across = wall.line + wall.outward * out
  return wall.run === 'x' ? [along, y, across] : [across, y, along]
}

function faceBounceTo(wall: HouseWall, along: number, y: number): Vec3 {
  return wallPoint(wall, along + FACE_BOUNCE_OFFSET.along, y + FACE_BOUNCE_OFFSET.up, FACE_OUT + FACE_BOUNCE_OFFSET.out)
}

function wallHeatLane(wall: HouseWall, along: number, y: number): WallHeatLane {
  return {
    outside: wallPoint(wall, along, y, OPEN_LANE_REACH),
    face: wallPoint(wall, along, y, FACE_OUT),
    inside: wallPoint(wall, along, y, -OPEN_LANE_REACH),
    bounceTo: faceBounceTo(wall, along, y),
  }
}

function completeWallLane(wall: HouseWall, along: number, y: number): CompleteWallLane {
  return {
    outside: wallPoint(wall, along, y, HOUSE.wallThickness / 2 + COMPLETE_WALL_LANE_REACH),
    face: wallPoint(wall, along, y, FACE_OUT),
    bounceTo: faceBounceTo(wall, along, y),
  }
}

function wallLanes<Lane>(walls: readonly (keyof typeof LANE_WALLS)[], lane: (wall: HouseWall, along: number, y: number) => Lane): Lane[] {
  return walls.flatMap(id => WALL_LANE_ALONGS[id].map(along => lane(LANE_WALLS[id], along, WALL_LANE_Y)))
}

// Read off the house's own walls, so a moved opening moves its arrows.
function windowLanes<Lane>(walls: readonly HouseWall[], lane: (wall: HouseWall, along: number, y: number) => Lane): Lane[] {
  return walls.flatMap(wall => wall.openings.map(opening => lane(wall, opening.along, HOUSE.floorY + (opening.sill + opening.head) / 2)))
}

// The walls' and the windows' fixed lanes in world metres, drawn as for summer, outside in. Partly open cuts the front wall
// away, so only the Complete house has lanes on it.
export const HOME_WALL_HEAT_LANES: readonly WallHeatLane[] = wallLanes(['back', 'left', 'right'], wallHeatLane)
export const HOME_COMPLETE_WALL_HEAT_LANES: readonly CompleteWallLane[] = wallLanes(['back', 'left', 'right', 'front'], completeWallLane)
export const HOME_WINDOW_HEAT_LANES: readonly WallHeatLane[] = windowLanes(Object.values(HOUSE_WALLS), wallHeatLane)
export const HOME_COMPLETE_WINDOW_HEAT_LANES: readonly CompleteWallLane[] = windowLanes([...Object.values(HOUSE_WALLS), FRONT_WALL], completeWallLane)
