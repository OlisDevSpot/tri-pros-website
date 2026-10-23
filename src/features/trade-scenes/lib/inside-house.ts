import type { HomeRoofForm } from '@/features/trade-scenes/constants/home-anchors'
import type { Vec3 } from '@/features/trade-scenes/types'

import { HOUSE, LOW_SLOPE_DECK_Y, RAFTER_ORIGIN_Y } from '@/features/trade-scenes/constants/home-geometry'

// Inside the Complete house: within the walls, above grade and under the roof's underside, in the house's own metres.
export function insideHouse([x, y, z]: Vec3, form: HomeRoofForm): boolean {
  if (Math.abs(x) >= HOUSE.halfLength || Math.abs(z) >= HOUSE.halfDepth || y <= 0) {
    return false
  }
  const underside = form === 'pitched' ? RAFTER_ORIGIN_Y + (HOUSE.halfDepth - Math.abs(z)) * Math.tan(HOUSE.pitch) : LOW_SLOPE_DECK_Y
  return y < underside
}
