'use client'

import type { RefObject } from 'react'
import type { HeatRibbonPaths } from '@/features/trade-scenes/lib/ribbon-paths'
import type { RibbonStyle } from '@/shared/components/scene/constants/ribbon-styles'
import type { HeatWeather } from '@/shared/modules/construction/core/types'

import { KIT_FLOW, KIT_FLOW_COLORS } from '@/features/trade-scenes/constants/roof-attic-flows'
import { ribbonWidths } from '@/features/trade-scenes/lib/ribbon-paths'
import { ReflectedRibbon } from '@/features/trade-scenes/ui/components/assembly-kits/roof-attic/reflected-ribbon'
import { RIBBON_SEGMENTS } from '@/shared/components/scene/lib/build-unit-tube'
import { FlowRibbon } from '@/shared/components/scene/ui/flow-ribbon'

interface HeatRibbonsProps {
  paths: HeatRibbonPaths
  weather: HeatWeather
  style: RibbonStyle
  running: boolean
  fade: RefObject<number>
}

// The heat through the roof and attic, as wide as the share still moving at each part: summer's and normal's pour down from the sun, winter's
// rises out of the rooms, and the part that turns some back sends a branch of its own.
export function HeatRibbons({ paths, weather, style, running, fade }: HeatRibbonsProps) {
  const color = KIT_FLOW_COLORS[weather]
  return (
    <>
      <FlowRibbon
        points={paths.main.points}
        widths={ribbonWidths(paths.main, RIBBON_SEGMENTS + 1)}
        color={color}
        intensity={KIT_FLOW.intensity.main}
        style={style}
        speed={KIT_FLOW.speed}
        running={running}
        fade={fade}
      />
      {paths.reflected && <ReflectedRibbon path={paths.reflected} color={color} style={style} running={running} fade={fade} />}
    </>
  )
}
