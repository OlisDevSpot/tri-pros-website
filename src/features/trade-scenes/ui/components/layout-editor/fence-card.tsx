'use client'

import type { EditorSelection, FenceBrush } from '@/features/trade-scenes/lib/create-layout-editor'
import type { FenceAxis, GroundLayer, PropertyLayout, TradeSceneInputs } from '@/features/trade-scenes/types'

import { CONTROLS_CLASSES } from '@/features/trade-scenes/constants/controls-classes'
import { FENCE_KIND_IDS, FENCE_KINDS, FENCE_NONE } from '@/features/trade-scenes/constants/fence-kinds'
import { PROPOSED_KEEP } from '@/features/trade-scenes/constants/ground-materials'
import { SCENE_VIEW_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { LAYOUT_EDITOR_COPY } from '@/features/trade-scenes/constants/layout-editor-copy'
import { useLayoutEditor, useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { useResolvedLayout } from '@/features/trade-scenes/contexts/resolved-layout-context'
import { applyFenceStroke, commitLayout } from '@/features/trade-scenes/lib/create-layout-editor'
import { fenceCellMask } from '@/features/trade-scenes/lib/fence-cells'
import { formatFeet } from '@/features/trade-scenes/lib/format-feet'
import { fenceLengthM, fenceLineAt, fenceLineCells, lotFenceLines, perimeterSideOf } from '@/features/trade-scenes/lib/lot-fences'
import { massMask } from '@/features/trade-scenes/lib/mass-mask'
import { useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { Button } from '@/shared/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select'

// Radix Select reserves '' for no value.
const NONE = 'none'
const KEEP = 'keep'

const kindsFor = (layer: GroundLayer) => FENCE_KIND_IDS.filter(id => FENCE_KINDS[id].sets.includes(layer))
const EXISTING_IDS = kindsFor('existing')
const PROPOSED_IDS = kindsFor('proposed')

// A fence line's id is its first cell, so a repaint that joins it to an earlier neighbour renames it; the selection
// follows the cell. A line repainted to nothing on both layers is gone, and so is the selection.
function fenceSelectionAt(layout: PropertyLayout, axis: FenceAxis, line: number, cell: number): EditorSelection | null {
  const lines = lotFenceLines(layout, fenceCellMask(layout.lot, massMask(layout)))
  const id = fenceLineAt(lines, axis, line, cell)?.id
  return id ? { type: 'fence', id } : null
}

export function FenceCard() {
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const editor = useLayoutEditorApi()
  const resolved = useResolvedLayout()
  const selected = useLayoutEditor(state => state.selected)
  const fence = selected?.type === 'fence' ? resolved.fences.find(f => f.id === selected.id) : undefined
  if (!fence) {
    return null
  }

  const copy = LAYOUT_EDITOR_COPY.fenceLine
  const { lot, tile } = resolved.layout
  const side = perimeterSideOf(lot, fence)

  // The brush names only the changed layer, so the other keeps what each cell had.
  const repaint = (brush: FenceBrush) => {
    const next = applyFenceStroke(resolved.layout, { axis: fence.axis, indices: fenceLineCells(fence, lot) }, brush)
    commitLayout(inputs, editor, next)
    editor.setState({ selected: fenceSelectionAt(next, fence.axis, fence.line, fence.from) })
  }

  return (
    <section className="grid gap-3">
      <h3 className={CONTROLS_CLASSES.capsLabel}>{copy.title}</h3>
      <div className="grid grid-cols-2 gap-2">
        <div className="grid gap-1">
          <span className="text-xs font-bold text-muted-foreground">{SCENE_VIEW_LABELS.existing}</span>
          <Select
            value={fence.existing ?? NONE}
            onValueChange={(value) => {
              const existing = value === NONE ? FENCE_NONE : EXISTING_IDS.find(id => id === value)
              if (existing !== undefined) {
                repaint({ existing, proposed: null })
              }
            }}
          >
            <SelectTrigger size="sm" className="w-full" aria-label={SCENE_VIEW_LABELS.existing}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="dark">
              {EXISTING_IDS.map(id => <SelectItem key={id} value={id}>{FENCE_KINDS[id].label}</SelectItem>)}
              <SelectItem value={NONE}>{copy.none}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1">
          <span className="text-xs font-bold text-muted-foreground">{SCENE_VIEW_LABELS.proposed}</span>
          <Select
            value={fence.proposed ?? KEEP}
            onValueChange={(value) => {
              const proposed = value === KEEP ? PROPOSED_KEEP : PROPOSED_IDS.find(id => id === value)
              if (proposed !== undefined) {
                repaint({ existing: null, proposed })
              }
            }}
          >
            <SelectTrigger size="sm" className="w-full" aria-label={SCENE_VIEW_LABELS.proposed}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="dark">
              {PROPOSED_IDS.map(id => <SelectItem key={id} value={id}>{FENCE_KINDS[id].label}</SelectItem>)}
              <SelectItem value={KEEP}>{LAYOUT_EDITOR_COPY.brush.keep}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div className="grid gap-0.5">
          <dt className="text-xs text-muted-foreground">{copy.length}</dt>
          <dd className="font-bold tabular-nums" data-fence-length>{formatFeet(fenceLengthM(fence, tile))}</dd>
        </div>
        <div className="grid gap-0.5">
          <dt className="text-xs text-muted-foreground">{copy.side}</dt>
          <dd className="font-bold">{side ? LAYOUT_EDITOR_COPY.fences[side] : copy.interior}</dd>
        </div>
      </dl>
      <Button
        variant="secondary"
        size="sm"
        className="justify-self-start"
        disabled={fence.proposed === null}
        onClick={() => repaint({ existing: null, proposed: PROPOSED_KEEP })}
      >
        {copy.clear}
      </Button>
    </section>
  )
}
