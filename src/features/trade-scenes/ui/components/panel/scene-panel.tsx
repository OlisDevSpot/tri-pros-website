'use client'

import type { MouseEvent } from 'react'
import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { flushSync } from 'react-dom'

import { PANEL_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { PANEL_SCROLL_CLASS } from '@/features/trade-scenes/constants/panel-layout'
import { PANEL_COLLAPSE_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { SCENE_SHORTCUT_KEYS } from '@/features/trade-scenes/constants/scene-shortcuts'
import { usePanelTabs } from '@/features/trade-scenes/contexts/panel-tabs-context'
import { useSceneVisibleArea } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import { usePanelCollapsed } from '@/features/trade-scenes/hooks/use-panel-collapsed'
import { hasSubTabs, isSubTabOf } from '@/features/trade-scenes/lib/sub-tabs-of'
import { Keycap } from '@/features/trade-scenes/ui/components/keycap'
import { AssemblyScreen } from '@/features/trade-scenes/ui/components/panel/assembly-screen'
import { HomeTab } from '@/features/trade-scenes/ui/components/panel/home-tab'
import { LivingTab } from '@/features/trade-scenes/ui/components/panel/living-tab'
import { PanelHeader } from '@/features/trade-scenes/ui/components/panel/panel-header'
import { PanelSubTabs } from '@/features/trade-scenes/ui/components/panel/panel-sub-tabs'
import { SavingsTab } from '@/features/trade-scenes/ui/components/panel/savings-tab'
import { ScopesAndAddons } from '@/features/trade-scenes/ui/components/panel/scopes-and-addons'
import { foldFocusTarget } from '@/features/trade-scenes/ui/lib/panel-fold-focus'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { Button } from '@/shared/components/ui/button'
import { cn } from '@/shared/lib/utils'

// The card's contents: the open tab, or the close-up while zoomed. Which tab is open lives above the stage, so the body
// can unmount up close and come back on the tab and sub-tab the rep left.
export function ScenePanel() {
  const zoom = useSceneInputs((state: TradeSceneInputs) => state.zoom)
  const { tab, subTab, ids } = usePanelTabs()
  const { shape } = useSceneVisibleArea()
  const [, setCollapsed] = usePanelCollapsed()
  const bottom = shape === 'portrait'
  const FoldIcon = PANEL_COLLAPSE_ICONS[bottom ? 'bottom' : 'side']

  function fold(event: MouseEvent<HTMLButtonElement>) {
    const stageElement = event.currentTarget.closest('[data-stage]')
    // eslint-disable-next-line react-dom/no-flush-sync -- the knob is inert until this fold renders, and inert takes no focus
    flushSync(() => setCollapsed(true))
    foldFocusTarget(stageElement)?.focus()
  }

  const foldButton = (
    <Button variant="ghost" size="icon" aria-label={PANEL_COPY.collapse} title={PANEL_COPY.collapse} aria-keyshortcuts={SCENE_SHORTCUT_KEYS.panel} className="relative size-11 [&_svg:not([class*='size-'])]:size-4.5" onClick={fold}>
      <FoldIcon aria-hidden />
      <Keycap keyLabel={SCENE_SHORTCUT_KEYS.panel} />
    </Button>
  )

  if (zoom !== null) {
    return <AssemblyScreen zoom={zoom} headerAction={foldButton} />
  }

  const body = isSubTabOf('living', subTab)
    ? <LivingTab subTab={subTab} />
    : isSubTabOf('home', subTab)
      ? <HomeTab subTab={subTab} />
      : tab === 'upgrades' ? <ScopesAndAddons /> : <SavingsTab />

  return (
    <div role="tabpanel" id={ids.panel} aria-labelledby={ids.tab(tab)} className={cn('flex min-h-0 flex-1 flex-col', bottom ? 'gap-3' : 'gap-3.5')}>
      <PanelHeader compact action={foldButton} />
      {hasSubTabs(tab)
        ? <PanelSubTabs tab={tab}>{body}</PanelSubTabs>
        : <div className={PANEL_SCROLL_CLASS}>{body}</div>}
    </div>
  )
}
