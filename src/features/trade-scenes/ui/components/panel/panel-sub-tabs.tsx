'use client'

import type { ReactNode } from 'react'

import { PANEL_TAB_LABELS, SUB_TAB_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { PANEL_SCROLL_CLASS } from '@/features/trade-scenes/constants/panel-layout'
import { SUB_TABS } from '@/features/trade-scenes/constants/panel-tabs'
import { SUB_TAB_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { usePanelTabs } from '@/features/trade-scenes/contexts/panel-tabs-context'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'
import { cn } from '@/shared/lib/utils'

interface PanelSubTabsProps {
  tab: keyof typeof SUB_TABS
  // The open sub-tab's body; only the open one is mounted, and the provider remembers which it was.
  children: ReactNode
  scrollClassName?: string
}

export function PanelSubTabs({ tab, children, scrollClassName }: PanelSubTabsProps) {
  const { subTab, pressSubTab } = usePanelTabs()
  const options: readonly string[] = SUB_TABS[tab]
  return (
    <Tabs
      value={subTab ?? undefined}
      onValueChange={(next) => {
        const picked = SUB_TABS[tab].find(option => option === next)
        if (picked !== undefined) {
          pressSubTab(picked)
        }
      }}
      className="min-h-0 flex-1 gap-0"
    >
      <TabsList variant="underline" aria-label={PANEL_TAB_LABELS[tab]} className="shrink-0 gap-5.5">
        {SUB_TABS[tab].map((option) => {
          const Icon = SUB_TAB_ICONS[option]
          return (
            <TabsTrigger
              key={option}
              value={option}
              className="min-h-11 gap-1.75 px-0 text-sm font-bold data-[state=active]:border-(--presentation-accent) [&_svg]:size-3.75"
            >
              <Icon aria-hidden />
              {SUB_TAB_LABELS[option]}
            </TabsTrigger>
          )
        })}
      </TabsList>
      {subTab !== null && options.includes(subTab) && (
        <TabsContent value={subTab} className={cn(PANEL_SCROLL_CLASS, scrollClassName)}>{children}</TabsContent>
      )}
    </Tabs>
  )
}
