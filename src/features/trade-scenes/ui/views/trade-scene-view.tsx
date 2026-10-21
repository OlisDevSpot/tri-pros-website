'use client'

import dynamic from 'next/dynamic'
import { useState } from 'react'

import { SCENE_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { HOME_SCENE_DEFAULTS } from '@/features/trade-scenes/constants/home-scene-defaults'
import { SceneTargetsProvider } from '@/features/trade-scenes/contexts/scene-targets-context'
import { SceneDock } from '@/features/trade-scenes/ui/components/dock/scene-dock'
import { HomeProfilePopover } from '@/features/trade-scenes/ui/components/panel/home-profile-popover'
import { StoryPanel } from '@/features/trade-scenes/ui/components/panel/story-panel'
import { ViewToggle } from '@/features/trade-scenes/ui/components/panel/view-toggle'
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
        {/* data-stage draws the scene edge to edge in the dashboard; scoped dark so every control resolves its dark tokens on the presentation ground in either scheme. */}
        <div data-stage className="dark @container/trade-scene relative h-full overflow-hidden bg-(--presentation-ground) text-foreground">
          <div className="absolute inset-x-0 top-0 h-[54%] @[60rem]/trade-scene:inset-y-0 @[60rem]/trade-scene:right-0 @[60rem]/trade-scene:left-[min(30rem,38%)] @[60rem]/trade-scene:h-auto">
            <HomeSceneCanvas />
            <div className="absolute top-4 left-1/2 -translate-x-1/2">
              <ViewToggle />
            </div>
            <div className="absolute top-4 right-4">
              <HomeProfilePopover />
            </div>
            <SceneDock />
          </div>

          <aside className="absolute inset-x-0 bottom-0 h-[46%] overflow-y-auto border-t px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] @[60rem]/trade-scene:inset-y-0 @[60rem]/trade-scene:left-0 @[60rem]/trade-scene:h-auto @[60rem]/trade-scene:w-[min(30rem,38%)] @[60rem]/trade-scene:border-t-0 @[60rem]/trade-scene:border-r @[60rem]/trade-scene:px-8 @[60rem]/trade-scene:py-10">
            <StoryPanel />
          </aside>
        </div>
      </SceneTargetsProvider>
    </SceneInputsProvider>
  )
}
