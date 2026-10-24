'use client'

import type { MouseEvent } from 'react'
import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { flushSync } from 'react-dom'

import { PANEL_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { PANEL_SCROLL_CLASS } from '@/features/trade-scenes/constants/panel-layout'
import { PANEL_COLLAPSE_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { usePanelTabs } from '@/features/trade-scenes/contexts/panel-tabs-context'
import { useSceneVisibleArea } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import { usePanelCollapsed } from '@/features/trade-scenes/hooks/use-panel-collapsed'
import { AssemblyScreen } from '@/features/trade-scenes/ui/components/panel/assembly-screen'
import { HomeTab } from '@/features/trade-scenes/ui/components/panel/home-tab'
import { LivingTab } from '@/features/trade-scenes/ui/components/panel/living-tab'
import { PanelHeader } from '@/features/trade-scenes/ui/components/panel/panel-header'
import { PanelSubTabs } from '@/features/trade-scenes/ui/components/panel/panel-sub-tabs'
import { SavingsTab } from '@/features/trade-scenes/ui/components/panel/savings-tab'
import { ScopesAndAddons } from '@/features/trade-scenes/ui/components/panel/scopes-and-addons'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { Button } from '@/shared/components/ui/button'
import { cn } from '@/shared/lib/utils'

// The card's contents: the open tab, or the close-up while zoomed. Which tab is open lives above the stage, so the body
// can unmount up close and come back on the tab and sub-tab the rep left.
export function ScenePanel() {
  const zoom = useSceneInputs((state: TradeSceneInputs) => state.zoom)
  const { tab, subTab } = usePanelTabs()
  const { shape } = useSceneVisibleArea()
  const [, setCollapsed] = usePanelCollapsed()
  const bottom = shape === 'portrait'
  const FoldIcon = PANEL_COLLAPSE_ICONS[bottom ? 'bottom' : 'side']

  function fold(event: MouseEvent<HTMLButtonElement>) {
    const stageElement = event.currentTarget.closest('[data-stage]')
    // eslint-disable-next-line react-dom/no-flush-sync -- the knob is inert until this fold renders, and inert takes no focus
    flushSync(() => setCollapsed(true))
    stageElement?.querySelector<HTMLElement>('[data-panel-knob]')?.focus()
  }

  const foldButton = (
    <Button variant="ghost" size="icon" aria-label={PANEL_COPY.collapse} title={PANEL_COPY.collapse} className="size-11 [&_svg:not([class*='size-'])]:size-4.5" onClick={fold}>
      <FoldIcon aria-hidden />
    </Button>
  )

  if (zoom !== null) {
    return <AssemblyScreen zoom={zoom} headerAction={foldButton} />
  }

  // The scroll column's bleed matches the card's padding, so its scrollbar sits on the card's edge.
  const bleed = bottom ? undefined : '-mx-4.5 px-4.5'
  const body = subTab === 'household' || subTab === 'repairs'
    ? <LivingTab subTab={subTab} />
    : subTab === 'structure' || subTab === 'materials'
      ? <HomeTab subTab={subTab} />
      : tab === 'upgrades' ? <ScopesAndAddons /> : <SavingsTab />

  return (
    <>
      <PanelHeader compact action={foldButton} />
      {tab === 'living' || tab === 'home'
        ? <PanelSubTabs tab={tab} scrollClassName={bleed}>{body}</PanelSubTabs>
        : <div className={cn(PANEL_SCROLL_CLASS, bleed)}>{body}</div>}
    </>
  )
}
