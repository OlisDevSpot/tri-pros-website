'use client'

import type { CutawayRotSpot } from '@/features/trade-scenes/types'

import { CUTAWAY_FLOW_COLORS } from '@/features/trade-scenes/constants/home-palette'
import { CUTAWAY_ROT } from '@/features/trade-scenes/constants/look-inside'
import { ignoreRaycast } from '@/shared/components/scene/lib/ignore-raycast'

interface CutawayRotPatchProps {
  spot: CutawayRotSpot
}

// A dark rot stain where the rain crosses a wood part it soaks, wider the more it soaks, on the part's step. It takes no
// tap, so a tap on the step reaches the part under it.
export function CutawayRotPatch({ spot }: CutawayRotPatchProps) {
  const radius = CUTAWAY_ROT.radius * spot.soaked
  return (
    <group position={[...spot.position]} rotation={[spot.tilt, 0, 0]}>
      <mesh raycast={ignoreRaycast}>
        <cylinderGeometry args={[radius, radius, spot.thickness, CUTAWAY_ROT.segments]} />
        <meshStandardMaterial color={CUTAWAY_FLOW_COLORS.rot} roughness={1} />
      </mesh>
    </group>
  )
}
