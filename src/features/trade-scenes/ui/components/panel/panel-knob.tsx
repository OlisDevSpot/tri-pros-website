'use client'

import type { MouseEvent } from 'react'

import { motion, useReducedMotion } from 'motion/react'
import { flushSync } from 'react-dom'

import { PANEL_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'
import { SCENE_SHORTCUT_KEYS } from '@/features/trade-scenes/constants/scene-shortcuts'
import { useSceneVisibleArea } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import { usePanelCollapsed } from '@/features/trade-scenes/hooks/use-panel-collapsed'
import { Keycap } from '@/features/trade-scenes/ui/components/keycap'
import { SCENE_MOTION } from '@/shared/components/scene/constants/scene-motion'
import { cn } from '@/shared/lib/utils'

// What stays of the folded card: a tab on the edge it left by. It shows once the card is mostly gone, so the two never
// overlap on the way out, and leaves at once on the way back.
export function PanelKnob() {
  const [collapsed, setCollapsed] = usePanelCollapsed()
  const { shape } = useSceneVisibleArea()
  const reduceMotion = useReducedMotion()
  const { long, short, hit } = SCENE_LAYOUT.knob
  const bottom = shape === 'portrait'

  // Back to the build switch's open tab, so a key pressed next still reaches the stage.
  function unfold(event: MouseEvent<HTMLButtonElement>) {
    const stageElement = event.currentTarget.closest('[data-stage]')
    // eslint-disable-next-line react-dom/no-flush-sync -- the build switch's tab is focusable only once this unfold renders
    flushSync(() => setCollapsed(false))
    const openTab = stageElement?.querySelector<HTMLElement>('[data-build-switch] [role="tab"][aria-selected="true"]')
    const openEnd = stageElement?.querySelector<HTMLElement>('[data-build-switch] [aria-pressed="true"]')
    ;(openTab ?? openEnd)?.focus()
  }

  return (
    <motion.button
      type="button"
      data-panel-knob
      aria-label={PANEL_COPY.expand}
      title={PANEL_COPY.expand}
      aria-keyshortcuts={SCENE_SHORTCUT_KEYS.panel}
      inert={!collapsed}
      onClick={unfold}
      initial={false}
      animate={{ opacity: collapsed ? 1 : 0 }}
      transition={reduceMotion ? { duration: 0 } : { ...SCENE_MOTION.transition, delay: collapsed ? SCENE_MOTION.transition.duration / 2 : 0 }}
      style={bottom ? { height: hit } : { width: hit, height: long }}
      className={cn('group/knob absolute z-10 flex outline-none', bottom ? 'bottom-0 left-1/2 w-26 -translate-x-1/2 items-end' : 'top-1/2 left-0 -translate-y-1/2 items-center')}
    >
      <span
        style={bottom ? undefined : { width: short, height: long }}
        className={cn(
          'relative grid place-items-center border bg-card shadow-lg group-hover/knob:bg-control-hover group-focus-visible/knob:ring-[3px] group-focus-visible/knob:ring-ring/50',
          bottom ? 'h-7 w-26 rounded-t-[14px] border-b-0' : 'rounded-r-xl border-l-0',
        )}
      >
        <span className={cn('rounded-full bg-muted-foreground', bottom ? 'h-0.75 w-8.5' : 'h-6.5 w-0.75')} />
        <Keycap keyLabel={SCENE_SHORTCUT_KEYS.panel} />
      </span>
    </motion.button>
  )
}
