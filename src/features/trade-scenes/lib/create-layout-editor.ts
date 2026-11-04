import type { StoreApi } from 'zustand/vanilla'
import type { FenceAxis, FenceKindId, FenceMap, GridVertex, GroundMaterialId, LineRange, LotLayout, PropertyLayout, TileRect, TradeSceneInputs } from '@/features/trade-scenes/types'

import { FENCE_KIND_INDEX, FENCE_NONE } from '@/features/trade-scenes/constants/fence-kinds'
import { GROUND_MATERIAL_INDEX, PROPOSED_KEEP } from '@/features/trade-scenes/constants/ground-materials'
import { fenceCellMask } from '@/features/trade-scenes/lib/fence-cells'
import { massMask } from '@/features/trade-scenes/lib/mass-mask'
import { paintFenceCells, paintFenceList } from '@/features/trade-scenes/lib/paint-fence'
import { paintList, paintTiles } from '@/features/trade-scenes/lib/paint-tiles'
import { createSceneInputs } from '@/shared/components/scene/lib/create-scene-inputs'

export type EditorTool = 'ground' | 'fence'
export type EditorSelection = { type: 'region', id: string } | { type: 'fence', id: string }
// A ground stroke runs between two tiles; a fence stroke between two grid vertices.
export type EditorStroke = { tool: 'ground', from: readonly [col: number, row: number], to: readonly [col: number, row: number] } | { tool: 'fence', from: GridVertex, to: GridVertex }

// A null layer is No change: the stroke leaves it alone. The proposed Keep paints 0, which shows the existing ground.
export interface GroundBrush { existing: GroundMaterialId | null, proposed: GroundMaterialId | typeof PROPOSED_KEEP | null }
// As the ground brush: a null layer is No change; None erases what stands today, Keep erases what the build adds.
export interface FenceBrush { existing: FenceKindId | typeof FENCE_NONE | null, proposed: FenceKindId | typeof PROPOSED_KEEP | null }

export interface LayoutEditorState {
  mode: 'orbit' | 'draw'
  tool: EditorTool
  brush: GroundBrush
  fenceBrush: FenceBrush
  selected: EditorSelection | null
  stroke: EditorStroke | null
  undo: readonly PropertyLayout[]
}

const UNDO_DEPTH = 10

export function createLayoutEditor(): StoreApi<LayoutEditorState> {
  return createSceneInputs<LayoutEditorState>({ mode: 'orbit', tool: 'ground', brush: { existing: null, proposed: null }, fenceBrush: { existing: null, proposed: null }, selected: null, stroke: null, undo: [] })
}

function edited(layout: PropertyLayout, lot: LotLayout): PropertyLayout {
  return { ...layout, lot, source: 'edited' }
}

// The same layout back when nothing changes, so a stroke that paints nothing leaves no undo step and no URL write.
export function applyStroke(layout: PropertyLayout, target: TileRect | readonly number[], brush: GroundBrush): PropertyLayout {
  const { lot } = layout
  const mask = massMask(layout)
  const paint = (map: Uint8Array, value: number) => 'c0' in target ? paintTiles(map, lot.cols, lot.rows, target, value, mask) : paintList(map, target, value, mask)
  const existing = brush.existing === null ? lot.existing : paint(lot.existing, GROUND_MATERIAL_INDEX[brush.existing])
  const proposed = brush.proposed === null ? lot.proposed : paint(lot.proposed, brush.proposed === PROPOSED_KEEP ? PROPOSED_KEEP : GROUND_MATERIAL_INDEX[brush.proposed])
  if (existing === lot.existing && proposed === lot.proposed) {
    return layout
  }
  return edited(layout, { ...lot, existing, proposed })
}

// Same layout back when nothing changes. A LineRange target paints a traced length; an index list repaints a line's cells.
export function applyFenceStroke(layout: PropertyLayout, target: LineRange | { axis: FenceAxis, indices: readonly number[] }, brush: FenceBrush): PropertyLayout {
  const { lot } = layout
  const mask = fenceCellMask(lot, massMask(layout))
  const paint = (map: FenceMap, value: number) => 'indices' in target ? paintFenceList(map, target.axis, target.indices, value, mask) : paintFenceCells(map, lot, target, value, mask)
  const { fence } = lot
  const existing = brush.existing === null ? fence.existing : paint(fence.existing, brush.existing === FENCE_NONE ? FENCE_NONE : FENCE_KIND_INDEX[brush.existing])
  const proposed = brush.proposed === null ? fence.proposed : paint(fence.proposed, brush.proposed === PROPOSED_KEEP ? PROPOSED_KEEP : FENCE_KIND_INDEX[brush.proposed])
  if (existing === fence.existing && proposed === fence.proposed) {
    return layout
  }
  return edited(layout, { ...lot, fence: { existing, proposed } })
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
