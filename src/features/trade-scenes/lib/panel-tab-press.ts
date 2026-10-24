import type { PanelSubTab, PanelTab, PanelTabsState, TradeSceneInputs } from '@/features/trade-scenes/types'

import { BUILD_TABS } from '@/features/trade-scenes/constants/panel-tabs'
import { isSubTabOf } from '@/features/trade-scenes/lib/sub-tabs-of'

type Build = TradeSceneInputs['view']

interface PressContext {
  view: Build
  zoomed: boolean
  collapsed: boolean
}

interface PressResult {
  tabs: PanelTabsState
  view: Build
  leaveCloseUp: boolean
  collapsed: boolean
}

function isExistingTab(tab: PanelTab): tab is typeof BUILD_TABS.existing[number] {
  const existingTabs: readonly PanelTab[] = BUILD_TABS.existing
  return existingTabs.includes(tab)
}

export function pressPanelTab(tabs: PanelTabsState, ctx: PressContext, tab: PanelTab): PressResult {
  const view = isExistingTab(tab) ? 'existing' : 'proposed'
  const wasOpen = ctx.view === view && tabs.lastTab[view] === tab
  const lastTab = isExistingTab(tab) ? { ...tabs.lastTab, existing: tab } : { ...tabs.lastTab, proposed: tab }
  const next = { ...tabs, lastTab }

  if (ctx.zoomed) {
    return { tabs: next, view, leaveCloseUp: true, collapsed: false }
  }
  if (ctx.collapsed) {
    return { tabs: next, view, leaveCloseUp: false, collapsed: false }
  }
  return { tabs: next, view, leaveCloseUp: false, collapsed: wasOpen }
}

export function pressSubTab(tabs: PanelTabsState, sub: PanelSubTab): PanelTabsState {
  const lastSubTab = isSubTabOf('living', sub) ? { ...tabs.lastSubTab, living: sub } : { ...tabs.lastSubTab, home: sub }
  return { ...tabs, lastSubTab }
}
