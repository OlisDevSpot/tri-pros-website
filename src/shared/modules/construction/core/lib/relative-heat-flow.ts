import type { FlowProfile, ResolvedPart, Season } from '@/shared/modules/construction/core/types'

import { DRAWING_REFERENCE_R_VALUE, FLOW_ENDS, SURFACE_FILM_R_VALUE } from '@/shared/modules/construction/core/constants/flow-model'

// Series resistance: each part's R-value narrows the ribbon, and a reflective part turns back its share where
// the walk crosses it. Only the outermost surface counts as "sent back to the sky"; inner reflectors (a radiant
// barrier) narrow what comes after them. Summer flows outside → in; winter flows inside → out. Drawing only.
export function relativeHeatFlow(parts: ResolvedPart[], season: Season): FlowProfile {
  const fromSource = season === 'summer' ? [...parts].reverse() : parts
  const reflectance = (part: ResolvedPart) => season === 'summer' && part.condition !== 'absent' ? part.thermal?.reflectance ?? 0 : 0
  const resistance = (part: ResolvedPart) => part.condition === 'absent' ? 0 : part.thermal?.rValue ?? 0

  // Fittings with no thermal data (a ridge vent, a gutter) sit beyond the surface and never count as it.
  const outerIndex = fromSource.findIndex(part => part.condition !== 'absent' && part.thermal !== null)
  const reflected = outerIndex >= 0 ? reflectance(fromSource[outerIndex]) : 0
  const totalR = SURFACE_FILM_R_VALUE + fromSource.reduce((sum, part) => sum + resistance(part), 0)

  const { source, sink } = FLOW_ENDS[season]
  const sourceTemperature = sink + (source - sink) * (1 - reflected)
  const temperatureAt = (r: number) => sourceTemperature - (sourceTemperature - sink) * (r / totalR)

  const boundaries = [1 - reflected]
  const temperatures: FlowProfile['parts'] = {}
  let crossedR = 0
  let kept = 1 - reflected
  fromSource.forEach((part, index) => {
    const sourceSide = temperatureAt(crossedR)
    crossedR += resistance(part)
    const sinkSide = temperatureAt(crossedR)
    // Parts come in inside → out; "inner" is the face toward the living space whatever the season.
    temperatures[part.id] = season === 'summer' ? { outer: sourceSide, inner: sinkSide } : { inner: sourceSide, outer: sinkSide }
    if (index !== outerIndex)
      kept *= 1 - reflectance(part)
    boundaries.push(kept / (1 + crossedR / DRAWING_REFERENCE_R_VALUE))
  })

  return { boundaries, parts: temperatures, reflected }
}
