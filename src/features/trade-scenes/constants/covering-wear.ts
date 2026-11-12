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
