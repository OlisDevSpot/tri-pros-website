'use client'

import type { ReactNode } from 'react'

import { motion, useReducedMotion } from 'motion/react'

import { SCENE_LOAD } from '@/features/trade-scenes/constants/scene-load'
import { useSceneLoad } from '@/features/trade-scenes/contexts/scene-load-context'
import { BRAND_EASE } from '@/shared/constants/motion'

interface ArriveWithColourInProps {
  children: ReactNode
}

// Mounted as soon as the stage is measured, which lands in the middle of the 3D code's first long task, so popping in there
// jumps; held invisible until the handover, they fade in with the house on the compositor instead. While loading the wrapper
// spans the stage so it fades as one layer (the stage is inert, so it takes no taps); at live it becomes `contents`, so it
// never covers the canvas and nothing it holds remounts, and a load cut short shows them at once.
export function ArriveWithColourIn({ children }: ArriveWithColourInProps) {
  const phase = useSceneLoad(state => state.phase)
  const reduced = useReducedMotion() ?? false
  const live = phase === 'live'
  const transition = live
    ? { duration: 0 }
    : { duration: (reduced ? SCENE_LOAD.reducedFadeMs : SCENE_LOAD.colourInMs) / 1000, ease: BRAND_EASE }

  return (
    <motion.div
      className={live ? 'contents' : 'absolute inset-0'}
      initial={false}
      animate={{ opacity: live || phase === 'handover' ? 1 : 0 }}
      transition={transition}
    >
      {children}
    </motion.div>
  )
}
