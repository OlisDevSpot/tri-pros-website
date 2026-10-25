import type { SavingsCategory, SceneSavings, TradeSceneInputs } from '@/features/trade-scenes/types'
import type { EfficiencyUpgradeId } from '@/shared/modules/construction/core/constants/efficiency-upgrades'
import type { TradeSlug } from '@/shared/modules/construction/core/constants/trade-slugs'
import type { TradeBillCuts } from '@/shared/modules/construction/core/schemas/bill-cuts'
import type { Assembly, BillCut, ResolvedPart, ScopeInstall } from '@/shared/modules/construction/core/types'

import { SAVINGS_CATEGORIES } from '@/features/trade-scenes/constants/savings-categories'
import { repairsFigure } from '@/features/trade-scenes/lib/repairs-figure'
import { SCOPE_INSTALLS } from '@/shared/modules/construction/core/constants/scope-installs'
import { combineCuts } from '@/shared/modules/construction/core/lib/combine-cuts'
import { cutFor } from '@/shared/modules/construction/core/lib/cut-for'

interface SceneSavingsInput {
  resolved: readonly { assembly: Assembly, parts: readonly ResolvedPart[] }[]
  proposedScopeIds: readonly string[]
  efficiencyUpgrades: readonly EfficiencyUpgradeId[]
  bills: TradeSceneInputs['bills']
  repairsOverrides: TradeSceneInputs['repairsOverrides']
}

interface Landed {
  trades: TradeSlug[]
  // The trades whose bill cut applies: a trade that only cuts through an efficiency upgrade waits for that upgrade's material to be drawn.
  cutTrades: TradeSlug[]
}

// Tri Pros sells cool roofs, so the roof's own cut is the cool covering's.
const UPGRADE_GATED_TRADES: Partial<Record<TradeSlug, EfficiencyUpgradeId>> = { 'roof-and-gutters': 'cool-roof' }

// The scene credits only work it draws. A previewed scope counts once one of its installs lands in the parts (the existing view installs
// nothing, and a covering the home's form cannot hold is skipped); a gated trade's cut counts once the material its upgrade swaps in is drawn.
function landed({ resolved, proposedScopeIds, efficiencyUpgrades }: SceneSavingsInput, installs: Partial<Record<string, ScopeInstall>>): Landed {
  const trades = new Set<TradeSlug>()
  const drawnUpgrades = new Set<EfficiencyUpgradeId>()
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
    for (const upgrade of efficiencyUpgrades) {
      if (entries.some(entry => entry.installs.some(install => install.swapsWith?.[upgrade] !== undefined && installedPart(install.part, install.swapsWith[upgrade])))) {
        drawnUpgrades.add(upgrade)
      }
    }
  }
  const cutTrades = [...trades].filter((trade) => {
    const gate = UPGRADE_GATED_TRADES[trade]
    return gate === undefined || drawnUpgrades.has(gate)
  })
  return { trades: [...trades], cutTrades }
}

// The same combineCuts and cutFor the ROI calculator runs, so a figure shown in the scene matches the calculator's for the same picks.
export function sceneSavings(input: SceneSavingsInput, cuts: TradeBillCuts, installs: Partial<Record<string, ScopeInstall>> = SCOPE_INSTALLS): SceneSavings {
  const { trades, cutTrades } = landed(input, installs)
  // With no cut earned (always so in the existing view, and for a regular covering) a typed cut has nothing to apply to, so the figures stay whole.
  const cutOf = (category: SavingsCategory): BillCut => {
    const bill = input.bills[category]
    if (cutTrades.length === 0) {
      return cutFor({ ...bill, cut: { mode: 'trades', value: null } }, [], 0)
    }
    const { parts, combined } = combineCuts({ trades: cutTrades, addOns: [] }, category, cuts)
    return cutFor(bill, parts, combined)
  }
  const cutsByCategory = Object.fromEntries(SAVINGS_CATEGORIES.map(category => [category, cutOf(category)])) as SceneSavings['cuts']

  const { byTrade: repairsByTrade, monthly: repairsMonthly } = repairsFigure(trades, input.repairsOverrides)

  return { cuts: cutsByCategory, repairsMonthly, repairsByTrade }
}
