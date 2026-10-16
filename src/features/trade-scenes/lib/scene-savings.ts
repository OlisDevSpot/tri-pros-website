import type { SceneSavings, TradeSceneInputs } from '@/features/trade-scenes/types'
import type { Resolved } from '@/shared/lib/resolve-overridable'
import type { BillCutAddOnId } from '@/shared/modules/construction/core/constants/bill-cut-add-ons'
import type { TradeSlug } from '@/shared/modules/construction/core/constants/trade-slugs'
import type { TradeBillCuts } from '@/shared/modules/construction/core/schemas/bill-cuts'
import type { Assembly, ResolvedPart, ScopeInstall, Weather } from '@/shared/modules/construction/core/types'

import { SAVINGS_CATEGORY_BY_WEATHER } from '@/features/trade-scenes/constants/savings-categories'
import { resolveOverridable } from '@/shared/lib/resolve-overridable'
import { REPAIRS_PER_YEAR } from '@/shared/modules/construction/core/constants/repairs-per-year'
import { SCOPE_INSTALLS } from '@/shared/modules/construction/core/constants/scope-installs'
import { combineCuts } from '@/shared/modules/construction/core/lib/combine-cuts'
import { cutFor } from '@/shared/modules/construction/core/lib/cut-for'

interface SceneSavingsInput {
  resolved: readonly { assembly: Assembly, parts: readonly ResolvedPart[] }[]
  proposedScopeIds: readonly string[]
  addOns: readonly BillCutAddOnId[]
  weather: Weather
  bills: TradeSceneInputs['bills']
  repairsOverrides: TradeSceneInputs['repairsOverrides']
}

// A previewed scope saves only once one of its installs lands in the drawn parts: the existing view installs nothing, and a covering the
// home's form cannot hold is skipped, so the figures never credit work the scene does not show.
function landedTrades({ resolved, proposedScopeIds }: SceneSavingsInput, installs: Partial<Record<string, ScopeInstall>>): TradeSlug[] {
  const trades = new Set<TradeSlug>()
  for (const { assembly, parts } of resolved) {
    for (const trade of assembly.trades) {
      const landed = proposedScopeIds.some((scopeId) => {
        const entry = installs[scopeId]
        return entry?.assembly === assembly.id && entry.trade === trade
          && entry.installs.some(install => parts.some(part => part.id === install.part && part.condition === 'installed'))
      })
      if (landed) {
        trades.add(trade)
      }
    }
  }
  return [...trades]
}

// The same combineCuts and cutFor the ROI calculator runs, so a figure shown in the scene matches the calculator's for the same picks.
export function sceneSavings(input: SceneSavingsInput, cuts: TradeBillCuts, installs: Partial<Record<string, ScopeInstall>> = SCOPE_INSTALLS): SceneSavings {
  const trades = landedTrades(input, installs)
  const category = SAVINGS_CATEGORY_BY_WEATHER[input.weather]
  let cut: SceneSavings['cut'] = null
  if (category !== null) {
    const { parts, combined } = combineCuts({ trades, addOns: input.addOns }, category, cuts)
    cut = cutFor(input.bills[category], parts, combined)
  }

  const workingRepairs: Partial<Record<TradeSlug, number>> = REPAIRS_PER_YEAR
  const repairsByTrade: Partial<Record<TradeSlug, Resolved>> = {}
  let repairsPerYear = 0
  for (const trade of trades) {
    const repairs = resolveOverridable(input.repairsOverrides[trade] ?? null, workingRepairs[trade] ?? 0)
    repairsByTrade[trade] = repairs
    repairsPerYear += repairs.value
  }

  return { category, cut, repairsMonthly: Math.round(repairsPerYear / 12), repairsByTrade }
}
