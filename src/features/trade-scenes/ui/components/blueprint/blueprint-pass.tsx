'use client'

import type { BlueprintEdgePass } from '@/features/trade-scenes/ui/lib/blueprint-edge-pass'

import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'

import { useSceneLoadApi, useSceneLoadLines } from '@/features/trade-scenes/contexts/scene-load-context'
import { useSceneVisibleArea } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import { advanceSceneLoad } from '@/features/trade-scenes/lib/create-scene-load'
import { createBlueprintEdgePass, drawBlueprint } from '@/features/trade-scenes/ui/lib/blueprint-edge-pass'
import { copyBlueprintLines } from '@/features/trade-scenes/ui/lib/copy-blueprint-lines'
import { SCENE_MOTION } from '@/shared/components/scene/constants/scene-motion'

// Priority 1 holds R3F's own render, and mounted before the ready signal its frame runs first, so the copy is taken before
// a real frame can overwrite the drawing buffer.
export function BlueprintPass() {
  const store = useSceneLoadApi()
  const lines = useSceneLoadLines()
  const invalidate = useThree(state => state.invalidate)
  const width = useThree(state => state.size.width)
  const height = useThree(state => state.size.height)
  const dpr = useThree(state => state.viewport.dpr)
  // The camera frames from all of these, not the area alone: a sidebar fold moves the canvas's overhang and keeps the area.
  const { area, stage, canvasOverhang } = useSceneVisibleArea()
  const framingKey = `${area.left},${area.right},${area.bottom},${stage.width},${stage.height},${canvasOverhang}`

  const pass = useRef<BlueprintEdgePass | null>(null)
  const due = useRef(true)
  const warned = useRef(false)

  // Made in an effect, so StrictMode's second mount gets a pass of its own rather than one its first unmount disposed.
  useEffect(() => {
    const made = createBlueprintEdgePass()
    pass.current = made
    return () => {
      made.dispose()
      pass.current = null
    }
  }, [])

  // A resized canvas reallocates its drawing buffer, so the line image would be the old framing at the wrong size.
  useEffect(() => {
    due.current = true
    invalidate()
  }, [width, height, dpr, invalidate])

  // A fold keeps the canvas's size and only tweens the camera's view offset, on this clock; drawn before it settles, the
  // lines would sit where the house was.
  const lastFraming = useRef(framingKey)
  useEffect(() => {
    if (lastFraming.current === framingKey) {
      return
    }
    lastFraming.current = framingKey
    const timer = setTimeout(() => {
      due.current = true
      invalidate()
    }, SCENE_MOTION.transition.duration * 1000)
    return () => clearTimeout(timer)
  }, [framingKey, invalidate])

  useFrame(({ gl, scene, camera }) => {
    // A frame asked for by a layout effect can come before the pass is made; the capture waits for the next.
    const made = pass.current
    if (!due.current || !made) {
      return
    }
    due.current = false
    const warn = (reason: unknown) => {
      if (!warned.current) {
        warned.current = true
        console.warn('The blueprint lines could not be drawn; the scene loads without them.', reason)
      }
    }
    try {
      const canvas = lines.current
      if (!canvas) {
        throw new Error('the lines canvas is not mounted')
      }
      drawBlueprint(gl, scene, camera, made)
      if (!copyBlueprintLines(canvas, gl.domElement)) {
        warn('no 2D context for the lines canvas')
      }
    }
    catch (error) {
      warn(error)
    }
    advanceSceneLoad(store, 'drawing')
  }, 1)

  return null
}
