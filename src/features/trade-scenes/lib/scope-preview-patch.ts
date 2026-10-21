import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { offersCoolRoof } from '@/features/trade-scenes/lib/scope-chip-options'

type PreviewState = Pick<TradeSceneInputs, 'proposedScopeIds' | 'addOns' | 'view'>

// Only a pick that adds work moves Today to the build, so the pick is seen at once; unticking never yanks the agent off Today.
export function scopePreviewPatch(
  state: PreviewState,
  groupScopeIds: readonly string[],
  nextInGroup: readonly string[],
  coolRoofSettled: boolean,
): { patch: Partial<TradeSceneInputs>, settlesCoolRoof: boolean } {
  const next = [...state.proposedScopeIds.filter(scopeId => !groupScopeIds.includes(scopeId)), ...nextInGroup]
  const settlesCoolRoof = !coolRoofSettled && offersCoolRoof(next)
  const addsWork = next.some(scopeId => !state.proposedScopeIds.includes(scopeId))
  return {
    patch: {
      proposedScopeIds: next,
      addOns: settlesCoolRoof && !state.addOns.includes('cool-roof') ? [...state.addOns, 'cool-roof'] : state.addOns,
      ...(state.view === 'existing' && addsWork ? { view: 'proposed' as const } : {}),
    },
    settlesCoolRoof,
  }
}
