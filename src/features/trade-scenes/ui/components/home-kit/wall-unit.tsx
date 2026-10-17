'use client'

import type { BoxSpec } from '@/features/trade-scenes/types'

import { EQUIPMENT, HOUSE } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'

const { z, y, size: [depth, height, width], outside } = EQUIPMENT.wallUnit
const OUTER_FACE = -HOUSE.halfLength - outside
const INNER_FACE = OUTER_FACE + depth

const BODY: BoxSpec[] = [{ size: [depth, height, width], position: [OUTER_FACE + depth / 2, y, z] }]
// Fins on the outside where the heat leaves; louvres across the lower half inside, where the air comes out.
const SLATS: BoxSpec[] = [
  ...Array.from({ length: 7 }, (_, index) => ({
    size: [0.012, height * 0.72, 0.016] as const,
    position: [OUTER_FACE - 0.004, y, z - width * 0.36 + index * width * 0.12] as const,
  })),
  ...Array.from({ length: 4 }, (_, index) => ({
    size: [0.016, 0.014, width * 0.8] as const,
    position: [INNER_FACE + 0.004, y - height * 0.32 + index * 0.045, z] as const,
  })),
]

// A through-the-wall unit in the bedroom's side wall.
export function WallUnit() {
  return (
    <group>
      <MergedBoxes boxes={BODY} color={HOME_PALETTE.unit} radius={0.03} roughness={0.6} castShadow />
      <MergedBoxes boxes={SLATS} color={HOME_PALETTE.unitGrille} />
    </group>
  )
}
