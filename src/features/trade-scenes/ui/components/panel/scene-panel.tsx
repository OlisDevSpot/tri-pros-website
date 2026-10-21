'use client'

import type { PanelTab, TradeSceneInputs } from '@/features/trade-scenes/types'

import { useState } from 'react'

import { AssemblyScreen } from '@/features/trade-scenes/ui/components/panel/assembly-screen'
import { PanelCollapseButton } from '@/features/trade-scenes/ui/components/panel/panel-collapse-button'
import { PanelHeader } from '@/features/trade-scenes/ui/components/panel/panel-header'
import { PanelRail } from '@/features/trade-scenes/ui/components/panel/panel-rail'
import { PanelTabs } from '@/features/trade-scenes/ui/components/panel/panel-tabs'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

export function ScenePanel() {
  const zoom = useSceneInputs((state: TradeSceneInputs) => state.zoom)
  // Held here, not in the tabs, because the tabs unmount while zoomed and the rep comes back to the tab they left.
  const [tab, setTab] = useState<PanelTab>('home')
  const collapse = <PanelCollapseButton direction="collapse" />
  return (
    <>
      {/* Beside the scene the aside is a fixed-height column: the header stays put, and what runs long scrolls on its own.
          Stacked under the scene the aside scrolls as a whole, so nothing here is held to a height.
          Collapsed, the rail stands in and this stays mounted but hidden, so the open tab survives an expand. */}
      <div className="flex min-h-0 flex-1 flex-col gap-6 @[47rem]/trade-scene:group-data-collapsed/stage:hidden">
        {zoom !== null
          ? <AssemblyScreen zoom={zoom} headerAction={collapse} />
          : (
              <>
                <PanelHeader action={collapse} />
                <PanelTabs tab={tab} onTabChange={setTab} />
              </>
            )}
      </div>
      <PanelRail />
    </>
  )
}
