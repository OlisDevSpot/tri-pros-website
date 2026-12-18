'use client'
/* eslint-disable react-dom/no-dangerously-set-innerhtml */
// Parsed SOW content is static and read-only, and real content repeats strings, so index keys are the stable choice.
/* eslint-disable react/no-array-index-key */

import type { ReactNode } from 'react'
import type { SOW } from '@/shared/modules/proposals/core/types'

import { GiftIcon } from 'lucide-react'
import { useMemo, useState } from 'react'

import { pickMoneyFormat } from '@/features/proposal-flow/lib/money-format'
import { parseSowSection } from '@/features/proposal-flow/lib/parse-sow-section'
import { sectionPriceDisplay } from '@/features/proposal-flow/lib/section-price'
import { ScopePartBar } from '@/features/proposal-flow/ui/components/proposal/scope-part-bar'
import { ScopePhaseList } from '@/features/proposal-flow/ui/components/proposal/scope-phase-list'
import { sanitizeUserHtml } from '@/shared/lib/sanitize-html'

interface Props {
  section: SOW
  index: number
  showPrice: boolean
}

function Block({ label, children }: { label: string, children: ReactNode }) {
  return (
    <div className="grid gap-2.5">
      <h4 className="text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase">{label}</h4>
      {children}
    </div>
  )
}

function LineList({ lines }: { lines: string[] }) {
  return (
    <ul className="grid list-disc gap-1.5 pl-[18px] text-base text-muted-foreground">
      {lines.map((line, i) => <li key={i}>{line}</li>)}
    </ul>
  )
}

export function ScopeSpecCard({ section, index, showPrice }: Props) {
  const [header, setHeader] = useState<HTMLElement | null>(null)
  const parsed = useMemo(() => parseSowSection(section.contentJSON), [section.contentJSON])
  const price = sectionPriceDisplay(section.financials, showPrice ? 'breakdown' : 'total')
  const discounts = price.struck ? section.financials.incentives ?? [] : []
  const format = pickMoneyFormat([price.starting ?? 0, price.final ?? 0, ...discounts.map(discount => discount.amount)])

  return (
    <article id={`scope-part-${index + 1}`} className="scroll-mt-(--scope-eyebrow-h) rounded-xl border border-border bg-card shadow-raised">
      {/* Clip, not hidden: the part's bar and the phase titles stay sticky to the page only while no ancestor is a scroll container. */}
      <div className="overflow-clip rounded-[inherit]">
        <header ref={setHeader} className="grid grid-cols-[minmax(0,1fr)] gap-x-3.5 gap-y-2 border-b border-border bg-(--card) p-4 @min-[700px]/proposal:grid-cols-[minmax(0,1fr)_auto] @min-[700px]/proposal:items-start @min-[700px]/proposal:px-5 @min-[700px]/proposal:py-4.5">
          <div className="min-w-0">
            <h3 className="font-sans text-xl leading-[1.2] font-medium text-balance">{section.title || 'Untitled part'}</h3>
            {section.trade.label && <small className="text-sm font-bold text-muted-foreground">{section.trade.label}</small>}
          </div>
          {price.final !== null && (
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 @min-[700px]/proposal:grid @min-[700px]/proposal:max-w-88 @min-[700px]/proposal:justify-items-end @min-[700px]/proposal:gap-1">
              <p className="flex items-baseline gap-2.5">
                {price.struck && price.starting !== null && (
                  <s className="text-sm font-bold text-muted-foreground tabular-nums">
                    <span className="sr-only">Starting price </span>
                    {format(price.starting)}
                  </s>
                )}
                {/* On a phone the price to pay leads at the left edge, so parts with and without a discount line up down the page. */}
                <span className="-order-1 text-2xl leading-none font-semibold tracking-[-0.015em] tabular-nums @min-[700px]/proposal:order-none">
                  <span className="sr-only">{price.struck ? 'Your price ' : 'Price '}</span>
                  {format(price.final)}
                </span>
              </p>
              {discounts.map(discount => (
                // The name gives way, never the amount: a long label truncates inside the card and the full text is in its title.
                <span key={discount.id} title={discount.label || undefined} className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full bg-status-success-bg px-2.5 py-1 text-xs leading-tight font-bold whitespace-nowrap text-status-success-fg tabular-nums">
                  <GiftIcon aria-hidden className="size-3.5 shrink-0" />
                  <span className="truncate">{discount.label || 'Discount'}</span>
                  <span className="shrink-0">{`−${format(discount.amount)}`}</span>
                </span>
              ))}
            </div>
          )}
        </header>
        <ScopePartBar header={header} title={section.title || 'Untitled part'} price={price.final !== null ? format(price.final) : null} />

        {!parsed
          ? <div className="proposal-sow p-4 @min-[700px]/proposal:px-5" dangerouslySetInnerHTML={{ __html: sanitizeUserHtml(section.html) }} />
          : (
              <div className="grid gap-5 p-4 @min-[700px]/proposal:gap-6 @min-[700px]/proposal:p-5">
                {parsed.description && <p className="max-w-[62ch] text-base text-foreground">{parsed.description}</p>}

                {parsed.specs.length > 0 && (
                  <Block label="Key details">
                    <dl className="grid border-t border-border @min-[760px]/proposal:grid-cols-2 @min-[760px]/proposal:gap-x-8">
                      {parsed.specs.map(([label, value], i) => (
                        <div key={i} className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-3 border-b border-border py-2.25 text-base">
                          <dt className="text-muted-foreground">{label}</dt>
                          <dd className="font-bold">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </Block>
                )}

                {parsed.phases.length > 0 && (
                  <ScopePhaseList phases={parsed.phases} />
                )}

                {parsed.notes.length > 0 && <Block label="Notes"><LineList lines={parsed.notes} /></Block>}
                {parsed.exclusions.length > 0 && <Block label="Not included"><LineList lines={parsed.exclusions} /></Block>}
                {parsed.addOns.length > 0 && <Block label="Optional add-ons"><LineList lines={parsed.addOns} /></Block>}
              </div>
            )}
      </div>
    </article>
  )
}
