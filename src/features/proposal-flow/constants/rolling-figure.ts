import type { Format } from '@number-flow/react'

// Held as constants so a figure's format keeps one identity across renders and only a new value rolls it.
export const ROLLING_CURRENCY_FORMAT = {
  whole: { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 },
  cents: { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 },
} as const satisfies Record<string, Format>
