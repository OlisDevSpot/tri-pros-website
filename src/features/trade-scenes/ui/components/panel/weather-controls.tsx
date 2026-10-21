'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { PANEL_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { CLIMATE_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { SegmentedField } from '@/features/trade-scenes/ui/components/panel/segmented-field'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { CLIMATE_LABELS, CLIMATES } from '@/shared/modules/construction/core/constants/climate-presets'

export function WeatherControls() {
  const climate = useSceneInputs((state: TradeSceneInputs) => state.climate)
  const inputs = useSceneInputsApi<TradeSceneInputs>()

  return <SegmentedField label={PANEL_COPY.climate} value={climate} options={CLIMATES} labels={CLIMATE_LABELS} icons={CLIMATE_ICONS} onChange={next => inputs.setState({ climate: next })} />
}
