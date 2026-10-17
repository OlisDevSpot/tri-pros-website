'use client'

import type { HomeAnchorId } from '@/features/trade-scenes/constants/home-anchors'
import type { HomeKitInputs, TradeSceneInputs } from '@/features/trade-scenes/types'

import { useShallow } from 'zustand/react/shallow'

import { ASSEMBLY_KITS } from '@/features/trade-scenes/constants/assembly-kits'
import { HOME_ANCHORS } from '@/features/trade-scenes/constants/home-anchors'
import { HOME_FRAMING, HOME_ORBIT } from '@/features/trade-scenes/constants/home-geometry'
import { ANCHOR_PIN_LABELS, SCENE_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { useSceneTargets } from '@/features/trade-scenes/hooks/use-scene-targets'
import { anchorFromPinId } from '@/features/trade-scenes/lib/anchor-pin-id'
import { assemblyAtAnchor } from '@/features/trade-scenes/lib/assembly-at-anchor'
import { AnchorPin } from '@/features/trade-scenes/ui/components/anchor-pin'
import { BackToHomeButton } from '@/features/trade-scenes/ui/components/back-to-home-button'
import { HomeKit } from '@/features/trade-scenes/ui/components/home-kit/home-kit'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { ScenePinsContext } from '@/shared/components/scene/contexts/scene-pins-context'
import { useScenePinRegistry } from '@/shared/components/scene/hooks/use-scene-pin-registry'
import { CameraRig } from '@/shared/components/scene/ui/camera-rig'
import { ScenePins } from '@/shared/components/scene/ui/scene-pins'
import { ScenePinsProjector } from '@/shared/components/scene/ui/scene-pins-projector'
import { SceneShell } from '@/shared/components/scene/ui/scene-shell'

// Only what the house draws from; a peel drag or a thermal toggle must not redraw it.
function selectHomeKitInputs(state: TradeSceneInputs): HomeKitInputs {
  return { property: state.property, weather: state.weather }
}

export function HomeSceneCanvas() {
  const registry = useScenePinRegistry()
  const targets = useSceneTargets()
  const inputs = useSceneInputs(useShallow(selectHomeKitInputs))
  const zoom = useSceneInputs((state: TradeSceneInputs) => state.zoom)
  const store = useSceneInputsApi<TradeSceneInputs>()

  const kit = zoom !== null ? ASSEMBLY_KITS[zoom] : undefined
  const framing = kit ? HOME_ANCHORS[kit.anchor].framing : HOME_FRAMING

  const zoomInto = (anchor: HomeAnchorId) => {
    const assembly = assemblyAtAnchor(anchor)
    if (assembly !== null) {
      store.setState({ zoom: assembly })
    }
  }

  return (
    <ScenePinsContext value={registry}>
      <SceneShell
        label={SCENE_COPY.label}
        fallback={<p className="grid h-full place-items-center p-6 text-center text-sm text-muted-foreground">{SCENE_COPY.fallback}</p>}
        lights={null}
        shadows
      >
        <CameraRig framing={framing} orbit={HOME_ORBIT} />
        <HomeKit targets={targets} inputs={inputs} ghosted={zoom !== null} onAnchorTap={zoomInto} />
        <ScenePinsProjector />
      </SceneShell>

      <ScenePins
        visible={id => zoom === null && anchorFromPinId(id) !== null}
        render={(id) => {
          const anchor = anchorFromPinId(id)
          const label = anchor && ANCHOR_PIN_LABELS[anchor]
          return anchor && label ? <AnchorPin label={label} onSelect={() => zoomInto(anchor)} /> : null
        }}
      />

      {zoom !== null && (
        <div className="absolute top-4 left-4">
          <BackToHomeButton onBack={() => store.setState({ zoom: null })} />
        </div>
      )}
    </ScenePinsContext>
  )
}
