import type { InsulationLevel, RoofType } from '@/shared/modules/construction/core/constants/enums'
import type { Basis, ExistingConditions, PropertyProfile } from '@/shared/modules/construction/core/types'

import { ERA_FALLBACK, INSULATION_BY_ERA } from '@/shared/modules/construction/core/constants/era-defaults'

const BATTS_BY_LEVEL = { low: 'batts-r11', medium: 'batts-r19', high: 'batts-r30' } as const satisfies Record<InsulationLevel, string>

// Metal and wood shake have no drawing yet, so they draw as the nearest covering and the basis drops to era-typical.
const COVERING_BY_ROOF = { shingle: 'shingle', tile: 'tile', flat: 'membrane', metal: 'shingle', woodshake: 'shingle' } as const satisfies Record<RoofType, string>
const EXACT_ROOFS: readonly RoofType[] = ['shingle', 'tile', 'flat']

// Drip edge became standard practice in the late 1970s.
const ERAS_WITH_DRIP_EDGE = new Set(['1978-1998', '1998-2014', 'Post-2014'])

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
  const level = property.insulationLevel ?? INSULATION_BY_ERA[era]
  const deck = era === 'Pre-1950' || roofType === 'woodshake' ? 'spaced-boards' : 'plywood'

  return {
    form: roofType === 'flat' ? 'low-slope' : 'pitched',
    basis: basisFor(property),
    parts: {
      'ceiling': { material: 'drywall', condition: 'retained' },
      'air-sealing': { material: null, condition: 'absent' },
      'attic-insulation': { material: BATTS_BY_LEVEL[level], condition: 'worn' },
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
