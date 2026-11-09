/** Days are 0 = Sunday, in Pacific time. Saturday is closed. */
export const OFFICE_HOURS = {
  days: [0, 1, 2, 3, 4, 5],
  open: { hour: 8, minute: 0 },
  close: { hour: 20, minute: 0 },
} as const
