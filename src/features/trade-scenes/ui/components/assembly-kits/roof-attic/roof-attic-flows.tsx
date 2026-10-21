'use client'

import type { HomeRoofForm } from '@/features/trade-scenes/constants/home-anchors'
import type { AssemblyTargets } from '@/features/trade-scenes/types'
import type { RibbonStyle } from '@/shared/components/scene/constants/ribbon-styles'
import type { SceneBurst } from '@/shared/components/scene/types'
import type { Weather } from '@/shared/modules/construction/core/types'

import { useState } from 'react'

import { useAssemblyKitFade } from '@/features/trade-scenes/contexts/assembly-kit-fade-context'
import { heatRibbonPaths, rainRibbonPath } from '@/features/trade-scenes/lib/ribbon-paths'
import { HeatRibbons } from '@/features/trade-scenes/ui/components/assembly-kits/roof-attic/heat-ribbons'
import { RainRibbons } from '@/features/trade-scenes/ui/components/assembly-kits/roof-attic/rain-ribbons'
import { useEased } from '@/shared/components/scene/hooks/use-eased'
import { seasonOf } from '@/shared/modules/construction/core/lib/season-of'

interface RoofAtticFlowsProps {
  form: HomeRoofForm
  targets: AssemblyTargets
  weather: Weather
  peel: number
  style: RibbonStyle
  burst: SceneBurst
}

// What moves through the roof in this weather: heat on a mild or summer afternoon or a winter night, water in a storm. A weather the kit
// has no flow for draws none; the panel says so. The lines follow the parts as they peel, eased with them.
export function RoofAtticFlows({ form, targets, weather, peel, style, burst }: RoofAtticFlowsProps) {
  const fade = useAssemblyKitFade()
  const [easedPeel, setEasedPeel] = useState(peel)
  useEased(peel, setEasedPeel)

  if (targets.heat && weather !== 'rain') {
    const paths = heatRibbonPaths(form, targets.parts, targets.heat, seasonOf(weather)!, easedPeel)
    return paths && <HeatRibbons paths={paths} weather={weather} style={style} running={burst.running} fade={fade} />
  }
  if (targets.water && weather === 'rain') {
    const rain = rainRibbonPath(form, targets.parts, targets.water, easedPeel)
    return rain && <RainRibbons rain={rain} style={style} burst={burst} fade={fade} />
  }
  return null
}
