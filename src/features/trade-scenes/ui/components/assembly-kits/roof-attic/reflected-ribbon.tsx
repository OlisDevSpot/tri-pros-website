'use client'

import type { RefObject } from 'react'
import type { RibbonPath } from '@/features/trade-scenes/lib/ribbon-paths'
import type { RibbonStyle } from '@/shared/components/scene/constants/ribbon-styles'

import { KIT_FLOW } from '@/features/trade-scenes/constants/roof-attic-flows'
import { ribbonWidths } from '@/features/trade-scenes/lib/ribbon-paths'
import { RIBBON_SEGMENTS } from '@/shared/components/scene/lib/build-unit-tube'
import { FlowRibbon } from '@/shared/components/scene/ui/flow-ribbon'

interface ReflectedRibbonProps {
  path: RibbonPath
  color: string
  style: RibbonStyle
  running: boolean
  fade: RefObject<number>
}

// A branch of the heat turned back by a part: the summer sun the covering sends to the sky, or the winter warmth the radiant
// barrier turns back down to the rooms. Dimmer than the main flow, so the flow through the roof still leads.
export function ReflectedRibbon({ path, color, style, running, fade }: ReflectedRibbonProps) {
  return (
    <FlowRibbon
      points={path.points}
      widths={ribbonWidths(path, RIBBON_SEGMENTS + 1)}
      color={color}
      intensity={KIT_FLOW.intensity.reflected}
      style={style}
      speed={KIT_FLOW.speed}
      running={running}
      fade={fade}
    />
  )
}
