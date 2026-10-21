'use client'

import type { PanelTab } from '@/features/trade-scenes/types'

import { useState } from 'react'

import { PANEL_TAB_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { PANEL_TABS } from '@/features/trade-scenes/constants/panel-tabs'
import { PANEL_TAB_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { HomeTab } from '@/features/trade-scenes/ui/components/panel/home-tab'
import { SavingsTab } from '@/features/trade-scenes/ui/components/panel/savings-tab'
import { UpgradesTab } from '@/features/trade-scenes/ui/components/panel/upgrades-tab'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'

// Beside the scene the panel has a fixed height, so the open tab scrolls under the tab list; the bleed puts the scrollbar
// at the panel's edge and leaves the fields' focus rings room inside the scroller.
const TAB_CONTENT_CLASS = '-mx-5 min-h-0 overflow-y-auto px-5 pt-1 pb-2'

export function PanelTabs() {
  const [tab, setTab] = useState<PanelTab>('home')

  return (
    <Tabs
      value={tab}
      onValueChange={(next) => {
        const picked = PANEL_TABS.find(option => option === next)
        if (picked !== undefined) {
          setTab(picked)
        }
      }}
      // Holds a floor of height, so whatever sits above it in the panel shrinks and scrolls before the tabs do.
      className="min-h-48 flex-1 gap-3"
    >
      <TabsList className="w-full shrink-0">
        {PANEL_TABS.map((option) => {
          const Icon = PANEL_TAB_ICONS[option]
          return (
            <TabsTrigger key={option} value={option} className="min-h-11">
              <Icon aria-hidden />
              {PANEL_TAB_LABELS[option]}
            </TabsTrigger>
          )
        })}
      </TabsList>
      <TabsContent value="home" className={TAB_CONTENT_CLASS}><HomeTab /></TabsContent>
      <TabsContent value="upgrades" className={TAB_CONTENT_CLASS}><UpgradesTab /></TabsContent>
      <TabsContent value="savings" className={TAB_CONTENT_CLASS}><SavingsTab /></TabsContent>
    </Tabs>
  )
}
