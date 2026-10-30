import type { DockFold, StageShape } from '@/features/trade-scenes/types'

import { DOCK_FOLDS } from '@/features/trade-scenes/constants/scene-dock'
import { SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'
import { sceneVisibleAreaFor } from '@/features/trade-scenes/lib/scene-visible-area-for'

interface DockLayoutInput {
  shape: StageShape
  stage: { width: number, height: number }
}

// Top to bottom: the home view, Thermal and the weather, with the two dividers only while nothing is folded.
export function dockHeightFor(fold: DockFold): number {
  const { tile, divider, spacing, padding, border } = SCENE_LAYOUT.dock
  const tiles = { none: 1 + 1 + 4, weather: 1 + 1 + 1 }[fold]
  const dividers = fold === 'none' ? 2 : 0
  const items = tiles + dividers
  return tiles * tile + dividers * divider + (items - 1) * spacing + 2 * (padding + border)
}

// Over a bottom card the dock stands between the build switch and the shortcut-keys button on the card. Its region keeps
// the button's room whether the button shows or not, so a first key press never moves the dock.
export function dockRegionBottom(shape: StageShape, stage: { width: number, height: number }): number {
  const { keysButton } = SCENE_LAYOUT
  const card = sceneVisibleAreaFor({ shape, collapsed: false, ...stage }).bottom
  return shape === 'portrait' ? card + keysButton.gap + keysButton.size + keysButton.spacing : 0
}

// Over a bottom card the weather always folds; beside the scene it folds only where the stage is too short, as an iPad
// inside the browser's bars is. The room is what the build switch above and the open card below leave; the bottom card's
// room is taken with the card open, so a fold never refolds the dock.
export function dockLayoutFor({ shape, stage }: DockLayoutInput): DockFold {
  const { buildSwitch } = SCENE_LAYOUT
  const clear = buildSwitch.top + buildSwitch.height + buildSwitch.clearance
  const portrait = shape === 'portrait'
  const room = portrait ? stage.height - clear - dockRegionBottom(shape, stage) : stage.height - 2 * clear
  const folds = portrait ? DOCK_FOLDS.filter(next => next !== 'none') : DOCK_FOLDS
  return folds.find(next => dockHeightFor(next) <= room) ?? DOCK_FOLDS[DOCK_FOLDS.length - 1]
}
