import type { StageShape } from '@/features/trade-scenes/types'

import { SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'

export function buildSwitchCompact(shape: StageShape, width: number): boolean {
  return shape === 'narrow' || width < SCENE_LAYOUT.portraitBelowWidth
}
