import type { BoxSpec } from '@/features/trade-scenes/types'

import { WALL_TOP_Y } from '@/features/trade-scenes/constants/home-geometry'
import { ATTIC_DUST } from '@/features/trade-scenes/constants/look-inside'
import { ceilingOpenings } from '@/features/trade-scenes/lib/ceiling-openings'

// The dust gathers where the leaking air comes through, so it lies on the ceiling round each opening, under whatever blanket
// is laid over it.
export function ceilingOpeningDust(ducted: boolean): BoxSpec[] {
  return ceilingOpenings(ducted).map(opening => ({
    size: [ATTIC_DUST.size, ATTIC_DUST.thickness, ATTIC_DUST.size],
    position: [opening.at[0], WALL_TOP_Y + ATTIC_DUST.lift, opening.at[1]],
  }))
}
