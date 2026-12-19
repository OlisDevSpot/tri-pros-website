'use client'

import type { LoanTermRates } from '@/features/proposal-flow/lib/monthly-range'

import { useMemo, useState } from 'react'

import { getRateSteps, middleStepIndex } from '@/features/proposal-flow/lib/monthly-range'

export interface AssumedRate {
  /** The slider's stops, as percents. */
  steps: number[]
  index: number
  /** The assumed rate as a percent while "One rate" is on, else null: the panel shows the range. */
  rate: number | null
  /** False when the term has one rate, so there is nothing to choose between. */
  ranged: boolean
  setOne: (on: boolean) => void
  setIndex: (index: number) => void
}

/** The "One rate" what-if. It lives on the screen only: never saved, never printed. A locked card stays on the range. */
export function useAssumedRate(term: LoanTermRates | null, locked: boolean): AssumedRate {
  const [one, setOne] = useState(false)
  const [pickedIndex, setIndex] = useState<number | null>(null)
  const steps = useMemo(() => (term ? getRateSteps(term) : []), [term])
  const ranged = steps.length > 1
  // Clamped on render, so a move to a term with fewer stops lands on its highest rate.
  const index = Math.min(pickedIndex ?? middleStepIndex(steps.length), Math.max(0, steps.length - 1))
  const on = one && ranged && !locked

  return { steps, index, rate: on ? steps[index] ?? null : null, ranged, setOne, setIndex }
}
