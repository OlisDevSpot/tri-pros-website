import type { ArrowLane, Vec3 } from '@/features/trade-scenes/types'

import { HEAT_ARROW_SCALE, HEAT_FLOW_STOPPED } from '@/features/trade-scenes/constants/home-heat-figures'

// Count and speed read the table's flow directly, never the lane's shape, so a lane can be sized before it has points.
export function heatArrowLane(points: readonly Vec3[], flow: number): ArrowLane {
  const { arrowsAtFull, speedAtFull, speedAtLeast } = HEAT_ARROW_SCALE
  const count = flow < HEAT_FLOW_STOPPED ? 0 : Math.max(1, Math.round(flow * arrowsAtFull))
  const speed = speedAtLeast + (speedAtFull - speedAtLeast) * Math.min(Math.max(flow, 0), 1)
  return { points, count, speed }
}
