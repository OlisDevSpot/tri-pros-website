import type { FlowProfile, ResolvedPart, Season } from '@/shared/modules/construction/core/types'

import { FLOW_ENDS, SURFACE_FILM_R_VALUE } from '@/shared/modules/construction/core/constants/flow-model'

// Series resistance: a reflective surface first turns back its share of the sun, then each part's R-value
// divides what remains. Summer flows outside → in; winter flows inside → out. Drawing only.
export function relativeHeatFlow(parts: ResolvedPart[], season: Season): FlowProfile {
  const fromSource = season === 'summer' ? [...parts].reverse() : parts
  const present = fromSource.filter(part => part.condition !== 'absent')

  const reflected = season === 'summer'
    ? 1 - present.reduce((kept, part) => kept * (1 - (part.thermal?.reflectance ?? 0)), 1)
    : 0
  const entering = 1 - reflected
  const totalR = SURFACE_FILM_R_VALUE + present.reduce((sum, part) => sum + (part.thermal?.rValue ?? 0), 0)

  const { source, sink } = FLOW_ENDS[season]
  const boundaries: number[] = []
  const temperatures: FlowProfile['parts'] = {}
  let crossedR = 0
  const sourceTemperature = sink + (source - sink) * entering
  const temperatureAt = (r: number) => sourceTemperature - (sourceTemperature - sink) * (r / totalR)

  boundaries.push(entering * SURFACE_FILM_R_VALUE / (SURFACE_FILM_R_VALUE + crossedR))
  for (const part of fromSource) {
    const r = part.condition === 'absent' ? 0 : part.thermal?.rValue ?? 0
    const sourceSide = temperatureAt(crossedR)
    crossedR += r
    const sinkSide = temperatureAt(crossedR)
    // Parts come in inside → out; "inner" is the face toward the living space whatever the season.
    temperatures[part.id] = season === 'summer' ? { outer: sourceSide, inner: sinkSide } : { inner: sourceSide, outer: sinkSide }
    boundaries.push(entering * SURFACE_FILM_R_VALUE / (SURFACE_FILM_R_VALUE + crossedR))
  }

  return { boundaries, parts: temperatures, reflected }
}
