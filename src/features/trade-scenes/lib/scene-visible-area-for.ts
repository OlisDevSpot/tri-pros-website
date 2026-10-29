import type { SceneVisibleArea, StageShape } from '@/features/trade-scenes/types'

import { SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'

interface SceneVisibleAreaInput {
  shape: StageShape
  collapsed: boolean
  width: number
  height: number
}

// A stage not yet measured has nothing on it to keep clear of.
const NOTHING_COVERED: SceneVisibleArea = { left: 0, right: 0, bottom: 0 }

export function sceneVisibleAreaFor({ shape, collapsed, width, height }: SceneVisibleAreaInput): SceneVisibleArea {
  if (width === 0 || height === 0) {
    return NOTHING_COVERED
  }
  const { card, bottomCard, dock } = SCENE_LAYOUT
  // The dock stands at the right edge in every shape, over a bottom card too.
  const right = dock.width + dock.gap
  if (shape === 'portrait') {
    return { left: 0, right, bottom: collapsed ? 0 : Math.round(height * bottomCard.share) + bottomCard.gap }
  }
  const cardWidth = shape === 'narrow' ? card.narrowWidth : card.width
  return { left: collapsed ? 0 : card.gap + cardWidth, right, bottom: 0 }
}
