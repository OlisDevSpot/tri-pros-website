'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { DOCK_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { VIEW_MODE_ICONS, WEATHER_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { viewModeOf } from '@/features/trade-scenes/lib/view-mode-of'
import { DockButton } from '@/features/trade-scenes/ui/components/dock/dock-button'
import { ViewModePicker } from '@/features/trade-scenes/ui/components/dock/view-mode-picker'
import { WeatherPicker } from '@/features/trade-scenes/ui/components/dock/weather-picker'
import { LookDrawer } from '@/features/trade-scenes/ui/components/panel/look-drawer'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover'

// The pop-outs open to the left, and the top padding keeps them clear of the Today / Tri Pros build toggle.
const POPOVER_COLLISION_PADDING = { top: 80, bottom: 16, left: 16, right: 16 }

export function SceneDock() {
  const weather = useSceneInputs((state: TradeSceneInputs) => state.weather)
  const thermalCamera = useSceneInputs((state: TradeSceneInputs) => state.thermalCamera)

  return (
    <div className="absolute top-1/2 right-4 flex -translate-y-1/2 flex-col items-center gap-2">
      <Popover>
        <PopoverTrigger asChild>
          <DockButton icon={VIEW_MODE_ICONS[viewModeOf(thermalCamera)]} label={DOCK_COPY.view} />
        </PopoverTrigger>
        {/* Scoped dark like the stage it opens over, since the portal leaves the stage's scope. */}
        <PopoverContent side="left" align="center" collisionPadding={POPOVER_COLLISION_PADDING} className="dark w-72 text-foreground">
          <ViewModePicker />
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger asChild>
          <DockButton icon={WEATHER_ICONS[weather]} label={DOCK_COPY.weather} />
        </PopoverTrigger>
        <PopoverContent side="left" align="center" collisionPadding={POPOVER_COLLISION_PADDING} className="dark w-72 text-foreground">
          <WeatherPicker />
        </PopoverContent>
      </Popover>

      <LookDrawer />
    </div>
  )
}
