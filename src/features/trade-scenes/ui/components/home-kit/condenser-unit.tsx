'use client'

import type { BoxSpec } from '@/features/trade-scenes/types'
import type { SceneBurst } from '@/shared/components/scene/types'

import { CONDENSER_PLACEMENT } from '@/features/trade-scenes/constants/home-furnishings'
import { EQUIPMENT, HOUSE } from '@/features/trade-scenes/constants/home-geometry'
import { CONDENSER_SHIMMER_POSITION } from '@/features/trade-scenes/constants/home-life'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { OWN_PAINT } from '@/features/trade-scenes/constants/home-thermal-zones'
import { useStrainShake } from '@/features/trade-scenes/hooks/use-strain-shake'
import { thermalTag } from '@/features/trade-scenes/lib/thermal-tag'
import { CondenserFan } from '@/features/trade-scenes/ui/components/home-kit/condenser-fan'
import { FurniturePiece } from '@/features/trade-scenes/ui/components/home-kit/furniture-piece'
import { HeatShimmer } from '@/features/trade-scenes/ui/components/home-kit/heat-shimmer'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'

interface CondenserUnitProps {
  /** 0 when it is not cooling: a winter night's furnace leaves it idle. */
  load: number
  burst: SceneBurst
}

const [x, , z] = EQUIPMENT.condenser.position
const [padWidth, padHeight, padDepth] = EQUIPMENT.condenser.pad
const PAD: BoxSpec[] = [{ size: [padWidth, padHeight, padDepth], position: [x, padHeight / 2, z] }]

// The insulated line set runs from the unit into the wall at knee height.
const LINE_Y = 0.42
const LINE_FROM = x + padWidth / 2 - 0.15
const LINE_SET: BoxSpec[] = [
  { size: [-HOUSE.halfLength - LINE_FROM, 0.05, 0.05], position: [(LINE_FROM - HOUSE.halfLength) / 2, LINE_Y, z + 0.32] },
  { size: [0.05, LINE_Y - padHeight, 0.05], position: [LINE_FROM, (LINE_Y + padHeight) / 2, z + 0.32] },
]

const { position: [px, py, pz], rotationY } = CONDENSER_PLACEMENT

export function CondenserUnit({ load, burst }: CondenserUnitProps) {
  const shake = useStrainShake(load, burst)
  return (
    <group>
      <group userData={thermalTag('exterior')}>
        <MergedBoxes boxes={PAD} color={HOME_PALETTE.concrete} radius={0.02} receiveShadow />
        <MergedBoxes boxes={LINE_SET} color={HOME_PALETTE.felt} radius={0.02} />
      </group>
      {/* Idle on a winter night or in the rain, it sits at the air around it; only cooling heats it. */}
      <group ref={shake} userData={thermalTag(load > 0 ? 'equipment' : 'exterior')}>
        <FurniturePiece placement={CONDENSER_PLACEMENT} />
        <group position={[px, py, pz]} rotation={[0, rotationY, 0]}>
          <CondenserFan load={load} burst={burst} />
        </group>
      </group>
      {/* Additive haze dimmed by its own colour: painted solid it would hang over the unit as a hot square. */}
      <group userData={thermalTag(OWN_PAINT)}>
        <HeatShimmer position={CONDENSER_SHIMMER_POSITION} load={load} burst={burst} />
      </group>
    </group>
  )
}
