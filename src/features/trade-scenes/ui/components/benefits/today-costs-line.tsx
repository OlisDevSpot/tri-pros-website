'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { CONTROLS_CLASSES } from '@/features/trade-scenes/constants/controls-classes'
import { BENEFITS_COPY, SAVINGS_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { useSceneVisibleArea } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import { useBenefitsFigures } from '@/features/trade-scenes/hooks/use-benefits-figures'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { toneClasses } from '@/shared/constants/status-tones'
import { cn } from '@/shared/lib/utils'
import { CLIMATE_LABELS } from '@/shared/modules/construction/core/constants/climate-presets'

// The phone has room for the total only; the breakdown waits in the editor.
export function TodayCostsLine() {
  const { today } = useBenefitsFigures()
  const climate = useSceneInputs((state: TradeSceneInputs) => state.climate)
  const { shape } = useSceneVisibleArea()

  return (
    <span className={cn('inline-flex min-w-0 items-baseline gap-2 whitespace-nowrap', shape === 'portrait' && 'flex-1')}>
      <span data-costs-label className={CONTROLS_CLASSES.capsLabel}>{BENEFITS_COPY.head.todayCosts}</span>
      {shape !== 'portrait' && (
        <span data-costs-parts className="min-w-0 truncate text-xs text-muted-foreground">
          <span data-costs-area className={cn(climate === null && ['font-bold', toneClasses('attention').text])}>
            {climate === null ? BENEFITS_COPY.areaMissing : CLIMATE_LABELS[climate]}
          </span>
          {BENEFITS_COPY.head.parts(String(today.electric), String(today.gas), String(today.repairs))}
        </span>
      )}
      <b data-costs-total className="text-lg font-semibold tabular-nums">
        {`$${today.total}`}
        <small className="text-xs font-bold text-muted-foreground">{SAVINGS_COPY.billSuffix}</small>
      </b>
    </span>
  )
}
