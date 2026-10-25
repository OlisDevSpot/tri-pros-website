'use client'

import type { ReactNode } from 'react'
import type { PanelSubTab, PanelTab, PanelTabsState, TradeSceneInputs } from '@/features/trade-scenes/types'

import { createContext, use, useId, useMemo, useState } from 'react'

import { OPENING_PANEL_TABS } from '@/features/trade-scenes/constants/panel-tabs'
import { LEAVE_CLOSE_UP } from '@/features/trade-scenes/constants/scene-controls'
import { usePanelCollapsed } from '@/features/trade-scenes/hooks/use-panel-collapsed'
import { pressPanelTab, pressSubTab } from '@/features/trade-scenes/lib/panel-tab-press'
import { hasSubTabs } from '@/features/trade-scenes/lib/sub-tabs-of'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'

interface PanelTabsValue {
  tab: PanelTab
  subTab: PanelSubTab | null
  pressTab: (tab: PanelTab) => void
  pressBuild: (view: TradeSceneInputs['view']) => void
  pressSubTab: (sub: PanelSubTab) => void
  // The build switch's tabs live outside the card they control, so the ids that tie the two are made here.
  ids: { panel: string, tab: (tab: PanelTab) => string }
}

const PanelTabsContext = createContext<PanelTabsValue | null>(null)

interface PanelTabsProviderProps {
  children: ReactNode
}

// Held above the stage, because the build switch and the card both press it, and the card's body unmounts up close.
export function PanelTabsProvider({ children }: PanelTabsProviderProps) {
  const [tabs, setTabs] = useState<PanelTabsState>(OPENING_PANEL_TABS)
  const [collapsed, setCollapsed] = usePanelCollapsed()
  const view = useSceneInputs((state: TradeSceneInputs) => state.view)
  const store = useSceneInputsApi<TradeSceneInputs>()
  const idBase = useId()

  const value = useMemo<PanelTabsValue>(() => {
    const tab = tabs.lastTab[view]
    return {
      tab,
      subTab: hasSubTabs(tab) ? tabs.lastSubTab[tab] : null,
      pressTab: (next) => {
        const state = store.getState()
        const press = pressPanelTab(tabs, { view: state.view, zoomed: state.zoom !== null, collapsed }, next)
        setTabs(press.tabs)
        // One write, so the scene never draws the new build still up close.
        store.setState(press.leaveCloseUp ? { view: press.view, ...LEAVE_CLOSE_UP } : { view: press.view })
        setCollapsed(press.collapsed)
      },
      // A build end only switches the build: up close stays up close, and a folded card stays folded.
      pressBuild: next => store.setState({ view: next }),
      pressSubTab: sub => setTabs(current => pressSubTab(current, sub)),
      ids: { panel: `${idBase}panel`, tab: open => `${idBase}tab-${open}` },
    }
  }, [tabs, view, collapsed, store, setCollapsed, idBase])

  return <PanelTabsContext value={value}>{children}</PanelTabsContext>
}

export function usePanelTabs(): PanelTabsValue {
  const value = use(PanelTabsContext)
  if (!value) {
    throw new Error('usePanelTabs must be used inside a PanelTabsProvider')
  }
  return value
}
