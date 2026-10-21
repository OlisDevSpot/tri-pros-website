'use client'

import type { SavingsCategory } from '@/features/trade-scenes/types'
import type { BillCut } from '@/shared/modules/construction/core/types'

import { SAVINGS_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { BillField } from '@/features/trade-scenes/ui/components/panel/bill-field'
import { CutOverride } from '@/features/trade-scenes/ui/components/panel/cut-override'
import { SavingsFigure } from '@/features/trade-scenes/ui/components/panel/savings-figure'

interface BillSavingsProps {
  category: SavingsCategory
  cut: BillCut
  // Null when the work cuts nothing from this bill: no figure shows, never $0.
  monthly: number | null
  disclosure: readonly string[]
  showsSavings: boolean
}

// The bill is a fact about the home, so its field always shows; what the work saves on it shows only with the build.
export function BillSavings({ category, cut, monthly, disclosure, showsSavings }: BillSavingsProps) {
  return (
    <div className="grid gap-2">
      <BillField category={category} />
      {showsSavings && (
        <>
          {monthly !== null && <SavingsFigure label={SAVINGS_COPY.billFigure(category)} monthly={monthly} disclosure={disclosure} />}
          {!cut.typed && cut.parts.length === 0 && <p className="text-sm text-muted-foreground">{SAVINGS_COPY.noCut(category)}</p>}
          <CutOverride category={category} cut={cut} />
        </>
      )}
    </div>
  )
}
