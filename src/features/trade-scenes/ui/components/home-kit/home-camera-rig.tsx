'use client'

import type { CameraFraming } from '@/shared/components/scene/types'

import { useThree } from '@react-three/fiber'

import { HOME_ORBIT } from '@/features/trade-scenes/constants/home-geometry'
import { homeFramingFor } from '@/features/trade-scenes/lib/home-framing-for'
import { CameraRig } from '@/shared/components/scene/ui/camera-rig'

interface HomeCameraRigProps {
  // The anchor's framing while zoomed; null shows the home.
  zoomFraming: CameraFraming | null
}

// Inside the canvas because the home's view depends on the canvas shape, which only the canvas knows. The canvas is
// measured before its children mount, so the first framing is already the right one and the scene opens framed.
export function HomeCameraRig({ zoomFraming }: HomeCameraRigProps) {
  const aspect = useThree(state => state.size.width / Math.max(state.size.height, 1))
  return <CameraRig framing={zoomFraming ?? homeFramingFor(aspect)} orbit={HOME_ORBIT} />
}
