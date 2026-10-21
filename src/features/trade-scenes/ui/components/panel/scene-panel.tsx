'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { PanelHeader } from '@/features/trade-scenes/ui/components/panel/panel-header'
import { PanelTabs } from '@/features/trade-scenes/ui/components/panel/panel-tabs'
import { ZoomedParts } from '@/features/trade-scenes/ui/components/panel/zoomed-parts'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

export function ScenePanel() {
  const zoom = useSceneInputs((state: TradeSceneInputs) => state.zoom)
  return (
    // Beside the scene the aside is a fixed-height column: the header stays put, and what runs long scrolls on its own.
    // Stacked under the scene the aside scrolls as a whole, so nothing here is held to a height.
    <div className="flex min-h-0 flex-1 flex-col gap-5">
      <PanelHeader />
      {zoom !== null && (
        <div className="-mx-5 min-h-0 shrink overflow-y-auto px-5">
          <ZoomedParts zoom={zoom} />
        </div>
      )}
      <PanelTabs />
    </div>
  )
}
