'use client'

import type { ReactNode } from 'react'
import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { usePanelCollapsed } from '@/features/trade-scenes/hooks/use-panel-collapsed'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

interface SceneStageProps {
  children: ReactNode
}

// Holds the zoom and the panel's fold as data attributes so the panel and the scene beside it resize together in CSS.
export function SceneStage({ children }: SceneStageProps) {
  const zoomed = useSceneInputs((state: TradeSceneInputs) => state.zoom !== null)
  const [collapsed] = usePanelCollapsed()
  return (
    // data-stage draws the scene edge to edge in the dashboard; scoped dark so every control resolves its dark tokens on the presentation ground in either scheme.
    <div data-stage data-zoomed={zoomed || undefined} data-collapsed={collapsed || undefined} className="group/stage dark @container/trade-scene relative h-full overflow-hidden bg-(--presentation-ground) text-foreground">
      {children}
    </div>
  )
}
