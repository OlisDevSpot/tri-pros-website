import type { CameraFraming } from '@/shared/components/scene/types'

import { COVERING_BASE, HOUSE, LOW_SLOPE_ROOF_Y, RAFTER_ORIGIN_Y, RIDGE_Y, SLOPE_LENGTH, WALL_TOP_Y } from '@/features/trade-scenes/constants/home-geometry'

export const HOME_ANCHOR_IDS = ['roof', 'attic', 'exterior-wall', 'yard', 'under-floor'] as const
export type HomeAnchorId = typeof HOME_ANCHOR_IDS[number]

// The house draws a gable or a low-slope roof; the roof anchor moves with it, everything else stays put.
export const HOME_ROOF_FORMS = ['pitched', 'low-slope'] as const
export type HomeRoofForm = typeof HOME_ROOF_FORMS[number]

export interface HomeAnchor {
  position: [number, number, number]
  framing: CameraFraming
}

const MID_SLOPE = SLOPE_LENGTH / 2

// The zoom looks at the roof anchor from the front-left and a little above, close enough that the assembly kit fills the view.
function roofAnchor(position: [number, number, number]): HomeAnchor {
  const [x, y, z] = position
  return { position, framing: { position: [x - 4.4, y + 1.9, z + 5.2], target: [x, y - 0.2, z], fov: 35 } }
}

const SHARED_ANCHORS: Omit<Record<HomeAnchorId, HomeAnchor>, 'roof'> = {
  'attic': {
    position: [-0.6, WALL_TOP_Y + 0.6, -1.5],
    framing: { position: [-3.6, WALL_TOP_Y + 2.1, 4.8], target: [-0.6, WALL_TOP_Y + 0.6, -1.5], fov: 40 },
  },
  'exterior-wall': {
    position: [-HOUSE.halfLength + HOUSE.wallThickness / 2, HOUSE.floorY + 1.25, HOUSE.halfDepth],
    framing: { position: [-9.6, 2.7, 8.6], target: [-HOUSE.halfLength, HOUSE.floorY + 1.25, HOUSE.halfDepth], fov: 38 },
  },
  'yard': {
    position: [-3, 0, 7.5],
    framing: { position: [-8, 4, 15], target: [-3, 0, 7.5], fov: 40 },
  },
  'under-floor': {
    position: [0, HOUSE.floorY / 2, HOUSE.halfDepth - 0.4],
    framing: { position: [-2.5, 1.3, 8.5], target: [0, HOUSE.floorY / 2, HOUSE.halfDepth - 0.4], fov: 38 },
  },
}

// One lookup for the pin, the zoom glide and the assembly kit's placement, so all three land on the same spot of the roof.
// Pitched: mid-slope on the cut edge of the near slope, on the covering. Low-slope: the same point of the cut, on the membrane.
export const HOME_ANCHORS: Record<HomeRoofForm, Record<HomeAnchorId, HomeAnchor>> = {
  'pitched': {
    roof: roofAnchor([
      HOUSE.cutX,
      RAFTER_ORIGIN_Y + MID_SLOPE * Math.sin(HOUSE.pitch) + (COVERING_BASE + 0.03) * Math.cos(HOUSE.pitch),
      HOUSE.halfDepth - MID_SLOPE * Math.cos(HOUSE.pitch),
    ]),
    ...SHARED_ANCHORS,
  },
  'low-slope': {
    roof: roofAnchor([HOUSE.cutX, LOW_SLOPE_ROOF_Y, HOUSE.halfDepth / 2]),
    ...SHARED_ANCHORS,
  },
}

// The thermal camera's three readings, in the order a homeowner follows the heat: the roof, the space under it, the ceiling.
export const SECTION_READING_IDS = ['roof', 'attic', 'ceiling'] as const
export type SectionReadingId = typeof SECTION_READING_IDS[number]

export const READING_IDS = [...SECTION_READING_IDS, 'wall-outside', 'wall-inside', 'window'] as const
export type ReadingId = typeof READING_IDS[number]

// Every label is a DOM pin about 36 px tall and up to 180 px wide, centred on its point. On the narrowest canvas, a tablet
// with the panel open, the sunny wall sits at the canvas edge and the roof's own pin fills the attic opening, so a reading
// cannot sit on the surface it reads without leaving the canvas or covering another label. Working numbers, tuned at the
// owner's review: the readings stand in one column beside the sunny wall, attic, ceiling and glass above the wall's and
// window's arrows, the inside and outside wall below them, each clear of the next and of the roof's arrows, and of the
// meter wherever the canvas leaves room for it; the roof's reading floats high over the kitchen's end of the roof, on
// either form, right of the roof's arrows and above the dock.
const ROOF_READING: [number, number, number] = [4.7, RIDGE_Y + 1.85, 0]
const ATTIC_READING: [number, number, number] = [-2.6, RIDGE_Y + 1.1, -2]
// A flat roof's joist-space label is wider than the attic's, so it stands further left in the column.
const FLAT_JOIST_READING: [number, number, number] = [-3.85, RIDGE_Y + 1.2, -2]
const CEILING_READING: [number, number, number] = [-3.7, WALL_TOP_Y + 0.65, -3.5]
const WINDOW_READING: [number, number, number] = [-4.35, WALL_TOP_Y, 0.4]
// The outside wall's label hangs off the wall's front corner; the inside wall's stands out in the bedroom.
const WALL_OUTSIDE_READING: [number, number, number] = [-HOUSE.halfLength + 0.4, HOUSE.floorY, 3.5]
const WALL_INSIDE_READING: [number, number, number] = [-3.3, HOUSE.floorY + 0.25, 1.5]

export const READING_ANCHORS: Record<HomeRoofForm, Record<ReadingId, [number, number, number]>> = {
  'pitched': {
    'roof': ROOF_READING,
    'attic': ATTIC_READING,
    'ceiling': CEILING_READING,
    'wall-outside': WALL_OUTSIDE_READING,
    'wall-inside': WALL_INSIDE_READING,
    'window': WINDOW_READING,
  },
  'low-slope': {
    'roof': ROOF_READING,
    'attic': FLAT_JOIST_READING,
    'ceiling': CEILING_READING,
    'wall-outside': WALL_OUTSIDE_READING,
    'wall-inside': WALL_INSIDE_READING,
    'window': WINDOW_READING,
  },
}
