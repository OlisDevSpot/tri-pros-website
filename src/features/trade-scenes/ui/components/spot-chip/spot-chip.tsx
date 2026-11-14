'use client'

import type { HomeSystemId } from '@/features/trade-scenes/types'

import { motion, useReducedMotion } from 'motion/react'

import { CONTROLS_CLASSES } from '@/features/trade-scenes/constants/controls-classes'
import { CONTROLS_EASE, SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'
import { SpotChipHead } from '@/features/trade-scenes/ui/components/spot-chip/spot-chip-head'

interface SpotChipProps {
  system: HomeSystemId
  // From the point to the chip's near corner.
  offset: { left: number, top: number }
  // Which way the chip stands from the point; a chip left of it hangs from its right edge, so the gap holds at any width.
  side: 'right' | 'left' | 'below'
}

export function SpotChip({ system, offset, side }: SpotChipProps) {
  const reduced = useReducedMotion()
  const { enterMs, slide } = SCENE_LAYOUT.spotChip
  const from = side === 'right' ? -slide : side === 'left' ? slide : 0
  return (
    <div className="absolute" style={{ left: offset.left, top: offset.top }}>
      <motion.div
        data-spot-chip-surface={system}
        initial={reduced ? false : { opacity: 0, x: from }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: enterMs / 1000, ease: CONTROLS_EASE }}
        className={`${CONTROLS_CLASSES.spotChip} ${side === 'left' ? 'right-0' : 'left-0'}`}
      >
        <SpotChipHead system={system} />
      </motion.div>
    </div>
  )
}
