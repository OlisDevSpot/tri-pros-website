'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { ScopeChips } from '@/features/trade-scenes/ui/components/panel/scope-chips'
import { StoryHeading } from '@/features/trade-scenes/ui/components/panel/story-heading'
import { ViewToggle } from '@/features/trade-scenes/ui/components/panel/view-toggle'
import { WeatherControls } from '@/features/trade-scenes/ui/components/panel/weather-controls'
import { ZoomedParts } from '@/features/trade-scenes/ui/components/panel/zoomed-parts'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

export function StoryPanel() {
  const zoom = useSceneInputs((state: TradeSceneInputs) => state.zoom)
  return (
    // Two columns only while the panel sits under the scene and is wide enough; beside the scene it is one column.
    <div className="grid content-start gap-x-8 gap-y-6 @[40rem]/trade-scene:grid-cols-2 @[60rem]/trade-scene:grid-cols-1">
      <div className="grid content-start gap-5">
        <StoryHeading />
        <ViewToggle />
        {zoom !== null && <ZoomedParts zoom={zoom} />}
        <WeatherControls />
      </div>

      <ScopeChips />
    </div>
  )
}
