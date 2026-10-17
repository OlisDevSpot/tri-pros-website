'use client'

import type { BoxSpec } from '@/features/trade-scenes/types'
import type { FoundationType } from '@/shared/modules/construction/core/constants/enums'

import { FOUNDATION } from '@/features/trade-scenes/constants/home-details'
import { CRAWL_VENTS_X, CRAWL_VENTS_Z, HOUSE } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { framingGrid } from '@/features/trade-scenes/lib/home-roof-layout'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'

interface FoundationProps {
  foundationType: FoundationType | null
}

const UNDER_FLOOR = HOUSE.floorY - HOUSE.floorThickness
const { halfLength: L, halfDepth: D, wallThickness: T } = HOUSE

const { slabSetback: SLAB_SETBACK, vent: VENT, joistDepth: JOIST_DEPTH, girderDepth: GIRDER_DEPTH } = FOUNDATION
const SLAB: BoxSpec[] = [{ size: [L * 2 - SLAB_SETBACK * 2, UNDER_FLOOR, D * 2 - SLAB_SETBACK * 2], position: [0, UNDER_FLOOR / 2, 0] }]

// Raised: a perimeter skirt with vents around an open crawl space, left open at the cut so the void reads at once.
const SKIRT: BoxSpec[] = [
  { size: [L * 2, UNDER_FLOOR, T], position: [0, UNDER_FLOOR / 2, -D + T / 2] },
  { size: [T, UNDER_FLOOR, D * 2 - T], position: [-L + T / 2, UNDER_FLOOR / 2, T / 2] },
  { size: [T, UNDER_FLOOR, D * 2 - T], position: [L - T / 2, UNDER_FLOOR / 2, T / 2] },
]

const VENTS: BoxSpec[] = [
  ...CRAWL_VENTS_X.map(x => ({ size: [VENT.long, VENT.high, VENT.proud], position: [x, UNDER_FLOOR * 0.55, -D - VENT.proud / 2] }) as BoxSpec),
  ...CRAWL_VENTS_Z.flatMap(z => [-1, 1].map(side => ({ size: [VENT.proud, VENT.high, VENT.long], position: [side * (L + VENT.proud / 2), UNDER_FLOOR * 0.55, z] }) as BoxSpec)),
]

const CRAWL_GROUND: BoxSpec[] = [{ size: [L * 2 - T * 2, FOUNDATION.crawlGround.thickness, D * 2 - T], position: [0, FOUNDATION.crawlGround.y, T / 2] }]

const FLOOR_FRAMING: BoxSpec[] = [
  ...framingGrid(-L + T + FOUNDATION.joistInset, L - T - FOUNDATION.joistInset, HOUSE.framingSpacing).map(x => ({
    size: [HOUSE.joistWidth, JOIST_DEPTH, D * 2 - T],
    position: [x, UNDER_FLOOR - JOIST_DEPTH / 2, T / 2],
  }) as BoxSpec),
  ...FOUNDATION.girdersZ.map(z => ({
    size: [L * 2 - T * 2, GIRDER_DEPTH, FOUNDATION.girderWidth],
    position: [0, UNDER_FLOOR - JOIST_DEPTH - GIRDER_DEPTH / 2, z],
  }) as BoxSpec),
]

const PIER_HEIGHT = UNDER_FLOOR - JOIST_DEPTH - GIRDER_DEPTH
const PIERS: BoxSpec[] = FOUNDATION.girdersZ.flatMap(z => FOUNDATION.piersX.map(x => ({
  size: [FOUNDATION.pierWidth, PIER_HEIGHT, FOUNDATION.pierWidth],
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
