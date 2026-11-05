'use client'

import type { FenceBrush } from '@/features/trade-scenes/lib/create-layout-editor'
import type { FenceKindId, GroundLayer } from '@/features/trade-scenes/types'

import { FENCE_KIND_IDS, FENCE_KINDS, FENCE_NONE } from '@/features/trade-scenes/constants/fence-kinds'
import { PROPOSED_KEEP } from '@/features/trade-scenes/constants/ground-materials'
import { LAYOUT_EDITOR_COPY } from '@/features/trade-scenes/constants/layout-editor-copy'
import { useLayoutEditor, useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { BrushRows } from '@/features/trade-scenes/ui/components/layout-editor/brush-rows'

const kindsFor = (layer: GroundLayer) => FENCE_KIND_IDS.filter(id => FENCE_KINDS[id].sets.includes(layer))
const EXISTING_IDS = kindsFor('existing')
const PROPOSED_IDS = kindsFor('proposed')

const { noChange, keep } = LAYOUT_EDITOR_COPY.brush
const EXISTING_EXTRAS = [{ value: 'none', label: LAYOUT_EDITOR_COPY.fenceLine.none }, { value: 'no-change', label: noChange }] as const
const PROPOSED_EXTRAS = [{ value: 'keep', label: keep }, { value: 'no-change', label: noChange }] as const

type ExistingValue = FenceKindId | 'none' | 'no-change'
type ProposedValue = FenceKindId | 'keep' | 'no-change'

function existingValue(existing: FenceBrush['existing']): ExistingValue {
  if (existing === null) {
    return 'no-change'
  }
  return existing === FENCE_NONE ? 'none' : existing
}

function existingFrom(value: ExistingValue): FenceBrush['existing'] {
  if (value === 'no-change') {
    return null
  }
  return value === 'none' ? FENCE_NONE : value
}

function proposedValue(proposed: FenceBrush['proposed']): ProposedValue {
  if (proposed === null) {
    return 'no-change'
  }
  return proposed === PROPOSED_KEEP ? 'keep' : proposed
}

function proposedFrom(value: ProposedValue): FenceBrush['proposed'] {
  if (value === 'no-change') {
    return null
  }
  return value === 'keep' ? PROPOSED_KEEP : value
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
        ids: EXISTING_IDS,
        value: existingValue(fenceBrush.existing),
        onChange: value => editor.setState(state => ({ fenceBrush: { ...state.fenceBrush, existing: existingFrom(value) } })),
        extras: EXISTING_EXTRAS,
      }}
      proposed={{
        ids: PROPOSED_IDS,
        value: proposedValue(fenceBrush.proposed),
        onChange: value => editor.setState(state => ({ fenceBrush: { ...state.fenceBrush, proposed: proposedFrom(value) } })),
        extras: PROPOSED_EXTRAS,
      }}
    />
  )
}
