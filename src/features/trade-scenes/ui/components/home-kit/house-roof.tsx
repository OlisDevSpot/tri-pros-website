'use client'

import type { ThreeEvent } from '@react-three/fiber'
import type { ResolvedPart } from '@/shared/modules/construction/core/types'

import { partState } from '@/features/trade-scenes/lib/part-state'
import { thermalTag } from '@/features/trade-scenes/lib/thermal-tag'
import { AtticFloor } from '@/features/trade-scenes/ui/components/home-kit/attic-floor'
import { GableRoof } from '@/features/trade-scenes/ui/components/home-kit/gable-roof'
import { LowSlopeRoof } from '@/features/trade-scenes/ui/components/home-kit/low-slope-roof'

interface HouseRoofProps {
  form: string | null
  parts: readonly ResolvedPart[]
  // Off while zoomed: the ghosted roof surrounds the assembly kit and must let its taps through.
  tappable: boolean
  onTap: () => void
}

// A drag that orbits the camera ends in a click too; only a tap that barely moved zooms.
const TAP_SLOP_PX = 6

// The form and every part come from the resolved roof, never the profile: metal arrives here already drawn as its nearest covering.
export function HouseRoof({ form, parts, tappable, onTap }: HouseRoofProps) {
  const lowSlope = form === 'low-slope'
  const covering = partState(parts, 'covering')
  const deck = partState(parts, 'deck')
  const gutter = partState(parts, 'gutter')

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (!tappable || event.delta > TAP_SLOP_PX) {
      return
    }
    event.stopPropagation()
    onTap()
  }

  return (
    <group onClick={handleClick} userData={thermalTag('roof')}>
      <AtticFloor lowSlope={lowSlope} insulation={partState(parts, 'attic-insulation')} />
      {lowSlope
        ? <LowSlopeRoof covering={covering} deck={deck} gutter={gutter} />
        : (
            <GableRoof
              covering={covering}
              deck={deck}
              underlayment={partState(parts, 'underlayment')}
              radiantBarrier={partState(parts, 'radiant-barrier')}
              ridgeVent={partState(parts, 'ridge-vent')}
              gutter={gutter}
            />
          )}
    </group>
  )
}
