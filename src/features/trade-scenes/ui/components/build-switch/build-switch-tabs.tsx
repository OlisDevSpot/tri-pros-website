'use client'

import type { KeyboardEvent } from 'react'
import type { PanelTab, TradeSceneInputs } from '@/features/trade-scenes/types'

import { motion } from 'motion/react'

import { BUILD_SWITCH } from '@/features/trade-scenes/constants/build-switch'
import { PANEL_TAB_LABELS, SCENE_VIEW_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { BUILD_TABS } from '@/features/trade-scenes/constants/panel-tabs'
import { PANEL_TAB_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { usePanelTabs } from '@/features/trade-scenes/contexts/panel-tabs-context'
import { useGlide } from '@/features/trade-scenes/hooks/use-glide'
import { cn } from '@/shared/lib/utils'

interface BuildSwitchTabsProps {
  build: TradeSceneInputs['view']
  // The open build's set sits in the middle; the other waits beyond its own end, out of reach.
  open: boolean
  // Where the set rests in the middle when open: the middle is laid out at the wider set's width, and a narrower set sits
  // centred in it. Null until both sets are measured.
  rest: number | null
  // Null up close: no tab is open while the card shows the close-up.
  selected: PanelTab | null
  compact: boolean
  onPress: (tab: PanelTab) => void
}

// Arrows only move between the two: pressing the open tab folds the card, so it must never happen by focus alone.
function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  const tabs = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
  const at = tabs.indexOf(document.activeElement as HTMLButtonElement)
  const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : step === undefined || at < 0 ? null : (at + step + tabs.length) % tabs.length
  if (next !== null) {
    event.preventDefault()
    tabs[next]?.focus()
  }
}

export function BuildSwitchTabs({ build, open, rest, selected, compact, onPress }: BuildSwitchTabsProps) {
  const tabs = BUILD_TABS[build]
  const { ids } = usePanelTabs()
  // Up close the card shows the close-up, not a tab's panel, so no tab claims it.
  const controls = open && selected !== null ? ids.panel : undefined
  const away = build === 'existing' ? -BUILD_SWITCH.setSlidePx : BUILD_SWITCH.setSlidePx
  const x = useGlide(rest === null ? null : rest + (open ? 0 : away))
  const opacity = useGlide(open ? 1 : 0)
  return (
    <motion.div
      role="tablist"
      aria-label={SCENE_VIEW_LABELS[build]}
      data-build-tabs={build}
      inert={!open}
      onKeyDown={moveFocus}
      style={{ x, opacity }}
      // Max-content wide, so each set measures its own tabs whatever the middle is laid out at.
      className={cn('absolute inset-y-0 left-0 flex w-max items-center gap-0.5 px-1', !open && 'pointer-events-none')}
    >
      {tabs.map((tab, index) => {
        const Icon = PANEL_TAB_ICONS[tab]
        const isSelected = tab === selected
        return (
          <button
            key={tab}
            type="button"
            role="tab"
            id={ids.tab(tab)}
            aria-selected={isSelected}
            aria-controls={controls}
            // With none open (up close) the first tab takes the stop, so the set is still one Tab key away.
            tabIndex={isSelected || (selected === null && index === 0) ? 0 : -1}
            onClick={() => onPress(tab)}
            className={cn(
              'relative inline-flex h-7.5 shrink-0 items-center gap-1.25 rounded-full px-2.5 text-sm font-bold whitespace-nowrap text-muted-foreground outline-none after:absolute after:inset-x-0 after:-inset-y-1.75 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-selected:text-foreground',
              build === 'proposed' && 'aria-selected:text-primary-foreground',
            )}
          >
            {!compact && <Icon aria-hidden className="size-3.75" />}
            {PANEL_TAB_LABELS[tab]}
          </button>
        )
      })}
    </motion.div>
  )
}
