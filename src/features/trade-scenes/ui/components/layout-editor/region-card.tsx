'use client'

import type { EditorSelection, GroundBrush } from '@/features/trade-scenes/lib/create-layout-editor'
import type { GroundLayer, PropertyLayout, TradeSceneInputs } from '@/features/trade-scenes/types'

import { CONTROLS_CLASSES } from '@/features/trade-scenes/constants/controls-classes'
import { GROUND_MATERIAL_IDS, GROUND_MATERIALS, PROPOSED_KEEP } from '@/features/trade-scenes/constants/ground-materials'
import { SCENE_VIEW_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { LAYOUT_EDITOR_COPY } from '@/features/trade-scenes/constants/layout-editor-copy'
import { useLayoutEditor, useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { useResolvedLayout } from '@/features/trade-scenes/contexts/resolved-layout-context'
import { applyStroke, commitLayout } from '@/features/trade-scenes/lib/create-layout-editor'
import { formatFeet, formatSquareFeet } from '@/features/trade-scenes/lib/format-feet'
import { lotRegions, regionAreaM2, regionAt, regionPerimeterM, regionTileIndices } from '@/features/trade-scenes/lib/lot-regions'
import { massMask } from '@/features/trade-scenes/lib/mass-mask'
import { yardMap } from '@/features/trade-scenes/lib/yards'
import { useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { Button } from '@/shared/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select'

// Radix Select reserves '' for no value.
const KEEP = 'keep'

const materialsFor = (layer: GroundLayer) => GROUND_MATERIAL_IDS.filter(id => GROUND_MATERIALS[id].sets.includes(layer))
const EXISTING_IDS = materialsFor('existing')
const PROPOSED_IDS = materialsFor('proposed')

// A region's id is its first tile, so a repaint that merges it with an earlier neighbour renames it; the selection
// follows the tile.
function regionSelectionAt(layout: PropertyLayout, tile: number): EditorSelection | null {
  const { lot } = layout
  const mask = massMask(layout)
  const yards = yardMap(layout)
  const id = regionAt(lotRegions(lot, mask, yards), lot, mask, yards, tile % lot.cols, Math.floor(tile / lot.cols))?.id
  return id ? { type: 'region', id } : null
}

export function RegionCard() {
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const editor = useLayoutEditorApi()
  const resolved = useResolvedLayout()
  const selected = useLayoutEditor(state => state.selected)
  const region = selected?.type === 'region' ? resolved.regions.find(r => r.id === selected.id) : undefined
  if (!region) {
    return null
  }

  const copy = LAYOUT_EDITOR_COPY.region
  const { tile } = resolved.layout

  // The brush names only the changed layer, so the other keeps what each tile had.
  const repaint = (brush: GroundBrush) => {
    const indices = regionTileIndices(resolved.regions, resolved.layout.lot, resolved.mask, resolved.yards, region.id)
    const next = applyStroke(resolved.layout, indices, brush)
    commitLayout(inputs, editor, next)
    editor.setState({ selected: regionSelectionAt(next, Number(region.id)) })
  }

  return (
    <section className="grid gap-3">
      <h3 className={CONTROLS_CLASSES.capsLabel}>{copy.title}</h3>
      <div className="grid grid-cols-2 gap-2">
        <div className="grid gap-1">
          <span className="text-xs font-bold text-muted-foreground">{SCENE_VIEW_LABELS.existing}</span>
          <Select
            value={region.existing ?? ''}
            onValueChange={(value) => {
              const existing = EXISTING_IDS.find(id => id === value)
              if (existing) {
                repaint({ existing, proposed: null })
              }
            }}
          >
            <SelectTrigger size="sm" className="w-full" aria-label={SCENE_VIEW_LABELS.existing}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="dark">
              {EXISTING_IDS.map(id => <SelectItem key={id} value={id}>{GROUND_MATERIALS[id].label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1">
          <span className="text-xs font-bold text-muted-foreground">{SCENE_VIEW_LABELS.proposed}</span>
          <Select
            value={region.proposed ?? KEEP}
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
              {PROPOSED_IDS.map(id => <SelectItem key={id} value={id}>{GROUND_MATERIALS[id].label}</SelectItem>)}
              <SelectItem value={KEEP}>{LAYOUT_EDITOR_COPY.brush.keep}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div className="grid gap-0.5">
          <dt className="text-xs text-muted-foreground">{copy.perimeter}</dt>
          <dd className="font-bold tabular-nums" data-region-perimeter>{formatFeet(regionPerimeterM(region, tile))}</dd>
        </div>
        <div className="grid gap-0.5">
          <dt className="text-xs text-muted-foreground">{copy.area}</dt>
          <dd className="font-bold tabular-nums" data-region-area>{formatSquareFeet(regionAreaM2(region, tile))}</dd>
        </div>
      </dl>
      <Button
        variant="secondary"
        size="sm"
        className="justify-self-start"
        disabled={region.proposed === null}
        onClick={() => repaint({ existing: null, proposed: PROPOSED_KEEP })}
      >
        {copy.clear}
      </Button>
    </section>
  )
}
