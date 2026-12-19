import type { LoanType } from '@/shared/constants/enums'

import { loanTypes } from '@/shared/constants/enums'

interface LoanTerm {
  loanType: LoanType
  termInMonths: number
}

/** The terms of one loan type, in the order given. */
export function termsOfLoan<T extends LoanTerm>(terms: T[], loanType: LoanType): T[] {
  return terms.filter(term => term.loanType === loanType)
}

/** The loan types that have a term on offer, unsecured first. */
export function offeredLoanTypes(terms: LoanTerm[]): LoanType[] {
  return loanTypes.filter(loanType => terms.some(term => term.loanType === loanType))
}

/** The longest term of a list, which carries the "Lowest monthly" badge; null for an empty list. */
export function longestTerm<T extends LoanTerm>(terms: T[]): T | null {
  return terms.reduce<T | null>((longest, term) => (longest === null || term.termInMonths > longest.termInMonths ? term : longest), null)
}

/** The term shown before the homeowner picks one: the longest unsecured term, else the longest of what is offered. */
export function defaultTerm<T extends LoanTerm>(terms: T[]): T | null {
  const [first] = offeredLoanTypes(terms)
  return first ? longestTerm(termsOfLoan(terms, first)) : null
}
