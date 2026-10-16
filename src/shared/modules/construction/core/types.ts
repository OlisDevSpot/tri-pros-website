import type { BillCutAddOnId } from '@/shared/modules/construction/core/constants/bill-cut-add-ons'
import type { CutMode } from '@/shared/modules/construction/core/constants/cut-modes'
import type { TradeSlug } from '@/shared/modules/construction/core/constants/trade-slugs'

export type CutSource = TradeSlug | BillCutAddOnId

export interface CutPart<S extends string = CutSource> {
  source: S
  percent: number
}

export interface BillEntry {
  now: number | null
  cut: { mode: CutMode, value: number | null }
}

export interface BillCut<S extends string = CutSource> {
  bill: number
  parts: CutPart<S>[]
  combined: number
  after: number
  typed: boolean
}
