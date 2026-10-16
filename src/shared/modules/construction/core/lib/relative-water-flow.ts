import type { FlowProfile, ResolvedPart } from '@/shared/modules/construction/core/types'

// Water enters only where something is watered: the demand of the surface, and only while irrigation exists to
// supply it. Each part below passes on its share. Drawing only.
export function relativeWaterFlow(parts: ResolvedPart[]): FlowProfile {
  const fromSurface = [...parts].reverse()
  const irrigated = parts.some(part => part.role === 'irrigate' && part.condition !== 'absent')
  const demand = irrigated ? Math.max(0, ...parts.map(part => part.water?.demand ?? 0)) : 0

  const boundaries = [demand]
  const levels: FlowProfile['parts'] = {}
  let flow = demand
  for (const part of fromSurface) {
    const next = part.condition === 'absent' ? flow : flow * (part.water?.passThrough ?? 1)
    levels[part.id] = { outer: flow, inner: next }
    flow = next
    boundaries.push(flow)
  }
  return { boundaries, parts: levels, reflected: 0 }
}
