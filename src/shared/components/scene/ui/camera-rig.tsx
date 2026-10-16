'use client'

import type { ComponentRef } from 'react'
import type { PerspectiveCamera } from 'three'
import type { CameraFraming } from '@/shared/components/scene/types'

import { OrbitControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useRef } from 'react'

import { useEased } from '@/shared/components/scene/hooks/use-eased'

interface CameraRigProps {
  framing: CameraFraming
  orbit: { minDistance: number, maxDistance: number, maxPolarAngle: number }
}

const LANDSCAPE_ASPECT = 4 / 3

export function CameraRig({ framing, orbit }: CameraRigProps) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const camera = useThree(state => state.camera) as PerspectiveCamera
  const aspect = useThree(state => state.size.width / Math.max(state.size.height, 1))
  // A narrow canvas would crop the home's width, so the lens widens until the same breadth fits.
  const fov = framing.fov / Math.min(1, aspect / LANDSCAPE_ASPECT)

  // Each eased value stops writing once settled, so the user's orbit is theirs until the framing changes again.
  useEased(framing.position, (value) => {
    camera.position.set(value[0], value[1], value[2])
    controls.current?.update()
  })
  useEased(framing.target, (value) => {
    controls.current?.target.set(value[0], value[1], value[2])
    controls.current?.update()
  })
  useEased(fov, (value) => {
    camera.fov = value
    camera.updateProjectionMatrix()
  })

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableDamping
      minDistance={orbit.minDistance}
      maxDistance={orbit.maxDistance}
      maxPolarAngle={orbit.maxPolarAngle}
    />
  )
}
