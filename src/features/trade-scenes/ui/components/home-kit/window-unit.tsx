'use client'

import type { BoxSpec } from '@/features/trade-scenes/types'

import { EQUIPMENT, HOUSE, HOUSE_WALLS } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'

const WINDOW = HOUSE_WALLS.left.openings[0]
const [width, height, depth] = EQUIPMENT.windowUnit.size
// Most of the box hangs outside, the way a window unit sits on the sill with its condenser to the street.
const OUTSIDE_SHARE = 0.62
const CENTRE_X = -HOUSE.halfLength - depth * (OUTSIDE_SHARE - 0.5)
const Y = HOUSE.floorY + WINDOW.sill + height / 2 + 0.01
const OUTER_FACE = CENTRE_X - depth / 2

const BODY: BoxSpec[] = [{ size: [depth, height, width], position: [CENTRE_X, Y, WINDOW.along] }]
const GRILLE: BoxSpec[] = Array.from({ length: 6 }, (_, index) => ({
  size: [0.012, height * 0.7, 0.018],
  position: [OUTER_FACE - 0.004, Y, WINDOW.along - width * 0.3 + index * width * 0.12],
}))

// A portable unit in the bedroom's side window, seen from the side yard.
export function WindowUnit() {
  return (
    <group>
      <MergedBoxes boxes={BODY} color={HOME_PALETTE.unit} radius={0.03} roughness={0.6} castShadow />
      <MergedBoxes boxes={GRILLE} color={HOME_PALETTE.unitGrille} />
    </group>
  )
}
