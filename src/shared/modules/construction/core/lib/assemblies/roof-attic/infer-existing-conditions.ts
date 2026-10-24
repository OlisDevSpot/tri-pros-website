import type { Basis, ExistingConditions, PropertyProfile } from '@/shared/modules/construction/core/types'

import { ERA_FALLBACK, INSULATION_BY_ERA } from '@/shared/modules/construction/core/constants/era-defaults'
import { BATTS_BY_LEVEL, COVERING_BY_ROOF, ERAS_WITH_DRIP_EDGE, EXACT_ROOFS } from '@/shared/modules/construction/core/constants/roof-attic-inference'
import { roofFormOf } from '@/shared/modules/construction/core/lib/roof-form-of'

function basisFor(property: PropertyProfile): Basis {
  if (property.yearBuilt === null) {
    return 'typical'
  }
  const exact = property.roofType !== null && EXACT_ROOFS.includes(property.roofType) && property.insulationLevel !== null
  return exact ? 'recorded' : 'era-typical'
}

export function inferRoofAtticExistingConditions(property: PropertyProfile): ExistingConditions {
  const era = property.yearBuilt ?? ERA_FALLBACK
  const roofType = property.roofType ?? 'shingle'
  // Era insulation is a guess about attic floors; under a flat roof the joist space is unknown, so draw none until it is recorded.
  const level = property.insulationLevel ?? (roofType === 'flat' ? null : INSULATION_BY_ERA[era])
  const batts = level === null ? null : BATTS_BY_LEVEL[level]
  const deck = roofType === 'woodshake' ? 'spaced-boards' : 'plywood'

  return {
    form: roofFormOf(roofType),
    basis: basisFor(property),
    parts: {
      'ceiling': { material: 'drywall', condition: 'retained' },
      'air-sealing': { material: null, condition: 'absent' },
      'attic-insulation': batts === null ? { material: null, condition: 'absent' } : { material: batts, condition: 'worn' },
      'rafters': { material: 'lumber', condition: 'retained' },
      'radiant-barrier': { material: null, condition: 'absent' },
      'deck': { material: deck, condition: 'worn' },
      'ice-and-water': { material: null, condition: 'absent' },
      'underlayment': { material: 'felt', condition: 'worn' },
      'drip-edge': ERAS_WITH_DRIP_EDGE.has(era) ? { material: 'metal', condition: 'worn' } : { material: null, condition: 'absent' },
      'covering': { material: COVERING_BY_ROOF[roofType], condition: 'worn' },
      'ridge-vent': { material: null, condition: 'absent' },
      'gutter': { material: 'aluminum', condition: 'worn' },
    },
  }
}
