'use client'

import type { ThreeEvent } from '@react-three/fiber'
import type { Ref } from 'react'
import type { Group } from 'three'
import type { PaintLook } from '@/features/trade-scenes/types'
import type { SceneBurst } from '@/shared/components/scene/types'
import type { OwensCorningColorId } from '@/shared/modules/construction/core/constants/owens-corning-shingles'
import type { ResolvedPart } from '@/shared/modules/construction/core/types'

import { ATTIC_FAN_SPOT } from '@/features/trade-scenes/constants/home-geometry'
import { installedShingleTone } from '@/features/trade-scenes/lib/installed-shingle-tone'
import { partState } from '@/features/trade-scenes/lib/part-state'
import { thermalTag } from '@/features/trade-scenes/lib/thermal-tag'
import { AtticFan } from '@/features/trade-scenes/ui/components/home-kit/attic-fan'
import { AtticFloor } from '@/features/trade-scenes/ui/components/home-kit/attic-floor'
import { GableRoof } from '@/features/trade-scenes/ui/components/home-kit/gable-roof'
import { LowSlopeRoof } from '@/features/trade-scenes/ui/components/home-kit/low-slope-roof'
import { SCENE_MOTION } from '@/shared/components/scene/constants/scene-motion'

interface HouseRoofProps {
  form: string | null
  parts: readonly ResolvedPart[]
  // Off while zoomed: the ghosted roof surrounds the assembly kit and must let its taps through.
  tappable: boolean
  onTap: () => void
  // Holds the attic floor, which the home hides whenever nothing can see into the attic.
  attic: Ref<Group>
  shingleColor: OwensCorningColorId | null
  paint: PaintLook
  atticFanRunning: boolean
  burst: SceneBurst
}

// The form and every part come from the resolved roof, never the profile: metal arrives here already drawn as its nearest covering.
export function HouseRoof({ form, parts, tappable, onTap, attic, shingleColor, paint, atticFanRunning, burst }: HouseRoofProps) {
  const lowSlope = form === 'low-slope'
  const covering = partState(parts, 'covering')
  const deck = partState(parts, 'deck')
  const gutter = partState(parts, 'gutter')
  const fanned = !lowSlope && partState(parts, 'attic-fan').material !== null

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (!tappable || event.delta > SCENE_MOTION.tapSlopPx) {
      return
    }
    event.stopPropagation()
    onTap()
  }

  return (
    <group onClick={handleClick} userData={thermalTag('roof')}>
      <group ref={attic}>
        <AtticFloor lowSlope={lowSlope} insulation={partState(parts, 'attic-insulation')} />
        {/* Its own tag: the roof's would paint it roof-hot. */}
        {fanned && (
          <group position={[...ATTIC_FAN_SPOT.position]} rotation={[0, ATTIC_FAN_SPOT.rotationY, 0]} userData={thermalTag('attic', 'attic-fan')}>
            <AtticFan running={atticFanRunning} burst={burst} />
          </group>
        )}
      </group>
      {lowSlope
        ? <LowSlopeRoof covering={covering} deck={deck} gutter={gutter} paint={paint} />
        : (
            <GableRoof
              covering={covering}
              deck={deck}
              underlayment={partState(parts, 'underlayment')}
              radiantBarrier={partState(parts, 'radiant-barrier')}
              ridgeVent={partState(parts, 'ridge-vent')}
              gutter={gutter}
              shingleTone={installedShingleTone(parts, shingleColor)}
              paint={paint}
            />
          )}
    </group>
  )
}
