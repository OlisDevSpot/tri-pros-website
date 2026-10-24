'use client'

import type { ComponentProps } from 'react'

import { moneyFigureWidth } from '@/features/trade-scenes/lib/money-figure-width'
import { InputGroup, InputGroupAddon, InputGroupText } from '@/shared/components/ui/input-group'
import { MoneyField } from '@/shared/components/ui/money-field'
import { cn } from '@/shared/lib/utils'

interface UnitMoneyFieldProps extends Omit<ComponentProps<typeof MoneyField>, 'value' | 'suffix' | 'placeholder' | 'className'> {
  value: number | null
  unit: string
  placeholder?: string
  className?: string
}

// The shared money field with its unit as an addon rather than MoneyField's inline suffix, so the unit still shows while
// the field is empty. The box hugs the figure and the unit sits right against it, so "$240/mo" reads as one amount; a
// placeholder is drawn lighter than a typed figure, so a working number never passes for one the homeowner gave.
export function UnitMoneyField({ value, unit, cents = false, placeholder = '$0', className, ...rest }: UnitMoneyFieldProps) {
  return (
    <InputGroup className={cn('h-11 w-auto items-baseline has-[>[data-align=inline-end]]:[&>input]:pr-0.5', className)}>
      <MoneyField
        {...rest}
        value={value}
        cents={cents}
        placeholder={placeholder}
        style={{ width: moneyFigureWidth(value, cents, placeholder) }}
        className="box-content h-11 rounded-none border-0 bg-transparent py-0 text-right font-sans text-xl font-semibold shadow-none placeholder:font-normal focus-visible:ring-0 md:text-xl dark:bg-transparent"
        data-slot="input-group-control"
      />
      <InputGroupAddon align="inline-end"><InputGroupText className="text-xs font-bold">{unit}</InputGroupText></InputGroupAddon>
    </InputGroup>
  )
}
