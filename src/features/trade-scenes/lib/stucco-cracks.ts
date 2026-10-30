import type { BoxSpec, HouseWall } from '@/features/trade-scenes/types'

import { WEAR_AMOUNT } from '@/features/trade-scenes/constants/wear-looks'
import { wornShare } from '@/features/trade-scenes/lib/part-state'
import { seededRandom } from '@/features/trade-scenes/lib/seeded-random'
import { wallBox } from '@/features/trade-scenes/lib/wall-boxes'

const SEGMENT = { length: [0.16, 0.3], step: 3, width: 0.011, depth: 0.004 } as const
// Keeps a crack off the window and door edges, where it would read as a gap in the frame.
const OPENING_MARGIN = 0.25
const WALL_MARGIN = 0.4

interface CrackSpec {
  wall: HouseWall
  /** The wall's outside face, from its centre line. */
  face: number
  floorY: number
  top: number
  /** At most this many per wall, drawn from Worn. */
  perWall: number
  seed: number
  wear: number
  /** Start heights are drawn from this band, and a segment that leaves it stops. */
  band?: readonly [number, number]
  /** A ceiling that varies along the wall; a crack starting above it is dropped, a segment rising above it stops. */
  under?: (along: number) => number
}

// Hairline cracks wander across a wall's outside face in short straight runs; none before Worn, and more as it fails.
export function stuccoCracks({ wall, face, floorY, top, perWall, seed, wear, band, under }: CrackSpec): BoxSpec[] {
  if (wear < WEAR_AMOUNT.worn) {
    return []
  }
  const count = Math.round(perWall * wornShare(wear))
  const random = seededRandom(seed)
  const boxes: BoxSpec[] = []
  const clear = (along: number, height: number) => wall.openings.every(opening => Math.abs(along - opening.along) > opening.width / 2 + OPENING_MARGIN
    || height < floorY + opening.sill - OPENING_MARGIN || height > floorY + opening.head + OPENING_MARGIN)
  for (let crack = 0; crack < count; crack++) {
    let along = wall.from + WALL_MARGIN + random() * (wall.to - wall.from - WALL_MARGIN * 2)
    let height = band ? band[0] + random() * (band[1] - band[0]) : floorY + 0.4 + random() * (top - floorY - 0.8)
    let heading = (random() - 0.5) * Math.PI * 0.9
    if (under && height > under(along)) {
      continue
    }
    for (let step = 0; step < SEGMENT.step; step++) {
      const length = SEGMENT.length[0] + random() * (SEGMENT.length[1] - SEGMENT.length[0])
      const toAlong = along + Math.cos(heading) * length
      const toHeight = height + Math.sin(heading) * length
      const outOfBand = band !== undefined && (toHeight < band[0] || toHeight > band[1])
      if (!clear(toAlong, toHeight) || outOfBand || (under && toHeight > under(toAlong)) || toAlong < wall.from + 0.1 || toAlong > wall.to - 0.1) {
        break
      }
      const box = wallBox(wall, [-SEGMENT.width / 2, SEGMENT.width / 2], [-length / 2, length / 2], face + SEGMENT.depth / 2, SEGMENT.depth)
      const centre = [(along + toAlong) / 2, (height + toHeight) / 2] as const
      // The box was built unrotated around the origin of its own wall frame; move it to the segment's middle and tilt it.
      boxes.push(placed(wall, box, centre, heading - Math.PI / 2))
      along = toAlong
      height = toHeight
      heading += (random() - 0.5) * 1.2
    }
  }
  return boxes
}

function placed(wall: HouseWall, box: BoxSpec, centre: readonly [number, number], tilt: number): BoxSpec {
  const [width, height, depth] = box.size
  return wall.run === 'x'
    ? { size: [width, height, depth], position: [centre[0], centre[1], box.position[2]], rotation: [0, 0, tilt] }
    : { size: [width, height, depth], position: [box.position[0], centre[1], centre[0]], rotation: [-tilt, 0, 0] }
}
