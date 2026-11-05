import type { SystemPartId } from '@/features/trade-scenes/types'
import type { DuctMaterial } from '@/shared/modules/construction/core/constants/enums'

import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'

interface PaneLook {
  // Metres across the wall.
  thickness: number
  color: string
  opacity: number
}

type GlazingPieceId = Extract<SystemPartId, 'pane' | 'outer-pane' | 'low-e' | 'argon' | 'air-gap' | 'inner-pane'>

// The glazing's system parts up close. The panes are the house's glass, a little clearer each so two of them still read as
// glass; the Low-E coating is a faint tinted film on the outer pane's inner face; argon a faint tint filling the gap between
// the panes, where the home's own double-pane holds only clear air. A gap's thickness stays short of the gap, clear of the
// film, so no two faces meet. Working numbers, set by eye.
export const PANE_LOOKS = {
  'pane': { thickness: 0.008, color: HOME_PALETTE.glass, opacity: 0.4 },
  'outer-pane': { thickness: 0.008, color: HOME_PALETTE.glass, opacity: 0.32 },
  'low-e': { thickness: 0.002, color: '#86b59c', opacity: 0.3 },
  'argon': { thickness: 0.036, color: '#a9a4ef', opacity: 0.16 },
  'air-gap': { thickness: 0.036, color: '#e6e3da', opacity: 0.06 },
  'inner-pane': { thickness: 0.008, color: HOME_PALETTE.glass, opacity: 0.32 },
} as const satisfies Record<GlazingPieceId, PaneLook>

// What the seals and the flashing are drawn as round the window up close: each bead's or band's width on the wall, its
// thickness off the face it lies on, and its colour new and at the Worn look. Working numbers, set by eye.
export const WINDOW_SEAL_LOOKS = {
  seals: { width: 0.02, thickness: 0.01, color: '#8f8d87', worn: '#5f564a' },
  flashing: { width: 0.07, thickness: 0.003, color: '#2f3134', worn: '#4b453d' },
} as const satisfies Record<Extract<SystemPartId, 'seals' | 'flashing'>, { width: number, thickness: number, color: string, worn: string }>

// A duct's make-up as shares of the run's drawn radius, inside out: the core on its coil, the insulation blanket round it,
// the jacket outside, adding up to the whole radius so the jacket stands where the house draws the run. The rating is the
// blanket, so R-8's is the thickest. `crush` is the share of its height an original run has sagged flat under years in the
// attic. Working numbers, set by eye.
export const DUCT_WRAP_LOOKS = {
  'original-flex': { core: 0.72, blanket: 0.2, jacket: 0.08, crush: 0.22 },
  'r6-silver-flex': { core: 0.55, blanket: 0.38, jacket: 0.07, crush: 0 },
  'r8-flex': { core: 0.46, blanket: 0.48, jacket: 0.06, crush: 0 },
} as const satisfies Record<DuctMaterial, { core: number, blanket: number, jacket: number, crush: number }>

// The core's plastic liner, the wire coil it is wound on (the wire's radius and the coil's pitch, in metres), and the
// fiberglass blanket new and at the Worn look. Working numbers, set by eye.
export const DUCT_PIECE_LOOKS = {
  core: { color: '#3c3e41', roughness: 0.55 },
  coil: { color: '#9a9ea1', radius: 0.0035, pitch: 0.035, roughness: 0.4, metalness: 0.6 },
  blanket: { color: '#e8cf72', worn: '#a8956f', roughness: 0.95 },
} as const

export type FrameLookId = 'aluminum' | 'vinyl'

// The one original frame draws by the glass it holds: aluminum round single-pane, the common old window, and vinyl round
// double-pane.
export const ORIGINAL_FRAME_LOOK = { 'single-pane': 'aluminum', 'double-pane': 'vinyl' } as const satisfies Record<string, FrameLookId>

// A working number apiece for the sheen: aluminum a dull metal, vinyl the house's matte trim.
export const FRAME_LOOKS = {
  aluminum: { color: HOME_PALETTE.aluminum, roughness: 0.45, metalness: 0.45 },
  vinyl: { color: HOME_PALETTE.trim, roughness: 0.7, metalness: 0 },
} as const satisfies Record<FrameLookId, { color: string, roughness: number, metalness: number }>
