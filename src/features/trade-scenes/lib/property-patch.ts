import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { PropertyProfile } from '@/shared/modules/construction/core/types'

import { keepOffered } from '@/features/trade-scenes/lib/part-offers'

// Any home fact can change what is offered (a wall unit takes the ducts, a new roof takes the covering), so the picks are trimmed on every write.
export function propertyPatch(
  state: Pick<TradeSceneInputs, 'property' | 'homeMaterials' | 'proposedScopeIds'>,
  patch: Partial<PropertyProfile>,
  year: number,
): Pick<TradeSceneInputs, 'property' | 'proposedScopeIds'> {
  const property = { ...state.property, ...patch }
  return { property, proposedScopeIds: keepOffered(state.proposedScopeIds, { property, materials: state.homeMaterials, year }) }
}
