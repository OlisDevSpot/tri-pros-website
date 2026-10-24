import type { LucideIcon } from 'lucide-react'
import type { HomeView, PanelTab } from '@/features/trade-scenes/types'
import type { Climate } from '@/shared/modules/construction/core/constants/climate-presets'
import type { Weather } from '@/shared/modules/construction/core/types'

import { CloudRainIcon, CloudSunIcon, FlameIcon, HammerIcon, HouseIcon, LayersIcon, MountainIcon, PanelLeftCloseIcon, PanelLeftOpenIcon, PanelTopIcon, PanelTopOpenIcon, PiggyBankIcon, SnowflakeIcon, SunIcon, UsersIcon, WavesIcon } from 'lucide-react'

export const WEATHER_ICONS = { normal: CloudSunIcon, summer: SunIcon, winter: SnowflakeIcon, rain: CloudRainIcon } as const satisfies Record<Weather, LucideIcon>

export const CLIMATE_ICONS = { coastal: WavesIcon, inland: MountainIcon } as const satisfies Record<Climate, LucideIcon>

export const HOME_VIEW_ICONS = { 'complete': PanelTopIcon, 'partly-open': PanelTopOpenIcon } as const satisfies Record<HomeView, LucideIcon>

export const THERMAL_ICON = FlameIcon

export const PANEL_TAB_ICONS = { living: UsersIcon, home: HouseIcon, upgrades: HammerIcon, savings: PiggyBankIcon } as const satisfies Record<PanelTab, LucideIcon>

export const PANEL_COLLAPSE_ICONS = { collapse: PanelLeftCloseIcon, expand: PanelLeftOpenIcon } as const satisfies Record<'collapse' | 'expand', LucideIcon>

export const CLOSE_UP_ICON = LayersIcon
