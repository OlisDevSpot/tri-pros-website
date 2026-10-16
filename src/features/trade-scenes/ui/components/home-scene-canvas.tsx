'use client'

import { SCENE_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { SceneShell } from '@/shared/components/scene/ui/scene-shell'

export function HomeSceneCanvas() {
  return (
    <SceneShell
      label={SCENE_COPY.label}
      fallback={<p className="grid h-full place-items-center p-6 text-center text-sm text-muted-foreground">{SCENE_COPY.fallback}</p>}
    >
      {null}
    </SceneShell>
  )
}
