'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { DOCK_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { VIEW_MODE_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { VIEW_MODES } from '@/features/trade-scenes/constants/view-modes'
import { viewModeOf } from '@/features/trade-scenes/lib/view-mode-of'
import { SegmentedField } from '@/features/trade-scenes/ui/components/panel/segmented-field'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'

export function ViewModePicker() {
  const thermalCamera = useSceneInputs((state: TradeSceneInputs) => state.thermalCamera)
  const inputs = useSceneInputsApi<TradeSceneInputs>()

  return (
    <div className="grid gap-2">
      <SegmentedField label={DOCK_COPY.view} value={viewModeOf(thermalCamera)} options={VIEW_MODES} labels={DOCK_COPY.viewModes} icons={VIEW_MODE_ICONS} onChange={next => inputs.setState({ thermalCamera: next === 'thermal' })} />
      <p className="text-xs text-muted-foreground">{DOCK_COPY.thermalHint}</p>
    </div>
  )
}
