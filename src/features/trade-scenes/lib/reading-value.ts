import type { SectionReadingId } from '@/features/trade-scenes/constants/home-anchors'
import type { ThermalReadings } from '@/shared/modules/construction/core/types'

// °F, or null where the assembly has no cavity to read.
export function readingValue(readings: ThermalReadings, reading: SectionReadingId): number | null {
  if (reading === 'roof') {
    return readings.outerSurface
  }
  if (reading === 'attic') {
    return readings.cavityAir
  }
  return readings.innerSurface
}
