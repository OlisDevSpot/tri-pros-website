import type { Season } from '@/shared/modules/construction/core/types'

// Drawing constants only: relative temperatures (0 cold … 1 hot) at the two ends of an assembly and the
// combined surface films. The film only shapes how the temperature splits across the parts, so a bare
// assembly still shows a gradient; ribbon widths use DRAWING_REFERENCE_R_VALUE instead. Never shown as numbers.
export const FLOW_ENDS = {
  summer: { source: 1, sink: 0.2 },
  winter: { source: 0.8, sink: 0.05 },
} as const satisfies Record<Season, { source: number, sink: number }>

export const SURFACE_FILM_R_VALUE = 1

// Ribbon widths are relative and drawn, not physical heat flux: crossed resistance is divided by this
// reference so a typical R-11 attic still draws a readable ribbon and R-38 visibly narrows it, instead of
// both collapsing to slivers.
export const DRAWING_REFERENCE_R_VALUE = 20
