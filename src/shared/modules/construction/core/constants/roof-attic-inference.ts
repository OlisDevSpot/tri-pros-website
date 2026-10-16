import type { YearBuiltRange } from '@/shared/constants/enums/customers'
import type { InsulationLevel, RoofType } from '@/shared/modules/construction/core/constants/enums'

import { roofTypes } from '@/shared/modules/construction/core/constants/enums'

export const BATTS_BY_LEVEL = { low: 'batts-r11', medium: 'batts-r19', high: 'batts-r30' } as const satisfies Record<InsulationLevel, string>

export const COVERING_BY_ROOF = { shingle: 'shingle', tile: 'tile', flat: 'membrane', metal: 'shingle', woodshake: 'shingle' } as const satisfies Record<RoofType, string>

// Metal and wood shake have no drawing yet, so they draw as the nearest covering; a roof is drawn exactly only when it is not listed here.
const NEAREST_DRAWN_ROOFS: readonly RoofType[] = ['metal', 'woodshake']
export const EXACT_ROOFS: readonly RoofType[] = roofTypes.filter(roofType => !NEAREST_DRAWN_ROOFS.includes(roofType))

// Drip edge became standard practice in the late 1970s.
export const ERAS_WITH_DRIP_EDGE: ReadonlySet<YearBuiltRange> = new Set<YearBuiltRange>(['1978-1998', '1998-2014', 'Post-2014'])
