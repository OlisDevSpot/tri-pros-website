'use client'

import type { HVACComponent, HVACType } from '@/shared/modules/construction/core/constants/enums'

import { AtticDucts } from '@/features/trade-scenes/ui/components/home-kit/attic-ducts'
import { CondenserUnit } from '@/features/trade-scenes/ui/components/home-kit/condenser-unit'
import { ElectricMeter } from '@/features/trade-scenes/ui/components/home-kit/electric-meter'
import { Thermostat } from '@/features/trade-scenes/ui/components/home-kit/thermostat'
import { WallUnit } from '@/features/trade-scenes/ui/components/home-kit/wall-unit'
import { WindowUnit } from '@/features/trade-scenes/ui/components/home-kit/window-unit'

interface HomeEquipmentProps {
  hvacType: HVACType | null
  hvacComponents: HVACComponent | null
  lowSlope: boolean
}

export function HomeEquipment({ hvacType, hvacComponents, lowSlope }: HomeEquipmentProps) {
  // Unknown draws as central, the common SoCal system; a furnace alone has no outdoor unit.
  const type = hvacType ?? 'central'
  const outdoorUnit = type === 'central' && hvacComponents !== 'furnace'

  return (
    <group>
      {outdoorUnit && <CondenserUnit />}
      {type === 'central' && <AtticDucts lowSlope={lowSlope} />}
      {type === 'wall-mounted' && <WallUnit />}
      {type === 'portable' && <WindowUnit />}
      <ElectricMeter />
      <Thermostat />
    </group>
  )
}
