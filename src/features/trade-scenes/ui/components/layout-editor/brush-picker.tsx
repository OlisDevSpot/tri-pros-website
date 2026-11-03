'use client'

import type { LayoutEditorState } from '@/features/trade-scenes/lib/create-layout-editor'
import type { GroundLayer, GroundMaterialId } from '@/features/trade-scenes/types'

import { CONTROLS_CLASSES } from '@/features/trade-scenes/constants/controls-classes'
import { GROUND_MATERIAL_IDS, GROUND_MATERIALS, PROPOSED_KEEP } from '@/features/trade-scenes/constants/ground-materials'
import { SCENE_VIEW_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { LAYOUT_EDITOR_COPY } from '@/features/trade-scenes/constants/layout-editor-copy'
import { useLayoutEditor, useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group'
import { cn } from '@/shared/lib/utils'

// Radix values are strings, and a toggle group reads '' as nothing chosen.
const NO_CHANGE = 'no-change'
const KEEP = 'keep'

const materialsFor = (layer: GroundLayer) => GROUND_MATERIAL_IDS.filter(id => GROUND_MATERIALS[id].sets.includes(layer))
const EXISTING_IDS = materialsFor('existing')
const PROPOSED_IDS = materialsFor('proposed')

function existingFrom(value: string): LayoutEditorState['brush']['existing'] | undefined {
  return value === NO_CHANGE ? null : EXISTING_IDS.find(id => id === value)
}

function proposedFrom(value: string): LayoutEditorState['brush']['proposed'] | undefined {
  if (value === NO_CHANGE) {
    return null
  }
  return value === KEEP ? PROPOSED_KEEP : PROPOSED_IDS.find(id => id === value)
}

interface BrushPickerProps {
  // A narrow stage scrolls each row sideways instead of wrapping it.
  narrow: boolean
}

export function BrushPicker({ narrow }: BrushPickerProps) {
  const editor = useLayoutEditorApi()
  const brush = useLayoutEditor(state => state.brush)
  const copy = LAYOUT_EDITOR_COPY.brush
  const existingValue = brush.existing ?? NO_CHANGE
  let proposedValue: string = NO_CHANGE
  if (brush.proposed === PROPOSED_KEEP) {
    proposedValue = KEEP
  }
  else if (brush.proposed !== null) {
    proposedValue = brush.proposed
  }

  const row = cn(narrow ? '-mx-4 overflow-x-auto px-4 pb-1' : '')
  const group = cn('justify-start', narrow ? 'w-max flex-nowrap' : 'w-full flex-wrap')
  const item = (id: GroundMaterialId) => <ToggleGroupItem key={id} value={id}>{GROUND_MATERIALS[id].label}</ToggleGroupItem>

  return (
    <section className="grid gap-2">
      <h3 className={CONTROLS_CLASSES.capsLabel}>{copy.title}</h3>
      <div className="grid gap-1">
        <span className="text-sm font-bold text-foreground">{SCENE_VIEW_LABELS.existing}</span>
        <div className={row}>
          <ToggleGroup
            type="single"
            variant="segmented"
            size="sm"
            aria-label={SCENE_VIEW_LABELS.existing}
            className={group}
            value={existingValue}
            onValueChange={(value) => {
              const existing = existingFrom(value)
              if (existing !== undefined) {
                editor.setState(state => ({ brush: { ...state.brush, existing } }))
              }
            }}
          >
            {EXISTING_IDS.map(item)}
            <ToggleGroupItem value={NO_CHANGE}>{copy.noChange}</ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>
      <div className="grid gap-1">
        <span className="text-sm font-bold text-foreground">{SCENE_VIEW_LABELS.proposed}</span>
        <div className={row}>
          <ToggleGroup
            type="single"
            variant="segmented"
            size="sm"
            aria-label={SCENE_VIEW_LABELS.proposed}
            className={group}
            value={proposedValue}
            onValueChange={(value) => {
              const proposed = proposedFrom(value)
              if (proposed !== undefined) {
                editor.setState(state => ({ brush: { ...state.brush, proposed } }))
              }
            }}
          >
            {PROPOSED_IDS.map(item)}
            <ToggleGroupItem value={KEEP}>{copy.keep}</ToggleGroupItem>
            <ToggleGroupItem value={NO_CHANGE}>{copy.noChange}</ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">{copy.hint}</p>
    </section>
  )
}
