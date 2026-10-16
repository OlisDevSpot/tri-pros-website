import type { AssemblyId } from '@/shared/modules/construction/core/constants/assembly-ids'
import type { ExistingConditions, PropertyProfile } from '@/shared/modules/construction/core/types'

import { inferRoofAtticExistingConditions } from '@/shared/modules/construction/core/lib/assemblies/roof-attic/infer-existing-conditions'

// Every assembly with a kit needs its existing conditions inferred from the profile; a kit registered without one fails loudly.
export const INFER_EXISTING_CONDITIONS: Partial<Record<AssemblyId, (property: PropertyProfile) => ExistingConditions>> = {
  'roof-attic': inferRoofAtticExistingConditions,
}
