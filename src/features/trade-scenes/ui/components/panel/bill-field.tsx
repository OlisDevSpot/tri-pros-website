'use client'

import type { SavingsCategory, TradeSceneInputs } from '@/features/trade-scenes/types'

import { useId } from 'react'

import { SAVINGS_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { UnitMoneyField } from '@/features/trade-scenes/ui/components/fields/unit-money-field'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { Label } from '@/shared/components/ui/label'

interface BillFieldProps {
  category: SavingsCategory
}

export function BillField({ category }: BillFieldProps) {
  const now = useSceneInputs((state: TradeSceneInputs) => state.bills[category].now)
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const id = useId()
  const hintId = useId()

  function setBill(next: number | null) {
    const { bills } = inputs.getState()
    inputs.setState({ bills: { ...bills, [category]: { ...bills[category], now: next } } })
  }

  return (
    <div className="grid gap-1">
      <div className="grid min-w-0 gap-1.5">
        <Label htmlFor={id} className="text-xs font-bold">{SAVINGS_COPY.billLabel(category)}</Label>
        <UnitMoneyField id={id} cents value={now} onChange={setBill} unit={SAVINGS_COPY.billSuffix} aria-describedby={hintId} className="justify-self-start" />
      </div>
      <p id={hintId} className="text-xs text-muted-foreground">{SAVINGS_COPY.billHint}</p>
    </div>
  )
}
