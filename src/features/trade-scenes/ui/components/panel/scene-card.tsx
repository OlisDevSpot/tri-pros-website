'use client'

import type { CSSProperties } from 'react'
import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { motion, useReducedMotion } from 'motion/react'

import { PANEL_COPY, PANEL_TAB_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'
import { usePanelTabs } from '@/features/trade-scenes/contexts/panel-tabs-context'
import { useSceneVisibleArea } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import { usePanelCollapsed } from '@/features/trade-scenes/hooks/use-panel-collapsed'
import { ScenePanel } from '@/features/trade-scenes/ui/components/panel/scene-panel'
import { SCENE_MOTION } from '@/shared/components/scene/constants/scene-motion'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { cn } from '@/shared/lib/utils'

export function SceneCard() {
  const { tab } = usePanelTabs()
  const zoomed = useSceneInputs((state: TradeSceneInputs) => state.zoom !== null)
  const { shape, stage } = useSceneVisibleArea()
  const [collapsed] = usePanelCollapsed()
  const reduceMotion = useReducedMotion()
  const { card, bottomCard, shadowReach } = SCENE_LAYOUT
  const bottom = shape === 'portrait'
  const width = shape === 'narrow' ? card.narrowWidth : card.width
  const height = Math.round(stage.height * bottomCard.share)

  return (
    <motion.aside
      aria-label={zoomed ? PANEL_COPY.closeUp : PANEL_TAB_LABELS[tab]}
      // Folded, it stays mounted with every field as it was, out of reach and off the stage.
      inert={collapsed}
      initial={false}
      animate={bottom
        ? { x: 0, y: collapsed ? height + bottomCard.gap + shadowReach : 0 }
        : { x: collapsed ? -(card.gap + width + shadowReach) : 0, y: 0 }}
      transition={reduceMotion ? { duration: 0 } : SCENE_MOTION.transition}
      style={bottom
        ? { left: bottomCard.gap, right: bottomCard.gap, bottom: bottomCard.gap, height }
        : { left: card.gap, top: card.gap, bottom: card.gap, width }}
      // The frame carries the shadow and the clip inside it the overflow, so the shadow is never clipped.
      className={cn('absolute z-10 shadow-lg', bottom ? 'rounded-2xl' : 'rounded-[14px]')}
    >
      {/* A card on the stage's ground, so the fields and controls in it take their rungs from the card's; the scroll
          columns inside bleed by the padding set here. */}
      <div
        style={{ '--panel-padding': `${bottom ? bottomCard.padding : card.padding}px` } as CSSProperties}
        className={cn('flex h-full flex-col overflow-hidden border bg-card px-(--panel-padding)', bottom ? 'rounded-2xl pt-4' : 'rounded-[14px] pt-(--panel-padding)')}
      >
        <ScenePanel />
      </div>
    </motion.aside>
  )
}
