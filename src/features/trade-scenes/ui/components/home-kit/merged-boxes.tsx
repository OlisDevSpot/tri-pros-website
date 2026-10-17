'use client'

import type { BoxSpec } from '@/features/trade-scenes/types'

import { mergeBoxes } from '@/features/trade-scenes/lib/merge-boxes'
import { useOwnedGeometry } from '@/shared/components/scene/hooks/use-owned-geometry'

interface MergedBoxesProps {
  // Callers pass a memoized or module-level list: a new array rebuilds the geometry.
  boxes: readonly BoxSpec[]
  color: string
  radius?: number
  roughness?: number
  metalness?: number
  emissive?: string
  emissiveIntensity?: number
  opacity?: number
  castShadow?: boolean
  receiveShadow?: boolean
}

export function MergedBoxes({ boxes, color, radius = 0, roughness = 0.9, metalness = 0, emissive, emissiveIntensity = 0, opacity = 1, castShadow = false, receiveShadow = false }: MergedBoxesProps) {
  const geometry = useOwnedGeometry(() => mergeBoxes(boxes, radius), [boxes, radius])
  return (
    <mesh geometry={geometry} castShadow={castShadow} receiveShadow={receiveShadow}>
      <meshStandardMaterial
        color={color}
        roughness={roughness}
        metalness={metalness}
        emissive={emissive ?? '#000000'}
        emissiveIntensity={emissiveIntensity}
        transparent={opacity < 1}
        opacity={opacity}
        depthWrite={opacity >= 1}
      />
    </mesh>
  )
}
