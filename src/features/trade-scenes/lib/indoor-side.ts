import type { HVACComponent } from '@/shared/modules/construction/core/constants/enums'
import type { Weather } from '@/shared/modules/construction/core/types'

// What the indoor side carries for the thermal camera: heat on a winter night, cold air on a summer afternoon, nothing in a
// storm or when the system has no such side (a furnace alone never cools, an AC alone never heats).
export function indoorSide(weather: Weather, hvacComponents: HVACComponent | null): 'heating' | 'cooling' | null {
  if (weather === 'winter' && hvacComponents !== 'ac') {
    return 'heating'
  }
  if (weather === 'summer' && hvacComponents !== 'furnace') {
    return 'cooling'
  }
  return null
}
