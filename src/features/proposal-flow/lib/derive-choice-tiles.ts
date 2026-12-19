import type { StoredFundingChoice } from './derive-stored-funding-choice'

import type { LoanTermRates } from './monthly-range'

import { formatAsDollars } from '@/shared/lib/formatters'

import { pickMoneyFormat } from './money-format'
import { getMonthlyRange, hasRateRange } from './monthly-range'

export interface ChoiceTile {
  label: string
  value: string
}

// Whole dollars, as on the homeowner's page: the monthly payment is an estimate between two rates.
function monthlyValue(financed: number, term: LoanTermRates): string {
  const range = getMonthlyRange(financed, term)
  return hasRateRange(term) ? `${formatAsDollars(range.low)}–${formatAsDollars(range.high)}` : formatAsDollars(range.low)
}

/** The homeowner's choice as four tiles; the first names the plan. `term` is the stored loan term, null when none is picked. */
export function deriveChoiceTiles(choice: StoredFundingChoice, term: LoanTermRates | null): ChoiceTile[] {
  const format = pickMoneyFormat([choice.finalTcp, choice.deposit, choice.cash, choice.financed])
  if (choice.allCash) {
    return [
      { label: 'Plan', value: 'All cash' },
      { label: 'Price', value: format(choice.finalTcp) },
      { label: 'Deposit', value: format(choice.deposit) },
      { label: 'Then', value: `${choice.schedule.filter(row => row.due !== 'signing').length} payments` },
    ]
  }
  return [
    { label: 'Plan', value: 'Financed' },
    { label: 'Cash down', value: format(choice.cash) },
    { label: 'Term', value: term ? `${term.termInMonths / 12} years` : 'Not picked' },
    { label: 'Monthly', value: term ? monthlyValue(choice.financed, term) : '—' },
  ]
}
