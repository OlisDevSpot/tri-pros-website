import type { LucideIcon } from 'lucide-react'
import type { ViewMode } from '@/features/trade-scenes/types'
import type { Climate } from '@/shared/modules/construction/core/constants/climate-presets'
import type { Weather } from '@/shared/modules/construction/core/types'

import { CloudRainIcon, CloudSunIcon, FlameIcon, MountainIcon, PanelTopOpenIcon, SnowflakeIcon, SunIcon, WavesIcon } from 'lucide-react'

export const WEATHER_ICONS = { normal: CloudSunIcon, summer: SunIcon, winter: SnowflakeIcon, rain: CloudRainIcon } as const satisfies Record<Weather, LucideIcon>

export const CLIMATE_ICONS = { coastal: WavesIcon, inland: MountainIcon } as const satisfies Record<Climate, LucideIcon>

export const VIEW_MODE_ICONS = { 'partial-open': PanelTopOpenIcon, 'thermal': FlameIcon } as const satisfies Record<ViewMode, LucideIcon>
