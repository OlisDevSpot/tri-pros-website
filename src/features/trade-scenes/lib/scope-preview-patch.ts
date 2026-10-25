import type { TradeSceneInputs } from '@/features/trade-scenes/types'

type PreviewState = Pick<TradeSceneInputs, 'proposedScopeIds'>

export function scopePreviewPatch(
  state: PreviewState,
  groupScopeIds: readonly string[],
  nextInGroup: readonly string[],
): Pick<TradeSceneInputs, 'proposedScopeIds'> {
  return { proposedScopeIds: [...state.proposedScopeIds.filter(scopeId => !groupScopeIds.includes(scopeId)), ...nextInGroup] }
}
