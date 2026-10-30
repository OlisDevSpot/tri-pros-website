import type { HomeSystemId } from '@/features/trade-scenes/types'
import type { AssemblyId } from '@/shared/modules/construction/core/constants/assembly-ids'

export const HOME_SYSTEM_IDS = ['roof', 'attic', 'windows', 'walls', 'heating-cooling', 'foundation'] as const

// The Upgrades list groups its rows the way the owner names a home's systems, so a part sits under the system a rep would look for it in.
export const HOME_SYSTEMS: readonly { id: HomeSystemId, rows: readonly { assembly: AssemblyId, part: string }[] }[] = [
  { id: 'roof', rows: [{ assembly: 'roof-attic', part: 'covering' }, { assembly: 'roof-attic', part: 'deck' }, { assembly: 'roof-attic', part: 'gutter' }] },
  { id: 'attic', rows: [{ assembly: 'roof-attic', part: 'radiant-barrier' }, { assembly: 'roof-attic', part: 'attic-insulation' }, { assembly: 'roof-attic', part: 'air-sealing' }, { assembly: 'roof-attic', part: 'attic-fan' }] },
  { id: 'windows', rows: [{ assembly: 'windows', part: 'glazing' }] },
  { id: 'walls', rows: [{ assembly: 'exterior-wall', part: 'paint' }] },
  { id: 'heating-cooling', rows: [{ assembly: 'hvac-attic', part: 'air-handler' }, { assembly: 'hvac-attic', part: 'package-unit' }, { assembly: 'hvac-attic', part: 'duct-runs' }] },
  { id: 'foundation', rows: [{ assembly: 'crawl-space', part: 'floor-insulation' }] },
]
