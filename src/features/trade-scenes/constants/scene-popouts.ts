import type { CSSProperties } from 'react'

// Over a bright sky the glass's see-through fill washes out the labels on it, so a pop-out over the scene paints the
// overlay rung solid.
export const SCENE_POPOUT_SURFACE = {
  backgroundColor: 'var(--popover)',
  backdropFilter: 'none',
  WebkitBackdropFilter: 'none',
} as const satisfies CSSProperties

// The toggle floats 16 px from the scene's top and stands 54 px tall; the top padding keeps every pop-out a gutter below it.
export const SCENE_POPOUT_COLLISION_PADDING = { top: 88, bottom: 16, left: 16, right: 16 } as const
