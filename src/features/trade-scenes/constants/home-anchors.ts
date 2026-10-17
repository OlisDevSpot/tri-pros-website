import type { CameraFraming } from '@/shared/components/scene/types'

import { COVERING_BASE, HOUSE, LOW_SLOPE_ROOF_Y, RAFTER_ORIGIN_Y, SLOPE_LENGTH, WALL_TOP_Y } from '@/features/trade-scenes/constants/home-geometry'

export const HOME_ANCHOR_IDS = ['roof', 'attic', 'exterior-wall', 'yard', 'under-floor'] as const
export type HomeAnchorId = typeof HOME_ANCHOR_IDS[number]

export interface HomeAnchor {
  position: [number, number, number]
  framing: CameraFraming
}

const MID_SLOPE = SLOPE_LENGTH / 2

// Mid-slope on the cut edge of the near slope, on the covering; a low-slope roof has no slope, so it sits on the membrane
// at the same point of the cut.
export const ROOF_ANCHOR_POSITIONS = {
  'pitched': [
    HOUSE.cutX,
    RAFTER_ORIGIN_Y + MID_SLOPE * Math.sin(HOUSE.pitch) + (COVERING_BASE + 0.03) * Math.cos(HOUSE.pitch),
    HOUSE.halfDepth - MID_SLOPE * Math.cos(HOUSE.pitch),
  ],
  'low-slope': [HOUSE.cutX, LOW_SLOPE_ROOF_Y, HOUSE.halfDepth / 2],
} as const satisfies Record<string, [number, number, number]>

const [roofX, roofY, roofZ] = ROOF_ANCHOR_POSITIONS.pitched

export const HOME_ANCHORS: Record<HomeAnchorId, HomeAnchor> = {
  'roof': {
    position: [roofX, roofY, roofZ],
    framing: { position: [roofX - 4.4, roofY + 1.9, roofZ + 5.2], target: [roofX, roofY - 0.2, roofZ], fov: 35 },
  },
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
