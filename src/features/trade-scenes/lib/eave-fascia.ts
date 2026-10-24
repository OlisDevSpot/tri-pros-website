import type { SlopePoint } from '@/features/trade-scenes/lib/rafter-profile'

// The centre of the fascia in a slope's own frame. It hangs plumb against the rafter tails' plumb cut, outside them and the
// deck's edge, with its top level with the deck's top there, so it never rises through the covering's first course.
export function eaveFasciaCentre(eaveRun: number, pitch: number, fascia: { height: number, thickness: number }, top: number): SlopePoint {
  const sin = Math.sin(pitch)
  const cos = Math.cos(pitch)
  const rise = top / cos
  return [
    -eaveRun + (rise - fascia.height / 2) * sin - (fascia.thickness / 2) * cos,
    (rise - fascia.height / 2) * cos + (fascia.thickness / 2) * sin,
  ]
}
