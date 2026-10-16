'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { PANEL_COPY, SCENE_VIEW_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { SCENE_VIEWS } from '@/features/trade-scenes/constants/scene-controls'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group'

export function ViewToggle() {
  const view = useSceneInputs((state: TradeSceneInputs) => state.view)
  const inputs = useSceneInputsApi<TradeSceneInputs>()

  return (
    <ToggleGroup
      aria-label={PANEL_COPY.viewGroup}
      type="single"
      variant="segmented"
      value={view}
      onValueChange={(next) => {
        const picked = SCENE_VIEWS.find(option => option === next)
        if (picked !== undefined) {
          inputs.setState({ view: picked })
        }
      }}
      className="grid w-full grid-cols-2 p-1"
    >
      {SCENE_VIEWS.map(option => (
        <ToggleGroupItem key={option} value={option} className="h-12 text-base font-semibold">{SCENE_VIEW_LABELS[option]}</ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
