'use client'

import type { MotionValue } from 'motion/react'

import { animate, useMotionValue, useReducedMotion } from 'motion/react'
import { useLayoutEffect, useRef } from 'react'

import { SCENE_MOTION } from '@/shared/components/scene/constants/scene-motion'

// The first known target lands before the first paint as it is, so nothing slides in on load; after that the value moves
// on the scene's timing from wherever it stands. A null target (not measured yet, or nothing to mark) holds it still.
export function useGlide(target: number | null): MotionValue<number> {
  const reduceMotion = useReducedMotion()
  const value = useMotionValue(target ?? 0)
  const placedRef = useRef(false)

  useLayoutEffect(() => {
    if (target === null) {
      return
    }
    if (!placedRef.current) {
      placedRef.current = true
      value.jump(target)
      return
    }
    if (reduceMotion) {
      // Not jumped here: jumped inside the commit, the change never reached the DOM until some later frame (motion seems
      // to drop a render asked for in the same tick a re-rendered element asked for one). A microtask still lands before paint.
      queueMicrotask(() => value.jump(target))
      return
    }
    const controls = animate(value, target, SCENE_MOTION.transition)
    return () => controls.stop()
  }, [target, reduceMotion, value])

  return value
}
