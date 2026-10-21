import type { LucideIcon } from 'lucide-react'
import type { PanelTab, ViewMode } from '@/features/trade-scenes/types'
import type { Climate } from '@/shared/modules/construction/core/constants/climate-presets'
import type { Weather } from '@/shared/modules/construction/core/types'

import { CloudRainIcon, CloudSunIcon, FlameIcon, HammerIcon, HouseIcon, LayersIcon, MountainIcon, PanelLeftCloseIcon, PanelLeftOpenIcon, PanelTopOpenIcon, PiggyBankIcon, SnowflakeIcon, SunIcon, WavesIcon } from 'lucide-react'

export const WEATHER_ICONS = { normal: CloudSunIcon, summer: SunIcon, winter: SnowflakeIcon, rain: CloudRainIcon } as const satisfies Record<Weather, LucideIcon>

export const CLIMATE_ICONS = { coastal: WavesIcon, inland: MountainIcon } as const satisfies Record<Climate, LucideIcon>

export const VIEW_MODE_ICONS = { 'partial-open': PanelTopOpenIcon, 'thermal': FlameIcon } as const satisfies Record<ViewMode, LucideIcon>

export const PANEL_TAB_ICONS = { home: HouseIcon, upgrades: HammerIcon, savings: PiggyBankIcon } as const satisfies Record<PanelTab, LucideIcon>

export const PANEL_COLLAPSE_ICONS = { collapse: PanelLeftCloseIcon, expand: PanelLeftOpenIcon } as const satisfies Record<'collapse' | 'expand', LucideIcon>

export const CLOSE_UP_ICON = LayersIcon
