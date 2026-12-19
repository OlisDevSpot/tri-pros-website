'use client'

import type { CSSProperties } from 'react'
import type { AssumedRate } from '@/features/proposal-flow/hooks/use-assumed-rate'

import type { FinanceOption } from '@/shared/db/schema'

import { useId } from 'react'

import { LOAN_COPY } from '@/features/proposal-flow/constants/funding-copy'
import { formatApr } from '@/features/proposal-flow/lib/monthly-range'
import { FoldAway } from '@/features/proposal-flow/ui/components/proposal/fold-away'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { Slider } from '@/shared/components/ui/slider'
import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group'
import { cn } from '@/shared/lib/utils'

interface Props {
  /** The term on screen. Null only while the terms load. */
  shown: FinanceOption | null
  assumed: AssumedRate
  disabled: boolean
}

export function RateRow({ shown, assumed, disabled }: Props) {
  const labelId = useId()
  const { steps, index, rate } = assumed
  const one = rate !== null
  const last = Math.max(1, steps.length - 1)
  const position = index / last
  const low = shown ? formatApr(shown.aprLow) : ''
  const value = !shown ? null : one ? `${rate.toFixed(2)}% APR` : assumed.ranged ? `${low}% – ${formatApr(shown.aprHigh)}% APR` : `${low}% APR`

  return (
    <div className="border-t border-border py-4">
      {/* As tall as the switch on a touch screen, so a term with one rate, which has no switch, keeps the row's height. */}
      <div className="flex min-h-11 items-center justify-between gap-3 pointer-coarse:min-h-12.5">
        <div className="grid gap-1.25">
          <p id={labelId} className="text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase">{shown ? LOAN_COPY[shown.loanType].name : <>&nbsp;</>}</p>
          {value === null
            ? <Skeleton className="h-5 w-36" />
            : <p className="text-sm leading-5 font-bold whitespace-nowrap tabular-nums">{value}</p>}
        </div>
        {assumed.ranged && (
          <ToggleGroup
            type="single"
            variant="segmented"
            aria-label="Rate shown"
            value={one ? 'one' : 'range'}
            disabled={disabled}
            onValueChange={next => next && assumed.setOne(next === 'one')}
          >
            <ToggleGroupItem value="range" className="font-bold pointer-coarse:h-11">Range</ToggleGroupItem>
            <ToggleGroupItem value="one" className="font-bold pointer-coarse:h-11">One rate</ToggleGroupItem>
          </ToggleGroup>
        )}
      </div>
      <FoldAway open={one}>
        <Slider
          className="mt-2 h-11"
          min={0}
          max={last}
          step={1}
          value={[index]}
          disabled={disabled}
          onValueChange={([i]) => assumed.setIndex(i ?? 0)}
          thumbProps={{ 'aria-labelledby': labelId, 'aria-label': 'Assumed interest rate', 'aria-valuetext': `${(steps[index] ?? 0).toFixed(2)}% APR`, 'className': 'size-5' }}
        />
        {/* The tag sits under the handle: Radix keeps the 20px thumb inside the track, so its centre runs from 10px to
            10px short of the far end. */}
        <div className="relative -mt-0.5 h-7.5 text-xs font-bold tabular-nums text-muted-foreground" aria-hidden style={{ '--rate-position': position } as CSSProperties}>
          <span className={cn('absolute top-1.5 left-0 whitespace-nowrap transition-opacity duration-200 motion-reduce:transition-none', position < 0.3 && 'opacity-0')}>{`Best ${(steps[0] ?? 0).toFixed(2)}%`}</span>
          <span className={cn('absolute top-1.5 right-0 whitespace-nowrap transition-opacity duration-200 motion-reduce:transition-none', position > 0.7 && 'opacity-0')}>{`Highest ${(steps.at(-1) ?? 0).toFixed(2)}%`}</span>
          <b className="absolute top-0 left-[calc(10px+(100%-20px)*var(--rate-position))] -translate-x-1/2 rounded-lg bg-primary px-2.25 py-1.25 text-sm leading-none font-bold whitespace-nowrap text-primary-foreground before:absolute before:-top-1 before:left-1/2 before:size-2.25 before:-translate-x-1/2 before:rotate-45 before:rounded-xs before:bg-primary">
            {`${(steps[index] ?? 0).toFixed(2)}%`}
          </b>
        </div>
      </FoldAway>
    </div>
  )
}
