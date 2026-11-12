import type { CoveringWear } from '@/features/trade-scenes/types'
import type { CoveringWearKind, RoofType, Wear } from '@/shared/modules/construction/core/constants/enums'

export const COVERING_WEAR_START = {
  new: { dirt: 'none', cracked: 'none', misaligned: 'none', broken: 'none', missing: 'none', curling: 'none', split: 'none' },
  good: { dirt: 'light', cracked: 'none', misaligned: 'none', broken: 'none', missing: 'none', curling: 'none', split: 'none' },
  fair: { dirt: 'light', cracked: 'light', misaligned: 'light', broken: 'none', missing: 'none', curling: 'light', split: 'light' },
  worn: { dirt: 'moderate', cracked: 'moderate', misaligned: 'moderate', broken: 'light', missing: 'moderate', curling: 'moderate', split: 'moderate' },
  failing: { dirt: 'heavy', cracked: 'heavy', misaligned: 'heavy', broken: 'moderate', missing: 'heavy', curling: 'heavy', split: 'heavy' },
} satisfies Record<Wear, CoveringWear>

// A metal roof is drawn as shingle but its rep sets nothing: the shingle's kinds are not metal's.
export const COVERING_WEAR_KINDS_BY_ROOF = {
  tile: ['dirt', 'cracked', 'misaligned', 'broken'],
  shingle: ['dirt', 'missing', 'curling'],
  woodshake: ['dirt', 'split', 'curling'],
  flat: ['dirt'],
  metal: [],
} as const satisfies Record<RoofType, readonly CoveringWearKind[]>

// How an old tile roof goes wrong. Working numbers, set by eye against the scene; the rates are the share of tiles and the
// jitter every tile's own scatter (metres, radians) at Moderate, the Worn look; each level multiplies them by its paint-wear
// share, so Heavy runs a third higher. `slipped` replaces the scatter for the few tiles that have slid down.
export const TILE_WEAR = {
  crackedRate: 0.1,
  brokenRate: 0.035,
  jitter: { x: 0.012, z: 0.014, yaw: 0.03, tilt: 0.025 },
  slippedRate: 0.1,
  slipped: { x: [0.03, 0.08], z: 0.03, yaw: 0.14, tilt: -0.16 },
  // How much of the roof's wear a replacement tile has taken on.
  replacementFreshness: 0.55,
} as const

// The settled dust a roof collects: tan grit, never a grey film. Working numbers, set by eye against the scene. `patch` is the
// range a piece's own amount runs across the slope, in waves `patchWavelength` metres long, so whole stretches of roof hold
// more than others; the grit is read at two sizes (metres per repeat) and `gritContrast` stretches its faint specks into
// grain, so up close the dirt is grit and from the street it still mottles. The shape numbers are each piece's share where
// dirt settles least: a pan's rims and its lapped top, a cap's flank, a shingle's upper exposure and the ridge end of a slope.
export const COVERING_DIRT = {
  color: '#b8a382',
  maxCover: 0.82,
  patch: [0.35, 1.5],
  patchWavelength: [3.5, 8],
  gritFine: 0.45,
  gritCoarse: 3.2,
  gritContrast: { fine: 3.5, coarse: 2.5 },
  panRim: 0.3,
  panTop: 0.45,
  capTrace: 0.25,
  courseTop: 0.3,
  slopeTop: 0.4,
  // The settled grit's own tone runs from `grainTone[0]` up by `grainTone[1]` with the coarse sample, and a course's top
  // gathers dirt only past `courseEaveStart` of the way up its exposure.
  grainTone: [0.85, 0.3],
  courseEaveStart: 0.4,
} as const

// A cracked tile's dark line and a broken tile's missing corner. Working numbers, set by eye against the scene: the crack's
// half width and wander are metres, its place a share of the exposed part; the corner's reach is how far into the exposed
// part and across it the break runs, as a share of each.
export const TILE_MARKS = {
  crackHalfWidth: 0.0012,
  crackDarkness: 0.72,
  crackWander: 0.006,
  crackAt: [0.3, 0.8],
  breakReach: [0.45, 0.85],
  breakJag: 0.05,
  // The crack's wander and the break's jag are sums of sines: each row is [frequency, amplitude, phase per piece mark]. The
  // rows' frequencies are deliberately unrelated, so the line never repeats along itself.
  crackWaves: [[9, 1, 50], [23, 0.6, 90], [61, 0.4, 0]],
  breakWaves: [[31, 1, 40], [73, 0.5, 17]],
} as const

// A flat roof's dirt, soft patches laid on its membrane. Working numbers, set by eye against the scene: the density is what
// Moderate draws per square metre of membrane, scaled by the level's share; sizes are metres across the patch.
export const FLAT_DIRT = {
  spotsPerSquareMetre: 0.45,
  width: [0.5, 1.5],
  aspect: [0.45, 0.85],
  thickness: 0.004,
  alpha: 0.42,
} as const
