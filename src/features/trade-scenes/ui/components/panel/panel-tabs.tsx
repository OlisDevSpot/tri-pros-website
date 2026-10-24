'use client'

import type { PanelTab } from '@/features/trade-scenes/types'

import { PANEL_TAB_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { PANEL_SCROLL_CLASS } from '@/features/trade-scenes/constants/panel-layout'
import { PANEL_TABS } from '@/features/trade-scenes/constants/panel-tabs'
import { PANEL_TAB_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { HomeTab } from '@/features/trade-scenes/ui/components/panel/home-tab'
import { LivingTab } from '@/features/trade-scenes/ui/components/panel/living-tab'
import { SavingsTab } from '@/features/trade-scenes/ui/components/panel/savings-tab'
import { ScopesAndAddons } from '@/features/trade-scenes/ui/components/panel/scopes-and-addons'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'

interface PanelTabsProps {
  tab: PanelTab
  onTabChange: (tab: PanelTab) => void
}

export function PanelTabs({ tab, onTabChange }: PanelTabsProps) {
  return (
    <Tabs
      value={tab}
      onValueChange={(next) => {
        const picked = PANEL_TABS.find(option => option === next)
        if (picked !== undefined) {
          onTabChange(picked)
        }
      }}
      // Holds a floor of height, so whatever sits above it in the panel shrinks and scrolls before the tabs do. Beside the
      // scene the panel has a fixed height, so the open tab scrolls under the tab list.
      className="min-h-48 flex-1 gap-1"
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
      <TabsContent value="living" className={PANEL_SCROLL_CLASS}><LivingTab subTab="household" /></TabsContent>
      <TabsContent value="home" className={PANEL_SCROLL_CLASS}><HomeTab /></TabsContent>
      <TabsContent value="upgrades" className={PANEL_SCROLL_CLASS}><ScopesAndAddons /></TabsContent>
      <TabsContent value="savings" className={PANEL_SCROLL_CLASS}><SavingsTab /></TabsContent>
    </Tabs>
  )
}
