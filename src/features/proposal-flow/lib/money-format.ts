import { formatAsDollars, numberToUSD } from '@/shared/lib/formatters'
import { toCents } from '@/shared/modules/proposals/core/lib/financials'

/** True once any amount shown together has cents; then every one shows them, so the figures still add up. */
export function hasCents(amounts: number[]): boolean {
  return amounts.some(amount => toCents(amount) % 100 !== 0)
}

// Whole dollars read cleaner, so cents appear only when `hasCents` says the group needs them.
export function pickMoneyFormat(amounts: number[]): (value: number) => string {
  return hasCents(amounts) ? numberToUSD : formatAsDollars
}
