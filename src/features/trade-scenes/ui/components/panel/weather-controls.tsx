'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { useId } from 'react'

import { PANEL_COPY, WEATHER_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { CLIMATE_ICONS, WEATHER_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { SCENE_WEATHERS } from '@/features/trade-scenes/constants/scene-controls'
import { SegmentedField } from '@/features/trade-scenes/ui/components/panel/segmented-field'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { Switch } from '@/shared/components/ui/switch'
import { CLIMATE_LABELS, CLIMATES } from '@/shared/modules/construction/core/constants/climate-presets'

export function WeatherControls() {
  const weather = useSceneInputs((state: TradeSceneInputs) => state.weather)
  const climate = useSceneInputs((state: TradeSceneInputs) => state.climate)
  const thermalCamera = useSceneInputs((state: TradeSceneInputs) => state.thermalCamera)
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const titleId = useId()
  const hintId = useId()

  return (
    <div className="grid gap-4">
      <SegmentedField label={PANEL_COPY.weather} value={weather} options={SCENE_WEATHERS} labels={WEATHER_LABELS} icons={WEATHER_ICONS} onChange={next => inputs.setState({ weather: next })} />
      <SegmentedField label={PANEL_COPY.climate} value={climate} options={CLIMATES} labels={CLIMATE_LABELS} icons={CLIMATE_ICONS} onChange={next => inputs.setState({ climate: next })} />
      {/* The whole row is the target, so the small switch is still an easy tap on a tablet. */}
      <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-lg border border-control-border bg-tab-track px-3 py-2">
        <span className="grid gap-0.5">
          <span id={titleId} className="text-sm font-semibold">{PANEL_COPY.thermalCamera}</span>
          <span id={hintId} className="text-xs text-muted-foreground">{PANEL_COPY.thermalCameraHint}</span>
        </span>
        <Switch aria-labelledby={titleId} aria-describedby={hintId} checked={thermalCamera} onCheckedChange={checked => inputs.setState({ thermalCamera: checked })} />
      </label>
    </div>
  )
}
