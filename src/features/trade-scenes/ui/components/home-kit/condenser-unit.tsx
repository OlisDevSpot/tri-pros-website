'use client'

import type { BoxSpec } from '@/features/trade-scenes/types'

import { CONDENSER_PLACEMENT } from '@/features/trade-scenes/constants/home-furnishings'
import { EQUIPMENT, HOUSE } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { FurniturePiece } from '@/features/trade-scenes/ui/components/home-kit/furniture-piece'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'

const [x, , z] = EQUIPMENT.condenser.position
const [padWidth, padHeight, padDepth] = EQUIPMENT.condenser.pad
const PAD: BoxSpec[] = [{ size: [padWidth, padHeight, padDepth], position: [x, padHeight / 2, z] }]

// The insulated line set runs from the unit into the wall at knee height.
const LINE_Y = 0.42
const LINE_FROM = x + padWidth / 2 - 0.15
const LINE_SET: BoxSpec[] = [
  { size: [-HOUSE.halfLength - LINE_FROM, 0.05, 0.05], position: [(LINE_FROM - HOUSE.halfLength) / 2, LINE_Y, z + 0.32] },
  { size: [0.05, LINE_Y - padHeight, 0.05], position: [LINE_FROM, (LINE_Y + padHeight) / 2, z + 0.32] },
]

export function CondenserUnit() {
  return (
    <group>
      <MergedBoxes boxes={PAD} color={HOME_PALETTE.concrete} radius={0.02} receiveShadow />
      <MergedBoxes boxes={LINE_SET} color={HOME_PALETTE.felt} radius={0.02} />
      <FurniturePiece placement={CONDENSER_PLACEMENT} />
    </group>
  )
}
