import type { BoxSpec, StainBoxes } from '@/features/trade-scenes/types'

import { COVERING_DIRT, FLAT_DIRT } from '@/features/trade-scenes/constants/covering-wear'
import { seededRandom } from '@/features/trade-scenes/lib/seeded-random'

const between = (random: () => number, [low, high]: readonly [number, number]) => low + (high - low) * random()

// Soft tan patches lying on a flat roof's membrane boxes, whose tops are at `top`. Each box draws from its own stream and
// every patch takes the same draws in the same order, so a heavier level only adds patches to the lighter level's.
export function flatRoofDirtLists(membrane: readonly BoxSpec[], top: number, share: number, seed: number): StainBoxes[] {
  const boxes = membrane.flatMap((box, index) => {
    const random = seededRandom(seed + index * 101)
    const [sizeX, , sizeZ] = box.size
    const count = Math.round(sizeX * sizeZ * FLAT_DIRT.spotsPerSquareMetre * share)
    return Array.from({ length: count }, () => {
      const width = Math.min(between(random, FLAT_DIRT.width), sizeX)
      const depth = Math.min(width * between(random, FLAT_DIRT.aspect), sizeZ)
      const x = box.position[0] + (random() - 0.5) * (sizeX - width)
      const z = box.position[2] + (random() - 0.5) * (sizeZ - depth)
      return { size: [width, FLAT_DIRT.thickness, depth], position: [x, top + FLAT_DIRT.thickness / 2, z] } satisfies BoxSpec
    })
  })
  return boxes.length === 0 ? [] : [{ cell: 'blotch', boxes, color: COVERING_DIRT.color, alpha: Math.min(1, FLAT_DIRT.alpha * share) }]
}
