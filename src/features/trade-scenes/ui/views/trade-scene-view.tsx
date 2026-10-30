'use client'

import dynamic from 'next/dynamic'
import { useState } from 'react'

import { SCENE_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { HOME_SCENE_DEFAULTS } from '@/features/trade-scenes/constants/home-scene-defaults'
import { SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'
import { PanelTabsProvider } from '@/features/trade-scenes/contexts/panel-tabs-context'
import { SceneTargetsProvider } from '@/features/trade-scenes/contexts/scene-targets-context'
import { buildSwitchCompact } from '@/features/trade-scenes/lib/build-switch-compact'
import { dockRegionBottom } from '@/features/trade-scenes/lib/dock-layout-for'
import { BuildSwitch } from '@/features/trade-scenes/ui/components/build-switch/build-switch'
import { SceneDock } from '@/features/trade-scenes/ui/components/dock/scene-dock'
import { PanelKnob } from '@/features/trade-scenes/ui/components/panel/panel-knob'
import { SceneCard } from '@/features/trade-scenes/ui/components/panel/scene-card'
import { RecenterChip } from '@/features/trade-scenes/ui/components/recenter-chip'
import { SceneKeysButton } from '@/features/trade-scenes/ui/components/scene-keys-button'
import { SceneStage } from '@/features/trade-scenes/ui/components/scene-stage'
import { SceneCameraProvider } from '@/shared/components/scene/contexts/scene-camera-context'
import { SceneInputsProvider } from '@/shared/components/scene/contexts/scene-inputs-context'
import { createSceneCamera } from '@/shared/components/scene/lib/create-scene-camera'
import { createSceneInputs } from '@/shared/components/scene/lib/create-scene-inputs'

// three.js loads only when this page is open.
const HomeSceneCanvas = dynamic(() => import('@/features/trade-scenes/ui/components/home-scene-canvas').then(m => m.HomeSceneCanvas), {
  ssr: false,
  loading: () => <p className="grid h-full place-items-center text-sm text-muted-foreground">{SCENE_COPY.loading}</p>,
})

const { buildSwitch } = SCENE_LAYOUT

export function TradeSceneView() {
  // One store per open scene: seeded once, discarded when the page closes.
  const [store] = useState(() => createSceneInputs(HOME_SCENE_DEFAULTS))
  // Apart from the inputs, so a camera move never touches what the scene draws from; outside the stage, so its shortcuts reach it.
  const [camera] = useState(() => createSceneCamera())

  return (
    <SceneInputsProvider store={store}>
      <SceneTargetsProvider>
        <PanelTabsProvider>
          <SceneCameraProvider store={camera}>
            <SceneStage>
              {({ shape, stage, canvasOverhang }) => (
                <>
                  {/* Full size whatever the card does, and reaching under the dashboard sidebar to the window's left edge,
                      so neither a fold nor the sidebar's slide resizes it: a resized canvas redraws stretched and then
                      reframes. The stage clips the strip under the sidebar. Its own stacking context keeps the pins under
                      the card. */}
                  <div
                    className={stage.width > 0 ? 'absolute inset-y-0 right-0 isolate' : 'absolute inset-0 isolate'}
                    style={stage.width > 0 ? { width: stage.width + canvasOverhang } : undefined}
                  >
                    <HomeSceneCanvas />
                  </div>

                  {/* Placed by the measured shape, which the server cannot know, so nothing is laid out until the stage
                      has its size. */}
                  {stage.width > 0 && (
                    <>
                      {/* Beside the scene the dock is centred on the stage's right edge; over a bottom card it is centred
                          between the build switch and the keys button on the open card, so a fold never moves it. The
                          region passes taps through to the canvas everywhere but on the dock. */}
                      <div
                        data-dock-region
                        className="pointer-events-none absolute top-0 right-0 z-10 w-24 *:pointer-events-auto"
                        style={shape === 'portrait'
                          ? { top: buildSwitch.top + buildSwitch.height + buildSwitch.clearance, bottom: dockRegionBottom(shape, stage) }
                          : { bottom: 0 }}
                      >
                        <SceneDock />
                      </div>
                      <SceneCard />
                      <PanelKnob />
                      <SceneKeysButton />
                      <RecenterChip />
                      <BuildSwitch compact={buildSwitchCompact(shape, stage.width)} />
                    </>
                  )}
                </>
              )}
            </SceneStage>
          </SceneCameraProvider>
        </PanelTabsProvider>
      </SceneTargetsProvider>
    </SceneInputsProvider>
  )
}
