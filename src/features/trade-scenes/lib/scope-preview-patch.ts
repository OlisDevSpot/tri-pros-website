import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { offersCoolRoof } from '@/features/trade-scenes/lib/scope-chip-options'

type PreviewState = Pick<TradeSceneInputs, 'proposedScopeIds' | 'addOns'>

export function scopePreviewPatch(
  state: PreviewState,
  groupScopeIds: readonly string[],
  nextInGroup: readonly string[],
  coolRoofSettled: boolean,
): { patch: Partial<TradeSceneInputs>, settlesCoolRoof: boolean } {
  const next = [...state.proposedScopeIds.filter(scopeId => !groupScopeIds.includes(scopeId)), ...nextInGroup]
  const settlesCoolRoof = !coolRoofSettled && offersCoolRoof(next)
  return {
    patch: {
      proposedScopeIds: next,
      addOns: settlesCoolRoof && !state.addOns.includes('cool-roof') ? [...state.addOns, 'cool-roof'] : state.addOns,
    },
    settlesCoolRoof,
  }
}
