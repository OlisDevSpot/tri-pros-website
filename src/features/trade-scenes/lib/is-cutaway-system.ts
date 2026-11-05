import type { CutawaySystemId, HomeSystemId } from '@/features/trade-scenes/types'

// The systems a stepped cutaway opens on the house itself, with flows running through the steps.
export function isCutawaySystem(system: HomeSystemId): system is CutawaySystemId {
  return system === 'roof' || system === 'attic'
}
