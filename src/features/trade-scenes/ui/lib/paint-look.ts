import type { PartState } from '@/features/trade-scenes/lib/part-state'
import type { PaintHexes, PaintLook, PaintWear } from '@/features/trade-scenes/types'

import { PAINT_WEAR_START } from '@/features/trade-scenes/constants/paint-wear'
import { WEAR_LOOKS } from '@/features/trade-scenes/constants/wear-looks'
import { wornColor } from '@/features/trade-scenes/ui/lib/worn-color'

// Walls, gables, parapets, the raised foundation wall and the trim are painted surfaces, so they all read this one look. New paint,
// and the paint a Tri Pros build installs, shows no paint wear whatever levels were recorded. The caller decides the colours.
export function paintLook(paint: PartState, paintWear: PaintWear, hexes: PaintHexes): PaintLook {
  return {
    color: wornColor(hexes.body, WEAR_LOOKS.paint.chalk, paint.wear),
    trim: wornColor(hexes.trim, WEAR_LOOKS.paint.chalk, paint.wear),
    wear: paint.wear,
    paintWear: paint.wear === 0 ? PAINT_WEAR_START.new : paintWear,
  }
}
