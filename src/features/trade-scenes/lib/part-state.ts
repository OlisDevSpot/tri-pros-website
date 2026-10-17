import type { ResolvedPart } from '@/shared/modules/construction/core/types'

export interface PartState {
  material: string | null
  worn: boolean
}

const ABSENT: PartState = { material: null, worn: false }

// The home draws each part from the resolved parts, never the profile, so the house and the assembly kit always agree.
export function partState(parts: readonly ResolvedPart[], id: string): PartState {
  const part = parts.find(entry => entry.id === id)
  return part ? { material: part.material, worn: part.condition === 'worn' } : ABSENT
}
