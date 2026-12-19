'use client'

import { RollingFigure } from '@/features/proposal-flow/ui/components/proposal/rolling-figure'
import { cn } from '@/shared/lib/utils'

interface Term {
  label: string
  value: number
}

interface Props {
  terms: [Term, Term, Term]
  operator: '+' | '−'
  cents: boolean
  /** The labels are wider than the amounts, so the phone row needs its smaller step. */
  wideLabels: boolean
}

/** The sum behind the payment, on one line: two amounts and what they make. */
export function PaymentPanelSum({ terms, operator, cents, wideLabels }: Props) {
  const signs = [operator, '='] as const

  return (
    // Amounts with cents are three characters longer each, so on a phone they step down to stay on the line. The
    // amount keeps one height at every step, so the panel is as tall paying cash as with a loan.
    <div className={cn('flex items-start border-t border-on-media/12 pt-3.5 leading-tight font-bold @min-[700px]/proposal:gap-4 @min-[700px]/proposal:text-lg', cents ? 'gap-1.5 text-xs' : wideLabels ? 'gap-1.5 text-sm' : 'gap-2.5 text-base')}>
      {terms.map((term, i) => (
        <div key={term.label} className="contents">
          {i > 0 && <span className="text-(--presentation-accent)" aria-hidden>{signs[i - 1]}</span>}
          <div className="grid justify-items-start gap-1.25">
            <span className="flex h-5 items-center @min-[700px]/proposal:h-5.5">
              <RollingFigure value={term.value} cents={cents} />
            </span>
            <span className="text-xs font-bold tracking-tight whitespace-nowrap text-on-media-muted">{term.label}</span>
          </div>
        </div>
      ))}
    </div>
  )
}
