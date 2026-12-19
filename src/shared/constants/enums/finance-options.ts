export const loanTypes = ['unsecured', 'secured'] as const
export type LoanType = (typeof loanTypes)[number]
