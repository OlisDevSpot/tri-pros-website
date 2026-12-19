import assert from 'node:assert/strict'
// eslint-disable-next-line test/no-import-node-test -- tests run on node:test via tsx; vitest is not installed
import { describe, it } from 'node:test'
import { amortizedMonthlyPayment } from '@/shared/lib/loan-calculations'
import { formatApr, getMonthlyRange, getRateSteps, hasRateRange, middleStepIndex, monthlyAtRate } from './monthly-range'

const unsecured15 = { termInMonths: 180, aprLow: 0.1099, aprHigh: 0.1399 }
const secured30 = { termInMonths: 360, aprLow: 0.0649, aprHigh: 0.0949 }

// What a 4-byte float column hands back for 0.0999 and 0.1399.
const float4 = (value: number) => Math.fround(value)

describe('getMonthlyRange', () => {
  it('is the payment at the lowest APR and at the highest', () => {
    const range = getMonthlyRange(28_800, unsecured15)
    assert.equal(range.low, amortizedMonthlyPayment(28_800, 10.99, 180))
    assert.equal(range.high, amortizedMonthlyPayment(28_800, 13.99, 180))
    assert.ok(range.low < range.high)
  })

  it('matches a known payment to the cent', () => {
    // $28,800 over 30 years: $181.85 at 6.49% and $241.96 at 9.49%.
    const range = getMonthlyRange(28_800, secured30)
    assert.equal(range.low.toFixed(2), '181.85')
    assert.equal(range.high.toFixed(2), '241.96')
  })

  it('reads a float column as the rate that was entered', () => {
    const stored = { termInMonths: 120, aprLow: float4(0.0999), aprHigh: float4(0.1399) }
    assert.deepEqual(getMonthlyRange(20_000, stored), getMonthlyRange(20_000, { termInMonths: 120, aprLow: 0.0999, aprHigh: 0.1399 }))
  })

  it('is one figure twice when the term has one rate', () => {
    const range = getMonthlyRange(20_000, { termInMonths: 60, aprLow: 0.0999, aprHigh: 0.0999 })
    assert.equal(range.low, range.high)
  })

  it('is zero with nothing financed', () => {
    assert.deepEqual(getMonthlyRange(0, unsecured15), { low: 0, high: 0 })
  })
})

describe('getRateSteps', () => {
  it('walks from the lowest APR to the highest in half points', () => {
    assert.deepEqual(getRateSteps(unsecured15), [10.99, 11.49, 11.99, 12.49, 12.99, 13.49, 13.99])
    assert.deepEqual(getRateSteps(secured30), [6.49, 6.99, 7.49, 7.99, 8.49, 8.99, 9.49])
    assert.equal(getRateSteps({ termInMonths: 60, aprLow: float4(0.0999), aprHigh: float4(0.1399) }).length, 9)
  })

  it('ends on the highest APR when the span is not a whole number of half points', () => {
    assert.deepEqual(getRateSteps({ termInMonths: 60, aprLow: 0.07, aprHigh: 0.0825 }), [7, 7.5, 8, 8.25])
  })

  it('is one stop when the term has one rate', () => {
    assert.deepEqual(getRateSteps({ termInMonths: 60, aprLow: 0.0999, aprHigh: 0.0999 }), [9.99])
  })
})

describe('middleStepIndex', () => {
  it('opens the slider in the middle of the range', () => {
    assert.equal(middleStepIndex(7), 3)
    assert.equal(middleStepIndex(9), 4)
    assert.equal(middleStepIndex(4), 2)
    assert.equal(middleStepIndex(1), 0)
    assert.equal(middleStepIndex(0), 0)
  })

  it('lands on a payment between the two ends of the range', () => {
    const steps = getRateSteps(secured30)
    const range = getMonthlyRange(28_800, secured30)
    const middle = monthlyAtRate(28_800, steps[middleStepIndex(steps.length)]!, 360)
    assert.ok(range.low < middle && middle < range.high)
  })
})

describe('hasRateRange and formatApr', () => {
  it('says whether a term has a range at all', () => {
    assert.equal(hasRateRange(unsecured15), true)
    assert.equal(hasRateRange({ termInMonths: 60, aprLow: float4(0.0999), aprHigh: 0.0999 }), false)
  })

  it('writes an APR with two decimals', () => {
    assert.equal(formatApr(float4(0.0999)), '9.99')
    assert.equal(formatApr(0.07), '7.00')
    assert.equal(formatApr(0.1399), '13.99')
  })
})
