'use client'

import type { ReactNode } from 'react'
import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { PANEL_COPY, WEATHER_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { useSceneTargets } from '@/features/trade-scenes/hooks/use-scene-targets'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

interface PanelHeaderProps {
  // A control pinned to the heading's right edge, beside the title rather than under it.
  action?: ReactNode
}

// Apart from the controls under it, so a resolve re-renders the heading and the controls re-render on their own inputs alone.
export function PanelHeader({ action }: PanelHeaderProps) {
  const targets = useSceneTargets()
  const zoom = useSceneInputs((state: TradeSceneInputs) => state.zoom)
  const weather = useSceneInputs((state: TradeSceneInputs) => state.weather)
  const kitWeatherMissing = zoom !== null && targets.assemblies[zoom]?.mode === null

  return (
    // The action sits beside the eyebrow and title only, so the lead below runs the panel's full width.
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1.5">
      <div className="grid gap-1.5">
        <p className="text-xs font-bold tracking-[0.2em] text-(--presentation-accent) uppercase">{targets.heading.eyebrow}</p>
        <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance">{targets.heading.title}</h1>
      </div>
      {action}
      <p className="col-span-2 text-sm text-pretty text-muted-foreground">{targets.heading.lead}</p>
      {kitWeatherMissing && <p role="status" className="col-span-2 text-sm text-muted-foreground">{PANEL_COPY.kitWeatherMissing(WEATHER_LABELS[weather])}</p>}
    </header>
  )
}
