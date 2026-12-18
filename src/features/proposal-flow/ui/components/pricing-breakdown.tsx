'use client'

import type { PriceDisplayMode } from '@/shared/constants/enums'
import type { BreakdownSectionLine } from '@/shared/modules/proposals/core/lib/financials'
import type { FundingData } from '@/shared/modules/proposals/core/schemas'
import type { SOW } from '@/shared/modules/proposals/core/types'

import { CheckIcon, GiftIcon } from 'lucide-react'

import { pickMoneyFormat } from '@/features/proposal-flow/lib/money-format'
import { cn } from '@/shared/lib/utils'
import { buildPricingBreakdown } from '@/shared/modules/proposals/core/lib/financials'
import { ExpirationBadge } from './expiration-badge'
import { PriceRow } from './pricing-breakdown/price-row'
import { SavingRow } from './pricing-breakdown/saving-row'

interface Props {
  funding: FundingData
  sow: SOW[]
  priceDisplayMode: PriceDisplayMode
  className?: string
}

// A part's own price shows only in breakdown mode, and its net only when it has incentives to net out.
type PartLine = Omit<BreakdownSectionLine, 'price' | 'netPrice'> & { price: number | null, netPrice: number | null }

export function PricingBreakdown({ funding, sow, priceDisplayMode, className }: Props) {
  const breakdown = buildPricingBreakdown({ funding, sow, priceDisplayMode })
  const showPrices = breakdown.priceDisplayMode === 'breakdown'
  const parts: PartLine[] = showPrices
    ? breakdown.sections.map(section => ({ ...section, netPrice: section.incentives.length > 0 ? section.netPrice : null }))
    : breakdown.totalModeParts.map(part => ({ ...part, price: null, netPrice: null }))
  // In total mode the subtotal only says something when part incentives already took it below the contract price.
  const showSubtotal = showPrices || Math.round(breakdown.netSubtotal * 100) !== Math.round(breakdown.subtotal * 100)
  const now = new Date()
  const format = pickMoneyFormat([
    breakdown.subtotal,
    breakdown.netSubtotal,
    breakdown.miscPrice ?? 0,
    breakdown.finalTcp,
    breakdown.deposit,
    ...parts.flatMap(part => [part.price ?? 0, part.netPrice ?? 0, ...part.incentives.map(inc => inc.amount)]),
    ...breakdown.globalLines.map(line => line.amount ?? 0),
  ])

  return (
    <div className={cn('rounded-xl border border-border bg-card text-sm', className)}>
      <div className="overflow-hidden rounded-[inherit]">
        {!showPrices && (
          <PriceRow className="px-4.5 py-3.5 font-semibold" label="Contract price" value={format(breakdown.subtotal)} />
        )}
        <div className={cn('divide-y divide-border', !showPrices && 'border-t border-border')}>
          {parts.map(part => (
            <div key={part.key} className="grid gap-2 px-4.5 py-3.5">
              <PriceRow label={<span className="font-bold">{part.title}</span>} value={part.price !== null ? <span className="font-semibold">{format(part.price)}</span> : null} />
              {part.incentives.map(inc => (
                <PriceRow
                  key={inc.id}
                  className="text-status-success-fg"
                  label={(
                    <span className="inline-flex items-center gap-1.5">
                      <GiftIcon className="size-3.5 shrink-0" />
                      {inc.label}
                    </span>
                  )}
                  value={`−${format(inc.amount)}`}
                />
              ))}
              {part.netPrice !== null && (
                <PriceRow className="border-t border-dashed border-border pt-2 font-semibold" label="Your price for this part" value={format(part.netPrice)} />
              )}
            </div>
          ))}
          {showPrices && breakdown.miscPrice != null && (
            <PriceRow className="px-4.5 py-3.5" label={<span className="font-bold">Additional items</span>} value={format(breakdown.miscPrice)} />
          )}
        </div>

        {showSubtotal && (
          <PriceRow className="border-t border-border px-4.5 py-3 text-muted-foreground" label={showPrices ? 'Subtotal of all parts' : 'Subtotal'} value={format(breakdown.netSubtotal)} />
        )}

        {breakdown.globalLines.length > 0 && (
          <div className="grid gap-3.5 border-t border-border bg-[color-mix(in_oklab,var(--status-success-bg)_55%,var(--card))] px-4.5 py-4 text-status-success-fg">
            <p className="text-xs font-bold uppercase tracking-wider">Applies to the whole project</p>
            {breakdown.globalLines.map((line) => {
              const expiresAt = line.expiresAt ? new Date(line.expiresAt) : null
              const expired = expiresAt ? now >= expiresAt : false
              return (
                <SavingRow
                  key={line.key}
                  label={line.label}
                  description={line.kind === 'exclusive-offer' ? line.notes : undefined}
                  expired={expired}
                  value={line.amount != null
                    ? `−${format(line.amount)}`
                    : (
                        <>
                          <CheckIcon aria-hidden className="size-3.5" />
                          Included
                        </>
                      )}
                >
                  {expiresAt && !expired && <ExpirationBadge expiresAt={expiresAt} />}
                </SavingRow>
              )
            })}
          </div>
        )}

        <div className="grid gap-1.5 border-t border-border bg-band px-4.5 py-4">
          <PriceRow label={<span className="font-bold">Final contract price</span>} value={<span className="text-4xl leading-none font-semibold tracking-[-0.015em]">{format(breakdown.finalTcp)}</span>} />
          <PriceRow className="text-muted-foreground" label="Deposit at signing" value={format(breakdown.deposit)} />
        </div>
      </div>
    </div>
  )
}
