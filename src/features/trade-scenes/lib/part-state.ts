import type { Wear } from '@/shared/modules/construction/core/constants/enums'
import type { ResolvedPart } from '@/shared/modules/construction/core/types'

import { WEAR_AMOUNT } from '@/features/trade-scenes/constants/wear-looks'

export interface PartState {
  material: string | null
  /** 0 is new, 0.75 is the Worn look and 1 is Failing. */
  wear: number
}

const ABSENT: PartState = { material: null, wear: 0 }

/** Where a wear sits between New and the Worn look; past 1 for Failing. */
export function wornShare(wear: number): number {
  return wear / WEAR_AMOUNT.worn
}

function isKept(part: ResolvedPart): boolean {
  return part.condition === 'retained' || part.condition === 'worn'
}

// The home draws each part from the resolved parts, never the profile, so what it draws is what the card lists and the
// savings count.
export function partState(parts: readonly ResolvedPart[], id: string): PartState {
  const part = parts.find(entry => entry.id === id)
  if (!part) {
    return ABSENT
  }
  return { material: part.material, wear: isKept(part) ? WEAR_AMOUNT[part.wear ?? 'worn'] : 0 }
}

/** The wear a gutter draws, or null where the home has none; a built one is new. */
export function drawnGutterWear(parts: readonly ResolvedPart[]): Wear | null {
  const part = parts.find(entry => entry.id === 'gutter')
  if (!part || part.material === null) {
    return null
  }
  return isKept(part) ? part.wear ?? 'worn' : 'new'
}

/** A number that runs from its fresh value to its Worn value as the wear does. */
export function wornValue(fresh: number, worn: number, wear: number): number {
  return fresh + (worn - fresh) * wornShare(wear)
}
