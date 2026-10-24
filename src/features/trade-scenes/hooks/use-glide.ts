'use client'

import type { MotionValue } from 'motion/react'

import { animate, useMotionValue, useReducedMotion } from 'motion/react'
import { useLayoutEffect, useRef } from 'react'

import { SCENE_MOTION } from '@/shared/components/scene/constants/scene-motion'

// The first known target lands as it is before the first paint, so nothing slides in on load; after that the value moves
// on the scene's timing from wherever it stands. A null target (not measured yet, or nothing to mark) holds it still.
export function useGlide(target: number | null): MotionValue<number> {
  const reduceMotion = useReducedMotion()
  const value = useMotionValue(target ?? 0)
  const placedRef = useRef(false)

  useLayoutEffect(() => {
    if (target === null) {
      return
    }
    // A move that should not be seen still goes through animate, never jump: a template built on this value
    // (useMotionTemplate, useTransform) drops its subscription during every commit that re-renders it and takes it back in
    // its own layout effect, so a jump made here can land while nobody is listening. An instant animation applies on the
    // next frame, after the commit and before paint.
    // Placed only once the value has landed: a placement stopped before its frame (Strict Mode runs every effect twice)
    // must still land instantly next time, not slide in.
    const placed = () => {
      placedRef.current = true
    }
    const instant = !placedRef.current || reduceMotion
    const controls = animate(value, target, instant ? { duration: 0, onComplete: placed } : SCENE_MOTION.transition)
    return () => controls.stop()
  }, [target, reduceMotion, value])

  return value
}
