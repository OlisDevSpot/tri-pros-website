'use client'

import dynamic from 'next/dynamic'
import { useState } from 'react'

import { SCENE_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { HOME_SCENE_DEFAULTS } from '@/features/trade-scenes/constants/home-scene-defaults'
import { SceneTargetsProvider } from '@/features/trade-scenes/contexts/scene-targets-context'
import { SceneDock } from '@/features/trade-scenes/ui/components/dock/scene-dock'
import { ScenePanel } from '@/features/trade-scenes/ui/components/panel/scene-panel'
import { ViewToggle } from '@/features/trade-scenes/ui/components/panel/view-toggle'
import { SceneStage } from '@/features/trade-scenes/ui/components/scene-stage'
import { SceneInputsProvider } from '@/shared/components/scene/contexts/scene-inputs-context'
import { createSceneInputs } from '@/shared/components/scene/lib/create-scene-inputs'

// three.js loads only when this page is open.
const HomeSceneCanvas = dynamic(() => import('@/features/trade-scenes/ui/components/home-scene-canvas').then(m => m.HomeSceneCanvas), {
  ssr: false,
  loading: () => <p className="grid h-full place-items-center text-sm text-muted-foreground">{SCENE_COPY.loading}</p>,
})

export function TradeSceneView() {
  // One store per open scene: seeded once, discarded when the page closes.
  const [store] = useState(() => createSceneInputs(HOME_SCENE_DEFAULTS))

  return (
    <SceneInputsProvider store={store}>
      <SceneTargetsProvider>
        <SceneStage>
          {/* Side by side from 47rem: an iPad in landscape with the app's nav open leaves the stage 48rem wide. Up close the
              panel widens only from a 64rem stage; narrower, the scene beside it has no room to give. The fold has no
              transition: the canvas would redraw at every width on the way, and the framing flips as it crosses square. */}
          <div className="@container/scene-canvas absolute inset-x-0 top-0 h-[54%] @[47rem]/trade-scene:inset-y-0 @[47rem]/trade-scene:right-0 @[47rem]/trade-scene:left-[22rem] @[64rem]/trade-scene:group-data-zoomed/stage:group-not-data-collapsed/stage:left-[26rem] @[47rem]/trade-scene:group-data-collapsed/stage:left-18 @[47rem]/trade-scene:h-auto">
            <HomeSceneCanvas />
            <div className="absolute top-4 left-1/2 -translate-x-1/2">
              <ViewToggle />
            </div>
            <SceneDock />
          </div>

          <aside className="absolute inset-x-0 bottom-0 h-[46%] overflow-y-auto border-t px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] @[47rem]/trade-scene:inset-y-0 @[47rem]/trade-scene:left-0 @[47rem]/trade-scene:flex @[47rem]/trade-scene:h-auto @[47rem]/trade-scene:w-[22rem] @[64rem]/trade-scene:group-data-zoomed/stage:group-not-data-collapsed/stage:w-[26rem] @[47rem]/trade-scene:group-data-collapsed/stage:w-18 @[47rem]/trade-scene:group-data-collapsed/stage:px-2 @[47rem]/trade-scene:flex-col @[47rem]/trade-scene:overflow-hidden @[47rem]/trade-scene:border-t-0 @[47rem]/trade-scene:border-r @[47rem]/trade-scene:pt-6">
            <ScenePanel />
          </aside>
        </SceneStage>
      </SceneTargetsProvider>
    </SceneInputsProvider>
  )
}
