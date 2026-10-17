'use client'

import type { BoxSpec } from '@/features/trade-scenes/types'
import type { SceneBurst } from '@/shared/components/scene/types'

import { EQUIPMENT } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'
import { MeterDial } from '@/features/trade-scenes/ui/components/home-kit/meter-dial'

interface ElectricMeterProps {
  /** 0..1, as fast as the cost the savings panel shows. */
  speed: number
  burst: SceneBurst
}

const [wallX, y, z] = EQUIPMENT.meter.position
const BASE_DEPTH = 0.1
const BASE: BoxSpec[] = [
  { size: [BASE_DEPTH, 0.46, 0.32], position: [wallX - BASE_DEPTH / 2, y, z] },
  // The conduit down to the service below grade.
  { size: [0.04, y - 0.23, 0.04], position: [wallX - 0.03, (y - 0.23) / 2, z] },
]
const DOME_RADIUS = 0.1
const DOME_DEPTH = 0.09
const DOME_X = wallX - BASE_DEPTH - DOME_DEPTH / 2

// The meter on the side wall facing the street; its dial is the one thing that spins with the bill.
export function ElectricMeter({ speed, burst }: ElectricMeterProps) {
  return (
    <group>
      <MergedBoxes boxes={BASE} color={HOME_PALETTE.meterBase} radius={0.02} roughness={0.55} metalness={0.3} />
      <MeterDial position={[DOME_X, y + 0.04, z]} speed={speed} burst={burst} />
      <mesh position={[DOME_X, y + 0.04, z]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[DOME_RADIUS, DOME_RADIUS, DOME_DEPTH, 24]} />
        <meshStandardMaterial color={HOME_PALETTE.meterGlass} roughness={0.15} transparent opacity={0.45} depthWrite={false} />
      </mesh>
    </group>
  )
}
