import type { PartState } from '@/features/trade-scenes/lib/part-state'
import type { PaintLook } from '@/features/trade-scenes/types'

import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { WEAR_LOOKS } from '@/features/trade-scenes/constants/wear-looks'
import { wornColor } from '@/features/trade-scenes/ui/lib/worn-color'

// Walls, gables and parapets are one painted surface, so they all read this one look.
export function paintLook(paint: PartState): PaintLook {
  return { color: wornColor(paint.material === 'cool' ? HOME_PALETTE.paintCool : HOME_PALETTE.stucco, WEAR_LOOKS.paint.chalk, paint.wear), wear: paint.wear }
}
