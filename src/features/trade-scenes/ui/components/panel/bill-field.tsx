'use client'

import type { SavingsCategory, TradeSceneInputs } from '@/features/trade-scenes/types'

import { useId } from 'react'

import { SAVINGS_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { MoneyField } from '@/features/trade-scenes/ui/components/panel/money-field'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'

interface BillFieldProps {
  category: SavingsCategory
}

export function BillField({ category }: BillFieldProps) {
  const now = useSceneInputs((state: TradeSceneInputs) => state.bills[category].now)
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const hintId = useId()

  function setBill(next: number | null) {
    const { bills } = inputs.getState()
    inputs.setState({ bills: { ...bills, [category]: { ...bills[category], now: next } } })
  }

  return (
    <div className="grid gap-1">
      <MoneyField label={SAVINGS_COPY.billLabel(category)} value={now} onChange={setBill} prefix="$" suffix={SAVINGS_COPY.billSuffix} describedBy={hintId} />
      <p id={hintId} className="text-xs text-muted-foreground">{SAVINGS_COPY.billHint}</p>
    </div>
  )
}
