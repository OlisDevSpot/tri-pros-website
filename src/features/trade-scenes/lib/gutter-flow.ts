import type { GutterFlow } from '@/features/trade-scenes/types'
import type { Wear } from '@/shared/modules/construction/core/constants/enums'

// A flat roof sheds to its scupper and downspouts, so a gutter's wear never shows in how it drains.
export function gutterFlow(wear: Wear | null, lowSlope: boolean): GutterFlow {
  if (wear === null) {
    return 'none'
  }
  if (lowSlope) {
    return 'draining'
  }
  if (wear === 'failing') {
    return 'overflowing'
  }
  return wear === 'worn' ? 'dripping' : 'draining'
}
