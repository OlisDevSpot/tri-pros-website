import type { SystemPartId, WallBand, WallPartId } from '@/features/trade-scenes/types'
import type { DuctMaterial } from '@/shared/modules/construction/core/constants/enums'

import { HOUSE } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'

interface PaneLook {
  // Metres across the wall.
  thickness: number
}

interface TintLook extends PaneLook {
  color: string
  opacity: number
}

type PaneId = Extract<SystemPartId, 'pane' | 'outer-pane' | 'inner-pane'>
type TintId = Extract<SystemPartId, 'screen' | 'low-e' | 'argon' | 'air-gap'>

// The glazing's system parts up close. The panes take their colour, opacity and gloss from the window's glass look, each of a
// pair a little clearer (PAIRED_PANE_OPACITY) so two of them still read as glass; the screen a fine dark mesh over the outer
// pane; the Low-E coating is a faint tinted film on the outer pane's inner face; argon a faint tint filling the gap between
// the panes, where the home's own double-pane holds only clear air. A gap's thickness stays short of the gap, clear of the
// film, so no two faces meet. Working numbers, set by eye.
export const PANE_LOOKS = {
  'pane': { thickness: 0.008 },
  'outer-pane': { thickness: 0.008 },
  'screen': { thickness: 0.004, color: '#1d1f20', opacity: 0.42 },
  'low-e': { thickness: 0.002, color: '#86b59c', opacity: 0.3 },
  'argon': { thickness: 0.036, color: '#a9a4ef', opacity: 0.16 },
  'air-gap': { thickness: 0.036, color: '#e6e3da', opacity: 0.06 },
  'inner-pane': { thickness: 0.008 },
} as const satisfies Record<PaneId, PaneLook> & Record<TintId, TintLook>

// The share of the window's glass opacity each pane of a pair keeps. A working number.
export const PAIRED_PANE_OPACITY = 0.8

// How far the screen stands off the outer pane, outward, in metres. A working number.
export const SCREEN_STANDOFF = 0.03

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

type FrameLookId = 'aluminum' | 'vinyl'

// The one original frame draws by the glass it holds: aluminum round single-pane, the common old window, and vinyl round
// double-pane.
export const ORIGINAL_FRAME_LOOK = { 'single-pane': 'aluminum', 'double-pane': 'vinyl' } as const satisfies Record<string, FrameLookId>

// A working number apiece for the sheen: aluminum a dull metal, vinyl the house's matte trim.
export const FRAME_LOOKS = {
  aluminum: { color: HOME_PALETTE.aluminum, roughness: 0.45, metalness: 0.45 },
  vinyl: { color: HOME_PALETTE.trim, roughness: 0.7, metalness: 0 },
} as const satisfies Record<FrameLookId, { color: string, roughness: number, metalness: number }>

// The wall's system parts up close, each on its band through the wall's depth. The paint takes the house's own paint, so it has
// no colour here; the finish coat is the stucco under it, a sandier tone than fresh paint so the two steps read apart, and the rest
// are what each part is made of. Working numbers, set by screenshot.
export const WALL_PART_LOOKS = {
  'paint': { band: 'paint' },
  'finish': { band: 'finish', color: '#cdb48b' },
  'siding': { band: 'finish', color: '#c9b596' },
  'brown-coat': { band: 'brown-coat', color: '#a1937e' },
  'scratch-coat': { band: 'scratch-coat', color: '#8c8a83' },
  'lath': { band: 'lath', color: '#55585b' },
  'weather-barrier': { band: 'weather-barrier', color: HOME_PALETTE.felt },
  'sheathing': { band: 'sheathing', color: HOME_PALETTE.plywood },
  'cavity-insulation': { band: 'cavity', color: '#e6c766' },
  'studs': { band: 'cavity', color: HOME_PALETTE.lumber },
  'drywall': { band: 'drywall', color: HOME_PALETTE.ceiling },
} as const satisfies Record<WallPartId, { band: WallBand, color?: string }>

// Each band's depth in metres by the wall's form, outside in, adding up to the wall's thickness: a siding wall has no coats and
// no lath, and its siding stands where the stucco's coats would. The thin parts are drawn a little thicker than they are, so
// each shows at its cut. Working numbers, set by screenshot.
export const WALL_BANDS = {
  stucco: { 'paint': HOUSE.paintThickness, 'finish': 0.004, 'brown-coat': 0.009, 'scratch-coat': 0.009, 'lath': 0.003, 'weather-barrier': 0.003, 'sheathing': 0.012, 'cavity': 0.095, 'drywall': 0.013 },
  siding: { 'paint': HOUSE.paintThickness, 'finish': 0.025, 'brown-coat': 0, 'scratch-coat': 0, 'lath': 0, 'weather-barrier': 0.003, 'sheathing': 0.012, 'cavity': 0.095, 'drywall': 0.013 },
} satisfies Record<'stucco' | 'siding', Record<WallBand, number>>

// The studs up close: each one this wide along the wall, at these centres. Working numbers.
export const WALL_STUDS = { width: 0.038, spacing: 0.41 } as const
