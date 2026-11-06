import type { HomeSystemId, PeeledSystemId } from '@/features/trade-scenes/types'

import { STEP_DEPTHS } from '@/features/trade-scenes/constants/look-inside'

// A system with a step depth opens a peel; the attic's parts sit where they are.
export function peels(system: HomeSystemId): system is PeeledSystemId {
  return system in STEP_DEPTHS
}
