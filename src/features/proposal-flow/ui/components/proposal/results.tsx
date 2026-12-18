'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { usePortfolioMatch } from '@/features/proposal-flow/contexts/portfolio-match-context'
import { useProposalDocument } from '@/features/proposal-flow/contexts/proposal-document-context'
import { groupResultMatches } from '@/features/proposal-flow/lib/group-result-matches'
import { ROOTS } from '@/shared/config/roots'
import { useConstructionCatalog } from '@/shared/modules/construction/core/hooks/use-construction-catalog'

import { ChapterHeader } from './chapter-header'
import { ChapterInner } from './chapter-inner'
import { ResultsFeatured } from './results-featured'
import { ResultsStrip } from './results-strip'

export function Results() {
  const { proposal } = useProposalDocument()
  const { matches, isPending, isFallback, tradeLabel } = usePortfolioMatch()
  const catalog = useConstructionCatalog()
  const isEmpty = !isPending && matches.length === 0
  const trade = isFallback || isEmpty ? null : tradeLabel
  const featured = matches[0]
  // With mixed trades, the kicker names the part the featured project matched.
  const featuredTrade = featured && !isFallback
    ? proposal.projectJSON.data.sow.find(section => featured.matchedTradeIds.includes(section.trade.id))?.trade.label ?? tradeLabel
    : null
  const kicker = isFallback ? 'Recent work' : featuredTrade ? `Closest match · ${featuredTrade}` : 'Closest match'
  const sow = proposal.projectJSON.data.sow
  const matchedParts = featured && !isFallback ? sow.filter(section => featured.matchedTradeIds.includes(section.trade.id)).length : 0
  const matchNote = matchedParts === 0
    ? null
    : sow.length === 1
      ? 'Same trade as your project'
      : matchedParts === sow.length
        ? `Same trade as your ${sow.length} parts`
        : `Same trade as ${matchedParts} of your ${sow.length} parts`
  const groups = useMemo(() => groupResultMatches({ matches: matches.slice(1), tradeLabel, catalog }), [matches, tradeLabel, catalog])
  // The line promises an order, so it shows only when both groups are there to keep it.
  const lede = groups.length === 2 ? `${tradeLabel ?? 'Your trades'} first, then other work by the same crews` : null

  return (
    <ChapterInner>
      <ChapterHeader
        chapter="results"
        title={trade ? `${trade} work we’ve already finished` : 'Work we’ve already finished'}
        lede={isFallback || isEmpty ? 'A few of our recent projects.' : 'Matched to the trades in your proposal.'}
      />
      {/* A homeowner never meets an empty chapter: with no public project, one line points at the portfolio. */}
      {isEmpty
        ? (
            <p className="text-muted-foreground">
              {'Browse our finished projects in the '}
              <Link href={ROOTS.landing.portfolioProjects()} className="font-semibold text-foreground underline underline-offset-4">portfolio</Link>
              .
            </p>
          )
        : (
            <div className="grid grid-cols-[minmax(0,1fr)] gap-12">
              <ResultsFeatured matches={matches} kicker={kicker} matchNote={matchNote} />
              <ResultsStrip groups={groups} heading="More finished projects" lede={lede} />
            </div>
          )}
    </ChapterInner>
  )
}
