'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { AssemblyScreen } from '@/features/trade-scenes/ui/components/panel/assembly-screen'
import { PanelHeader } from '@/features/trade-scenes/ui/components/panel/panel-header'
import { PanelTabs } from '@/features/trade-scenes/ui/components/panel/panel-tabs'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

export function ScenePanel() {
  const zoom = useSceneInputs((state: TradeSceneInputs) => state.zoom)
  if (zoom !== null) {
    return <AssemblyScreen zoom={zoom} />
  }
  return (
    // Beside the scene the aside is a fixed-height column: the header stays put, and what runs long scrolls on its own.
    // Stacked under the scene the aside scrolls as a whole, so nothing here is held to a height.
    <div className="flex min-h-0 flex-1 flex-col gap-5">
      <PanelHeader />
      <PanelTabs />
    </div>
  )
}
