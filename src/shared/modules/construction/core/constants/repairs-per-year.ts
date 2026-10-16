import type { TradeSlug } from '@/shared/modules/construction/core/constants/trade-slugs'

// The team's working numbers, not yet sourced: what the current install costs in repairs and upkeep each year
// until it is replaced. $0 where the team has no figure yet.
export const REPAIRS_PER_YEAR = {
  'hvac': 600,
  'roof-and-gutters': 400,
  'windows-and-doors': 200,
  'exterior-paint-stucco-and-siding': 150,
  'attic-and-basement': 0,
  'dryscaping': 0,
  'foundation-and-crawl-space': 0,
} as const satisfies Partial<Record<TradeSlug, number>>
