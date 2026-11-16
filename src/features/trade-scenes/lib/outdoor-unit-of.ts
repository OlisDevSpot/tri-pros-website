import type { DrawnHvac } from '@/features/trade-scenes/types'

export type OutdoorUnitId = 'package-unit' | 'condenser' | 'mini-split-outdoor'

// The unit the equipment spot stands for on the side on show: a package unit or a condenser does the home's work, so either
// takes the spot from mini-splits beside it. Null when that side draws nothing outside.
export function outdoorUnitOf(drawn: DrawnHvac): OutdoorUnitId | null {
  if (drawn.packageUnit !== null) {
    return 'package-unit'
  }
  if (drawn.outdoor !== null) {
    return 'condenser'
  }
  return drawn.miniSplit === null ? null : 'mini-split-outdoor'
}
