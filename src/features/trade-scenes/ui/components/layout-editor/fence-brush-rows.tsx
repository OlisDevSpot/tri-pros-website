'use client'

import type { FenceBrush } from '@/features/trade-scenes/lib/create-layout-editor'
import type { FenceKindId } from '@/features/trade-scenes/types'

import { FENCE_KINDS, FENCE_KINDS_BY_LAYER, FENCE_NONE } from '@/features/trade-scenes/constants/fence-kinds'
import { LAYOUT_EDITOR_COPY } from '@/features/trade-scenes/constants/layout-editor-copy'
import { useLayoutEditor, useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { BrushRows } from '@/features/trade-scenes/ui/components/layout-editor/brush-rows'
import { BRUSH_ROW_VALUES, proposedFromRow, proposedRowValue } from '@/features/trade-scenes/ui/lib/brush-row-values'

const { noChange, keep } = LAYOUT_EDITOR_COPY.brush
const EXISTING_EXTRAS = [{ value: BRUSH_ROW_VALUES.none, label: LAYOUT_EDITOR_COPY.fenceLine.none }, { value: BRUSH_ROW_VALUES.noChange, label: noChange }] as const
const PROPOSED_EXTRAS = [{ value: BRUSH_ROW_VALUES.keep, label: keep }, { value: BRUSH_ROW_VALUES.noChange, label: noChange }] as const

type ExistingValue = FenceKindId | typeof BRUSH_ROW_VALUES.none | typeof BRUSH_ROW_VALUES.noChange

function existingValue(existing: FenceBrush['existing']): ExistingValue {
  if (existing === null) {
    return BRUSH_ROW_VALUES.noChange
  }
  return existing === FENCE_NONE ? BRUSH_ROW_VALUES.none : existing
}

function existingFrom(value: ExistingValue): FenceBrush['existing'] {
  if (value === BRUSH_ROW_VALUES.noChange) {
    return null
  }
  return value === BRUSH_ROW_VALUES.none ? FENCE_NONE : value
}

interface FenceBrushRowsProps {
  narrow: boolean
}

export function FenceBrushRows({ narrow }: FenceBrushRowsProps) {
  const editor = useLayoutEditorApi()
  const fenceBrush = useLayoutEditor(state => state.fenceBrush)

  return (
    <BrushRows
      narrow={narrow}
      labelOf={id => FENCE_KINDS[id].label}
      existing={{
        ids: FENCE_KINDS_BY_LAYER.existing,
        value: existingValue(fenceBrush.existing),
        onChange: value => editor.setState(state => ({ fenceBrush: { ...state.fenceBrush, existing: existingFrom(value) } })),
        extras: EXISTING_EXTRAS,
      }}
      proposed={{
        ids: FENCE_KINDS_BY_LAYER.proposed,
        value: proposedRowValue(fenceBrush.proposed),
        onChange: value => editor.setState(state => ({ fenceBrush: { ...state.fenceBrush, proposed: proposedFromRow(value) } })),
        extras: PROPOSED_EXTRAS,
      }}
    />
  )
}
