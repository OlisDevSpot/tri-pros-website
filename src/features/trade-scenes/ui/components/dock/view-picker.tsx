'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { useId } from 'react'

import { DOCK_COPY, HOME_VIEW_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { HOME_VIEW_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { HOME_VIEWS } from '@/features/trade-scenes/constants/scene-controls'
import { SegmentedField } from '@/features/trade-scenes/ui/components/panel/segmented-field'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { Label } from '@/shared/components/ui/label'
import { Switch } from '@/shared/components/ui/switch'

export function ViewPicker() {
  const homeView = useSceneInputs((state: TradeSceneInputs) => state.homeView)
  const thermalCamera = useSceneInputs((state: TradeSceneInputs) => state.thermalCamera)
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const thermalId = useId()

  return (
    <div className="grid gap-3">
      <SegmentedField label={DOCK_COPY.homeView} value={homeView} options={HOME_VIEWS} labels={HOME_VIEW_LABELS} icons={HOME_VIEW_ICONS} onChange={next => inputs.setState({ homeView: next })} />
      <div className="grid gap-1.5">
        <Label htmlFor={thermalId} className="min-h-11 justify-between text-sm font-semibold">
          {DOCK_COPY.thermal}
          <Switch id={thermalId} checked={thermalCamera} onCheckedChange={next => inputs.setState({ thermalCamera: next })} />
        </Label>
        <p className="text-xs text-muted-foreground">{DOCK_COPY.thermalHint}</p>
      </div>
    </div>
  )
}
