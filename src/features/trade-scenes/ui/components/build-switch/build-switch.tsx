'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import { useLayoutEffect, useRef, useState } from 'react'

import { BUILD_SWITCH_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'
import { usePanelTabs } from '@/features/trade-scenes/contexts/panel-tabs-context'
import { useSceneVisibleArea } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import { BuildSwitchEnd } from '@/features/trade-scenes/ui/components/build-switch/build-switch-end'
import { BuildSwitchTabs } from '@/features/trade-scenes/ui/components/build-switch/build-switch-tabs'
import { SCENE_MOTION } from '@/shared/components/scene/constants/scene-motion'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { cn } from '@/shared/lib/utils'

interface BuildSwitchProps {
  compact: boolean
}

interface Span {
  x: number
  width: number
}

interface Placement {
  bar: number
  spotlight: Span | null
  lozenge: Span | null
}

const UNPLACED: Placement = { bar: 0, spotlight: null, lozenge: null }

function spanIn(bar: HTMLElement, from: Element | null, to: Element | null = from): Span | null {
  if (from === null || to === null) {
    return null
  }
  const origin = bar.getBoundingClientRect().left + bar.clientLeft
  const left = from.getBoundingClientRect().left
  return { x: left - origin, width: to.getBoundingClientRect().right - left }
}

function samePlacement(a: Placement, b: Placement): boolean {
  const same = (s: Span | null, t: Span | null) => s === t || (s !== null && t !== null && s.x === t.x && s.width === t.width)
  return a.bar === b.bar && same(a.spotlight, b.spotlight) && same(a.lozenge, b.lozenge)
}

export function BuildSwitch({ compact }: BuildSwitchProps) {
  const view = useSceneInputs((state: TradeSceneInputs) => state.view)
  const zoomed = useSceneInputs((state: TradeSceneInputs) => state.zoom !== null)
  const { tab, pressTab, pressBuild } = usePanelTabs()
  const { area, stage } = useSceneVisibleArea()
  const reduceMotion = useReducedMotion()
  const barRef = useRef<HTMLDivElement>(null)
  const placedRef = useRef(false)
  const [placement, setPlacement] = useState<Placement>(UNPLACED)
  const shift = useMotionValue(0)
  const selected = zoomed ? null : tab

  // The spotlight and the lozenge are read off the buttons they sit under, so a label's width (or a late font) never
  // leaves them short.
  useLayoutEffect(() => {
    const bar = barRef.current
    if (bar === null) {
      return
    }
    const place = () => {
      const end = bar.querySelector(`[data-build-end="${view}"]`)
      const middle = bar.querySelector('[data-build-middle]')
      const next: Placement = {
        bar: bar.offsetWidth,
        spotlight: view === 'existing' ? spanIn(bar, end, middle) : spanIn(bar, middle, end),
        lozenge: spanIn(bar, bar.querySelector(`[data-build-tabs="${view}"] [aria-selected="true"]`)),
      }
      // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect -- read off the laid-out buttons, before paint
      setPlacement(current => samePlacement(current, next) ? current : next)
    }
    place()
    const observer = new ResizeObserver(place)
    observer.observe(bar)
    return () => observer.disconnect()
  }, [view, selected, compact])

  // Centred over the scene the card and dock leave uncovered, but never under the card: a narrow stage's visible area
  // can be slimmer than the bar.
  const { card, buildSwitch } = SCENE_LAYOUT
  const half = placement.bar / 2
  const centred = (area.left - area.right) / 2
  const clearOfCard = area.left + card.gap + half - stage.width / 2
  const x = Math.min(Math.max(centred, clearOfCard), stage.width / 2 - card.gap - half)

  // The first placement lands before the first paint as it is, so the bar never slides in on load; after that it moves
  // with the card.
  useLayoutEffect(() => {
    if (placement.bar === 0) {
      return
    }
    if (!placedRef.current || reduceMotion) {
      placedRef.current = true
      shift.set(x)
      return
    }
    const controls = animate(shift, x, SCENE_MOTION.transition)
    return () => controls.stop()
  }, [x, placement.bar, reduceMotion, shift])

  return (
    <motion.div className="absolute left-1/2 z-20 -translate-x-1/2" style={{ top: buildSwitch.top, x: shift }}>
      <div
        ref={barRef}
        role="group"
        aria-label={BUILD_SWITCH_COPY.label}
        data-build-switch
        style={{ height: buildSwitch.height }}
        className="relative flex items-center rounded-full border bg-card p-1 shadow-lg"
      >
        {placement.spotlight && (
          <span
            aria-hidden
            className={cn(
              'absolute inset-y-1 left-0 rounded-full ring-1 ring-inset',
              view === 'existing' ? 'bg-muted ring-control-border' : 'bg-control-selected ring-(--presentation-accent)/35',
            )}
            style={{ width: placement.spotlight.width, transform: `translateX(${placement.spotlight.x}px)` }}
          />
        )}
        {placement.lozenge && (
          <span
            aria-hidden
            className={cn('absolute top-2 left-0 h-7.5 rounded-full shadow-xs', view === 'existing' ? 'bg-tab-active' : 'bg-primary')}
            style={{ width: placement.lozenge.width, transform: `translateX(${placement.lozenge.x}px)` }}
          />
        )}
        <BuildSwitchEnd build="existing" pressed={view === 'existing'} compact={compact} onPress={() => pressBuild('existing')} />
        {/* Clipped across only, so the tabs' hit areas still reach 44 px above and below the middle. */}
        <div data-build-middle className="relative h-9.5 overflow-x-clip">
          <BuildSwitchTabs build="existing" open={view === 'existing'} selected={selected} compact={compact} onPress={pressTab} />
          <BuildSwitchTabs build="proposed" open={view === 'proposed'} selected={selected} compact={compact} onPress={pressTab} />
        </div>
        <BuildSwitchEnd build="proposed" pressed={view === 'proposed'} compact={compact} onPress={() => pressBuild('proposed')} />
      </div>
    </motion.div>
  )
}
