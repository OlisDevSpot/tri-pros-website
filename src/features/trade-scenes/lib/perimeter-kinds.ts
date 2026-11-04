import type { FenceKindId, LotSide } from '@/features/trade-scenes/types'
import { FENCE_KIND_IDS, FENCE_KINDS } from '@/features/trade-scenes/constants/fence-kinds'

const STANDING = FENCE_KIND_IDS.filter(id => FENCE_KINDS[id].sets.includes('existing') && !FENCE_KINDS[id].gate)
// The front yard caps a fence at 42 in, so a full-height block wall is never on offer there; the low wall is.
const FRONT = STANDING.filter(id => id !== 'blockWall')

export function perimeterKindsFor(side: LotSide): readonly FenceKindId[] {
  return side === 'front' ? FRONT : STANDING
}
