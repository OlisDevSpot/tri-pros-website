import type { LucideIcon } from 'lucide-react'
import type { HomeView, PanelSubTab, PanelTab, TradeSceneInputs } from '@/features/trade-scenes/types'

import { ChevronDownIcon, FlameIcon, HammerIcon, HouseIcon, LayersIcon, PanelLeftCloseIcon, PanelTopIcon, PanelTopOpenIcon, PiggyBankIcon, UsersIcon } from 'lucide-react'

export const HOME_VIEW_ICONS = { 'complete': PanelTopIcon, 'partly-open': PanelTopOpenIcon } as const satisfies Record<HomeView, LucideIcon>

export const THERMAL_ICON = FlameIcon

export const PANEL_TAB_ICONS = { living: UsersIcon, home: HouseIcon, upgrades: LayersIcon, savings: PiggyBankIcon } as const satisfies Record<PanelTab, LucideIcon>

export const SUB_TAB_ICONS = { household: UsersIcon, repairs: PiggyBankIcon, structure: HouseIcon, materials: LayersIcon } as const satisfies Record<PanelSubTab, LucideIcon>

export const BUILD_END_ICONS = { existing: null, proposed: HammerIcon } as const satisfies Record<TradeSceneInputs['view'], LucideIcon | null>

// The card folds toward the edge it leaves by: the left side beside the scene, the bottom under it.
export const PANEL_COLLAPSE_ICONS = { side: PanelLeftCloseIcon, bottom: ChevronDownIcon } as const satisfies Record<'side' | 'bottom', LucideIcon>
