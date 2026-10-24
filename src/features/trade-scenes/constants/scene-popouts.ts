import type { CSSProperties } from 'react'

// Over a bright sky the glass's see-through fill washes out the labels on it, so a pop-out over the scene paints the
// overlay rung solid.
export const SCENE_POPOUT_SURFACE = {
  backgroundColor: 'var(--popover)',
  backdropFilter: 'none',
  WebkitBackdropFilter: 'none',
} as const satisfies CSSProperties

// The build switch floats 16 px from the stage's top and stands 48 px tall; the top padding keeps every pop-out clear of it.
export const SCENE_POPOUT_COLLISION_PADDING = { top: 88, bottom: 16, left: 16, right: 16 } as const
