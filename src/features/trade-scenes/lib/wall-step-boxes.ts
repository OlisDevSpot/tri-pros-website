import type { BoxSpec, SystemPartId, WallBand, WallPartId } from '@/features/trade-scenes/types'

import { HOUSE } from '@/features/trade-scenes/constants/home-geometry'
import { LOOK_INSIDE_WALL, STEP_DEPTHS } from '@/features/trade-scenes/constants/look-inside'
import { WALL_BANDS, WALL_PART_LOOKS, WALL_STUDS } from '@/features/trade-scenes/constants/system-part-looks'
import { clipBoxes, stepCutBack } from '@/features/trade-scenes/lib/step-cut-back'
import { wallBox } from '@/features/trade-scenes/lib/wall-boxes'

type WallForm = keyof typeof WALL_BANDS

const { wall, opening } = LOOK_INSIDE_WALL
const START = opening.along - opening.width / 2
// The patch's front end, toward the street and the camera, which its steps are cut back from.
export const WALL_PATCH_END = opening.along + opening.width / 2
export const WALL_PATCH_HEIGHT = [HOUSE.floorY + opening.sill, HOUSE.floorY + opening.head] as const
const ALONG = wall.run === 'z' ? 2 : 0
const WALL_PART_IDS = Object.keys(WALL_PART_LOOKS) as WallPartId[]
const BAND_IDS = Object.keys(WALL_BANDS.stucco) as WallBand[]

// The shown wall parts outside in, and the form they show: a siding home's siding in place of the stucco's coats.
export function wallSteps(shown: Iterable<SystemPartId>): { form: WallForm, order: WallPartId[] } {
  const ids = new Set(shown)
  const form = ids.has('siding') ? 'siding' : 'stucco'
  return { form, order: WALL_PART_IDS.filter(id => ids.has(id) && WALL_BANDS[form][WALL_PART_LOOKS[id].band] > 0) }
}

// A band's middle and depth across the wall, measured outward from the wall's centre line as `wallBox` takes them.
export function wallBand(form: WallForm, band: WallBand): { offset: number, depth: number } {
  const depths = WALL_BANDS[form]
  const outside = BAND_IDS.slice(0, BAND_IDS.indexOf(band)).reduce((sum, id) => sum + depths[id], 0)
  return { offset: HOUSE.wallThickness / 2 - outside - depths[band] / 2, depth: depths[band] }
}

// The spans along the patch the studs stand on, laid on their centres from the one that stands in the middle of the studs'
// own strip once the steps are fully open, so a stud always shows there.
function studSpans(order: readonly WallPartId[]): (readonly [number, number])[] {
  const index = order.indexOf('studs')
  const anchor = WALL_PATCH_END - stepCutBack(index, order.length, 1, STEP_DEPTHS.walls) - STEP_DEPTHS.walls / 2
  const half = WALL_STUDS.width / 2
  const first = anchor - Math.floor((anchor - START - half) / WALL_STUDS.spacing) * WALL_STUDS.spacing
  const spans: (readonly [number, number])[] = []
  for (let centre = first; centre + half <= WALL_PATCH_END; centre += WALL_STUDS.spacing) {
    spans.push([centre - half, centre + half])
  }
  return spans
}

// The bays between the studs, out to the patch's ends.
function bays(studs: readonly (readonly [number, number])[]): (readonly [number, number])[] {
  const edges = [START, ...studs.flat(), WALL_PATCH_END]
  return Array.from({ length: edges.length / 2 }, (_, index) => [edges[index * 2], edges[index * 2 + 1]] as const).filter(([from, to]) => to - from > 0.001)
}

// The wall's patch through its face, each shown part a box set across the wall on its band, cut back along the wall's run from
// the patch's front end, the outer the further. The studs stand on their centres and the insulation fills the bays between
// them; with no insulation the bays stand open. `to` is where each part is cut back to.
export function wallStepBoxes(shown: Iterable<SystemPartId>, peel: number): { id: WallPartId, boxes: BoxSpec[], to: number }[] {
  const { form, order } = wallSteps(shown)
  const studs = studSpans(order)
  return order.map((id, index) => {
    const { offset, depth } = wallBand(form, WALL_PART_LOOKS[id].band)
    const spans = id === 'studs' ? studs : id === 'cavity-insulation' ? bays(studs) : [[START, WALL_PATCH_END] as const]
    const to = WALL_PATCH_END - stepCutBack(index, order.length, peel, STEP_DEPTHS.walls)
    return { id, boxes: clipBoxes(spans.map(along => wallBox(wall, along, WALL_PATCH_HEIGHT, offset, depth)), ALONG, -Infinity, to), to }
  })
}
