import type { GroundLayer, GroundMaterialId, LotLayout } from '@/features/trade-scenes/types'
import type { Wear } from '@/shared/modules/construction/core/constants/enums'

import { GROUND_MATERIALS, GROUND_WEAR_INDEX, PROPOSED_KEEP } from '@/features/trade-scenes/constants/ground-materials'
import { groundMaterialAt } from '@/features/trade-scenes/lib/ground-material-at'
import { groundWearAt } from '@/features/trade-scenes/lib/ground-wear-at'

export interface GroundStripKey {
  material: GroundMaterialId
  wear: Wear | null
}

// One more than the highest wear index, so material and wear pack into one sortable number.
const WEAR_SLOTS = GROUND_WEAR_INDEX.failing + 1

// What the build installs is New; ground the build keeps shows its Today wear.
export function shownGround(lot: LotLayout, layer: GroundLayer, i: number): { material: number, wear: number } {
  if (layer === 'proposed' && lot.proposed[i] !== PROPOSED_KEEP) {
    return { material: lot.proposed[i], wear: GROUND_WEAR_INDEX.new }
  }
  return { material: lot.existing[i], wear: lot.wear[i] }
}

// New looks as Good does, and a wearing tile with no wear set reads Good.
export function drawnWear(id: GroundMaterialId, wear: number): number {
  return GROUND_MATERIALS[id].wears ? Math.max(wear, GROUND_WEAR_INDEX.good) : 0
}

// Sod at Good is left out: the ground strip is the lawn.
export function groundStripKeys(lot: LotLayout, layer: GroundLayer, mask: Uint8Array): readonly GroundStripKey[] {
  const pairs = new Set<number>()
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] === 1) {
      continue
    }
    const shown = shownGround(lot, layer, i)
    const id = groundMaterialAt(shown.material)
    if (id === null) {
      continue
    }
    const wear = drawnWear(id, shown.wear)
    if (id === 'sod' && wear === GROUND_WEAR_INDEX.good) {
      continue
    }
    pairs.add(shown.material * WEAR_SLOTS + wear)
  }
  return [...pairs].sort((a, b) => a - b).map(pair => ({
    material: groundMaterialAt(Math.floor(pair / WEAR_SLOTS))!,
    wear: groundWearAt(pair % WEAR_SLOTS),
  }))
}
