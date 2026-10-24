'use client'

import type { MotionValue } from 'motion/react'

import { motion } from 'motion/react'

import { cn } from '@/shared/lib/utils'

interface BuildSwitchPillProps {
  // One clip for both: the fill sits 1 px inside the edge on every side, so the same insets leave a 1 px ring.
  clipPath: MotionValue<string>
  edgeClassName: string
  fillClassName: string
}

// The pill changes length by its clip, never its width. A border would be cut away wherever the clip ends, so the edge is
// a second clipped layer showing round the fill.
export function BuildSwitchPill({ clipPath, edgeClassName, fillClassName }: BuildSwitchPillProps) {
  return (
    <>
      <motion.span aria-hidden className={cn('absolute inset-0', edgeClassName)} style={{ clipPath }} />
      <motion.span aria-hidden className={cn('absolute inset-px', fillClassName)} style={{ clipPath }} />
    </>
  )
}
