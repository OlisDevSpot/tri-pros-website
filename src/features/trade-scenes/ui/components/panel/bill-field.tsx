'use client'

import type { SavingsCategory, TradeSceneInputs } from '@/features/trade-scenes/types'

import { useId } from 'react'

import { SAVINGS_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { InputGroup, InputGroupAddon, InputGroupText } from '@/shared/components/ui/input-group'
import { Label } from '@/shared/components/ui/label'
import { MoneyField } from '@/shared/components/ui/money-field'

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
        {/* The unit is an addon rather than MoneyField's inline suffix, so it still shows while the field is empty; the digits
            sit right against it. */}
        <InputGroup className="h-11 w-auto justify-self-start has-[>[data-align=inline-end]]:[&>input]:pr-0.5">
          <MoneyField
            id={id}
            cents
            value={now}
            onChange={setBill}
            aria-describedby={hintId}
            className="box-content h-11 w-[9ch] rounded-none border-0 bg-transparent py-0 text-right font-bold shadow-none focus-visible:ring-0 dark:bg-transparent"
            data-slot="input-group-control"
            placeholder="$0"
          />
          <InputGroupAddon align="inline-end"><InputGroupText>{SAVINGS_COPY.billSuffix}</InputGroupText></InputGroupAddon>
        </InputGroup>
      </div>
      <p id={hintId} className="text-xs text-muted-foreground">{SAVINGS_COPY.billHint}</p>
    </div>
  )
}
