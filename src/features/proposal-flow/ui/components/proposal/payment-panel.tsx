'use client'

import type { FinanceOption } from '@/shared/db/schema'

import { NumberFlowGroup } from '@number-flow/react'

import { assumedRateLine, LOAN_COPY, PAYMENT_PANEL_COPY } from '@/features/proposal-flow/constants/funding-copy'
import { PANEL_FIGURE_CLASS, PANEL_SUFFIX_CLASS } from '@/features/proposal-flow/constants/payment-panel'
import { formatApr, getMonthlyRange, hasRateRange, monthlyAtRate } from '@/features/proposal-flow/lib/monthly-range'
import { pickPanelFigureSize } from '@/features/proposal-flow/lib/panel-figure-size'
import { PaymentPanelSum } from '@/features/proposal-flow/ui/components/proposal/payment-panel-sum'
import { RollingFigure } from '@/features/proposal-flow/ui/components/proposal/rolling-figure'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { formatAsDollars } from '@/shared/lib/formatters'
import { cn } from '@/shared/lib/utils'

interface Props {
  allCash: boolean
  /** The term on screen. Null while the terms load; ignored when paying all cash. */
  shown: FinanceOption | null
  /** The assumed rate as a percent while "One rate" is on, else null. */
  assumedRate: number | null
  finalTcp: number
  deposit: number
  cash: number
  financed: number
  cents: boolean
  format: (value: number) => string
}

export function PaymentPanel({ allCash, shown, assumedRate, finalTcp, deposit, cash, financed, cents, format }: Props) {
  const loan = allCash ? null : shown
  const range = loan ? getMonthlyRange(financed, loan) : null
  const one = loan && assumedRate !== null ? monthlyAtRate(financed, assumedRate, loan.termInMonths) : null
  const ranged = loan !== null && one === null && hasRateRange(loan)
  // Monthly payments are estimates, so they show whole dollars; the cash price is exact and follows the page's cents.
  const figures = allCash ? [finalTcp] : range === null ? [] : one !== null ? [one] : ranged ? [range.low, range.high] : [range.low]
  const size = pickPanelFigureSize(figures.map(figure => (allCash ? format(figure) : formatAsDollars(figure))), !allCash)
  const rateText = loan === null ? '' : assumedRate !== null ? `${assumedRate.toFixed(2)}% APR` : ranged ? `${formatApr(loan.aprLow)}–${formatApr(loan.aprHigh)}%` : `${formatApr(loan.aprLow)}% APR`
  const loading = !allCash && loan === null
  // A term with one rate has no range to land in, so it reads as the one-rate line does.
  const line = allCash
    ? PAYMENT_PANEL_COPY.cashLine
    : assumedRate !== null
      ? assumedRateLine(assumedRate.toFixed(2))
      : loan !== null && !ranged
        ? assumedRateLine(formatApr(loan.aprLow))
        : PAYMENT_PANEL_COPY.rangeLine

  return (
    <div className="grid gap-3 overflow-hidden rounded-2xl border border-on-media/8 bg-(image:--payment-panel) px-5.5 py-5 text-on-media shadow-raised-lg @min-[700px]/proposal:p-7.5">
      <p className="text-xs font-bold tracking-[0.14em] text-(--presentation-accent) uppercase">{allCash ? PAYMENT_PANEL_COPY.cashLabel : PAYMENT_PANEL_COPY.monthlyLabel}</p>
      {/* One fixed row whatever it holds (a range, one payment, the cash price), so the panel keeps its height. */}
      <div className={cn('flex h-13 items-center gap-x-2.5 leading-none font-semibold whitespace-nowrap @min-[700px]/proposal:h-18 @min-[700px]/proposal:gap-x-4', PANEL_FIGURE_CLASS[size])}>
        {loading
          ? <Skeleton className="h-9 w-48 @min-[700px]/proposal:h-14 @min-[700px]/proposal:w-80" />
          : (
              <NumberFlowGroup>
                {figures.map((figure, i) => (
                  <span key={i === 0 ? 'low' : 'high'} className="contents">
                    {i > 0 && <span className="text-2xl font-light text-on-media-muted @min-[700px]/proposal:text-4xl" aria-hidden>–</span>}
                    {i > 0 && <span className="sr-only">to</span>}
                    <RollingFigure
                      value={figure}
                      cents={allCash && cents}
                      suffix={allCash ? undefined : '/mo'}
                      suffixClassName={cn('ml-0.75 font-bold text-on-media-muted', PANEL_SUFFIX_CLASS[size])}
                    />
                  </span>
                ))}
              </NumberFlowGroup>
            )}
      </div>
      {/* Two lines are held on a phone, where the longest of these wraps once. */}
      <p className="min-h-10 text-sm leading-5 text-on-media-muted @min-[700px]/proposal:min-h-5">
        {line}
      </p>
      <PaymentPanelSum
        cents={cents}
        wideLabels={allCash}
        operator={allCash ? '+' : '−'}
        terms={allCash
          ? [{ label: 'At signing', value: deposit }, { label: 'As work is done', value: finalTcp - deposit }, { label: 'Total', value: finalTcp }]
          : [{ label: 'Price', value: finalTcp }, { label: 'Cash down', value: cash }, { label: 'Financed', value: financed }]}
      />
      <p className="h-5 text-sm leading-5 font-bold whitespace-nowrap text-on-media-muted tabular-nums">
        {allCash
          ? PAYMENT_PANEL_COPY.cashLast
          : loan === null
            ? <Skeleton className="h-4 w-44" />
            : `${LOAN_COPY[loan.loanType].name} · ${loan.termInMonths / 12} years · ${rateText}`}
      </p>
    </div>
  )
}
