'use client'

import type { Ref } from 'react'
import type { Group } from 'three'
import type { PartState } from '@/features/trade-scenes/lib/part-state'
import type { BoxSpec, HouseWall, PaintLook } from '@/features/trade-scenes/types'

import { useMemo } from 'react'

import { FOUNDATION, FRONT_STEPS } from '@/features/trade-scenes/constants/home-details'
import { HOME_FADE_TAGS } from '@/features/trade-scenes/constants/home-fades'
import { CRAWL_VENT_BOXES, FLOOR_FRAMING, FRONT_CRAWL_VENT_BOXES, FRONT_DOOR, HOUSE, PIERS } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { PAINT_WEAR_SHARE } from '@/features/trade-scenes/constants/paint-wear'
import { WEAR_LOOKS } from '@/features/trade-scenes/constants/wear-looks'
import { FOUNDATION_FRONT_WALL, FOUNDATION_WALLS, RAISED_GROUND_STRETCH } from '@/features/trade-scenes/lib/foundation-walls'
import { stuccoCracks } from '@/features/trade-scenes/lib/stucco-cracks'
import { thermalTag } from '@/features/trade-scenes/lib/thermal-tag'
import { CrawlInsulation } from '@/features/trade-scenes/ui/components/home-kit/crawl-insulation'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'
import { PaintMarks } from '@/features/trade-scenes/ui/components/home-kit/paint-marks'

interface FoundationProps {
  // Spans grade to the floor's underside; the kit sets its height and stretch to the foundation's floor.
  ground: Ref<Group>
  // The raised foundation's floor insulation; a part with no material draws no batts.
  floorInsulation: PartState
  // The raised foundation's skirt is painted with the walls, so it wears their paint.
  paint: PaintLook
  thermal: boolean
}

const UNDER_FLOOR = HOUSE.floorY - HOUSE.floorThickness
const { halfLength: L, halfDepth: D, wallThickness: T } = HOUSE
const { slabSetback: SLAB_SETBACK } = FOUNDATION
// A working number, tuned by eye: the skirt is under a third of the wall's height, so it carries fewer cracks.
const SKIRT_CRACKS = 3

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

// Both foundations are always mounted; their fades show one. What stands on grade sits in the ground frame and grows or folds
// with the floor; the framing, piers and vents hang under the floor at fixed depths.
export function Foundation({ ground, floorInsulation, paint, thermal }: FoundationProps) {
  const crackShare = PAINT_WEAR_SHARE[paint.paintWear.cracks]
  const marks = useMemo(() => {
    const crack = (wall: HouseWall, seed: number) => [{
      boxes: stuccoCracks({ wall, face: T / 2, floorY: 0, top: UNDER_FLOOR, perWall: SKIRT_CRACKS, seed, share: crackShare, band: [0, UNDER_FLOOR], stretch: RAISED_GROUND_STRETCH }),
      color: WEAR_LOOKS.paint.crackColor,
    }]
    return {
      kept: [...crack(FOUNDATION_WALLS.back, 61), ...crack(FOUNDATION_WALLS.left, 62), ...crack(FOUNDATION_WALLS.right, 63)],
      front: crack(FOUNDATION_FRONT_WALL, 65),
    }
  }, [crackShare])

  return (
    <group>
      <group ref={ground}>
        <group userData={HOME_FADE_TAGS.slab}>
          <MergedBoxes boxes={SLAB} color={HOME_PALETTE.concrete} radius={0.02} castShadow receiveShadow />
        </group>
        <group userData={HOME_FADE_TAGS.raised}>
          <MergedBoxes boxes={SKIRT} color={paint.color} radius={0.02} castShadow receiveShadow />
          <PaintMarks lists={marks.kept} thermal={thermal} />
          <group userData={thermalTag('crawl')}>
            <MergedBoxes boxes={CRAWL_GROUND} color={HOME_PALETTE.crawlGround} roughness={1} />
          </group>
          <MergedBoxes boxes={STEPS} color={HOME_PALETTE.concrete} radius={0.015} castShadow receiveShadow />
          <group userData={HOME_FADE_TAGS.complete}>
            <MergedBoxes boxes={FRONT_SKIRT} color={paint.color} radius={0.02} castShadow receiveShadow />
            <PaintMarks lists={marks.front} thermal={thermal} />
          </group>
        </group>
      </group>
      <group userData={HOME_FADE_TAGS.raised}>
        <MergedBoxes boxes={CRAWL_VENT_BOXES} color={HOME_PALETTE.vent} />
        <group userData={thermalTag('crawl-floor')}>
          <MergedBoxes boxes={FLOOR_FRAMING} color={HOME_PALETTE.lumber} />
          {floorInsulation.material !== null && <CrawlInsulation wear={floorInsulation.wear} />}
        </group>
        <group userData={thermalTag('crawl')}>
          <MergedBoxes boxes={PIERS} color={HOME_PALETTE.concrete} />
        </group>
        <group userData={HOME_FADE_TAGS.complete}>
          <MergedBoxes boxes={FRONT_CRAWL_VENT_BOXES} color={HOME_PALETTE.vent} />
        </group>
      </group>
    </group>
  )
}
