'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { Resolved } from '@/shared/lib/resolve-overridable'
import type { TradeSlug } from '@/shared/modules/construction/core/constants/trade-slugs'

import { useId } from 'react'

import { SourceTag } from '@/features/calculators/remodel-roi-calculator/ui/components/story/source-tag'
import { SAVINGS_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { useTradeName } from '@/features/trade-scenes/hooks/use-trade-name'
import { SavingsFigure } from '@/features/trade-scenes/ui/components/panel/savings-figure'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { InputGroup, InputGroupAddon, InputGroupText } from '@/shared/components/ui/input-group'
import { MoneyField } from '@/shared/components/ui/money-field'
import { formatAsDollars } from '@/shared/lib/formatters'
import { REPAIRS_PER_YEAR } from '@/shared/modules/construction/core/constants/repairs-per-year'

interface RepairsLineProps {
  repairsByTrade: Partial<Record<TradeSlug, Resolved>>
  repairsMonthly: number
  disclosure: readonly string[]
}

// Each trade's yearly figure edits in place, as the ROI calculator's repairs field does: empty shows the working number,
// a typed one is tagged as the homeowner's.
export function RepairsLine({ repairsByTrade, repairsMonthly, disclosure }: RepairsLineProps) {
  const overrides = useSceneInputs((state: TradeSceneInputs) => state.repairsOverrides)
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const tradeName = useTradeName()
  const hintId = useId()
  const rows = Object.entries(repairsByTrade) as [TradeSlug, Resolved][]
  const working: Partial<Record<TradeSlug, number>> = REPAIRS_PER_YEAR

  function setRepairs(trade: TradeSlug, next: number | null) {
    inputs.setState({ repairsOverrides: { ...inputs.getState().repairsOverrides, [trade]: next } })
  }

  return (
    <div className="grid gap-2">
      {/* A trade with nothing to keep up shows no figure rather than $0; its row stays editable. */}
      {repairsMonthly > 0
        ? <SavingsFigure label={SAVINGS_COPY.repairsFigure} monthly={repairsMonthly} disclosure={disclosure} />
        : <span className="text-sm font-semibold text-muted-foreground">{SAVINGS_COPY.repairsLabel}</span>}
      <p id={hintId} className="text-xs text-muted-foreground">{SAVINGS_COPY.repairsHint}</p>
      <ul className="grid gap-2">
        {rows.map(([trade, resolved]) => {
          const name = tradeName(trade)
          return (
            // The tag sits under the trade's name so a long name keeps the row's width and never truncates.
            <li key={trade} className="grid grid-cols-[minmax(0,1fr)_8.5rem] items-center gap-x-3">
              <span className="grid justify-items-start gap-1">
                <span className="text-sm font-semibold">{name}</span>
                <SourceTag tag={resolved.source === 'input' ? 'yours' : 'assumption'} className="justify-self-start" />
              </span>
              <InputGroup className="h-11">
                <MoneyField
                  aria-label={`${name} ${SAVINGS_COPY.repairsLabel.toLowerCase()}`}
                  aria-describedby={hintId}
                  value={overrides[trade] ?? null}
                  onChange={next => setRepairs(trade, next)}
                  className="h-11 flex-1 rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0 dark:bg-transparent"
                  data-slot="input-group-control"
                  placeholder={formatAsDollars(working[trade] ?? 0)}
                />
                <InputGroupAddon align="inline-end"><InputGroupText>{SAVINGS_COPY.repairsSuffix}</InputGroupText></InputGroupAddon>
              </InputGroup>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
