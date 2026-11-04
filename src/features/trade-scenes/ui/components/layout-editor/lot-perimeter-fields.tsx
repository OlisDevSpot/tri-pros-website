'use client'

import type { FenceKindId, LineRange, LotLayout, LotSide, TradeSceneInputs } from '@/features/trade-scenes/types'

import { CONTROLS_CLASSES } from '@/features/trade-scenes/constants/controls-classes'
import { FENCE_KIND_INDEX, FENCE_KINDS, FENCE_NONE } from '@/features/trade-scenes/constants/fence-kinds'
import { LAYOUT_EDITOR_COPY } from '@/features/trade-scenes/constants/layout-editor-copy'
import { useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { useResolvedLayout } from '@/features/trade-scenes/contexts/resolved-layout-context'
import { commitLayout } from '@/features/trade-scenes/lib/create-layout-editor'
import { fenceKindAt } from '@/features/trade-scenes/lib/fence-kind-at'
import { fenceLineCells } from '@/features/trade-scenes/lib/lot-fences'
import { paintFenceCells } from '@/features/trade-scenes/lib/paint-fence'
import { perimeterKindsFor } from '@/features/trade-scenes/lib/perimeter-kinds'
import { useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/components/ui/select'

const SIDES = ['front', 'left', 'right', 'back'] as const satisfies readonly LotSide[]
// Radix Select reserves '' for no value.
const NONE = 'none'

function lotLineOf(lot: LotLayout, side: LotSide): LineRange {
  if (side === 'front' || side === 'back') {
    return { axis: 'across', line: side === 'front' ? 0 : lot.rows, from: 0, to: lot.cols }
  }
  return { axis: 'along', line: side === 'left' ? 0 : lot.cols, from: 0, to: lot.rows }
}

// '' shows the placeholder: a lot line whose cells differ has no one kind to show.
function sideValue(lot: LotLayout, range: LineRange): FenceKindId | typeof NONE | '' {
  const values = new Set(fenceLineCells(range, lot).map(i => lot.fence.existing[range.axis][i]))
  if (values.size !== 1) {
    return ''
  }
  const [value] = values
  return fenceKindAt(value) ?? NONE
}

export function LotPerimeterFields() {
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const editor = useLayoutEditorApi()
  const { layout, fenceMask } = useResolvedLayout()
  const { lot } = layout
  const copy = LAYOUT_EDITOR_COPY.fences

  const setSide = (side: LotSide, value: string) => {
    const kind = perimeterKindsFor(side).find(k => k === value)
    if (!kind && value !== NONE) {
      return
    }
    const existing = paintFenceCells(lot.fence.existing, lot, lotLineOf(lot, side), kind ? FENCE_KIND_INDEX[kind] : FENCE_NONE, fenceMask)
    if (existing === lot.fence.existing) {
      return
    }
    commitLayout(inputs, editor, { ...layout, lot: { ...lot, fence: { ...lot.fence, existing } }, source: 'edited' })
  }

  return (
    <section className="grid gap-2">
      <h3 className={CONTROLS_CLASSES.capsLabel}>{copy.title}</h3>
      <div className="grid grid-cols-2 gap-2">
        {SIDES.map(side => (
          <div key={side} className="grid gap-1">
            <span className="text-xs font-bold text-muted-foreground">{copy[side]}</span>
            <Select value={sideValue(lot, lotLineOf(lot, side))} onValueChange={value => setSide(side, value)}>
              <SelectTrigger size="sm" className="w-full" aria-label={copy[side]} data-lot-side={side}>
                <SelectValue placeholder={copy.mixed} />
              </SelectTrigger>
              <SelectContent className="dark">
                {perimeterKindsFor(side).map(kind => <SelectItem key={kind} value={kind}>{FENCE_KINDS[kind].label}</SelectItem>)}
                <SelectItem value={NONE}>{copy.none}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        ))}
      </div>
    </section>
  )
}
