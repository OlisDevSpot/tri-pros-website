'use client'

import type { ReactNode } from 'react'
import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

interface SceneStageProps {
  children: ReactNode
}

// Holds the zoom as a data attribute so the panel and the scene beside it widen and narrow together in CSS.
export function SceneStage({ children }: SceneStageProps) {
  const zoomed = useSceneInputs((state: TradeSceneInputs) => state.zoom !== null)
  return (
    // data-stage draws the scene edge to edge in the dashboard; scoped dark so every control resolves its dark tokens on the presentation ground in either scheme.
    <div data-stage data-zoomed={zoomed || undefined} className="group/stage dark @container/trade-scene relative h-full overflow-hidden bg-(--presentation-ground) text-foreground">
      {children}
    </div>
  )
}
