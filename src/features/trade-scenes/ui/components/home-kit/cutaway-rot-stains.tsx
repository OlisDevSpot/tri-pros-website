'use client'

import type { CanvasTexture } from 'three'
import type { CutawayRotSpot } from '@/features/trade-scenes/types'

import { CUTAWAY_FLOW_COLORS } from '@/features/trade-scenes/constants/home-palette'
import { CUTAWAY_ROT } from '@/features/trade-scenes/constants/look-inside'
import { BLUEPRINT_OMIT_TAG } from '@/features/trade-scenes/constants/scene-load'
import { rotStainBoxes } from '@/features/trade-scenes/lib/rot-stain-boxes'
import { createRotStainTexture } from '@/features/trade-scenes/ui/lib/create-rot-stain-texture'
import { mergeBoxes } from '@/features/trade-scenes/ui/lib/merge-boxes'
import { tintVertices } from '@/features/trade-scenes/ui/lib/vertex-tinted-geometry'
import { useOwnedGeometry } from '@/shared/components/scene/hooks/use-owned-geometry'
import { ignoreRaycast } from '@/shared/components/scene/lib/ignore-raycast'

interface CutawayRotStainsProps {
  // Callers pass a memoized list: a new array rebuilds the geometry.
  spots: readonly CutawayRotSpot[]
  thermal: boolean
}

// three sorts see-through meshes by this before their depth, as the paint stains do, so a step fading never blends over them.
const STAIN_ORDER = 1

// One shape for every rot stain, drawn on first use because the canvas only exists in the browser.
let texture: CanvasTexture | null = null
function rotStainTexture(): CanvasTexture {
  texture ??= createRotStainTexture()
  return texture
}

// The rot still in the wood, as see-through water stains lying on its faces, in one draw. Their strength rides in the vertex
// colour and the material matches the paint stains', so they share its program. They step aside under the Thermal lens and stay
// out of the blueprint, as the paint stains do, and a tap passes through them to the part.
export function CutawayRotStains({ spots, thermal }: CutawayRotStainsProps) {
  const geometry = useOwnedGeometry(() => tintVertices(mergeBoxes(rotStainBoxes(spots)), CUTAWAY_FLOW_COLORS.rot, 0, 1, CUTAWAY_ROT.stain.alpha), [spots])
  return (
    <group visible={!thermal} userData={BLUEPRINT_OMIT_TAG}>
      <mesh geometry={geometry} raycast={ignoreRaycast} renderOrder={STAIN_ORDER} receiveShadow>
        <meshStandardMaterial vertexColors alphaMap={rotStainTexture()} transparent depthWrite={false} roughness={1} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
    </group>
  )
}
