'use client'

import type { PartState } from '@/features/trade-scenes/lib/part-state'
import type { PaintLook, SystemLit, SystemPartId, TradeSceneInputs } from '@/features/trade-scenes/types'

import { useMemo } from 'react'

import { HOUSE, ROOF_HALF_LENGTH } from '@/features/trade-scenes/constants/home-geometry'
import { stepStarts } from '@/features/trade-scenes/lib/step-cut-back'
import { DripEdge } from '@/features/trade-scenes/ui/components/home-kit/drip-edge'
import { EaveMembrane } from '@/features/trade-scenes/ui/components/home-kit/eave-membrane'
import { RoofSlope } from '@/features/trade-scenes/ui/components/home-kit/roof-slope'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

interface RoofStepsProps {
  covering: PartState
  deck: PartState
  underlayment: PartState
  radiantBarrier: PartState
  dripEdge: PartState
  iceAndWater: PartState
  shingleTone: string | null
  layout: readonly [number, number]
  paint: PaintLook
  thermal: boolean
  // The system up close; the roof steps its layers open here, the attic its radiant barrier.
  lit: SystemLit | null
}

const KEPT_ENDS = ['to'] as const
const NO_STEPS: ReadonlyMap<SystemPartId, number> = new Map()

// The near slope's run every home view keeps, from the cut to its end. Up close on the roof or the attic it steps open as
// the peel asks: each system part starts a step further from the cut than the one under it. It reads the peel itself, so a
// drag redraws only this run.
export function RoofSteps({ covering, deck, underlayment, radiantBarrier, dripEdge, iceAndWater, shingleTone, layout, paint, thermal, lit }: RoofStepsProps) {
  const peel = useSceneInputs((state: TradeSceneInputs) => lit === null ? 0 : state.peel)
  const steps = useMemo(() => lit === null ? NO_STEPS : stepStarts(lit.system, lit.shown, peel), [lit, peel])
  return (
    <RoofSlope
      face="front"
      zFrom={HOUSE.cutX}
      zTo={ROOF_HALF_LENGTH}
      layout={layout}
      trimmedEnds={KEPT_ENDS}
      covering={covering}
      deck={deck}
      underlayment={underlayment}
      radiantBarrier={radiantBarrier}
      shingleTone={shingleTone}
      paint={paint}
      thermal={thermal}
      steps={steps}
    >
      <EaveMembrane zFrom={steps.get('ice-and-water') ?? HOUSE.cutX} zTo={ROOF_HALF_LENGTH} iceAndWater={iceAndWater} />
      <DripEdge zFrom={HOUSE.cutX} zTo={ROOF_HALF_LENGTH} dripEdge={dripEdge} />
    </RoofSlope>
  )
}
