import type { LoanType } from '@/shared/constants/enums'
import type { PaymentScheduleRow } from '@/shared/modules/proposals/core/lib/financials'

import { formatAsDollars } from '@/shared/lib/formatters'
import { MIN_FINANCED_AMOUNT } from '@/shared/modules/proposals/core/constants/financing'

export const FUNDING_LOCKED_NOTE = 'This proposal is in your agreement, so these choices can no longer be changed here. Ask your consultant about any change.'

export const FUNDING_CLOSED_NOTE = 'This proposal is no longer active, so these choices can no longer be changed here. Ask your consultant about an updated proposal.'

export const FINANCING_STARTS_AT = `Financing starts at ${formatAsDollars(MIN_FINANCED_AMOUNT)}`

export const PAYMENT_DUE_COPY = {
  signing: 'Due when you sign',
  stage: 'Due at this stage of the work',
  completion: 'Due when the work is complete',
} as const satisfies Record<PaymentScheduleRow['due'], string>

export const LOAN_COPY = {
  unsecured: { name: 'Unsecured', line: 'No collateral' },
  secured: { name: 'Secured', line: 'Secured by your home · lower rates' },
} as const satisfies Record<LoanType, { name: string, line: string }>

export const NO_PREPAYMENT_PENALTY = 'No prepayment penalty'

export const LOWEST_MONTHLY_BADGE = 'Lowest monthly'

export const PAYMENT_PANEL_COPY = {
  monthlyLabel: 'Your monthly payment',
  cashLabel: 'Paid in cash',
  rangeLine: 'Where you land depends on the rate you qualify for.',
  cashLine: 'No loan and no interest.',
  cashLast: 'No loan',
} as const

export function assumedRateLine(ratePercent: string): string {
  return `At an assumed ${ratePercent}% APR. The lender sets your real rate.`
}

// The collateral sentence is about secured loans, so it appears only when one is on offer.
export function fundingSmallPrint(securedOffered: boolean): string {
  return [
    'These are estimates, not an offer of credit.',
    'Your rate is set by the lender after you apply, and it depends on your credit score, your debt-to-income ratio and other factors the lender reviews.',
    ...(securedOffered ? ['A secured loan uses your home as collateral.'] : []),
    `${FINANCING_STARTS_AT}.`,
  ].join(' ')
}
