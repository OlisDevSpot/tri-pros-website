'use client'

import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'

import { SCENE_BURST } from '@/shared/components/scene/constants/scene-burst'
import { useSceneMotion } from '@/shared/components/scene/contexts/scene-motion-context'

// Returns the burst's progress as of the last drawn frame; a caller animating from it reads it inside its own useFrame.
export function useSceneBurst(key: string): number {
  const { reducedMotion } = useSceneMotion()
  const invalidate = useThree(state => state.invalidate)
  const burst = useRef({ key, startedAt: null as number | null, progress: 0 })

  useEffect(() => {
    if (reducedMotion) {
      return
    }
    if (burst.current.key !== key) {
      burst.current = { key, startedAt: null, progress: 0 }
    }
    invalidate()
  }, [key, reducedMotion, invalidate])

  useFrame((state) => {
    if (reducedMotion || burst.current.progress >= 1) {
      return
    }
    const now = state.clock.elapsedTime
    burst.current.startedAt ??= now
    burst.current.progress = Math.min(1, (now - burst.current.startedAt) / SCENE_BURST.seconds)
    if (burst.current.progress < 1) {
      state.invalidate()
    }
  })

  return reducedMotion ? 1 : burst.current.progress
}
