import type { HomeSystemId } from '@/features/trade-scenes/types'

import { STEP_DEPTHS } from '@/features/trade-scenes/constants/look-inside'

// Up close a stepped system draws its parts apart, each with its own strip to light and its pin, so a pick on one leans
// on something drawn; the wall, looked inside whole, draws none of its own, and a pick on one would only fade the wall.
export function drawsItsParts(system: HomeSystemId): boolean {
  return system in STEP_DEPTHS
}
