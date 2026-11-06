'use client'

import type { CutawayRotSpot } from '@/features/trade-scenes/types'

import { CUTAWAY_FLOW_COLORS, HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { CUTAWAY_ROT } from '@/features/trade-scenes/constants/look-inside'
import { ignoreRaycast } from '@/shared/components/scene/lib/ignore-raycast'

interface CutawayRotPatchProps {
  spot: CutawayRotSpot
}

// A dark rot stain where the rain crosses a wood part it soaks, wider the more it soaks, on the part's step; the old deck's own
// stains are the same patch, in fresh wood where the build replaced them. It takes no tap, so a tap on the step reaches the
// part under it.
export function CutawayRotPatch({ spot }: CutawayRotPatchProps) {
  const radius = CUTAWAY_ROT.radius * spot.soaked
  const [alongRadius, upRadius] = spot.radii ?? [radius, radius]
  return (
    <group position={[...spot.position]} rotation={[spot.tilt, 0, 0]}>
      <mesh raycast={ignoreRaycast} scale={[alongRadius, 1, upRadius]}>
        <cylinderGeometry args={[1, 1, spot.thickness, CUTAWAY_ROT.segments]} />
        <meshStandardMaterial color={spot.woodReplaced ? HOME_PALETTE.woodReplaced : CUTAWAY_FLOW_COLORS.rot} roughness={1} />
      </mesh>
    </group>
  )
}
