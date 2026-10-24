'use client'

import type { CSSProperties, ReactNode } from 'react'
import type { SceneVisibleAreaValue } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { useMemo, useRef } from 'react'

import { SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'
import { SceneVisibleAreaProvider } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import { usePanelCollapsed } from '@/features/trade-scenes/hooks/use-panel-collapsed'
import { useStageSize } from '@/features/trade-scenes/hooks/use-stage-size'
import { sceneVisibleAreaFor } from '@/features/trade-scenes/lib/scene-visible-area-for'
import { stageShapeOf } from '@/features/trade-scenes/lib/stage-shape-of'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

interface SceneStageProps {
  // Handed the measure as well as given it through context: the stage's own children place themselves by it.
  children: (layout: SceneVisibleAreaValue) => ReactNode
}

// Measures itself rather than asking CSS, so the shape the card is laid out for and the area the camera frames come
// from the same numbers.
export function SceneStage({ children }: SceneStageProps) {
  const ref = useRef<HTMLDivElement>(null)
  const stage = useStageSize(ref)
  const zoomed = useSceneInputs((state: TradeSceneInputs) => state.zoom !== null)
  const [collapsed] = usePanelCollapsed()
  const shape = stageShapeOf(stage.width, stage.height)

  const layout = useMemo<SceneVisibleAreaValue>(
    () => ({ area: sceneVisibleAreaFor({ shape, collapsed, ...stage }), shape, stage }),
    [shape, collapsed, stage],
  )
  const { area } = layout
  const visibleNarrow = stage.width - area.left - area.right < SCENE_LAYOUT.calloutNarrowBelow
  const vars = {
    '--scene-visible-left': `${area.left}px`,
    '--scene-visible-right': `${area.right}px`,
    '--scene-visible-bottom': `${area.bottom}px`,
  } as CSSProperties

  return (
    // data-stage draws the scene edge to edge in the dashboard; scoped dark so every control resolves its dark tokens on the presentation ground in either scheme.
    <div
      ref={ref}
      data-stage
      data-shape={stage.width > 0 ? shape : undefined}
      data-visible-narrow={visibleNarrow || undefined}
      data-zoomed={zoomed || undefined}
      data-collapsed={collapsed || undefined}
      style={vars}
      className="group/stage dark relative h-full overflow-hidden bg-(--presentation-ground) text-foreground"
    >
      <SceneVisibleAreaProvider value={layout}>{children(layout)}</SceneVisibleAreaProvider>
    </div>
  )
}
