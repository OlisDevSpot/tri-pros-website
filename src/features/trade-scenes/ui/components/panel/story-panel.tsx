'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { PANEL_COPY, WEATHER_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { useSceneTargets } from '@/features/trade-scenes/hooks/use-scene-targets'
import { ScopeChips } from '@/features/trade-scenes/ui/components/panel/scope-chips'
import { ViewToggle } from '@/features/trade-scenes/ui/components/panel/view-toggle'
import { WeatherControls } from '@/features/trade-scenes/ui/components/panel/weather-controls'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

export function StoryPanel() {
  const targets = useSceneTargets()
  const zoom = useSceneInputs((state: TradeSceneInputs) => state.zoom)
  const weather = useSceneInputs((state: TradeSceneInputs) => state.weather)
  const kitWeatherMissing = zoom !== null && targets.assemblies[zoom]?.mode === null

  return (
    // Two columns only while the panel sits under the scene and is wide enough; beside the scene it is one column.
    <div className="grid content-start gap-x-8 gap-y-6 @[40rem]/trade-scene:grid-cols-2 @[60rem]/trade-scene:grid-cols-1">
      <div className="grid content-start gap-5">
        <header className="grid gap-2">
          <p className="text-xs font-bold tracking-[0.2em] text-(--presentation-accent) uppercase">{targets.heading.eyebrow}</p>
          <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance">{targets.heading.title}</h1>
          <p className="text-base text-pretty text-muted-foreground">{targets.heading.lead}</p>
        </header>
        <ViewToggle />
        <WeatherControls />
        {kitWeatherMissing && <p role="status" className="text-sm text-muted-foreground">{PANEL_COPY.kitWeatherMissing(WEATHER_LABELS[weather])}</p>}
      </div>

      <ScopeChips />
    </div>
  )
}
