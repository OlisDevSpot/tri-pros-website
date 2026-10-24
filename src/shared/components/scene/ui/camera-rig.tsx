'use client'

import type { ComponentRef } from 'react'
import type { PerspectiveCamera } from 'three'
import type { CameraFraming, VisibleArea } from '@/shared/components/scene/types'

import { OrbitControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'

import { SCENE_MOTION } from '@/shared/components/scene/constants/scene-motion'
import { useEased } from '@/shared/components/scene/hooks/use-eased'
import { useTweened } from '@/shared/components/scene/hooks/use-tweened'
import { widenFovForAspect } from '@/shared/components/scene/lib/widen-fov-for-aspect'

interface CameraRigProps {
  framing: CameraFraming
  orbit: { minDistance: number, maxDistance: number, maxPolarAngle: number }
  // The part of the canvas nothing covers; the camera frames that part, as if it were the whole canvas.
  visibleArea?: VisibleArea
}

type AreaFractions = readonly [left: number, right: number, bottom: number]

const WHOLE_CANVAS: AreaFractions = [0, 0, 0]

// A cover that leaves nothing visible would divide by zero; frame a sliver instead.
const MIN_SHARE = 1e-6

// The canvas itself never resizes for what covers it: shifting the frustum keeps the scene drawn under the cover while
// the framing centres in what is left, and the lens widens for that part's shape, not the canvas's.
function frameVisibleArea(camera: PerspectiveCamera, size: { width: number, height: number }, [left, right, bottom]: AreaFractions, baseFov: number) {
  const { width, height } = size
  const visibleW = width * Math.max(1 - left - right, MIN_SHARE)
  const visibleH = Math.max(height, 1) * Math.max(1 - bottom, MIN_SHARE)
  camera.fov = widenFovForAspect(baseFov, visibleW / visibleH)
  if (left === 0 && right === 0 && bottom === 0) {
    // clearViewOffset leaves the visible area's aspect behind.
    camera.aspect = width / Math.max(height, 1)
    camera.clearViewOffset()
    return
  }
  camera.setViewOffset(visibleW, visibleH, -left * width, 0, width, height)
}

export function CameraRig({ framing, orbit, visibleArea }: CameraRigProps) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const camera = useThree(state => state.camera) as PerspectiveCamera
  const invalidate = useThree(state => state.invalidate)
  const get = useThree(state => state.get)
  // The numbers, not the size object, which R3F rebuilds when the canvas only moves.
  const width = useThree(state => state.size.width)
  const height = useThree(state => state.size.height)
  const area: AreaFractions = visibleArea ? [visibleArea.left, visibleArea.right, visibleArea.bottom] : WHOLE_CANVAS

  // Each eased value stops writing once settled, so the user's orbit is theirs until the framing changes again; the
  // seeds start a glide from the live camera so it never snaps back to the previous framing first.
  const stopPosition = useEased(framing.position, (value) => {
    camera.position.set(value[0], value[1], value[2])
    controls.current?.update()
  }, () => [camera.position.x, camera.position.y, camera.position.z])
  const stopTarget = useEased(framing.target, (value) => {
    controls.current?.target.set(value[0], value[1], value[2])
    controls.current?.update()
  }, () => {
    const live = controls.current?.target
    return live ? [live.x, live.y, live.z] : framing.target
  })
  // The lens is the framing's fov widened for the visible area, and its two halves keep separate clocks: the fov glides
  // with the camera, the area with the card. Each keeps what it last applied, and either one frames from both.
  const baseFov = useRef(framing.fov)
  const applied = useRef<AreaFractions>(WHOLE_CANVAS)
  useEased(framing.fov, (value) => {
    baseFov.current = value
    frameVisibleArea(camera, get().size, applied.current, value)
  })

  // On the curve and clock the card slides by, so the house and the card move as one. Only the view shifts, never the
  // camera, so a fold keeps the user's orbit.
  useTweened(area, (value) => {
    if (!visibleArea) {
      return
    }
    applied.current = value
    frameVisibleArea(camera, get().size, value, baseFov.current)
  }, SCENE_MOTION.transition)
  // R3F resets the camera's aspect on every canvas resize, which would stretch the view until the area next changes; the
  // lens widens for the new shape with the canvas, not after it.
  useLayoutEffect(() => {
    frameVisibleArea(camera, { width, height }, applied.current, baseFov.current)
    invalidate()
  }, [camera, width, height, invalidate])
  // A rig that stops being given an area hands back the whole canvas once, and nothing re-applies the old offset.
  const framesArea = visibleArea !== undefined
  useLayoutEffect(() => {
    if (!framesArea && applied.current !== WHOLE_CANVAS) {
      applied.current = WHOLE_CANVAS
      frameVisibleArea(camera, { width, height }, WHOLE_CANVAS, baseFov.current)
      invalidate()
    }
  }, [framesArea, camera, width, height, invalidate])

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableDamping
      minDistance={orbit.minDistance}
      maxDistance={orbit.maxDistance}
      maxPolarAngle={orbit.maxPolarAngle}
      // A drag mid-glide is the user taking the camera; the glide would otherwise pull it back. The fov ease keeps going, since
      // the drag never sets the fov.
      onStart={() => {
        stopPosition()
        stopTarget()
      }}
    />
  )
}
