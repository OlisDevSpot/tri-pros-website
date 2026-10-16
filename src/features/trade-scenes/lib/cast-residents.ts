import type { ResidentSpec, TradeSceneInputs } from '@/features/trade-scenes/types'

import { CAST_SIZES, CHILD_AGE, HOUSEHOLD_CAST, RELATIVES_OTHER_GENERATION, RESIDENT_AGE_BY_GROUP, UNKNOWN_HOUSEHOLD_CAST, UNKNOWN_RESIDENT_AGE } from '@/features/trade-scenes/constants/residents'

export function castResidents(household: TradeSceneInputs['household']): ResidentSpec[] {
  const cast = household.type === null ? UNKNOWN_HOUSEHOLD_CAST : HOUSEHOLD_CAST[household.type]
  const age = household.ageGroup === null ? UNKNOWN_RESIDENT_AGE : RESIDENT_AGE_BY_GROUP[household.ageGroup]
  const { adults, children } = CAST_SIZES[cast]

  const residents: ResidentSpec[] = Array.from({ length: adults }, (_, index) => ({ id: `adult-${index + 1}`, role: 'adult', age }))
  if (cast === 'relatives') {
    residents.push({ id: `adult-${adults + 1}`, role: 'adult', age: RELATIVES_OTHER_GENERATION[age] })
  }
  for (let index = 0; index < children; index++) {
    residents.push({ id: `child-${index + 1}`, role: 'child', age: CHILD_AGE })
  }
  return residents
}
