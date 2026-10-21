import type { SavingsCategory } from '@/features/trade-scenes/types'
import type { Weather } from '@/shared/modules/construction/core/types'

// Normal and summer run the AC on electric, winter the furnace on gas; rain moves no bill.
export const SAVINGS_CATEGORY_BY_WEATHER = {
  normal: 'electric',
  summer: 'electric',
  winter: 'gas',
  rain: null,
} as const satisfies Record<Weather, SavingsCategory | null>
