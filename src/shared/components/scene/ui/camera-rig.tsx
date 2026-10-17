'use client'

import type { ComponentRef } from 'react'
import type { PerspectiveCamera } from 'three'
import type { CameraFraming } from '@/shared/components/scene/types'

import { OrbitControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useRef } from 'react'

import { useEased } from '@/shared/components/scene/hooks/use-eased'
import { widenFovForAspect } from '@/shared/components/scene/lib/widen-fov-for-aspect'

interface CameraRigProps {
  framing: CameraFraming
  orbit: { minDistance: number, maxDistance: number, maxPolarAngle: number }
}

export function CameraRig({ framing, orbit }: CameraRigProps) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const camera = useThree(state => state.camera) as PerspectiveCamera
  const aspect = useThree(state => state.size.width / Math.max(state.size.height, 1))
  const fov = widenFovForAspect(framing.fov, aspect)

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
  useEased(fov, (value) => {
    camera.fov = value
    camera.updateProjectionMatrix()
  }, () => camera.fov)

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
