'use client'

import { SAVINGS_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { CountedDollars } from '@/features/trade-scenes/ui/components/panel/counted-dollars'
import { EstimateDisclosure } from '@/features/trade-scenes/ui/components/panel/estimate-disclosure'
import { cn } from '@/shared/lib/utils'

interface SavingsFigureProps {
  label: string
  monthly: number
  disclosure: readonly string[]
  total?: boolean
}

// "about $X a month less*": whole dollars, always an estimate, never a promise.
export function SavingsFigure({ label, monthly, disclosure, total }: SavingsFigureProps) {
  return (
    <div className="grid gap-0.5">
      <span className="text-sm font-semibold text-muted-foreground">{label}</span>
      <p className="flex items-center gap-0.5">
        <span className={cn('text-pretty', total ? 'text-2xl font-semibold text-(--presentation-accent)' : 'text-xl font-semibold')}>
          {`${SAVINGS_COPY.figure.before} `}
          <CountedDollars value={monthly} />
          {` ${SAVINGS_COPY.figure.after}`}
        </span>
        <EstimateDisclosure lines={disclosure} />
      </p>
    </div>
  )
}
