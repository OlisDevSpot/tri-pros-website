import type { PanelSubTab, PanelTab, PanelTabsState, TradeSceneInputs } from '@/features/trade-scenes/types'

import { BUILD_TABS } from '@/features/trade-scenes/constants/panel-tabs'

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

function buildOf(tab: PanelTab): Build {
  const existingTabs: readonly PanelTab[] = BUILD_TABS.existing
  return existingTabs.includes(tab) ? 'existing' : 'proposed'
}

export function pressPanelTab(tabs: PanelTabsState, ctx: PressContext, tab: PanelTab): PressResult {
  const view = buildOf(tab)
  const wasOpen = ctx.view === view && tabs.lastTab[view] === tab
  const next = { ...tabs, lastTab: { ...tabs.lastTab, [view]: tab } }

  if (ctx.zoomed) {
    return { tabs: next, view, leaveCloseUp: true, collapsed: false }
  }
  if (ctx.collapsed) {
    return { tabs: next, view, leaveCloseUp: false, collapsed: false }
  }
  return { tabs: next, view, leaveCloseUp: false, collapsed: wasOpen }
}

export function pressSubTab(tabs: PanelTabsState, sub: PanelSubTab): PanelTabsState {
  const owner = sub === 'household' || sub === 'repairs' ? 'living' : 'home'
  return { ...tabs, lastSubTab: { ...tabs.lastSubTab, [owner]: sub } }
}
