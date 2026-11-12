import type { BoxSpec, StainBox, StainBoxes, TintedBoxes, Vec3 } from '@/features/trade-scenes/types'
import type { Wear } from '@/shared/modules/construction/core/constants/enums'

import { ROOF_TRIM } from '@/features/trade-scenes/constants/home-details'
import { FASCIA_CENTRE, HOUSE, RAFTER_ORIGIN_Y, ROOF_HALF_LENGTH, WALL_TOP_Y } from '@/features/trade-scenes/constants/home-geometry'
import { CUTAWAY_ROT } from '@/features/trade-scenes/constants/look-inside'
import { WEAR_LOOKS } from '@/features/trade-scenes/constants/wear-looks'
import { gutterFrontRun } from '@/features/trade-scenes/lib/gable-gutter-boxes'
import { FRONT_STAIN_WALL } from '@/features/trade-scenes/lib/painted-surface-stains'
import { seededRandom } from '@/features/trade-scenes/lib/seeded-random'
import { wallBox } from '@/features/trade-scenes/lib/wall-boxes'

const { streaks: STREAKS, pulled: PULLED, overflow: OVERFLOW } = WEAR_LOOKS.gutter
const { fascia: FASCIA } = ROOF_TRIM
// A working number, set by shot: a streak is a hair thick and stands a hair off the gutter's face, and keeps this far in from
// a segment's ends, so it never hangs over a joint.
const STREAK_THICKNESS = 0.003
const STREAK_GAP = 0.001
const STREAK_END_MARGIN = 0.02
const STREAK_SEED = 23
// One list for every step, so a heavier step keeps every streak a lighter one drew and adds more.
const random = seededRandom(STREAK_SEED)
const STREAK_XS = Array.from({ length: STREAKS.count.failing }, () => -ROOF_HALF_LENGTH + random() * ROOF_HALF_LENGTH * 2)

// A stain lies a hair proud of the stucco's face, as the paint's own do, and the fascia's stands clear of a replaced board, which is
// set proud of the old one. A working number, set by shot.
const WALL_FACE = HOUSE.wallThickness / 2 + 0.002
const FASCIA_FACE = FASCIA.thickness / 2 + CUTAWAY_ROT.lift + 0.001
// The fascia's centre turned out of its slope's frame onto the front eave.
const [SIN, COS] = [Math.sin(HOUSE.pitch), Math.cos(HOUSE.pitch)]
const FASCIA_Y = RAFTER_ORIGIN_Y + FASCIA_CENTRE[0] * SIN + FASCIA_CENTRE[1] * COS
const FASCIA_Z = HOUSE.halfDepth - (FASCIA_CENTRE[0] * COS - FASCIA_CENTRE[1] * SIN)
const OVERFLOW_ALONG = [ROOF_HALF_LENGTH - PULLED.length / 2 - OVERFLOW.width / 2, ROOF_HALF_LENGTH - PULLED.length / 2 + OVERFLOW.width / 2] as const

// A box's turn, applied as three applies a box's: about z, then y, then x.
function turned([x, y, z]: Vec3, [rx, ry, rz]: readonly [number, number, number]): Vec3 {
  const [x1, y1] = [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz)]
  const [x2, z2] = [x1 * Math.cos(ry) + z * Math.sin(ry), -x1 * Math.sin(ry) + z * Math.cos(ry)]
  return [x2, y1 * Math.cos(rx) - z2 * Math.sin(rx), y1 * Math.sin(rx) + z2 * Math.cos(rx)]
}

// The streak at `x` on whichever segment of the run it falls on, turned with the segment so it lies flat on a sagged or pulled
// face.
function streakOn(segments: readonly BoxSpec[], x: number): BoxSpec | null {
  const segment = segments.find(({ size, position }) => x >= position[0] - size[0] / 2 && x <= position[0] + size[0] / 2)
  if (!segment) {
    return null
  }
  const { size, position, rotation = [0, 0, 0] } = segment
  const reach = size[0] / 2 - STREAKS.width / 2 - STREAK_END_MARGIN
  const along = Math.min(Math.max(x - position[0], -reach), reach)
  const offset = turned([along, 0, size[2] / 2 + STREAK_GAP + STREAK_THICKNESS / 2], rotation)
  return {
    size: [STREAKS.width, size[1], STREAK_THICKNESS],
    position: [position[0] + offset[0], position[1] + offset[1], position[2] + offset[2]],
    rotation,
  }
}

// The streaks down each front run. The back run is never seen from the front, so it stays clean.
export function gutterMarks(wear: Wear): { kept: TintedBoxes[], complete: TintedBoxes[] } {
  const run = gutterFrontRun(wear)
  const xs = STREAK_XS.slice(0, STREAKS.count[wear])
  const on = (segments: readonly BoxSpec[]) => xs.map(x => streakOn(segments, x)).filter(streak => streak !== null)
  return {
    kept: [{ boxes: on(run.kept), color: STREAKS.color }],
    complete: [{ boxes: on(run.complete), color: STREAKS.color }],
  }
}

// A failing gutter's overflow stain on the fascia under its pulled end.
export function gutterFasciaStains(wear: Wear): StainBoxes[] {
  if (wear !== 'failing') {
    return []
  }
  const fascia: StainBox = {
    size: [OVERFLOW.width, FASCIA.height, 0],
    position: [(OVERFLOW_ALONG[0] + OVERFLOW_ALONG[1]) / 2, FASCIA_Y, FASCIA_Z + FASCIA_FACE],
  }
  return [{ cell: 'streak', boxes: [fascia], color: STREAKS.color, alpha: OVERFLOW.alpha }]
}

// The overflow's stain down the front wall under the pulled end, to the floor. The front wall draws only on the Complete house,
// so it is drawn with the wall's own stains rather than with the gutter. Cut at the wall's end, it shows only its share of the
// shape rather than the whole squeezed in.
export function gutterWallStains(wear: Wear): StainBoxes[] {
  if (wear !== 'failing') {
    return []
  }
  const [from, to] = [Math.max(OVERFLOW_ALONG[0], FRONT_STAIN_WALL.from), Math.min(OVERFLOW_ALONG[1], FRONT_STAIN_WALL.to)]
  const share = (at: number) => (at - OVERFLOW_ALONG[0]) / OVERFLOW.width
  const box: StainBox = { ...wallBox(FRONT_STAIN_WALL, [from, to], [HOUSE.floorY, WALL_TOP_Y], WALL_FACE, 0), u: [share(from), share(to)] }
  return [{ cell: 'streak', boxes: [box], color: STREAKS.color, alpha: OVERFLOW.alpha }]
}
