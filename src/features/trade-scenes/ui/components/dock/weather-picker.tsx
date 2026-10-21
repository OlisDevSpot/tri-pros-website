'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { DOCK_COPY, WEATHER_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { WEATHER_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { SCENE_WEATHERS } from '@/features/trade-scenes/constants/scene-controls'
import { SegmentedField } from '@/features/trade-scenes/ui/components/panel/segmented-field'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'

export function WeatherPicker() {
  const weather = useSceneInputs((state: TradeSceneInputs) => state.weather)
  const inputs = useSceneInputsApi<TradeSceneInputs>()

  return <SegmentedField label={DOCK_COPY.weather} value={weather} options={SCENE_WEATHERS} labels={WEATHER_LABELS} icons={WEATHER_ICONS} columns={2} onChange={next => inputs.setState({ weather: next })} />
}
