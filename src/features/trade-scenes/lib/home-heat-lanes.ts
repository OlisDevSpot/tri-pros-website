import type { ArrowLane, HomeHeat, HomeView, HouseWall, Vec3 } from '@/features/trade-scenes/types'
import type { RoofForm } from '@/shared/modules/construction/core/constants/roof-forms'
import type { Season } from '@/shared/modules/construction/core/types'

import { FRONT_WALL, HOUSE, HOUSE_WALLS } from '@/features/trade-scenes/constants/home-geometry'
import {
  COMPLETE_WALL_LANE_REACH,
  COVERING_STANDOFF,
  DEFAULT_COVERING_STANDOFF,
  HOME_COMPLETE_ROOF_HEAT_LANES,
  HOME_COMPLETE_WALL_HEAT_LANES,
  HOME_ROOF_HEAT_LANES,
  HOME_WALL_HEAT_LANES,
  LANE_STANDOFF,
  WINDOW_LANE_REACH,
} from '@/features/trade-scenes/constants/home-heat-lanes'
import { bounceArrowLane, heatArrowLane } from '@/features/trade-scenes/lib/heat-arrow-lane'
import { heatLaneFlows } from '@/features/trade-scenes/lib/heat-lane-flows'

// Each window's lane, read off the house's own walls so a moved opening moves its arrows. `from` and `to` are how far out
// from the wall's centre line the lane starts and ends, outward positive.
function windowLanes(walls: readonly HouseWall[], from: number, to: number): readonly (readonly [Vec3, Vec3])[] {
  return walls.flatMap(wall => wall.openings.map((opening) => {
    const y = HOUSE.floorY + (opening.sill + opening.head) / 2
    const at = (across: number): Vec3 => wall.run === 'x' ? [opening.along, y, across] : [across, y, opening.along]
    return [at(wall.line + wall.outward * from), at(wall.line + wall.outward * to)] as const
  }))
}

const OPEN_WINDOW_LANES = windowLanes(Object.values(HOUSE_WALLS), WINDOW_LANE_REACH, -WINDOW_LANE_REACH)
// The Complete house's windows, the front's included, from the yard to just off the glass's wall face.
const COMPLETE_WINDOW_LANES = windowLanes(
  [...Object.values(HOUSE_WALLS), FRONT_WALL],
  HOUSE.wallThickness / 2 + COMPLETE_WALL_LANE_REACH,
  HOUSE.wallThickness / 2 + LANE_STANDOFF,
)

export function coveringStandoff(covering: string | null): number {
  return (covering === null ? undefined : COVERING_STANDOFF[covering]) ?? DEFAULT_COVERING_STANDOFF
}

// Every lane the whole home draws for this heat. Summer heat comes in from the sky and the sun-struck walls; winter heat
// leaves the rooms the same way out, and with no sun there is nothing to bounce. The Complete house shows only the outside
// legs, up to the faces they strike; the covering decides how far off the roof they stop.
export function homeHeatLanes(form: RoofForm, heat: HomeHeat, season: Season, homeView: HomeView, covering: string | null): ArrowLane[] {
  const flows = heatLaneFlows(heat)
  const summer = season === 'summer'
  // The outer leg: the sun on the face in summer, what escapes it in winter.
  const outer = summer ? 0 : 1
  const wallFlow = flows.wall[outer]
  const windowFlow = flows.window[outer]
  const lanes: ArrowLane[] = []
  const run = (from: Vec3, to: Vec3, flow: number) => lanes.push(heatArrowLane(summer ? [from, to] : [to, from], flow))
  const bounce = (from: Vec3, to: Vec3, flow: number) => {
    const lane = summer ? bounceArrowLane([from, to], flow) : null
    if (lane !== null) {
      lanes.push(lane)
    }
  }

  if (homeView === 'complete') {
    const standoff = coveringStandoff(covering)
    for (const lane of HOME_COMPLETE_ROOF_HEAT_LANES[form]) {
      const struck: Vec3 = [lane.covering[0], lane.covering[1] + standoff, lane.covering[2]]
      // The outer leg carries the sky's flow in summer and the last of the rooms' in winter.
      run(lane.sky, struck, flows.roof[summer ? 0 : 2])
      bounce(struck, lane.coveringBounceTo, flows.coveringBounce)
    }
    for (const lane of HOME_COMPLETE_WALL_HEAT_LANES) {
      run(lane.outside, lane.face, wallFlow)
      bounce(lane.face, lane.bounceTo, flows.wallBounce)
    }
    for (const [outside, face] of COMPLETE_WINDOW_LANES) {
      run(outside, face, windowFlow)
    }
    return lanes.filter(lane => lane.count > 0)
  }

  for (const lane of HOME_ROOF_HEAT_LANES[form]) {
    const outsideIn = [lane.sky, lane.covering, lane.atticFloor, lane.room] as const
    // The flows run in order from wherever the heat comes from, so winter's first flow is the room's.
    for (let leg = 0; leg < 3; leg++) {
      const from = summer ? leg : 2 - leg
      run(outsideIn[from], outsideIn[from + 1], flows.roof[leg])
    }
    bounce(lane.covering, lane.coveringBounceTo, flows.coveringBounce)
    bounce(lane.barrier, lane.barrierBounceTo, flows.barrierBounce)
  }
  for (const lane of HOME_WALL_HEAT_LANES) {
    run(lane.outside, lane.inside, wallFlow)
    bounce(lane.outside, lane.bounceTo, flows.wallBounce)
  }
  for (const [outside, inside] of OPEN_WINDOW_LANES) {
    run(outside, inside, windowFlow)
  }
  return lanes.filter(lane => lane.count > 0)
}
