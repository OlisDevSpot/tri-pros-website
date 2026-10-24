import type { PanelSubTab, PanelTab } from '@/features/trade-scenes/types'

import { SUB_TABS } from '@/features/trade-scenes/constants/panel-tabs'

type SubTabOwner = keyof typeof SUB_TABS

export function hasSubTabs(tab: PanelTab): tab is SubTabOwner {
  return Object.hasOwn(SUB_TABS, tab)
}

export function isSubTabOf<Owner extends SubTabOwner>(owner: Owner, sub: PanelSubTab | null): sub is typeof SUB_TABS[Owner][number] {
  const subs: readonly PanelSubTab[] = SUB_TABS[owner]
  return sub !== null && subs.includes(sub)
}
