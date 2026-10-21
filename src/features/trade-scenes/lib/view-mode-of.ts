import type { ViewMode } from '@/features/trade-scenes/types'

export function viewModeOf(thermalCamera: boolean): ViewMode {
  return thermalCamera ? 'thermal' : 'partial-open'
}
