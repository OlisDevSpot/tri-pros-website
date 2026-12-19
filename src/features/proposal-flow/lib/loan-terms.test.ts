import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- tests run on node:test via tsx; vitest is not installed
import { describe, it } from 'node:test'
import { defaultTerm, longestTerm, offeredLoanTypes, termsOfLoan } from './loan-terms'

const u5 = { loanType: 'unsecured', termInMonths: 60 } as const
const u15 = { loanType: 'unsecured', termInMonths: 180 } as const
const s20 = { loanType: 'secured', termInMonths: 240 } as const
const s30 = { loanType: 'secured', termInMonths: 360 } as const

describe('loan terms', () => {
  it('groups terms by loan type, keeping their order', () => {
    assert.deepEqual(termsOfLoan([u5, s20, u15, s30], 'unsecured'), [u5, u15])
    assert.deepEqual(termsOfLoan([u5, u15], 'secured'), [])
  })

  it('lists the loan types on offer, unsecured first', () => {
    assert.deepEqual(offeredLoanTypes([s20, u5]), ['unsecured', 'secured'])
    assert.deepEqual(offeredLoanTypes([s20, s30]), ['secured'])
    assert.deepEqual(offeredLoanTypes([]), [])
  })

  it('finds the longest term, which carries the lowest monthly', () => {
    assert.equal(longestTerm([u5, u15]), u15)
    assert.equal(longestTerm([]), null)
  })

  it('shows the longest unsecured term before anything is picked', () => {
    assert.equal(defaultTerm([u5, s30, u15, s20]), u15)
  })

  it('falls back to the longest secured term when only secured loans are offered', () => {
    assert.equal(defaultTerm([s20, s30]), s30)
    assert.equal(defaultTerm([]), null)
  })
})
