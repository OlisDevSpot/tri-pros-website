'use client'

import type { SavingsCategory, TradeSceneInputs } from '@/features/trade-scenes/types'

import { useId } from 'react'

import { REPAIRS_COPY, SAVINGS_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { SAVINGS_CATEGORIES } from '@/features/trade-scenes/constants/savings-categories'
import { repairsFigure } from '@/features/trade-scenes/lib/repairs-figure'
import { repairsRows } from '@/features/trade-scenes/lib/repairs-rows'
import { CountedDollars } from '@/features/trade-scenes/ui/components/panel/counted-dollars'
import { RepairsRowField } from '@/features/trade-scenes/ui/components/panel/repairs-row-field'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { InputGroup, InputGroupAddon, InputGroupText } from '@/shared/components/ui/input-group'
import { Label } from '@/shared/components/ui/label'
import { MoneyField } from '@/shared/components/ui/money-field'

// What running the home costs before any work. The build's savings are cut from these same figures, and the repairs
// total comes from the helper Savings uses, so the two tabs never differ by a rounding.
export function RepairsSection() {
  const bills = useSceneInputs((state: TradeSceneInputs) => state.bills)
  const property = useSceneInputs((state: TradeSceneInputs) => state.property)
  const overrides = useSceneInputs((state: TradeSceneInputs) => state.repairsOverrides)
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const fieldId = useId()
  const hintId = useId()
  const repairsId = useId()
  const rows = repairsRows(property)
  const repairs = repairsFigure(rows.map(row => row.trade), overrides)
  const monthly = (bills.electric.now ?? 0) + (bills.gas.now ?? 0) + repairs.monthly

  function setBill(category: SavingsCategory, next: number | null) {
    inputs.setState(state => ({ bills: { ...state.bills, [category]: { ...state.bills[category], now: next } } }))
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-1.5">
        <ul className="grid divide-y divide-border *:py-2.5">
          {SAVINGS_CATEGORIES.map(category => (
            <li key={category} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2.5">
              <Label htmlFor={`${fieldId}-${category}`} className="text-sm font-bold">{SAVINGS_COPY.billLabel(category)}</Label>
              {/* The digits sit right against the unit, and the field is as wide as a bill with cents. */}
              <InputGroup className="h-11 w-auto has-[>[data-align=inline-end]]:[&>input]:pr-0.5">
                <MoneyField
                  id={`${fieldId}-${category}`}
                  cents
                  value={bills[category].now}
                  onChange={next => setBill(category, next)}
                  aria-describedby={hintId}
                  className="box-content h-11 w-[9ch] rounded-none border-0 bg-transparent py-0 text-right font-bold shadow-none focus-visible:ring-0 dark:bg-transparent"
                  data-slot="input-group-control"
                  placeholder="$0"
                />
                <InputGroupAddon align="inline-end"><InputGroupText>{SAVINGS_COPY.billSuffix}</InputGroupText></InputGroupAddon>
              </InputGroup>
            </li>
          ))}
        </ul>
        <p id={hintId} className="text-xs text-muted-foreground">{SAVINGS_COPY.billHint}</p>
      </div>
      <section aria-labelledby={repairsId} className="grid">
        <p id={repairsId} className="text-xs font-bold tracking-wider text-muted-foreground uppercase">{SAVINGS_COPY.repairsLabel}</p>
        <ul className="grid divide-y divide-border *:py-2.5">
          {rows.map(row => <RepairsRowField key={row.trade} row={row} />)}
        </ul>
      </section>
      <div className="grid gap-1 border-t border-border pt-3">
        <p className="flex items-baseline justify-between gap-2.5">
          <span className="text-sm font-semibold text-muted-foreground">{REPAIRS_COPY.total}</span>
          <span className="inline-flex shrink-0 items-baseline gap-1">
            <span className="font-sans text-2xl font-semibold"><CountedDollars value={monthly} /></span>
            <span className="text-xs font-bold text-muted-foreground">{REPAIRS_COPY.perMonth}</span>
          </span>
        </p>
        <p className="text-xs text-muted-foreground">{REPAIRS_COPY.lead}</p>
      </div>
    </div>
  )
}
