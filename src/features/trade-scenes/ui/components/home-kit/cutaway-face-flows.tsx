'use client'

import type { RefObject } from 'react'
import type { CutawayFaceSystemId, HomeHeat, SystemLit } from '@/features/trade-scenes/types'
import type { ResolvedPart, Weather } from '@/shared/modules/construction/core/types'

import { useMemo } from 'react'

import { HEAT_ARROW_LOOK } from '@/features/trade-scenes/constants/heat-arrow-look'
import { useStepPeel } from '@/features/trade-scenes/hooks/use-step-peel'
import { cutawayFaceHeatLanes } from '@/features/trade-scenes/lib/cutaway-face-heat-lanes'
import { HeatArrows } from '@/features/trade-scenes/ui/components/heat-arrows'
import { seasonOf } from '@/shared/modules/construction/core/lib/season-of'

interface CutawayFaceFlowsProps {
  system: CutawayFaceSystemId
  // The system's own assembly's parts.
  parts: readonly ResolvedPart[]
  heat: HomeHeat | null
  weather: Weather
  // The system up close, held while it leaves, so the arrows ride the steps shut with it.
  lit: SystemLit
  thermal: boolean
  // 1 while looking inside, easing to 0 as the house comes back.
  fade: RefObject<number>
}

// The home's heat through the window's or the wall's steps up close, Thermal on or off; the readings stay where the whole
// home pins them. It reads the peel itself, so a drag redraws only the arrows.
export function CutawayFaceFlows({ system, parts, heat, weather, lit, thermal, fade }: CutawayFaceFlowsProps) {
  const peel = useStepPeel(lit)
  const season = seasonOf(weather)
  const lanes = useMemo(() => heat !== null && season !== null ? cutawayFaceHeatLanes(system, parts, heat, season, { shown: lit.shown, peel }) : [], [system, parts, heat, season, lit.shown, peel])
  return lanes.length > 0 && <HeatArrows lanes={lanes} size={HEAT_ARROW_LOOK.size.cutaway} fade={fade} daylight={!thermal} />
}
