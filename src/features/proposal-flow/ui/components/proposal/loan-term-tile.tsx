'use client'

import type { FinanceOption } from '@/shared/db/schema'

import { LOWEST_MONTHLY_BADGE } from '@/features/proposal-flow/constants/funding-copy'
import { formatApr, hasRateRange } from '@/features/proposal-flow/lib/monthly-range'
import { Label } from '@/shared/components/ui/label'
import { RadioGroupItem } from '@/shared/components/ui/radio-group'
import { cn } from '@/shared/lib/utils'

interface Props {
  option: FinanceOption
  checked: boolean
  badged: boolean
  disabled: boolean
}

export function LoanTermTile({ option, checked, badged, disabled }: Props) {
  const id = `loan-term-${option.id}`
  const apr = hasRateRange(option) ? `${formatApr(option.aprLow)}–${formatApr(option.aprHigh)}%` : `${formatApr(option.aprLow)}%`

  return (
    // The tile is the radio's label, so a press anywhere on it picks the term; the radio itself is off screen and the
    // tile shows its focus.
    <Label
      htmlFor={id}
      className={cn(
        'relative grid h-15 cursor-pointer content-center justify-items-start gap-0.75 rounded-xl border border-border-strong bg-card px-2.5 leading-normal font-normal transition-[translate,box-shadow,background-color,border-color] duration-250 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-row-hover pressed:bg-row-press has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50 motion-reduce:transition-none @min-[700px]/proposal:h-17 @min-[700px]/proposal:px-3.5',
        checked && '-translate-y-0.5 border-primary/45 bg-row-selected shadow-raised-lg hover:bg-row-selected',
        disabled && 'cursor-not-allowed',
        disabled && !checked && 'hover:bg-card',
      )}
    >
      <RadioGroupItem id={id} value={String(option.id)} className="sr-only" />
      {badged && (
        <span className="absolute -top-2.25 -right-1 rounded-full bg-primary px-1.5 py-1 text-xs leading-none font-bold whitespace-nowrap text-primary-foreground @min-[700px]/proposal:right-2.5">
          {LOWEST_MONTHLY_BADGE}
        </span>
      )}
      <span className={cn('font-sans text-base leading-tight font-semibold whitespace-nowrap @min-[700px]/proposal:text-lg', checked && 'text-primary')}>{`${option.termInMonths / 12} years`}</span>
      <span className="text-xs font-bold whitespace-nowrap text-muted-foreground tabular-nums @min-[700px]/proposal:text-sm">{apr}</span>
    </Label>
  )
}
