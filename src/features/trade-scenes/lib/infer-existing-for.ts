import type { AssemblyId } from '@/shared/modules/construction/core/constants/assembly-ids'
import type { ExistingConditions, PropertyProfile } from '@/shared/modules/construction/core/types'

import { INFER_EXISTING_CONDITIONS } from '@/features/trade-scenes/constants/existing-conditions'
import { HOME_MATERIAL_FACTS_UNSET } from '@/shared/modules/construction/core/constants/home-materials'
import { resolveHomeMaterials } from '@/shared/modules/construction/core/lib/resolve-home-materials'

export function inferExistingFor(assemblyId: AssemblyId, property: PropertyProfile): ExistingConditions {
  if (assemblyId === 'yard-ground') {
    throw new Error('The yard has no existing conditions to infer')
  }
  const facts = { property, materials: HOME_MATERIAL_FACTS_UNSET, year: new Date().getFullYear() }
  return INFER_EXISTING_CONDITIONS[assemblyId](facts, resolveHomeMaterials(facts))
}
