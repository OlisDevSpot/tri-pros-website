import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { SCOPE_IDS } from '@/shared/modules/construction/core/constants/scope-ids'

type PreviewState = Pick<TradeSceneInputs, 'proposedScopeIds' | 'efficiencyUpgrades'>

// R-8 only steps up a ducts pick, so it goes with the pick and a later one starts at R-6; the cool roof is the default and stays.
export function scopePreviewPatch(
  state: PreviewState,
  groupScopeIds: readonly string[],
  nextInGroup: readonly string[],
): PreviewState {
  const proposedScopeIds = [...state.proposedScopeIds.filter(scopeId => !groupScopeIds.includes(scopeId)), ...nextInGroup]
  return {
    proposedScopeIds,
    efficiencyUpgrades: proposedScopeIds.includes(SCOPE_IDS.airDuctsReplacement) ? state.efficiencyUpgrades : state.efficiencyUpgrades.filter(upgrade => upgrade !== 'r8-ducts'),
  }
}
