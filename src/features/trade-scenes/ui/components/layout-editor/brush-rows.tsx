'use client'

import { SCENE_VIEW_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group'
import { cn } from '@/shared/lib/utils'

// Radix values are strings, and a toggle group reads '' as nothing chosen, so the choices that are no kind of their own
// go by these words.
export type BrushRowExtraValue = 'no-change' | 'keep' | 'none'

interface BrushRow<Id extends string, Extra extends BrushRowExtraValue> {
  ids: readonly Id[]
  value: Id | Extra
  onChange: (value: Id | Extra) => void
  extras: readonly { value: Extra, label: string }[]
}

interface BrushRowsProps<Id extends string, Today extends BrushRowExtraValue, Build extends BrushRowExtraValue> {
  // A narrow stage scrolls each row sideways instead of wrapping it.
  narrow: boolean
  existing: BrushRow<Id, Today>
  proposed: BrushRow<Id, Build>
  labelOf: (id: Id) => string
}

export function BrushRows<Id extends string, Today extends BrushRowExtraValue, Build extends BrushRowExtraValue>({ narrow, existing, proposed, labelOf }: BrushRowsProps<Id, Today, Build>) {
  const scroller = cn(narrow ? '-mx-4 overflow-x-auto px-4 pb-1' : '')
  const group = cn('justify-start', narrow ? 'w-max flex-nowrap' : 'w-full flex-wrap')

  const row = <Extra extends BrushRowExtraValue>(label: string, { ids, value, onChange, extras }: BrushRow<Id, Extra>) => (
    <div className="grid gap-1">
      <span className="text-sm font-bold text-foreground">{label}</span>
      <div className={scroller}>
        <ToggleGroup
          type="single"
          variant="segmented"
          size="sm"
          aria-label={label}
          className={group}
          value={value}
          onValueChange={(next) => {
            const picked = ids.find(id => id === next) ?? extras.find(extra => extra.value === next)?.value
            if (picked !== undefined) {
              onChange(picked)
            }
          }}
        >
          {ids.map(id => <ToggleGroupItem key={id} value={id}>{labelOf(id)}</ToggleGroupItem>)}
          {extras.map(extra => <ToggleGroupItem key={extra.value} value={extra.value}>{extra.label}</ToggleGroupItem>)}
        </ToggleGroup>
      </div>
    </div>
  )

  return (
    <div className="grid gap-2">
      {row(SCENE_VIEW_LABELS.existing, existing)}
      {row(SCENE_VIEW_LABELS.proposed, proposed)}
    </div>
  )
}
