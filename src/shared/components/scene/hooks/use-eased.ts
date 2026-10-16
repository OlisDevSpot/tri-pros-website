'use client'

import type { EasedValue } from '@/shared/components/scene/lib/damp-value'

import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef } from 'react'

import { useSceneMotion } from '@/shared/components/scene/contexts/scene-motion-context'
import { dampValue, easeStepSeconds, isSettled } from '@/shared/components/scene/lib/damp-value'

// The scene renders on demand to spare the iPad's battery, so an easing value asks for frames until it
// settles and then stops asking; at rest the canvas draws nothing.
export function useEased<T extends EasedValue>(target: T, apply: (value: T) => void): void {
  const { reducedMotion } = useSceneMotion()
  const invalidate = useThree(state => state.invalidate)
  const current = useRef<T>(target)
  const latestApply = useRef(apply)
  const resting = useRef(true)
  const settled = useRef(false)
  useLayoutEffect(() => {
    latestApply.current = apply
  })

  const targetKey = typeof target === 'number' ? String(target) : target.join(',')
  useEffect(() => {
    resting.current = true
    settled.current = false
    invalidate()
  }, [targetKey, invalidate])

  useFrame((state, delta) => {
    if (settled.current) {
      return
    }
    const next = reducedMotion ? target : dampValue(current.current, target, easeStepSeconds(resting.current, delta))
    resting.current = false
    if (isSettled(next, target)) {
      current.current = target
      latestApply.current(target)
      resting.current = true
      settled.current = true
      return
    }
    current.current = next
    latestApply.current(next)
    state.invalidate()
  })
}
