'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { useState } from 'react'

import { SHINGLE_COPY, SHINGLE_LINE_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { useSetHomeMaterial } from '@/features/trade-scenes/hooks/use-set-home-material'
import { SegmentedField } from '@/features/trade-scenes/ui/components/panel/segmented-field'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { cn } from '@/shared/lib/utils'
import { LA_MIN_AGED_SRI, OWENS_CORNING_SHINGLES } from '@/shared/modules/construction/core/constants/owens-corning-shingles'

type ShingleLine = (typeof OWENS_CORNING_SHINGLES)[number]['line']

const LINES: readonly ShingleLine[] = ['cool', 'cool-plus']

// The swatch fills are Owens Corning's own colours, the one place the panel paints a colour that is not a token.
export function ShingleColors() {
  const colorId = useSceneInputs((state: TradeSceneInputs) => state.homeMaterials.shingleColor)
  const setHomeMaterial = useSetHomeMaterial()
  const picked = OWENS_CORNING_SHINGLES.find(color => color.id === colorId) ?? null
  const [chosenLine, setChosenLine] = useState<ShingleLine>(picked?.line ?? 'cool')
  const line = picked?.line ?? chosenLine
  const colors = OWENS_CORNING_SHINGLES.filter(color => color.line === line)

  function changeLine(next: ShingleLine) {
    setChosenLine(next)
    if (picked && picked.line !== next) {
      setHomeMaterial({ kind: 'fact', patch: { shingleColor: null } })
    }
  }

  return (
    <div className="grid gap-2 px-1 pt-2">
      <SegmentedField size="slim" label={SHINGLE_COPY.label} value={line} options={LINES} labels={SHINGLE_LINE_LABELS} onChange={changeLine} />
      <div role="radiogroup" aria-label={SHINGLE_COPY.label} className="flex flex-wrap gap-1.5">
        {colors.map(color => (
          <button
            key={color.id}
            type="button"
            role="radio"
            aria-checked={color.id === colorId}
            aria-label={color.name}
            title={color.name}
            onClick={() => setHomeMaterial({ kind: 'fact', patch: { shingleColor: color.id } })}
            style={{ backgroundColor: color.hex }}
            className={cn('size-7 cursor-pointer rounded-md outline-none ring-1 ring-foreground/20 ring-inset focus-visible:ring-[3px] focus-visible:ring-ring/50', color.id === colorId && 'ring-2 ring-primary')}
          />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        <span className="font-bold text-foreground">{picked?.name ?? SHINGLE_COPY.notPicked}</span>
        {picked && ` · ${picked.agedSri >= LA_MIN_AGED_SRI ? SHINGLE_COPY.sriMeetsLa(String(picked.agedSri)) : SHINGLE_COPY.sriMeetsTitle24(String(picked.agedSri))}`}
      </p>
    </div>
  )
}
