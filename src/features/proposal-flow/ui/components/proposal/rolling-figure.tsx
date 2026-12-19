'use client'

import NumberFlow from '@number-flow/react'

import { ROLLING_CURRENCY_FORMAT } from '@/features/proposal-flow/constants/rolling-figure'
import { cn } from '@/shared/lib/utils'

interface Props {
  value: number
  /** Show cents. Off, the figure is rounded to whole dollars. */
  cents?: boolean
  suffix?: string
  className?: string
  suffixClassName?: string
}

// NumberFlow reads the value to assistive tech whole (an image with the amount as its label), never digit by digit,
// and it stops rolling under prefers-reduced-motion by itself.
export function RollingFigure({ value, cents = false, suffix, className, suffixClassName }: Props) {
  return (
    <span className={cn('inline-flex items-baseline tabular-nums', className)}>
      <NumberFlow value={value} locales="en-US" format={cents ? ROLLING_CURRENCY_FORMAT.cents : ROLLING_CURRENCY_FORMAT.whole} />
      {suffix && <small className={suffixClassName}>{suffix}</small>}
    </span>
  )
}
