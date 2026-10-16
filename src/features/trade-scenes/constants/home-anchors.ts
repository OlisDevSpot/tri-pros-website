import type { CameraFraming } from '@/shared/components/scene/types'

export const HOME_ANCHOR_IDS = ['roof', 'attic', 'exterior-wall', 'yard', 'under-floor'] as const
export type HomeAnchorId = typeof HOME_ANCHOR_IDS[number]

export interface HomeAnchor {
  position: [number, number, number]
  framing: CameraFraming
}

// Seed placements on a 12 × 8 m one-story house centred on the origin; they are tuned against the built home kit.
export const HOME_ANCHORS: Record<HomeAnchorId, HomeAnchor> = {
  'roof': { position: [0, 3.6, 0], framing: { position: [5, 6, 7], target: [0, 3.6, 0], fov: 35 } },
  'attic': { position: [0, 3, 0], framing: { position: [3, 4, 5], target: [0, 3, 0], fov: 40 } },
  'exterior-wall': { position: [0, 1.4, 4], framing: { position: [2.5, 1.8, 8], target: [0, 1.4, 4], fov: 40 } },
  'yard': { position: [0, 0, 7], framing: { position: [4, 3, 12], target: [0, 0, 7], fov: 40 } },
  'under-floor': { position: [0, -0.3, 0], framing: { position: [4, 0.5, 6], target: [0, -0.3, 0], fov: 40 } },
}
