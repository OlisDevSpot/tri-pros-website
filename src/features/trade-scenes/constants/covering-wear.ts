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

// How an old tile roof goes wrong. Working numbers, set by eye against the scene; the rates are the share of tiles at Heavy,
// the jitter is every tile's own scatter at Heavy (metres, radians), and `slipped` replaces it for the few that have slid down.
export const TILE_WEAR = {
  crackedRate: 0.1,
  brokenRate: 0.035,
  jitter: { x: 0.012, z: 0.014, yaw: 0.03, tilt: 0.025 },
  slippedRate: 0.1,
  slipped: { x: [0.03, 0.08], z: 0.03, yaw: 0.14, tilt: -0.16 },
  // How much of the roof's wear a replacement tile has taken on.
  replacementFreshness: 0.55,
} as const

// The settled dust a roof collects: tan grit, never a grey film. Working numbers, set by eye against the scene.
export const COVERING_DIRT = {
  color: '#b8a382',
  maxCover: 0.82,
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
