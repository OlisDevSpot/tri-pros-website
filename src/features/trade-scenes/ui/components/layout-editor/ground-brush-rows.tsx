'use client'

import type { GroundLayer } from '@/features/trade-scenes/types'

import { GROUND_BASE, GROUND_MATERIAL_IDS, GROUND_MATERIALS } from '@/features/trade-scenes/constants/ground-materials'
import { LAYOUT_EDITOR_COPY } from '@/features/trade-scenes/constants/layout-editor-copy'
import { useLayoutEditor, useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { BrushRows } from '@/features/trade-scenes/ui/components/layout-editor/brush-rows'
import { BRUSH_ROW_VALUES, proposedFromRow, proposedRowValue } from '@/features/trade-scenes/ui/lib/brush-row-values'

const materialsFor = (layer: GroundLayer) => GROUND_MATERIAL_IDS.filter(id => GROUND_MATERIALS[id].sets.includes(layer))
const EXISTING_IDS = materialsFor('existing')
const PROPOSED_IDS = materialsFor('proposed')

const copy = LAYOUT_EDITOR_COPY.brush
const EXISTING_EXTRAS = [{ value: BRUSH_ROW_VALUES.noChange, label: copy.noChange }] as const
const PROPOSED_EXTRAS = [{ value: BRUSH_ROW_VALUES.keep, label: copy.keep }, { value: BRUSH_ROW_VALUES.noChange, label: copy.noChange }] as const

interface GroundBrushRowsProps {
  narrow: boolean
}

export function GroundBrushRows({ narrow }: GroundBrushRowsProps) {
  const editor = useLayoutEditorApi()
  const brush = useLayoutEditor(state => state.brush)

  return (
    <BrushRows
      narrow={narrow}
      labelOf={id => GROUND_MATERIALS[id].label}
      existing={{
        ids: EXISTING_IDS,
        value: brush.existing === null || brush.existing === GROUND_BASE ? BRUSH_ROW_VALUES.noChange : brush.existing,
        onChange: value => editor.setState(state => ({ brush: { ...state.brush, existing: value === BRUSH_ROW_VALUES.noChange ? null : value } })),
        extras: EXISTING_EXTRAS,
      }}
      proposed={{
        ids: PROPOSED_IDS,
        value: proposedRowValue(brush.proposed),
        onChange: value => editor.setState(state => ({ brush: { ...state.brush, proposed: proposedFromRow(value) } })),
        extras: PROPOSED_EXTRAS,
      }}
    />
  )
}
