import { ASSUMED_RATE_STEP_BPS } from '@/features/proposal-flow/constants/assumed-rate'
import { amortizedMonthlyPayment } from '@/shared/lib/loan-calculations'

/** A loan term with its APR bounds as fractions: 0.0999 is 9.99%. */
export interface LoanTermRates {
  termInMonths: number
  aprLow: number
  aprHigh: number
}

export interface MonthlyRange {
  low: number
  high: number
}

// The columns are 4-byte floats, so a stored 0.0999 can come back a hair off; basis points pin it to what was entered.
function toBps(aprFraction: number): number {
  return Math.round(aprFraction * 10_000)
}

/** An APR fraction as percent text with two decimals: 0.0999 → "9.99". */
export function formatApr(aprFraction: number): string {
  return (toBps(aprFraction) / 100).toFixed(2)
}

/** False when the term carries one rate, so there is no range to show and nothing to slide between. */
export function hasRateRange(term: LoanTermRates): boolean {
  return toBps(term.aprLow) < toBps(term.aprHigh)
}

/** The monthly payment on `financed` at one APR, given as a percent (9.99). */
export function monthlyAtRate(financed: number, ratePercent: number, termInMonths: number): number {
  return amortizedMonthlyPayment(financed, ratePercent, termInMonths)
}

/** The lowest and highest monthly payment for a term: the payment at its lowest APR and at its highest. */
export function getMonthlyRange(financed: number, term: LoanTermRates): MonthlyRange {
  return {
    low: monthlyAtRate(financed, toBps(term.aprLow) / 100, term.termInMonths),
    high: monthlyAtRate(financed, toBps(term.aprHigh) / 100, term.termInMonths),
  }
}

/**
 * The rates the "One rate" slider stops at, as percents, from the term's lowest APR to its highest in half points.
 * The highest APR is always the last stop, even when the span is not a whole number of half points.
 */
export function getRateSteps(term: LoanTermRates): number[] {
  const low = toBps(term.aprLow)
  const high = Math.max(low, toBps(term.aprHigh))
  const steps: number[] = []
  for (let bps = low; bps < high; bps += ASSUMED_RATE_STEP_BPS) {
    steps.push(bps / 100)
  }
  steps.push(high / 100)
  return steps
}

/** The stop the slider opens on: the middle of the range, the upper of the two when the count is even. */
export function middleStepIndex(stepCount: number): number {
  return Math.max(0, Math.round((stepCount - 1) / 2))
}
