import type { HomeRoofForm } from '@/features/trade-scenes/constants/home-anchors'
import type { LineSpan } from '@/features/trade-scenes/lib/kit-line-spans'
import type { ArrowLane, HomeHeat, RibbonPoint, Vec3 } from '@/features/trade-scenes/types'
import type { ResolvedPart, Season } from '@/shared/modules/construction/core/types'

import { KIT_FLOW } from '@/features/trade-scenes/constants/roof-attic-flows'
import { bounceArrowLane, heatArrowLane } from '@/features/trade-scenes/lib/heat-arrow-lane'
import { heatLaneFlows } from '@/features/trade-scenes/lib/heat-lane-flows'
import { lineSpans, offsetBy } from '@/features/trade-scenes/lib/kit-line-spans'

const ATTIC_FLOOR_PARTS = new Set(['ceiling', 'attic-insulation'])

// Where the heat crosses each part: the flow line, except that a flat roof's layers are crossed further out.
export function kitHeatSpans(form: HomeRoofForm, parts: readonly ResolvedPart[], peel: number): LineSpan[] {
  const spans = lineSpans(form, parts, peel)
  if (form !== 'low-slope') {
    return spans
  }
  const out = KIT_FLOW.lowSlopeHeatX - KIT_FLOW.lowSlopeX
  const across = (point: RibbonPoint): RibbonPoint => [point[0] + out, point[1], point[2]]
  return spans.map(span => ATTIC_FLOOR_PARTS.has(span.partId) ? span : { ...span, inner: across(span.inner), outer: across(span.outer) })
}

// Two stations at one spot leave the arrow there with no direction to face.
function withoutRepeats(points: readonly Vec3[]): Vec3[] {
  return points.filter((point, index) => index === 0 || Math.hypot(point[0] - points[index - 1][0], point[1] - points[index - 1][1], point[2] - points[index - 1][2]) >= 1e-3)
}

// The section's lanes for the home's heat, held at the same three points as the whole home's roof so the counts above and
// below each layer agree with it: onto the covering, through the roof's layers to the top of the attic floor, and through
// that floor into the room. Each lane crosses the parts' faces where they sit at this peel, so the arrows ride the layers
// apart. Winter's heat leaves the room the same way out, and with no sun nothing bounces.
export function kitHeatLanes(form: HomeRoofForm, parts: readonly ResolvedPart[], heat: HomeHeat, season: Season, peel: number): ArrowLane[] {
  const spans = kitHeatSpans(form, parts, peel)
  const covering = spans.find(span => span.partId === 'covering') ?? spans.at(-1)
  const ceiling = spans.find(span => span.partId === 'ceiling') ?? spans[0]
  if (!covering || !ceiling) {
    return []
  }
  const insulation = spans.find(span => span.partId === 'attic-insulation')
  const barrier = spans.find(span => span.partId === 'radiant-barrier')
  const atticTop = (insulation ?? ceiling).outer
  const room: Vec3 = [ceiling.inner[0], ceiling.inner[1] - KIT_FLOW.room, ceiling.inner[2]]
  const throughRoof = spans.filter(span => !ATTIC_FLOOR_PARTS.has(span.partId)).reverse().flatMap(span => [span.outer, span.inner])

  const summer = season === 'summer'
  const flows = heatLaneFlows(heat)
  const outsideIn: readonly (readonly Vec3[])[] = [
    [offsetBy(covering.outer, KIT_FLOW.sky[form]), covering.outer],
    withoutRepeats([...throughRoof, atticTop]),
    withoutRepeats([atticTop, ceiling.inner, room]),
  ]
  const lanes: ArrowLane[] = []
  // The flows run in order from wherever the heat comes from, so winter's first flow is the room's.
  for (let leg = 0; leg < 3; leg++) {
    const points = summer ? outsideIn[leg] : [...outsideIn[2 - leg]].reverse()
    lanes.push(heatArrowLane(points, flows.roof[leg]))
  }
  const bounces = summer
    ? [
        bounceArrowLane([covering.outer, offsetBy(covering.outer, KIT_FLOW.reflected[form])], flows.coveringBounce),
        barrier ? bounceArrowLane([barrier.inner, offsetBy(barrier.inner, KIT_FLOW.barrierBounce[form])], flows.barrierBounce) : null,
      ]
    : []
  for (const lane of bounces) {
    if (lane !== null) {
      lanes.push(lane)
    }
  }
  return lanes.filter(lane => lane.count > 0)
}
