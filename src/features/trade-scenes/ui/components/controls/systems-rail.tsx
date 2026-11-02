'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { motion, useReducedMotion } from 'motion/react'
import { Toolbar } from 'radix-ui'
import { useLayoutEffect, useRef } from 'react'
import { useShallow } from 'zustand/react/shallow'

import { CONTROLS_COPY, HOME_SYSTEM_LABELS, PROFILE_COPY, YEAR_BUILT_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { HOME_SYSTEM_IDS } from '@/features/trade-scenes/constants/home-systems'
import { YEAR_BUILT_ICON } from '@/features/trade-scenes/constants/scene-control-icons'
import { CONTROLS_EASE, SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'
import { useSceneControls } from '@/features/trade-scenes/contexts/scene-controls-context'
import { useSceneVisibleArea } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import { currentYear } from '@/features/trade-scenes/lib/current-year'
import { upgradeRowState } from '@/features/trade-scenes/lib/upgrade-row-state'
import { upgradeRows } from '@/features/trade-scenes/lib/upgrade-rows'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { toneClasses } from '@/shared/constants/status-tones'
import { cn } from '@/shared/lib/utils'

interface SystemsRailProps {
  id: string
}

// Year built first, as it sets what the systems start from, then each system in the order the build lists them, marked
// where the build changes it. On the phone the rail scrolls, and the system in focus is brought to its middle.
export function SystemsRail({ id }: SystemsRailProps) {
  const { focus, focusSystem } = useSceneControls()
  const { shape } = useSceneVisibleArea()
  const reduceMotion = useReducedMotion()
  const yearBuilt = useSceneInputs((state: TradeSceneInputs) => state.property.yearBuilt)
  const changed = useSceneInputs(useShallow((state: TradeSceneInputs) => upgradeRows({ property: state.property, materials: state.homeMaterials, year: currentYear() }, state.proposedScopeIds, state.efficiencyUpgrades)
    .filter(system => system.rows.some(row => upgradeRowState(row, state.proposedScopeIds, state.efficiencyUpgrades).picked !== null))
    .map(system => system.id)))
  const portrait = shape === 'portrait'
  const rail = useRef<HTMLDivElement>(null)
  const { railBottom } = SCENE_LAYOUT.controls
  const YearIcon = YEAR_BUILT_ICON
  const chip = 'inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.75 rounded-full px-3.5 text-sm font-bold whitespace-nowrap text-muted-foreground outline-none hover:text-foreground not-aria-pressed:hover:bg-hover pressed:bg-press focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:bg-muted aria-pressed:text-foreground aria-pressed:inset-ring aria-pressed:inset-ring-primary [&_svg]:size-4 [&_svg]:shrink-0'

  useLayoutEffect(() => {
    const element = rail.current!
    const pressed = element.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (portrait && pressed) {
      element.scrollLeft = pressed.offsetLeft - (element.clientWidth - pressed.offsetWidth) / 2
    }
  }, [focus, portrait])

  return (
    <Toolbar.Root asChild aria-label={CONTROLS_COPY.systems.title}>
      <motion.div
        ref={rail}
        id={id}
        data-systems-rail
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: CONTROLS_EASE }}
        style={{ bottom: portrait ? railBottom.portrait : railBottom.wide }}
        className={cn(
          'absolute z-30 flex items-center gap-1 border bg-card p-1.25 shadow-lg',
          portrait ? 'inset-x-2.5 overflow-x-auto rounded-[22px] [scrollbar-width:none]' : 'left-1/2 w-max -translate-x-1/2 rounded-full',
        )}
      >
        <Toolbar.Button
          data-rail-chip="year-built"
          aria-pressed={focus === 'year-built'}
          onClick={() => focusSystem('year-built')}
          className={cn(chip, 'text-foreground')}
        >
          <YearIcon aria-hidden />
          <span data-rail-key className={cn('font-semibold', yearBuilt === null ? toneClasses('attention').text : 'text-muted-foreground')}>
            {yearBuilt === null ? CONTROLS_COPY.systems.yearBuilt : PROFILE_COPY.yearBuilt}
          </span>
          <span data-rail-value>{yearBuilt === null ? PROFILE_COPY.unknown : YEAR_BUILT_LABELS[yearBuilt]}</span>
        </Toolbar.Button>
        <Toolbar.Separator className="mx-0.5 h-5.5 w-px shrink-0 bg-border" />
        {HOME_SYSTEM_IDS.map(system => (
          <Toolbar.Button
            key={system}
            data-rail-chip={system}
            aria-pressed={focus === system}
            onClick={() => focusSystem(system)}
            className={chip}
          >
            {changed.includes(system) && <span aria-hidden data-build-dot className="size-1.5 shrink-0 rounded-full bg-primary" />}
            {HOME_SYSTEM_LABELS[system]}
          </Toolbar.Button>
        ))}
      </motion.div>
    </Toolbar.Root>
  )
}
