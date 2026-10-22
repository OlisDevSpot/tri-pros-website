import type { HomeRoofForm } from '@/features/trade-scenes/constants/home-anchors'
import type { ArrowLane, HomeHeat, HouseWall, Vec3 } from '@/features/trade-scenes/types'
import type { Season } from '@/shared/modules/construction/core/types'

import { HOME_FRAMINGS, HOUSE, HOUSE_WALLS } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_ROOF_HEAT_LANES, HOME_WALL_HEAT_LANES, WINDOW_LANE_REACH } from '@/features/trade-scenes/constants/home-heat-lanes'
import { bounceArrowLane, heatArrowLane } from '@/features/trade-scenes/lib/heat-arrow-lane'
import { heatLaneFlows } from '@/features/trade-scenes/lib/heat-lane-flows'

// The arrows draw over everything, so a window behind the house from the home's views would put its lane across the roof.
function facesTheViews(wall: HouseWall): boolean {
  const axis = wall.run === 'x' ? 2 : 0
  return Object.values(HOME_FRAMINGS).every(framing => (framing.position[axis] - wall.line) * wall.outward > 0)
}

// Each window's lane, outside the glass to inside it, read off the house's own walls so a moved opening moves its arrows.
const WINDOW_LANES: readonly (readonly [Vec3, Vec3])[] = Object.values(HOUSE_WALLS).filter(facesTheViews).flatMap(wall => wall.openings.map((opening) => {
  const y = HOUSE.floorY + (opening.sill + opening.head) / 2
  const at = (across: number): Vec3 => wall.run === 'x' ? [opening.along, y, across] : [across, y, opening.along]
  return [at(wall.line + wall.outward * WINDOW_LANE_REACH), at(wall.line - wall.outward * WINDOW_LANE_REACH)] as const
}))

// Every lane the whole home draws for this heat. Summer heat comes in from the sky and the sun-struck walls; winter heat
// leaves the rooms the same way out, and with no sun there is nothing to bounce.
export function homeHeatLanes(form: HomeRoofForm, heat: HomeHeat, season: Season): ArrowLane[] {
  const flows = heatLaneFlows(heat)
  const summer = season === 'summer'
  const lanes: ArrowLane[] = []
  const run = (from: Vec3, to: Vec3, flow: number) => lanes.push(heatArrowLane(summer ? [from, to] : [to, from], flow))
  const bounce = (from: Vec3, to: Vec3, flow: number) => {
    const lane = summer ? bounceArrowLane([from, to], flow) : null
    if (lane !== null) {
      lanes.push(lane)
    }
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
    run(lane.outside, lane.inside, flows.wall)
    bounce(lane.outside, lane.bounceTo, flows.wallBounce)
  }
  for (const [outside, inside] of WINDOW_LANES) {
    run(outside, inside, flows.window)
  }
  return lanes.filter(lane => lane.count > 0)
}
