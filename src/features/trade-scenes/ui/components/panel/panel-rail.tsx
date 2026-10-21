'use client'

import type { ReactNode } from 'react'
import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { PANEL_COPY, PANEL_TAB_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { PANEL_TABS } from '@/features/trade-scenes/constants/panel-tabs'
import { CLOSE_UP_ICON, PANEL_TAB_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { AssemblyScreen } from '@/features/trade-scenes/ui/components/panel/assembly-screen'
import { HomeTab } from '@/features/trade-scenes/ui/components/panel/home-tab'
import { PanelCollapseButton } from '@/features/trade-scenes/ui/components/panel/panel-collapse-button'
import { SavingsTab } from '@/features/trade-scenes/ui/components/panel/savings-tab'
import { UpgradesTab } from '@/features/trade-scenes/ui/components/panel/upgrades-tab'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { Button } from '@/shared/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover'

const TAB_BODIES = { home: <HomeTab />, upgrades: <UpgradesTab />, savings: <SavingsTab /> } as const satisfies Record<(typeof PANEL_TABS)[number], ReactNode>

// The pop-out is the open panel's width, and what runs long scrolls inside it rather than past the viewport; the top padding keeps it clear of the Today / Tri Pros build toggle.
const POPOUT_CLASS = 'dark max-h-(--radix-popover-content-available-height) w-[22rem] overflow-y-auto text-foreground'
const POPOVER_COLLISION_PADDING = { top: 80, bottom: 16, left: 16, right: 16 }

interface RailPopoverProps {
  icon: (typeof PANEL_TAB_ICONS)[keyof typeof PANEL_TAB_ICONS]
  label: string
  children: ReactNode
}

function RailPopover({ icon: Icon, label, children }: RailPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" aria-label={label} title={label} className="size-11">
          <Icon aria-hidden />
        </Button>
      </PopoverTrigger>
      {/* Scoped dark like the stage it opens beside, since the portal leaves the stage's scope. */}
      <PopoverContent side="right" align="start" collisionPadding={POPOVER_COLLISION_PADDING} className={POPOUT_CLASS}>
        {children}
      </PopoverContent>
    </Popover>
  )
}

// Zoomed, the tabs give way to the close-up: the same single choice the open panel makes.
export function PanelRail() {
  const zoom = useSceneInputs((state: TradeSceneInputs) => state.zoom)

  return (
    <nav aria-label={PANEL_COPY.railLabel} className="hidden flex-col items-center gap-3 @[47rem]/trade-scene:group-data-collapsed/stage:flex">
      <PanelCollapseButton direction="expand" />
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
    </nav>
  )
}
