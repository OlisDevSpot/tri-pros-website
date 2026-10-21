'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { DOCK_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { VIEW_MODE_ICONS, WEATHER_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { viewModeOf } from '@/features/trade-scenes/lib/view-mode-of'
import { DockButton } from '@/features/trade-scenes/ui/components/dock/dock-button'
import { ViewModePicker } from '@/features/trade-scenes/ui/components/dock/view-mode-picker'
import { WeatherPicker } from '@/features/trade-scenes/ui/components/dock/weather-picker'
import { LookDrawer } from '@/features/trade-scenes/ui/components/panel/look-drawer'
import { ScenePopoutContent } from '@/features/trade-scenes/ui/components/scene-popout-content'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { Popover, PopoverTrigger } from '@/shared/components/ui/popover'

export function SceneDock() {
  const weather = useSceneInputs((state: TradeSceneInputs) => state.weather)
  const thermalCamera = useSceneInputs((state: TradeSceneInputs) => state.thermalCamera)

  return (
    <div className="absolute top-1/2 right-4 flex -translate-y-1/2 flex-col items-center gap-2">
      <Popover>
        <PopoverTrigger asChild>
          <DockButton icon={VIEW_MODE_ICONS[viewModeOf(thermalCamera)]} label={DOCK_COPY.view} />
        </PopoverTrigger>
        <ScenePopoutContent side="left" align="center">
          <ViewModePicker />
        </ScenePopoutContent>
      </Popover>

      <Popover>
        <PopoverTrigger asChild>
          <DockButton icon={WEATHER_ICONS[weather]} label={DOCK_COPY.weather} />
        </PopoverTrigger>
        <ScenePopoutContent side="left" align="center">
          <WeatherPicker />
        </ScenePopoutContent>
      </Popover>

      <LookDrawer />
    </div>
  )
}
