'use client'

import type { PartState } from '@/features/trade-scenes/lib/part-state'
import type { BoxSpec } from '@/features/trade-scenes/types'

import { useMemo } from 'react'

import { DOWNSPOUTS, HOUSE, LOW_SLOPE, LOW_SLOPE_DECK_Y, WALL_TOP_Y } from '@/features/trade-scenes/constants/home-geometry'
import { COVERING_COLORS, HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { thermalTag } from '@/features/trade-scenes/lib/thermal-tag'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'

interface LowSlopeRoofProps {
  covering: PartState
  deck: PartState
  gutter: PartState
}

const { halfLength: L, halfDepth: D, wallThickness: T, deckThickness: DECK, cutX } = HOUSE
const MEMBRANE_Y = LOW_SLOPE_DECK_Y + DECK
const PARAPET_TOP = LOW_SLOPE_DECK_Y + LOW_SLOPE.parapet
const PARAPET_HEIGHT = PARAPET_TOP - WALL_TOP_Y

// Kept over the back half and over the kitchen; cut away over the rest so the thin joist space reads at the cut edges.
function roofArea(y: number, height: number): BoxSpec[] {
  return [
    { size: [L * 2, height, D], position: [0, y + height / 2, -D / 2] },
    { size: [L - cutX, height, D], position: [(L + cutX) / 2, y + height / 2, D / 2] },
  ]
}

const DECK_BOXES = roofArea(LOW_SLOPE_DECK_Y, DECK)
const MEMBRANE_BOXES = roofArea(MEMBRANE_Y, LOW_SLOPE.membraneThickness)

const PARAPETS: BoxSpec[] = [
  { size: [L * 2, PARAPET_HEIGHT, T], position: [0, WALL_TOP_Y + PARAPET_HEIGHT / 2, -D + T / 2] },
  { size: [T, PARAPET_HEIGHT, D * 2 - T], position: [L - T / 2, WALL_TOP_Y + PARAPET_HEIGHT / 2, T / 2] },
  { size: [T, PARAPET_HEIGHT, D - T], position: [-L + T / 2, WALL_TOP_Y + PARAPET_HEIGHT / 2, -D / 2 + T / 2] },
]

const COPING_WIDTH = T + 0.05
const COPING: BoxSpec[] = [
  { size: [L * 2 + 0.05, LOW_SLOPE.coping, COPING_WIDTH], position: [0, PARAPET_TOP + LOW_SLOPE.coping / 2, -D + T / 2] },
  { size: [COPING_WIDTH, LOW_SLOPE.coping, D * 2], position: [L - T / 2, PARAPET_TOP + LOW_SLOPE.coping / 2, 0] },
  { size: [COPING_WIDTH, LOW_SLOPE.coping, D], position: [-L + T / 2, PARAPET_TOP + LOW_SLOPE.coping / 2, -D / 2] },
  // The kept front edge has no parapet over the open front, only a fascia.
  { size: [L - cutX, LOW_SLOPE.joistSpace + DECK, 0.035], position: [(L + cutX) / 2, WALL_TOP_Y + (LOW_SLOPE.joistSpace + DECK) / 2, D + 0.018] },
]

// Rolled roofing goes down in strips; the laps read as faint seams across the membrane.
const SEAM_SPACING = 0.9
const SEAMS: BoxSpec[] = Array.from({ length: Math.floor((D * 2) / SEAM_SPACING) }, (_, index) => -D + T + SEAM_SPACING * (index + 0.5))
  .flatMap((z) => {
    const from = z < 0 ? -L + T : cutX
    return [{ size: [L - T - from, 0.004, 0.035], position: [(L - T + from) / 2, MEMBRANE_Y + LOW_SLOPE.membraneThickness + 0.002, z] } as BoxSpec]
  })

// A worn flat roof shows blisters and patched spots where water has sat.
const PATCHES: BoxSpec[] = [
  [-4.2, -2.6, 0.9],
  [-1.1, -1.2, 0.6],
  [1.7, -3, 1.1],
  [3.6, 1.6, 0.8],
  [4.8, -0.6, 0.5],
  [-3, -0.6, 0.7],
].map(([x, z, size]) => ({ size: [size, 0.006, size * 0.7], position: [x, MEMBRANE_Y + LOW_SLOPE.membraneThickness + 0.003, z] }))

const DRAIN_SIZE = DOWNSPOUTS.lowSlope.size
const DRAINS: BoxSpec[] = DOWNSPOUTS.lowSlope.at.flatMap(([x, z]) => [
  { size: [0.24, 0.12, T + 0.16], position: [x, MEMBRANE_Y + 0.08, -D + T / 2 - 0.04] },
  { size: [DRAIN_SIZE, MEMBRANE_Y, DRAIN_SIZE], position: [x, MEMBRANE_Y / 2, z] },
])

export function LowSlopeRoof({ covering, deck, gutter }: LowSlopeRoofProps) {
  const colours = COVERING_COLORS[covering.material ?? 'membrane'] ?? COVERING_COLORS.membrane
  const membrane = covering.worn ? colours.worn : colours.new
  const patches = useMemo(() => (covering.worn ? PATCHES : []), [covering.worn])

  return (
    <group>
      <group userData={thermalTag(null, 'deck')}>
        <MergedBoxes boxes={DECK_BOXES} color={deck.worn ? HOME_PALETTE.plywoodWorn : HOME_PALETTE.plywood} castShadow />
      </group>
      <group userData={thermalTag(null, 'covering')}>
        <MergedBoxes boxes={MEMBRANE_BOXES} color={membrane} roughness={covering.worn ? 0.95 : 0.75} />
        <MergedBoxes boxes={SEAMS} color={membrane} roughness={1} />
        {patches.length > 0 && <MergedBoxes boxes={patches} color={HOME_PALETTE.felt} radius={0.002} roughness={1} />}
      </group>
      {/* The parapets are the walls carried up, so they read as the walls do. */}
      <group userData={thermalTag('exterior')}>
        <MergedBoxes boxes={PARAPETS} color={HOME_PALETTE.stucco} radius={0.03} castShadow receiveShadow />
        <MergedBoxes boxes={COPING} color={HOME_PALETTE.trim} radius={0.015} roughness={0.7} />
      </group>
      {gutter.material !== null && (
        <group userData={thermalTag(null, 'gutter')}>
          <MergedBoxes boxes={DRAINS} color={gutter.worn ? HOME_PALETTE.gutterWorn : HOME_PALETTE.gutter} radius={0.02} roughness={0.55} />
        </group>
      )}
    </group>
  )
}
