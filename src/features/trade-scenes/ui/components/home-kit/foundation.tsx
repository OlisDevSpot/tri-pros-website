'use client'

import type { Ref } from 'react'
import type { Group } from 'three'
import type { PartState } from '@/features/trade-scenes/lib/part-state'
import type { BoxSpec } from '@/features/trade-scenes/types'

import { FOUNDATION, FRONT_STEPS } from '@/features/trade-scenes/constants/home-details'
import { HOME_FADE_TAGS } from '@/features/trade-scenes/constants/home-fades'
import { CRAWL_VENTS_X, CRAWL_VENTS_Z, FLOOR_FRAMING, FRONT_DOOR, HOUSE, PIERS } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { thermalTag } from '@/features/trade-scenes/lib/thermal-tag'
import { CrawlInsulation } from '@/features/trade-scenes/ui/components/home-kit/crawl-insulation'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'

interface FoundationProps {
  // Spans grade to the floor's underside; the kit sets its height and stretch to the foundation's floor.
  ground: Ref<Group>
  // The raised foundation's floor insulation; a part with no material draws no batts.
  floorInsulation: PartState
}

const UNDER_FLOOR = HOUSE.floorY - HOUSE.floorThickness
const { halfLength: L, halfDepth: D, wallThickness: T } = HOUSE
const { slabSetback: SLAB_SETBACK, vent: VENT } = FOUNDATION

const SLAB: BoxSpec[] = [{ size: [L * 2 - SLAB_SETBACK * 2, UNDER_FLOOR, D * 2 - SLAB_SETBACK * 2], position: [0, UNDER_FLOOR / 2, 0] }]

// Raised: a vented perimeter skirt around an open crawl space.
const SKIRT: BoxSpec[] = [
  { size: [L * 2, UNDER_FLOOR, T], position: [0, UNDER_FLOOR / 2, -D + T / 2] },
  { size: [T, UNDER_FLOOR, D * 2 - T * 2], position: [-L + T / 2, UNDER_FLOOR / 2, 0] },
  { size: [T, UNDER_FLOOR, D * 2 - T * 2], position: [L - T / 2, UNDER_FLOOR / 2, 0] },
]
const FRONT_SKIRT: BoxSpec[] = [{ size: [L * 2, UNDER_FLOOR, T], position: [0, UNDER_FLOOR / 2, D - T / 2] }]

const CRAWL_GROUND: BoxSpec[] = [{ size: [L * 2 - T * 2, FOUNDATION.crawlGround.thickness, D * 2 - T * 2], position: [0, FOUNDATION.crawlGround.y, 0] }]

// One column per tread, the top one against the wall, so no two faces of the stair lie in the same plane.
const STEPS: BoxSpec[] = Array.from({ length: FRONT_STEPS.risers }, (_, index) => {
  const height = UNDER_FLOOR * (FRONT_STEPS.risers - index) / FRONT_STEPS.risers
  return {
    size: [FRONT_STEPS.width, height, FRONT_STEPS.tread],
    position: [FRONT_DOOR.along, height / 2, D + FRONT_STEPS.tread * (index + 0.5)],
  }
})

const VENT_Y = UNDER_FLOOR * 0.55
const VENTS: BoxSpec[] = [
  ...CRAWL_VENTS_X.map(x => ({ size: [VENT.long, VENT.high, VENT.proud], position: [x, VENT_Y, -D - VENT.proud / 2] }) as BoxSpec),
  ...CRAWL_VENTS_Z.flatMap(z => [-1, 1].map(side => ({ size: [VENT.proud, VENT.high, VENT.long], position: [side * (L + VENT.proud / 2), VENT_Y, z] }) as BoxSpec)),
]
const FRONT_VENTS: BoxSpec[] = CRAWL_VENTS_X.map(x => ({ size: [VENT.long, VENT.high, VENT.proud], position: [x, VENT_Y, D + VENT.proud / 2] }))

// Both foundations are always mounted; their fades show one. What stands on grade sits in the ground frame and grows or folds
// with the floor; the framing, piers and vents hang under the floor at fixed depths.
export function Foundation({ ground, floorInsulation }: FoundationProps) {
  return (
    <group>
      <group ref={ground}>
        <group userData={HOME_FADE_TAGS.slab}>
          <MergedBoxes boxes={SLAB} color={HOME_PALETTE.concrete} radius={0.02} castShadow receiveShadow />
        </group>
        <group userData={HOME_FADE_TAGS.raised}>
          <MergedBoxes boxes={SKIRT} color={HOME_PALETTE.crawlSkirt} radius={0.02} castShadow receiveShadow />
          <group userData={thermalTag('crawl')}>
            <MergedBoxes boxes={CRAWL_GROUND} color={HOME_PALETTE.crawlGround} roughness={1} />
          </group>
          <MergedBoxes boxes={STEPS} color={HOME_PALETTE.concrete} radius={0.015} castShadow receiveShadow />
          <group userData={HOME_FADE_TAGS.complete}>
            <MergedBoxes boxes={FRONT_SKIRT} color={HOME_PALETTE.crawlSkirt} radius={0.02} castShadow receiveShadow />
          </group>
        </group>
      </group>
      <group userData={HOME_FADE_TAGS.raised}>
        <MergedBoxes boxes={VENTS} color={HOME_PALETTE.vent} />
        <group userData={thermalTag('crawl-floor')}>
          <MergedBoxes boxes={FLOOR_FRAMING} color={HOME_PALETTE.lumber} />
          {floorInsulation.material !== null && <CrawlInsulation wear={floorInsulation.wear} />}
        </group>
        <group userData={thermalTag('crawl')}>
          <MergedBoxes boxes={PIERS} color={HOME_PALETTE.concrete} />
        </group>
        <group userData={HOME_FADE_TAGS.complete}>
          <MergedBoxes boxes={FRONT_VENTS} color={HOME_PALETTE.vent} />
        </group>
      </group>
    </group>
  )
}
