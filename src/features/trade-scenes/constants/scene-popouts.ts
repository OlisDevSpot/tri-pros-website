import type { CSSProperties } from 'react'

import { SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'

// Over a bright sky the glass's see-through fill washes out the labels on it, so a pop-out over the scene paints the
// overlay rung solid.
export const SCENE_POPOUT_SURFACE = {
  backgroundColor: 'var(--popover)',
  backdropFilter: 'none',
  WebkitBackdropFilter: 'none',
} as const satisfies CSSProperties

const { buildSwitch } = SCENE_LAYOUT

// The top padding keeps every pop-out clear of the build switch.
export const SCENE_POPOUT_COLLISION_PADDING = { top: buildSwitch.top + buildSwitch.height + buildSwitch.clearance, bottom: 16, left: 16, right: 16 } as const
