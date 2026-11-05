'use client'

import type { GroundBrush } from '@/features/trade-scenes/lib/create-layout-editor'
import type { GroundLayer, GroundMaterialId } from '@/features/trade-scenes/types'

import { GROUND_MATERIAL_IDS, GROUND_MATERIALS, PROPOSED_KEEP } from '@/features/trade-scenes/constants/ground-materials'
import { LAYOUT_EDITOR_COPY } from '@/features/trade-scenes/constants/layout-editor-copy'
import { useLayoutEditor, useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { BrushRows } from '@/features/trade-scenes/ui/components/layout-editor/brush-rows'

const materialsFor = (layer: GroundLayer) => GROUND_MATERIAL_IDS.filter(id => GROUND_MATERIALS[id].sets.includes(layer))
const EXISTING_IDS = materialsFor('existing')
const PROPOSED_IDS = materialsFor('proposed')

const copy = LAYOUT_EDITOR_COPY.brush
const EXISTING_EXTRAS = [{ value: 'no-change', label: copy.noChange }] as const
const PROPOSED_EXTRAS = [{ value: 'keep', label: copy.keep }, { value: 'no-change', label: copy.noChange }] as const

type ProposedValue = GroundMaterialId | 'keep' | 'no-change'

function proposedValue(proposed: GroundBrush['proposed']): ProposedValue {
  if (proposed === null) {
    return 'no-change'
  }
  return proposed === PROPOSED_KEEP ? 'keep' : proposed
}

function proposedFrom(value: ProposedValue): GroundBrush['proposed'] {
  if (value === 'no-change') {
    return null
  }
  return value === 'keep' ? PROPOSED_KEEP : value
}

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
        value: brush.existing ?? 'no-change',
        onChange: value => editor.setState(state => ({ brush: { ...state.brush, existing: value === 'no-change' ? null : value } })),
        extras: EXISTING_EXTRAS,
      }}
      proposed={{
        ids: PROPOSED_IDS,
        value: proposedValue(brush.proposed),
        onChange: value => editor.setState(state => ({ brush: { ...state.brush, proposed: proposedFrom(value) } })),
        extras: PROPOSED_EXTRAS,
      }}
    />
  )
}
