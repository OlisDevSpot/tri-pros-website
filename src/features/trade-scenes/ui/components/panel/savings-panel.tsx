'use client'

import { useId } from 'react'

import { SAVINGS_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { useSceneTargets } from '@/features/trade-scenes/hooks/use-scene-targets'
import { installsInsulation } from '@/features/trade-scenes/lib/installs-insulation'
import { BillField } from '@/features/trade-scenes/ui/components/panel/bill-field'
import { CutOverride } from '@/features/trade-scenes/ui/components/panel/cut-override'
import { RepairsLine } from '@/features/trade-scenes/ui/components/panel/repairs-line'
import { SavingsFigure } from '@/features/trade-scenes/ui/components/panel/savings-figure'

// The panel's one reader of the resolved savings; the fields below it read only their own inputs, so typing a bill never
// re-renders the rest of the panel. Mounted in the proposed view only: today saves nothing.
export function SavingsPanel() {
  const targets = useSceneTargets()
  const { category, cut, repairsMonthly, repairsByTrade } = targets.savings
  const headingId = useId()
  const { disclosure } = SAVINGS_COPY

  // Every landed trade carries a repairs entry, so it is also the test for "the preview draws some work".
  const landed = Object.keys(repairsByTrade).length > 0
  const billTyped = category !== null && cut !== null && cut.bill > 0
  // Each side rounded on its own, as the ROI calculator shows them, so the two never differ by a dollar.
  const billMonthly = cut ? Math.round(cut.bill) - Math.round(cut.after) : 0
  const showBill = landed && billTyped && billMonthly > 0
  const showRepairs = landed && repairsMonthly > 0
  const vary = installsInsulation(targets.assemblies) ? disclosure.rValue : disclosure.vary
  const billSource = cut?.typed ? disclosure.typedSource : disclosure.tradesSource

  return (
    <section aria-labelledby={headingId} className="grid gap-4">
      <h2 id={headingId} className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{SAVINGS_COPY.heading}</h2>
      {category === null
        ? <p className="text-sm text-muted-foreground">{SAVINGS_COPY.noBill}</p>
        : <BillField category={category} />}
      {!landed && <p className="text-sm text-muted-foreground">{SAVINGS_COPY.nothingLanded}</p>}
      {landed && billTyped && (
        <div className="grid gap-2">
          {showBill && <SavingsFigure label={SAVINGS_COPY.billFigure(category)} monthly={billMonthly} disclosure={[billSource, vary]} />}
          {!cut.typed && cut.parts.length === 0 && <p className="text-sm text-muted-foreground">{SAVINGS_COPY.noCut(category)}</p>}
          <CutOverride category={category} cut={cut} />
        </div>
      )}
      {landed && <RepairsLine repairsByTrade={repairsByTrade} repairsMonthly={repairsMonthly} disclosure={[disclosure.repairsSource, disclosure.vary]} />}
      {showBill && showRepairs && (
        <SavingsFigure
          total
          label={SAVINGS_COPY.total}
          monthly={billMonthly + repairsMonthly}
          disclosure={[billSource, disclosure.repairsSource, vary]}
        />
      )}
    </section>
  )
}
