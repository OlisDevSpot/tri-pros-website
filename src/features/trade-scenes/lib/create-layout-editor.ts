import type { StoreApi } from 'zustand/vanilla'
import type { GroundMaterialId, PropertyLayout, TileRect, TradeSceneInputs } from '@/features/trade-scenes/types'

import { GROUND_MATERIAL_INDEX, PROPOSED_KEEP } from '@/features/trade-scenes/constants/ground-materials'
import { massMask } from '@/features/trade-scenes/lib/mass-mask'
import { paintList, paintTiles } from '@/features/trade-scenes/lib/paint-tiles'
import { createSceneInputs } from '@/shared/components/scene/lib/create-scene-inputs'

export interface LayoutEditorState {
  mode: 'orbit' | 'draw'
  // A null layer is No change: the stroke leaves it alone. The proposed Keep paints 0, which shows the existing ground.
  brush: { existing: GroundMaterialId | null, proposed: GroundMaterialId | typeof PROPOSED_KEEP | null }
  selected: string | null
  stroke: { from: readonly [number, number], to: readonly [number, number] } | null
  undo: readonly PropertyLayout[]
}

const UNDO_DEPTH = 10

export function createLayoutEditor(): StoreApi<LayoutEditorState> {
  return createSceneInputs<LayoutEditorState>({ mode: 'orbit', brush: { existing: null, proposed: null }, selected: null, stroke: null, undo: [] })
}

// The same layout back when nothing changes, so a stroke that paints nothing leaves no undo step and no URL write.
export function applyStroke(layout: PropertyLayout, target: TileRect | readonly number[], brush: LayoutEditorState['brush']): PropertyLayout {
  const { lot } = layout
  const mask = massMask(layout)
  const paint = (map: Uint8Array, value: number) => 'c0' in target ? paintTiles(map, lot.cols, lot.rows, target, value, mask) : paintList(map, target, value, mask)
  const existing = brush.existing === null ? lot.existing : paint(lot.existing, GROUND_MATERIAL_INDEX[brush.existing])
  const proposed = brush.proposed === null ? lot.proposed : paint(lot.proposed, brush.proposed === PROPOSED_KEEP ? PROPOSED_KEEP : GROUND_MATERIAL_INDEX[brush.proposed])
  if (existing === lot.existing && proposed === lot.proposed) {
    return layout
  }
  return { ...layout, lot: { ...lot, existing, proposed }, source: 'edited' }
}

export function pushUndo(undo: readonly PropertyLayout[], layout: PropertyLayout): readonly PropertyLayout[] {
  return [...undo, layout].slice(-UNDO_DEPTH)
}

export function commitLayout(inputs: StoreApi<TradeSceneInputs>, editor: StoreApi<LayoutEditorState>, next: PropertyLayout): void {
  const previous = inputs.getState().layout
  if (next === previous) {
    return
  }
  editor.setState(state => ({ undo: pushUndo(state.undo, previous) }))
  inputs.setState({ layout: next })
}
