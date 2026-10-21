'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { SAVINGS_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { SAVINGS_CATEGORIES } from '@/features/trade-scenes/constants/savings-categories'
import { useSceneTargets } from '@/features/trade-scenes/hooks/use-scene-targets'
import { installsInsulation } from '@/features/trade-scenes/lib/installs-insulation'
import { savingsFigures } from '@/features/trade-scenes/lib/savings-figures'
import { BillSavings } from '@/features/trade-scenes/ui/components/panel/bill-savings'
import { RepairsLine } from '@/features/trade-scenes/ui/components/panel/repairs-line'
import { SavingsFigure } from '@/features/trade-scenes/ui/components/panel/savings-figure'
import { SavingsOnBuild } from '@/features/trade-scenes/ui/components/panel/savings-on-build'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

// Reads the resolved savings for the panel's tab and the rail's pop-out alike; it holds no state, so the two never disagree.
// Each bill is a group of its own (the bill, then what the work cuts from it), and the sum sits under a rule so it reads as
// the total of what is above it.
export function SavingsTab() {
  const targets = useSceneTargets()
  const view = useSceneInputs((state: TradeSceneInputs) => state.view)
  const { cuts, repairsMonthly, repairsByTrade } = targets.savings
  const { disclosure } = SAVINGS_COPY

  const build = view === 'proposed'
  // Every landed trade carries a repairs entry, so it is also the test for "the preview draws some work".
  const landed = build && Object.keys(repairsByTrade).length > 0
  const figures = savingsFigures(targets.savings)
  const vary = installsInsulation(targets.assemblies) ? disclosure.rValue : disclosure.vary
  const sourceOf = (typed: boolean) => typed ? disclosure.typedSource : disclosure.tradesSource
  const sources = SAVINGS_CATEGORIES.flatMap(category => figures.bills[category] === null ? [] : [sourceOf(cuts[category].typed)])

  return (
    <div className="grid gap-8">
      {build && !landed && <p className="text-sm text-muted-foreground">{SAVINGS_COPY.nothingLanded}</p>}
      {SAVINGS_CATEGORIES.map(category => (
        <BillSavings
          key={category}
          category={category}
          cut={cuts[category]}
          monthly={figures.bills[category]}
          disclosure={[sourceOf(cuts[category].typed), vary]}
          showsSavings={landed && cuts[category].bill > 0}
        />
      ))}
      {!build && <SavingsOnBuild />}
      {landed && <RepairsLine repairsByTrade={repairsByTrade} repairsMonthly={repairsMonthly} disclosure={[disclosure.repairsSource, disclosure.vary]} />}
      {landed && figures.total !== null && (
        <div className="border-t pt-6">
          <SavingsFigure
            total
            label={SAVINGS_COPY.total}
            monthly={figures.total}
            disclosure={[...new Set(sources), ...(figures.repairs === null ? [] : [disclosure.repairsSource]), vary]}
          />
        </div>
      )}
    </div>
  )
}
