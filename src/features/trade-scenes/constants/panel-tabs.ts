import type { PanelTabsState } from '@/features/trade-scenes/types'

export const PANEL_TABS = ['living', 'home', 'upgrades', 'savings'] as const

export const BUILD_TABS = { existing: ['living', 'home'], proposed: ['upgrades', 'savings'] } as const

export const SUB_TABS = { living: ['household', 'repairs'], home: ['structure', 'materials'] } as const

export const OPENING_PANEL_TABS = {
  lastTab: { existing: 'living', proposed: 'upgrades' },
  lastSubTab: { living: 'household', home: 'structure' },
} as const satisfies PanelTabsState
