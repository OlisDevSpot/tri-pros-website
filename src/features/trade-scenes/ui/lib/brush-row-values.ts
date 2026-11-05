import { PROPOSED_KEEP } from '@/features/trade-scenes/constants/ground-materials'

// Radix values are strings, and a toggle group or a select reads '' as nothing chosen, so the choices that are no kind
// of their own go by these words.
export const BRUSH_ROW_VALUES = { noChange: 'no-change', keep: 'keep', none: 'none' } as const

export type BrushRowExtraValue = (typeof BRUSH_ROW_VALUES)[keyof typeof BRUSH_ROW_VALUES]

type ProposedRowValue<Id extends string> = Id | typeof BRUSH_ROW_VALUES.keep | typeof BRUSH_ROW_VALUES.noChange

export function proposedRowValue<Id extends string>(proposed: Id | typeof PROPOSED_KEEP | null): ProposedRowValue<Id> {
  if (proposed === null) {
    return BRUSH_ROW_VALUES.noChange
  }
  return proposed === PROPOSED_KEEP ? BRUSH_ROW_VALUES.keep : proposed
}

export function proposedFromRow<Id extends string>(value: ProposedRowValue<Id>): Id | typeof PROPOSED_KEEP | null {
  if (value === BRUSH_ROW_VALUES.noChange) {
    return null
  }
  return value === BRUSH_ROW_VALUES.keep ? PROPOSED_KEEP : value
}
