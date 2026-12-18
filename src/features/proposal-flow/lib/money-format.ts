import { formatAsDollars, numberToUSD } from '@/shared/lib/formatters'
import { toCents } from '@/shared/modules/proposals/core/lib/financials'

// Whole dollars read cleaner, but once any amount shown together has cents every one shows them, so the figures still add up.
export function pickMoneyFormat(amounts: number[]): (value: number) => string {
  return amounts.some(amount => toCents(amount) % 100 !== 0) ? numberToUSD : formatAsDollars
}
