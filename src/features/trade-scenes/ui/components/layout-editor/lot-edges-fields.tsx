'use client'

import type { LotEdge, LotEdgeKind, LotSide, TradeSceneInputs } from '@/features/trade-scenes/types'

import { CONTROLS_CLASSES } from '@/features/trade-scenes/constants/controls-classes'
import { LAYOUT_EDITOR_COPY } from '@/features/trade-scenes/constants/layout-editor-copy'
import { useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { useResolvedLayout } from '@/features/trade-scenes/contexts/resolved-layout-context'
import { commitLayout } from '@/features/trade-scenes/lib/create-layout-editor'
import { useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select'

const SIDES = ['front', 'left', 'right', 'back'] as const satisfies readonly LotSide[]
const LOT_EDGE_KINDS = ['blockWall', 'lowWall', 'woodFence', 'none'] as const satisfies readonly LotEdgeKind[]
// Front-yard fences and walls are capped at 42 in, so a full-height block wall is never on offer there.
const FRONT_EDGE_KINDS = ['lowWall', 'woodFence', 'none'] as const satisfies readonly LotEdgeKind[]

const kindsFor = (side: LotSide): readonly LotEdgeKind[] => side === 'front' ? FRONT_EDGE_KINDS : LOT_EDGE_KINDS

// '' shows the placeholder: a side whose spans differ has no one kind to show.
function sideKind(edges: readonly LotEdge[], side: LotSide): LotEdgeKind | '' {
  const kinds = new Set(edges.filter(edge => edge.side === side).map(edge => edge.kind))
  if (kinds.size === 0) {
    return 'none'
  }
  return kinds.size === 1 ? [...kinds][0] : ''
}

export function LotEdgesFields() {
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const editor = useLayoutEditorApi()
  const { layout } = useResolvedLayout()
  const { lot } = layout
  const copy = LAYOUT_EDITOR_COPY.fences

  const setSide = (side: LotSide, kind: LotEdgeKind) => {
    const span: LotEdge = { side, kind, from: 0, to: side === 'front' || side === 'back' ? lot.cols : lot.rows }
    const edges = [...lot.edges.filter(edge => edge.side !== side), span]
    commitLayout(inputs, editor, { ...layout, lot: { ...lot, edges }, source: 'edited' })
  }

  return (
    <section className="grid gap-2">
      <h3 className={CONTROLS_CLASSES.capsLabel}>{copy.title}</h3>
      <div className="grid grid-cols-2 gap-2">
        {SIDES.map(side => (
          <div key={side} className="grid gap-1">
            <span className="text-xs font-bold text-muted-foreground">{copy[side]}</span>
            <Select
              value={sideKind(lot.edges, side)}
              onValueChange={(value) => {
                const kind = kindsFor(side).find(k => k === value)
                if (kind) {
                  setSide(side, kind)
                }
              }}
            >
              <SelectTrigger size="sm" className="w-full" aria-label={copy[side]} data-lot-side={side}>
                <SelectValue placeholder={copy.mixed} />
              </SelectTrigger>
              <SelectContent className="dark">
                {kindsFor(side).map(kind => <SelectItem key={kind} value={kind}>{copy[kind]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>
    </section>
  )
}
