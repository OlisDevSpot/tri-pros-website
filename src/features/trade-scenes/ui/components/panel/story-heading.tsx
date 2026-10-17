'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { PANEL_COPY, WEATHER_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { useSceneTargets } from '@/features/trade-scenes/hooks/use-scene-targets'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

// Apart from the controls beside it, so a resolve re-renders the heading and the controls re-render on their own inputs alone.
export function StoryHeading() {
  const targets = useSceneTargets()
  const zoom = useSceneInputs((state: TradeSceneInputs) => state.zoom)
  const weather = useSceneInputs((state: TradeSceneInputs) => state.weather)
  const kitWeatherMissing = zoom !== null && targets.assemblies[zoom]?.mode === null

  return (
    <header className="grid gap-2">
      <p className="text-xs font-bold tracking-[0.2em] text-(--presentation-accent) uppercase">{targets.heading.eyebrow}</p>
      <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance">{targets.heading.title}</h1>
      <p className="text-base text-pretty text-muted-foreground">{targets.heading.lead}</p>
      {kitWeatherMissing && <p role="status" className="text-sm text-muted-foreground">{PANEL_COPY.kitWeatherMissing(WEATHER_LABELS[weather])}</p>}
    </header>
  )
}
