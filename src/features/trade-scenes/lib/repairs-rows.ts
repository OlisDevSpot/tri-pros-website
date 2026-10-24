import type { TradeSlug } from '@/shared/modules/construction/core/constants/trade-slugs'
import type { PropertyProfile } from '@/shared/modules/construction/core/types'

import { HVAC_TYPE_LABELS, REPAIRS_COPY, ROOF_TYPE_LABELS, WINDOWS_TYPE_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { REPAIRS_ROW_LABELS } from '@/features/trade-scenes/constants/repairs-row-labels'
import { REPAIRS_PER_YEAR } from '@/shared/modules/construction/core/constants/repairs-per-year'

export interface RepairsRow {
  trade: TradeSlug
  working: number
  label: string
  note: string | null
}

interface RowLabel { label: keyof typeof REPAIRS_COPY.rows, fact: 'roofType' | 'windowsType' | 'hvacType' | null }

function factLabel(fact: NonNullable<RowLabel['fact']>, property: PropertyProfile): string | null {
  switch (fact) {
    case 'roofType':
      return property.roofType === null ? null : ROOF_TYPE_LABELS[property.roofType]
    case 'windowsType':
      return property.windowsType === null ? null : WINDOWS_TYPE_LABELS[property.windowsType]
    case 'hvacType':
      return property.hvacType === null ? null : HVAC_TYPE_LABELS[property.hvacType]
  }
}

export function repairsRows(property: PropertyProfile): RepairsRow[] {
  const working: Partial<Record<TradeSlug, number>> = REPAIRS_PER_YEAR
  return (Object.entries(REPAIRS_ROW_LABELS) as [TradeSlug, RowLabel][]).flatMap(([trade, { label, fact }]) => {
    const figure = working[trade] ?? 0
    if (figure <= 0) {
      return []
    }
    return [{
      trade,
      working: figure,
      label: REPAIRS_COPY.rows[label],
      note: fact === null ? null : factLabel(fact, property) ?? REPAIRS_COPY.notSet,
    }]
  })
}
