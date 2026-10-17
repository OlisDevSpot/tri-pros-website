'use client'

import type { BoxSpec } from '@/features/trade-scenes/types'
import type { SceneBurst } from '@/shared/components/scene/types'

import { EQUIPMENT } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'
import { ThermostatDisplay } from '@/features/trade-scenes/ui/components/home-kit/thermostat-display'

interface ThermostatProps {
  setpoint: number
  running: 'summer' | 'winter' | null
  burst: SceneBurst
}

const [x, y, wallFace] = EQUIPMENT.thermostat.position
const BODY: BoxSpec[] = [{ size: [0.13, 0.13, 0.03], position: [x, y, wallFace + 0.015] }]
const FACE: BoxSpec[] = [{ size: [0.08, 0.05, 0.004], position: [x, y + 0.015, wallFace + 0.032] }]

// On the hall side of the living room's back wall, where the household reads it.
export function Thermostat({ setpoint, running, burst }: ThermostatProps) {
  return (
    <group>
      <MergedBoxes boxes={BODY} color={HOME_PALETTE.thermostat} radius={0.012} roughness={0.5} />
      <MergedBoxes boxes={FACE} color={HOME_PALETTE.thermostatFace} roughness={0.3} />
      <ThermostatDisplay position={[x, y + 0.015, wallFace + 0.0345]} setpoint={setpoint} running={running} burst={burst} />
    </group>
  )
}
