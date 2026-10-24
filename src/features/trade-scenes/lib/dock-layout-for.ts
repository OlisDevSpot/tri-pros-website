import type { DockFold, StageShape } from '@/features/trade-scenes/types'

import { DOCK_FOLDS } from '@/features/trade-scenes/constants/scene-dock'
import { SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'
import { sceneVisibleAreaFor } from '@/features/trade-scenes/lib/scene-visible-area-for'

interface DockLayoutInput {
  shape: StageShape
  stage: { width: number, height: number }
  // Whether the shortcut-keys button has a use here: always beside the scene, over a bottom card only once keys are in
  // use or the pointer is fine.
  keysWanted: boolean
}

interface DockLayout {
  fold: DockFold
  keysButton: boolean
}

// Top to bottom: the home view, Thermal, the weather, the keys button and the look drawer, with the two dividers only
// while nothing is folded.
export function dockHeightFor(fold: DockFold, keysButton: boolean): number {
  const { tile, keys, look, divider, spacing, padding, border } = SCENE_LAYOUT.dock
  const tiles = { none: 2 + 1 + 4, weather: 2 + 1 + 1, weatherAndView: 1 + 1 + 1 }[fold]
  const dividers = fold === 'none' ? 2 : 0
  const items = tiles + dividers + (keysButton ? 1 : 0) + 1
  return tiles * tile + dividers * divider + (keysButton ? keys : 0) + look + (items - 1) * spacing + 2 * (padding + border)
}

// The room is what the build switch above and the open card below leave; the bottom card's room is taken with the card
// open, so a fold never refolds the dock. Where even the last fold is too tall the keys button gives way: the `?` key
// still opens the sheet.
export function dockLayoutFor({ shape, stage, keysWanted }: DockLayoutInput): DockLayout {
  const { buildSwitch } = SCENE_LAYOUT
  const clear = buildSwitch.top + buildSwitch.height + buildSwitch.clearance
  const room = shape === 'portrait'
    ? stage.height - clear - sceneVisibleAreaFor({ shape, collapsed: false, ...stage }).bottom
    : stage.height - 2 * clear
  const fold = DOCK_FOLDS.find(next => dockHeightFor(next, keysWanted) <= room)
  return fold ? { fold, keysButton: keysWanted } : { fold: DOCK_FOLDS[DOCK_FOLDS.length - 1], keysButton: false }
}
