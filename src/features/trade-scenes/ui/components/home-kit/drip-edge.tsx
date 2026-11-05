'use client'

import type { PartState } from '@/features/trade-scenes/lib/part-state'

import { ROOF_TRIM } from '@/features/trade-scenes/constants/home-details'
import { EAVE_RUN, FASCIA_CENTRE, HOUSE } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { systemPartTag } from '@/features/trade-scenes/lib/system-part-tag'
import { thermalTag } from '@/features/trade-scenes/lib/thermal-tag'
import { wornColor } from '@/features/trade-scenes/ui/lib/worn-color'
import { Slab } from '@/shared/components/scene/ui/slab'

interface DripEdgeProps {
  /** The run along the eave, in the slope's own z. */
  zFrom: number
  zTo: number
  dripEdge: PartState
}

const { deckThickness: DECK, pitch } = HOUSE
const { fascia: FASCIA } = ROOF_TRIM
// The metal's gauge, its flange up the deck and its lip down the fascia's face, which fits inside the gutter's standoff.
// Working numbers, set by eye.
const SHEET = 0.004
const FLANGE = 0.07
const LIP = 0.05

// In a slope's own frame: the flange lies on the deck's eave edge, and the lip hangs plumb over the top of the fascia.
export function DripEdge({ zFrom, zTo, dripEdge }: DripEdgeProps) {
  if (dripEdge.material === null) {
    return null
  }
  const run = zTo - zFrom
  const zMid = (zFrom + zTo) / 2
  const colour = wornColor(HOME_PALETTE.gutter, HOME_PALETTE.gutterWorn, dripEdge.wear)
  return (
    <group userData={thermalTag(null, 'drip-edge')}>
      <group userData={systemPartTag('drip-edge')}>
        <Slab size={[FLANGE, SHEET, run]} position={[-EAVE_RUN + FLANGE / 2, DECK + SHEET / 2, zMid]} color={colour} roughness={0.45} metalness={0.6} />
        <group position={[FASCIA_CENTRE[0], FASCIA_CENTRE[1], 0]} rotation={[0, 0, -pitch]}>
          <Slab size={[SHEET, LIP, run]} position={[-(FASCIA.thickness + SHEET) / 2, (FASCIA.height - LIP) / 2, zMid]} color={colour} roughness={0.45} metalness={0.6} />
        </group>
      </group>
    </group>
  )
}
