import type { SceneVisibleArea, StageShape } from '@/features/trade-scenes/types'

import { SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'

interface SceneVisibleAreaInput {
  shape: StageShape
  collapsed: boolean
  width: number
  height: number
}

export function sceneVisibleAreaFor({ shape, collapsed, height }: SceneVisibleAreaInput): SceneVisibleArea {
  const { card, bottomCard, dock } = SCENE_LAYOUT
  if (shape === 'portrait') {
    return { left: 0, right: 0, bottom: collapsed ? 0 : Math.round(height * bottomCard.share) + bottomCard.gap }
  }
  const cardWidth = shape === 'narrow' ? card.narrowWidth : card.width
  return { left: collapsed ? 0 : card.gap + cardWidth, right: dock.width + dock.gap, bottom: 0 }
}
