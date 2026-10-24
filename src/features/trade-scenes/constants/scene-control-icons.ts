import type { LucideIcon } from 'lucide-react'
import type { HomeView, PanelSubTab, PanelTab, TradeSceneInputs } from '@/features/trade-scenes/types'
import type { Climate } from '@/shared/modules/construction/core/constants/climate-presets'
import type { Weather } from '@/shared/modules/construction/core/types'

import { ChevronDownIcon, CloudRainIcon, CloudSunIcon, FlameIcon, HammerIcon, HouseIcon, LayersIcon, MountainIcon, PanelLeftCloseIcon, PanelTopIcon, PanelTopOpenIcon, PiggyBankIcon, SnowflakeIcon, SunIcon, UsersIcon, WavesIcon } from 'lucide-react'

export const WEATHER_ICONS = { normal: CloudSunIcon, summer: SunIcon, winter: SnowflakeIcon, rain: CloudRainIcon } as const satisfies Record<Weather, LucideIcon>

export const CLIMATE_ICONS = { coastal: WavesIcon, inland: MountainIcon } as const satisfies Record<Climate, LucideIcon>

export const HOME_VIEW_ICONS = { 'complete': PanelTopIcon, 'partly-open': PanelTopOpenIcon } as const satisfies Record<HomeView, LucideIcon>

export const THERMAL_ICON = FlameIcon

export const PANEL_TAB_ICONS = { living: UsersIcon, home: HouseIcon, upgrades: LayersIcon, savings: PiggyBankIcon } as const satisfies Record<PanelTab, LucideIcon>

export const SUB_TAB_ICONS = { household: UsersIcon, repairs: PiggyBankIcon, structure: HouseIcon, materials: LayersIcon } as const satisfies Record<PanelSubTab, LucideIcon>

export const BUILD_END_ICONS = { existing: null, proposed: HammerIcon } as const satisfies Record<TradeSceneInputs['view'], LucideIcon | null>

// The card folds toward the edge it leaves by: the left side beside the scene, the bottom under it.
export const PANEL_COLLAPSE_ICONS = { side: PanelLeftCloseIcon, bottom: ChevronDownIcon } as const satisfies Record<'side' | 'bottom', LucideIcon>
