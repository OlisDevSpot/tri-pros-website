'use client'

import { motion, useReducedMotion } from 'motion/react'

import { PANEL_TAB_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'
import { usePanelTabs } from '@/features/trade-scenes/contexts/panel-tabs-context'
import { useSceneVisibleArea } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import { usePanelCollapsed } from '@/features/trade-scenes/hooks/use-panel-collapsed'
import { ScenePanel } from '@/features/trade-scenes/ui/components/panel/scene-panel'
import { SCENE_MOTION } from '@/shared/components/scene/constants/scene-motion'
import { cn } from '@/shared/lib/utils'

// Past the stage edge by the shadow's reach too, so nothing of the card shows while it is folded.
const SHADOW_REACH = 40

export function SceneCard() {
  const { tab } = usePanelTabs()
  const { shape, stage } = useSceneVisibleArea()
  const [collapsed] = usePanelCollapsed()
  const reduceMotion = useReducedMotion()
  const { card, bottomCard } = SCENE_LAYOUT
  const bottom = shape === 'portrait'
  const width = shape === 'narrow' ? card.narrowWidth : card.width
  const height = Math.round(stage.height * bottomCard.share)

  return (
    <motion.aside
      aria-label={PANEL_TAB_LABELS[tab]}
      // Folded, it stays mounted with every field as it was, out of reach and off the stage.
      inert={collapsed}
      initial={false}
      animate={bottom
        ? { x: 0, y: collapsed ? height + bottomCard.gap + SHADOW_REACH : 0 }
        : { x: collapsed ? -(card.gap + width + SHADOW_REACH) : 0, y: 0 }}
      transition={reduceMotion ? { duration: 0 } : SCENE_MOTION.transition}
      style={bottom
        ? { left: bottomCard.gap, right: bottomCard.gap, bottom: bottomCard.gap, height }
        : { left: card.gap, top: card.gap, bottom: card.gap, width }}
      // The frame carries the shadow and the clip inside it the overflow, so the shadow is never clipped.
      className={cn('absolute z-10 shadow-lg', bottom ? 'rounded-2xl' : 'rounded-[14px]')}
    >
      <div className={cn('surface-overlay flex h-full flex-col overflow-hidden border bg-popover', bottom ? 'gap-3 rounded-2xl px-5 pt-4' : 'gap-3.5 rounded-[14px] px-4.5 pt-4.5')}>
        <ScenePanel />
      </div>
    </motion.aside>
  )
}
