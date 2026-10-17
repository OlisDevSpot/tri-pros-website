'use client'

import type { SceneBurst } from '@/shared/components/scene/types'
import type { HVACComponent, HVACType } from '@/shared/modules/construction/core/constants/enums'
import type { Weather } from '@/shared/modules/construction/core/types'

import { EQUIPMENT_STRAIN } from '@/features/trade-scenes/constants/home-life'
import { facesSummerSun } from '@/features/trade-scenes/lib/faces-summer-sun'
import { thermalTag } from '@/features/trade-scenes/lib/thermal-tag'
import { AtticDucts } from '@/features/trade-scenes/ui/components/home-kit/attic-ducts'
import { CondenserUnit } from '@/features/trade-scenes/ui/components/home-kit/condenser-unit'
import { ElectricMeter } from '@/features/trade-scenes/ui/components/home-kit/electric-meter'
import { Thermostat } from '@/features/trade-scenes/ui/components/home-kit/thermostat'
import { WallUnit } from '@/features/trade-scenes/ui/components/home-kit/wall-unit'
import { WindowUnit } from '@/features/trade-scenes/ui/components/home-kit/window-unit'

// The meter hangs on the left wall's face, so it takes that wall's sun.
const METER_ZONE = facesSummerSun(-1, 0) ? 'sunlit' : 'exterior'

// What the indoor side carries for the thermal camera: heat on a winter night, cold air on a summer afternoon, nothing in a
// storm or when the system has no such side (a furnace alone never cools, an AC alone never heats).
function indoorSide(weather: Weather, hvacComponents: HVACComponent | null): 'heating' | 'cooling' | null {
  if (weather === 'winter' && hvacComponents !== 'ac') {
    return 'heating'
  }
  if (weather === 'summer' && hvacComponents !== 'furnace') {
    return 'cooling'
  }
  return null
}

interface HomeEquipmentProps {
  hvacType: HVACType | null
  hvacComponents: HVACComponent | null
  lowSlope: boolean
  weather: Weather
  /** 0..1, how hard the equipment works against the heat through the ceiling. */
  load: number
  meterSpeed: number
  setpoint: number
  burst: SceneBurst
}

export function HomeEquipment({ hvacType, hvacComponents, lowSlope, weather, load, meterSpeed, setpoint, burst }: HomeEquipmentProps) {
  // Unknown draws as central, the common SoCal system; a furnace alone has no outdoor unit.
  const type = hvacType ?? 'central'
  const outdoorUnit = type === 'central' && hvacComponents !== 'furnace'
  const side = indoorSide(weather, hvacComponents)
  // The condenser cools; on a winter night the furnace or the unit's heater carries the load and glows with it. A system with
  // no side for this weather carries nothing, so an AC alone never glows heat and a furnace alone never cools.
  const coolingLoad = side === 'cooling' ? load : 0
  const heatLoad = side === 'heating' ? load : 0
  const running = side !== null && load > EQUIPMENT_STRAIN.runningAbove ? (side === 'heating' ? 'winter' : 'summer') : null

  return (
    <group userData={thermalTag(side ?? 'interior')}>
      {outdoorUnit && <CondenserUnit load={coolingLoad} burst={burst} />}
      {/* The ducts lie in the attic air until the system pushes warm or cold air through them. */}
      {type === 'central' && (
        <group userData={thermalTag(side ?? 'attic')}>
          <AtticDucts lowSlope={lowSlope} heatLoad={heatLoad} />
        </group>
      )}
      {type === 'wall-mounted' && <WallUnit load={load} heatLoad={heatLoad} burst={burst} />}
      {type === 'portable' && <WindowUnit load={load} heatLoad={heatLoad} burst={burst} />}
      <group userData={thermalTag(METER_ZONE)}>
        <ElectricMeter speed={meterSpeed} burst={burst} />
      </group>
      <group userData={thermalTag('interior')}>
        <Thermostat setpoint={setpoint} running={running} burst={burst} />
      </group>
    </group>
  )
}
