'use client'

import type { ReactNode } from 'react'
import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { PANEL_COPY, PANEL_TAB_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { PANEL_TABS } from '@/features/trade-scenes/constants/panel-tabs'
import { CLOSE_UP_ICON, PANEL_TAB_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { AssemblyScreen } from '@/features/trade-scenes/ui/components/panel/assembly-screen'
import { HomeTab } from '@/features/trade-scenes/ui/components/panel/home-tab'
import { LivingTab } from '@/features/trade-scenes/ui/components/panel/living-tab'
import { PanelCollapseButton } from '@/features/trade-scenes/ui/components/panel/panel-collapse-button'
import { RailPopover } from '@/features/trade-scenes/ui/components/panel/rail-popover'
import { SavingsTab } from '@/features/trade-scenes/ui/components/panel/savings-tab'
import { ScopesAndAddons } from '@/features/trade-scenes/ui/components/panel/scopes-and-addons'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

const TAB_BODIES = { living: <LivingTab subTab="household" />, home: <HomeTab />, upgrades: <ScopesAndAddons />, savings: <SavingsTab /> } as const satisfies Record<(typeof PANEL_TABS)[number], ReactNode>

// Zoomed, the tabs give way to the close-up: the same single choice the open panel makes. The fold control stands
// apart from the buttons that open the panel's content, as it does in the open panel's header.
export function PanelRail() {
  const zoom = useSceneInputs((state: TradeSceneInputs) => state.zoom)

  return (
    <nav aria-label={PANEL_COPY.railLabel} className="hidden flex-col items-center gap-6 @[47rem]/trade-scene:group-data-collapsed/stage:flex">
      <PanelCollapseButton direction="expand" />
      <div className="flex flex-col gap-2">
        {zoom !== null
          ? (
              <RailPopover icon={CLOSE_UP_ICON} label={PANEL_COPY.closeUp}>
                <AssemblyScreen zoom={zoom} />
              </RailPopover>
            )
          : PANEL_TABS.map(tab => (
              <RailPopover key={tab} icon={PANEL_TAB_ICONS[tab]} label={PANEL_TAB_LABELS[tab]}>
                {TAB_BODIES[tab]}
              </RailPopover>
            ))}
      </div>
    </nav>
  )
}
