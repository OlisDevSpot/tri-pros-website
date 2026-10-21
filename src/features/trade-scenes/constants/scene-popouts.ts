import type { CSSProperties } from 'react'

// Over a bright sky the glass's see-through fill washes out the labels on it, so a pop-out over the scene paints the
// overlay rung solid, as the glass itself does for viewers who ask for less transparency.
export const SCENE_POPOUT_SURFACE = {
  backgroundColor: 'var(--popover)',
  backdropFilter: 'none',
  WebkitBackdropFilter: 'none',
} as const satisfies CSSProperties

// The toggle floats 16 px from the scene's top and stands 54 px tall; the top padding keeps every pop-out a gutter below it.
export const SCENE_POPOUT_COLLISION_PADDING = { top: 88, bottom: 16, left: 16, right: 16 } as const

// A rail pop-out is the open panel's width, and what runs long scrolls inside it rather than past the viewport. The
// panel's scroll columns bleed past their padding to reach the panel's edge; in here that bleed is clipped, not scrolled.
export const RAIL_POPOUT_CLASS = 'max-h-(--radix-popover-content-available-height) w-[22rem] overflow-x-hidden overflow-y-auto'
