import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { PropertyProfile } from '@/shared/modules/construction/core/types'

import { HOME_PRIMARY_ASSEMBLY } from '@/features/trade-scenes/constants/scene-controls'
import { existingParts, keepOffered } from '@/features/trade-scenes/lib/part-offers'

// A new roof can take less work than the old one did, so the picks are trimmed against the property it will have.
export function propertyPatch(
  state: Pick<TradeSceneInputs, 'property' | 'proposedScopeIds'>,
  patch: Partial<PropertyProfile>,
): Pick<TradeSceneInputs, 'property'> & Partial<Pick<TradeSceneInputs, 'proposedScopeIds'>> {
  const property = { ...state.property, ...patch }
  if (!('roofType' in patch)) {
    return { property }
  }
  return {
    property,
    proposedScopeIds: keepOffered(state.proposedScopeIds, {
      roofType: property.roofType,
      existing: existingParts(HOME_PRIMARY_ASSEMBLY, property),
      assemblyId: HOME_PRIMARY_ASSEMBLY,
    }),
  }
}
