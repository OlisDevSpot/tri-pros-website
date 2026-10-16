import type { Season } from '@/shared/modules/construction/core/types'

// Drawing constants only: relative temperatures (0 cold … 1 hot) at the two ends of an assembly and the
// combined surface films, so a bare assembly still shows some resistance. Never shown as numbers.
export const FLOW_ENDS = {
  summer: { source: 1, sink: 0.2 },
  winter: { source: 0.8, sink: 0.05 },
} as const satisfies Record<Season, { source: number, sink: number }>

export const SURFACE_FILM_R_VALUE = 1
