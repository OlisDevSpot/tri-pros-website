'use client'

import { useId } from 'react'

import { SAVINGS_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { SAVINGS_CATEGORIES } from '@/features/trade-scenes/constants/savings-categories'
import { useSceneTargets } from '@/features/trade-scenes/hooks/use-scene-targets'
import { installsInsulation } from '@/features/trade-scenes/lib/installs-insulation'
import { savingsFigures } from '@/features/trade-scenes/lib/savings-figures'
import { BillField } from '@/features/trade-scenes/ui/components/panel/bill-field'
import { CutOverride } from '@/features/trade-scenes/ui/components/panel/cut-override'
import { RepairsLine } from '@/features/trade-scenes/ui/components/panel/repairs-line'
import { SavingsFigure } from '@/features/trade-scenes/ui/components/panel/savings-figure'

// The panel's one reader of the resolved savings; the fields below it read only their own inputs, so typing a bill never
// re-renders the rest of the panel. Mounted in the proposed view only: today saves nothing.
export function SavingsPanel() {
  const targets = useSceneTargets()
  const { cuts, repairsMonthly, repairsByTrade } = targets.savings
  const headingId = useId()
  const { disclosure } = SAVINGS_COPY

  // Every landed trade carries a repairs entry, so it is also the test for "the preview draws some work".
  const landed = Object.keys(repairsByTrade).length > 0
  const figures = savingsFigures(targets.savings)
  const vary = installsInsulation(targets.assemblies) ? disclosure.rValue : disclosure.vary
  const sources = SAVINGS_CATEGORIES.flatMap(category => figures.bills[category] === null ? [] : [cuts[category].typed ? disclosure.typedSource : disclosure.tradesSource])

  return (
    <section aria-labelledby={headingId} className="grid gap-4">
      <h2 id={headingId} className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{SAVINGS_COPY.heading}</h2>
      {!landed && <p className="text-sm text-muted-foreground">{SAVINGS_COPY.nothingLanded}</p>}
      {SAVINGS_CATEGORIES.map((category) => {
        const cut = cuts[category]
        const billMonthly = figures.bills[category]
        return (
          <div key={category} className="grid gap-2">
            <BillField category={category} />
            {landed && cut.bill > 0 && (
              <>
                {billMonthly !== null && <SavingsFigure label={SAVINGS_COPY.billFigure(category)} monthly={billMonthly} disclosure={[cut.typed ? disclosure.typedSource : disclosure.tradesSource, vary]} />}
                {!cut.typed && cut.parts.length === 0 && <p className="text-sm text-muted-foreground">{SAVINGS_COPY.noCut(category)}</p>}
                <CutOverride category={category} cut={cut} />
              </>
            )}
          </div>
        )
      })}
      {landed && <RepairsLine repairsByTrade={repairsByTrade} repairsMonthly={repairsMonthly} disclosure={[disclosure.repairsSource, disclosure.vary]} />}
      {figures.total !== null && (
        <SavingsFigure
          total
          label={SAVINGS_COPY.total}
          monthly={figures.total}
          disclosure={[...new Set(sources), ...(figures.repairs === null ? [] : [disclosure.repairsSource]), vary]}
        />
      )}
    </section>
  )
}
