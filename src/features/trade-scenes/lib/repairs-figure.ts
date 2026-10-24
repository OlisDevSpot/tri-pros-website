import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { Resolved } from '@/shared/lib/resolve-overridable'
import type { TradeSlug } from '@/shared/modules/construction/core/constants/trade-slugs'

import { resolveOverridable } from '@/shared/lib/resolve-overridable'
import { REPAIRS_PER_YEAR } from '@/shared/modules/construction/core/constants/repairs-per-year'

export function repairsFigure(trades: readonly TradeSlug[], overrides: TradeSceneInputs['repairsOverrides']): { byTrade: Partial<Record<TradeSlug, Resolved>>, monthly: number } {
  const working: Partial<Record<TradeSlug, number>> = REPAIRS_PER_YEAR
  const byTrade: Partial<Record<TradeSlug, Resolved>> = {}
  let perYear = 0
  for (const trade of trades) {
    const repairs = resolveOverridable(overrides[trade] ?? null, working[trade] ?? 0)
    byTrade[trade] = repairs
    perYear += repairs.value
  }
  return { byTrade, monthly: Math.round(perYear / 12) }
}
