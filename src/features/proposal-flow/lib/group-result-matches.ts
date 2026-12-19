import type { ResultsGroup } from '@/features/proposal-flow/types'
import type { CatalogIndex } from '@/shared/modules/construction/core/lib/build-catalog-index'
import type { PortfolioMatch } from '@/shared/modules/projects/core/types'

interface Input {
  /** The matches the carousel shows, in match order: every one after the featured project. */
  matches: PortfolioMatch[]
  /** The one trade every part shares, else null. */
  tradeLabel: string | null
  catalog: Pick<CatalogIndex, 'scopesById' | 'tradesById'>
}

function tradeOf(match: PortfolioMatch, catalog: Input['catalog']): string | null {
  // A matched project is filed under the trade it matched on; any other under the trade of its first known scope.
  const tradeId = match.matchedTradeIds[0]
    ?? match.row.scopeIds.map(id => catalog.scopesById.get(id)?.tradeId).find(id => id !== undefined)
  return tradeId ? catalog.tradesById.get(tradeId)?.name ?? null : null
}

/** Splits the carousel's matches into the proposal's own trades and the rest. A group with no project is left out. */
export function groupResultMatches({ matches, tradeLabel, catalog }: Input): ResultsGroup[] {
  const cards = matches.map(match => ({ match, trade: tradeOf(match, catalog) }))
  const same = cards.filter(card => card.match.kind === 'scope' || card.match.kind === 'trade')
  const other = cards.filter(card => card.match.kind !== 'scope' && card.match.kind !== 'trade')
  const groups: ResultsGroup[] = [
    { kind: 'same-trade', label: tradeLabel ?? 'The trades in your proposal', cards: same },
    // "Other" only says something next to a same-trade group.
    { kind: 'other', label: same.length > 0 ? 'Other work by our crews' : 'Work by our crews', cards: other },
  ]
  return groups.filter(group => group.cards.length > 0)
}
