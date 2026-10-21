import type { SavingsCategory, SceneSavings, TradeSceneInputs } from '@/features/trade-scenes/types'
import type { Resolved } from '@/shared/lib/resolve-overridable'
import type { BillCutAddOnId } from '@/shared/modules/construction/core/constants/bill-cut-add-ons'
import type { TradeSlug } from '@/shared/modules/construction/core/constants/trade-slugs'
import type { TradeBillCuts } from '@/shared/modules/construction/core/schemas/bill-cuts'
import type { Assembly, BillCut, ResolvedPart, ScopeInstall } from '@/shared/modules/construction/core/types'

import { SAVINGS_CATEGORIES } from '@/features/trade-scenes/constants/savings-categories'
import { resolveOverridable } from '@/shared/lib/resolve-overridable'
import { REPAIRS_PER_YEAR } from '@/shared/modules/construction/core/constants/repairs-per-year'
import { SCOPE_INSTALLS } from '@/shared/modules/construction/core/constants/scope-installs'
import { combineCuts } from '@/shared/modules/construction/core/lib/combine-cuts'
import { cutFor } from '@/shared/modules/construction/core/lib/cut-for'

interface SceneSavingsInput {
  resolved: readonly { assembly: Assembly, parts: readonly ResolvedPart[] }[]
  proposedScopeIds: readonly string[]
  addOns: readonly BillCutAddOnId[]
  bills: TradeSceneInputs['bills']
  repairsOverrides: TradeSceneInputs['repairsOverrides']
}

interface Landed {
  trades: TradeSlug[]
  addOns: BillCutAddOnId[]
}

// The scene credits only work it draws. A previewed scope counts once one of its installs lands in the parts (the existing view installs
// nothing, and a covering the home's form cannot hold is skipped); an add-on counts once the material it swaps in is drawn.
function landed({ resolved, proposedScopeIds, addOns }: SceneSavingsInput, installs: Partial<Record<string, ScopeInstall>>): Landed {
  const trades = new Set<TradeSlug>()
  const drawnAddOns = new Set<BillCutAddOnId>()
  for (const { assembly, parts } of resolved) {
    const installedPart = (id: string, material?: string) => parts.some(part => part.id === id && part.condition === 'installed' && (material === undefined || part.material === material))
    const entries = proposedScopeIds.flatMap((scopeId) => {
      const entry = installs[scopeId]
      return entry?.assembly === assembly.id && entry.installs.some(install => installedPart(install.part)) ? [entry] : []
    })
    for (const trade of assembly.trades) {
      if (entries.some(entry => entry.trade === trade)) {
        trades.add(trade)
      }
    }
    for (const addOn of addOns) {
      if (entries.some(entry => entry.installs.some(install => install.swapsWith?.[addOn] !== undefined && installedPart(install.part, install.swapsWith[addOn])))) {
        drawnAddOns.add(addOn)
      }
    }
  }
  return { trades: [...trades], addOns: addOns.filter(addOn => drawnAddOns.has(addOn)) }
}

// The same combineCuts and cutFor the ROI calculator runs, so a figure shown in the scene matches the calculator's for the same picks.
export function sceneSavings(input: SceneSavingsInput, cuts: TradeBillCuts, installs: Partial<Record<string, ScopeInstall>> = SCOPE_INSTALLS): SceneSavings {
  const { trades, addOns } = landed(input, installs)
  // With nothing landed (always so in the existing view) a typed cut has nothing to apply to, so today's figures stay whole.
  const cutOf = (category: SavingsCategory): BillCut => {
    const bill = input.bills[category]
    if (trades.length === 0) {
      return cutFor({ ...bill, cut: { mode: 'trades', value: null } }, [], 0)
    }
    const { parts, combined } = combineCuts({ trades, addOns }, category, cuts)
    return cutFor(bill, parts, combined)
  }
  const cutsByCategory = Object.fromEntries(SAVINGS_CATEGORIES.map(category => [category, cutOf(category)])) as SceneSavings['cuts']

  const workingRepairs: Partial<Record<TradeSlug, number>> = REPAIRS_PER_YEAR
  const repairsByTrade: Partial<Record<TradeSlug, Resolved>> = {}
  let repairsPerYear = 0
  for (const trade of trades) {
    const repairs = resolveOverridable(input.repairsOverrides[trade] ?? null, workingRepairs[trade] ?? 0)
    repairsByTrade[trade] = repairs
    repairsPerYear += repairs.value
  }

  return { cuts: cutsByCategory, repairsMonthly: Math.round(repairsPerYear / 12), repairsByTrade }
}
