import type { LOOK_INSIDE_SYSTEM_IDS } from '@/features/trade-scenes/constants/home-systems'
import type { SystemPartId } from '@/features/trade-scenes/types'

import { HOME_GHOST_OPACITY } from '@/features/trade-scenes/constants/home-geometry'

export const LOOK_INSIDE = {
  ghostOpacity: HOME_GHOST_OPACITY,
  // A tapped system part stays whole; the rest of its system fades back to this so it reads on its own. A working number.
  dimmedOpacity: 0.25,
  // Pins crowd a closed roof, so they show once it is this far open. A working number.
  pinsFromPeel: 0.2,
} as const

// How far each system part is cut back past the one under it, fully peeled, in metres. Working numbers. The attic's is
// wide enough that the strip its air sealing shows holds a ceiling opening and its foam.
export const STEP_DEPTHS = {
  'roof': 0.45,
  'attic': 1.2,
  'windows': 0.06,
  'heating-cooling': 0.25,
} as const satisfies Record<(typeof LOOK_INSIDE_SYSTEM_IDS)[number], number>

// Beside the edge parts, these sit off the run a stepped cutaway opens: the ridge vent along the ridge, the attic fan on its
// gable end. They stay whole where they stand.
export const UNSTEPPED_SYSTEM_PARTS = ['ridge-vent', 'attic-fan'] as const satisfies readonly SystemPartId[]
