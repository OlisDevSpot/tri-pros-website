import type { CutawaySystemId, HomeSystemId } from '@/features/trade-scenes/types'

// The systems whose flows cross the house up close, through the parts the cutaway shows.
export function isCutawaySystem(system: HomeSystemId): system is CutawaySystemId {
  return system === 'roof' || system === 'attic'
}
