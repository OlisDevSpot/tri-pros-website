'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { DOCK_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { HOME_VIEW_ICONS, THERMAL_ICON, WEATHER_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { DockButton } from '@/features/trade-scenes/ui/components/dock/dock-button'
import { ViewPicker } from '@/features/trade-scenes/ui/components/dock/view-picker'
import { WeatherPicker } from '@/features/trade-scenes/ui/components/dock/weather-picker'
import { LookDrawer } from '@/features/trade-scenes/ui/components/panel/look-drawer'
import { ScenePopoutContent } from '@/features/trade-scenes/ui/components/scene-popout-content'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { Popover, PopoverTrigger } from '@/shared/components/ui/popover'

export function SceneDock() {
  const weather = useSceneInputs((state: TradeSceneInputs) => state.weather)
  const homeView = useSceneInputs((state: TradeSceneInputs) => state.homeView)
  const thermalCamera = useSceneInputs((state: TradeSceneInputs) => state.thermalCamera)

  return (
    <div className="absolute top-1/2 right-4 flex -translate-y-1/2 flex-col items-center gap-2">
      <Popover>
        <PopoverTrigger asChild>
          <DockButton icon={thermalCamera ? THERMAL_ICON : HOME_VIEW_ICONS[homeView]} label={DOCK_COPY.view} />
        </PopoverTrigger>
        <ScenePopoutContent side="left" align="center">
          <ViewPicker />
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
