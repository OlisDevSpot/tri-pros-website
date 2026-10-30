'use client'

import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'

import { SCENE_GESTURES } from '@/shared/components/scene/constants/scene-gestures'
import { useSceneCamera } from '@/shared/components/scene/contexts/scene-camera-context'

// Drawn in the scene's overlay, which shares the canvas's box, so the mark's canvas-relative pixels place it as they are.
export function TapRing() {
  const tapMark = useSceneCamera(state => state.tapMark)
  const reduceMotion = useReducedMotion()
  const [doneAt, setDoneAt] = useState<number | null>(null)

  useEffect(() => {
    if (!tapMark) {
      return
    }
    const timer = setTimeout(() => setDoneAt(tapMark.at), SCENE_GESTURES.tapRingMs)
    return () => clearTimeout(timer)
  }, [tapMark])

  if (!tapMark || doneAt === tapMark.at) {
    return null
  }
  return (
    <motion.div
      key={tapMark.at}
      aria-hidden
      className="pointer-events-none absolute size-11 rounded-full border-2 border-on-media ring-1 ring-scrim/60"
      style={{ left: tapMark.x, top: tapMark.y, x: '-50%', y: '-50%' }}
      initial={reduceMotion ? false : { scale: 0.4, opacity: 1 }}
      animate={reduceMotion ? undefined : { scale: 1, opacity: 0 }}
      transition={{ duration: SCENE_GESTURES.tapRingMs / 1000, ease: 'easeOut' }}
    />
  )
}
