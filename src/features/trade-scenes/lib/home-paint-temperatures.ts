import type { HomePaintKey } from '@/features/trade-scenes/constants/home-thermal-zones'
import type { Climate } from '@/shared/modules/construction/core/constants/climate-presets'
import type { ThermalReadings, Weather } from '@/shared/modules/construction/core/types'

import { EQUIPMENT_FULL_LOAD_RISE_F, RAIN_PRESET_SEASON, RESIDENT_F, SKY_F, SOAKED_DROP_F, SUNLIT_WALL_SOLAR_SHARE } from '@/features/trade-scenes/constants/home-temperatures'
import { CLIMATE_PRESETS, SOLAR_GAIN_F } from '@/shared/modules/construction/core/constants/climate-presets'

interface HomePaintSources {
  readings: ThermalReadings | null
  /** 0..1 */
  equipmentLoad: number
  weather: Weather
  climate: Climate
}

// °F for every surface the thermal camera paints, from the same readings the pins show, so a colour and a number never disagree.
export function homePaintTemperatures({ readings, equipmentLoad, weather, climate }: HomePaintSources): Record<HomePaintKey, number> {
  const season = weather === 'rain' ? RAIN_PRESET_SEASON : weather
  const { outside, setpoint } = CLIMATE_PRESETS[climate][season]
  const soaked = outside - SOAKED_DROP_F
  // With no readings (a storm has none) the roof and attic sit at the air outside and the ceiling at the room, close to
  // what a winter night's walk gives.
  const roof = readings?.outerSurface ?? outside
  const ceiling = readings?.innerSurface ?? setpoint
  const attic = readings === null ? outside : readings.cavityAir ?? (roof + ceiling) / 2

  return {
    roof,
    attic,
    ceiling,
    interior: setpoint,
    exterior: outside,
    sunlit: outside + (weather === 'summer' ? SOLAR_GAIN_F * SUNLIT_WALL_SOLAR_SHARE : 0),
    equipment: setpoint + EQUIPMENT_FULL_LOAD_RISE_F * equipmentLoad,
    resident: RESIDENT_F,
    sky: SKY_F,
    rain: soaked,
    leak: soaked,
    soaked,
  }
}
