import type { ComponentProps } from 'react'

import type { VisitMeter as VisitMeterData } from '@/shared/modules/meetings/conversations/types'

import { toneClasses } from '@/shared/constants/status-tones'
import { cn } from '@/shared/lib/utils'
import { meterAriaLabel, meterStatusLine, meterStrips } from '@/shared/modules/meetings/conversations/lib/visit-meter-copy'

interface VisitMeterProps extends Omit<ComponentProps<'div'>, 'children'> {
  meter: VisitMeterData
  /** `strips` for tight views (the schedule): no words, the aria-label carries them. */
  variant?: 'line' | 'strips'
}

export function VisitMeter({ meter, variant = 'line', className, ...props }: VisitMeterProps) {
  const strips = meterStrips(meter)
  const bar = (
    <span aria-hidden className={cn('flex shrink-0 gap-1', variant === 'strips' && 'w-full')}>
      {strips.map(strip => (
        <span
          key={strip.signal}
          className={cn('h-1.5 rounded-full', variant === 'strips' ? 'flex-1' : 'w-4', toneClasses(strip.tone).dot)}
        />
      ))}
    </span>
  )

  if (variant === 'strips') {
    return (
      <div role="img" aria-label={meterAriaLabel(meter)} className={cn('flex h-3 items-center', className)} {...props}>
        {bar}
      </div>
    )
  }

  const line = meterStatusLine(meter)
  return (
    <div role="group" aria-label={meterAriaLabel(meter)} className={cn('flex h-5 min-w-0 items-center gap-2', className)} {...props}>
      {bar}
      <span className={cn('min-w-0 truncate text-xs', toneClasses(line.tone).text)}>{line.text}</span>
    </div>
  )
}
