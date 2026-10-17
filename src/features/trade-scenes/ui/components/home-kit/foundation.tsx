'use client'

import type { BoxSpec } from '@/features/trade-scenes/types'
import type { FoundationType } from '@/shared/modules/construction/core/constants/enums'

import { CRAWL_VENTS_X, CRAWL_VENTS_Z, HOUSE } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { framingGrid } from '@/features/trade-scenes/lib/home-roof-layout'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'

interface FoundationProps {
  foundationType: FoundationType | null
}

const UNDER_FLOOR = HOUSE.floorY - HOUSE.floorThickness
const { halfLength: L, halfDepth: D, wallThickness: T } = HOUSE

// Set back a little under the stucco, the way the slab edge sits below the weep screed, and so the two faces never fight.
const SLAB_SETBACK = 0.015
const SLAB: BoxSpec[] = [{ size: [L * 2 - SLAB_SETBACK * 2, UNDER_FLOOR, D * 2 - SLAB_SETBACK * 2], position: [0, UNDER_FLOOR / 2, 0] }]

// Raised: a perimeter skirt with vents around an open crawl space, left open at the cut so the void reads at once.
const SKIRT: BoxSpec[] = [
  { size: [L * 2, UNDER_FLOOR, T], position: [0, UNDER_FLOOR / 2, -D + T / 2] },
  { size: [T, UNDER_FLOOR, D * 2 - T], position: [-L + T / 2, UNDER_FLOOR / 2, T / 2] },
  { size: [T, UNDER_FLOOR, D * 2 - T], position: [L - T / 2, UNDER_FLOOR / 2, T / 2] },
]

const VENT = { long: 0.38, high: 0.13, proud: 0.012 }
const VENTS: BoxSpec[] = [
  ...CRAWL_VENTS_X.map(x => ({ size: [VENT.long, VENT.high, VENT.proud], position: [x, UNDER_FLOOR * 0.55, -D - VENT.proud / 2] }) as BoxSpec),
  ...CRAWL_VENTS_Z.flatMap(z => [-1, 1].map(side => ({ size: [VENT.proud, VENT.high, VENT.long], position: [side * (L + VENT.proud / 2), UNDER_FLOOR * 0.55, z] }) as BoxSpec)),
]

const CRAWL_GROUND: BoxSpec[] = [{ size: [L * 2 - T * 2, 0.02, D * 2 - T], position: [0, 0.012, T / 2] }]

const JOIST_DEPTH = 0.2
const GIRDER_DEPTH = 0.1
const FLOOR_FRAMING: BoxSpec[] = [
  ...framingGrid(-L + T + 0.1, L - T - 0.1, HOUSE.framingSpacing).map(x => ({
    size: [HOUSE.joistWidth, JOIST_DEPTH, D * 2 - T],
    position: [x, UNDER_FLOOR - JOIST_DEPTH / 2, T / 2],
  }) as BoxSpec),
  ...[-2, 0.6, 3].map(z => ({
    size: [L * 2 - T * 2, GIRDER_DEPTH, 0.1],
    position: [0, UNDER_FLOOR - JOIST_DEPTH - GIRDER_DEPTH / 2, z],
  }) as BoxSpec),
]

const PIER_HEIGHT = UNDER_FLOOR - JOIST_DEPTH - GIRDER_DEPTH
const PIERS: BoxSpec[] = [-2, 0.6, 3].flatMap(z => [-4, -1.3, 1.3, 4].map(x => ({
  size: [0.24, PIER_HEIGHT, 0.24],
  position: [x, PIER_HEIGHT / 2, z],
}) as BoxSpec))

// Unknown draws as slab: the house sits on grade, the simpler and more common SoCal case.
export function Foundation({ foundationType }: FoundationProps) {
  if (foundationType !== 'raised') {
    return <MergedBoxes boxes={SLAB} color={HOME_PALETTE.concrete} radius={0.02} castShadow receiveShadow />
  }
  return (
    <group>
      <MergedBoxes boxes={SKIRT} color={HOME_PALETTE.crawlSkirt} radius={0.02} castShadow receiveShadow />
      <MergedBoxes boxes={VENTS} color={HOME_PALETTE.vent} />
      <MergedBoxes boxes={CRAWL_GROUND} color={HOME_PALETTE.crawlGround} roughness={1} />
      <MergedBoxes boxes={FLOOR_FRAMING} color={HOME_PALETTE.lumber} />
      <MergedBoxes boxes={PIERS} color={HOME_PALETTE.concrete} />
    </group>
  )
}
