import type { VisitMeterDetail } from '@/shared/modules/meetings/conversations/types'

import { toneClasses } from '@/shared/constants/status-tones'
import { cn } from '@/shared/lib/utils'
import { meterAriaLabel, meterLegendLabels, meterStrips } from '@/shared/modules/meetings/conversations/lib/visit-meter-copy'

interface VisitMeterLegendProps {
  meter: VisitMeterDetail
  className?: string
}

export function VisitMeterLegend({ meter, className }: VisitMeterLegendProps) {
  const labels = meterLegendLabels(meter)
  return (
    <ol aria-label={meterAriaLabel(meter)} className={cn('grid grid-cols-3 gap-2', className)}>
      {meterStrips(meter).map(strip => (
        <li key={strip.signal} className="min-w-0 space-y-1">
          <span aria-hidden className={cn('block h-1.5 rounded-full', toneClasses(strip.tone).dot)} />
          <p className="truncate text-xs font-medium">{strip.label}</p>
          <p className={cn('truncate text-xs', strip.done ? 'text-muted-foreground' : toneClasses(strip.tone).text)}>{labels[strip.signal]}</p>
        </li>
      ))}
    </ol>
  )
}
