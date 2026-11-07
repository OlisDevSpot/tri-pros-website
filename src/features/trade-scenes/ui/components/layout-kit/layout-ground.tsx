'use client'

import type { ThreeElements } from '@react-three/fiber'
import type { ResolvedLayout, WeatherSky } from '@/features/trade-scenes/types'

import { useEffect, useMemo } from 'react'

import { createLawnTexture } from '@/features/trade-scenes/ui/lib/create-lawn-texture'
import { groundStripGeometry } from '@/features/trade-scenes/ui/lib/ground-strip-geometry'
import { useOwnedGeometry } from '@/shared/components/scene/hooks/use-owned-geometry'

export type GroundHandlers = Pick<ThreeElements['mesh'], 'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel' | 'onClick'>

interface LayoutGroundProps {
  ground: WeatherSky['ground']
  resolved: ResolvedLayout
  handlers?: GroundHandlers | null
}

// Wider than the sky dome, so the ground runs out under the fog and never shows an edge.
const HALF_WIDTH = 140
const TILE_METRES = 4

export function LayoutGround({ ground, resolved, handlers }: LayoutGroundProps) {
  const geometry = useOwnedGeometry(() => groundStripGeometry(resolved.groundRows, HALF_WIDTH, TILE_METRES), [resolved.groundRows])
  const lawn = useMemo(createLawnTexture, [])
  useEffect(() => () => lawn.dispose(), [lawn])

  // The lawn carries its own green; the weather only tints it, and wets it through the roughness.
  return (
    <mesh geometry={geometry} receiveShadow {...handlers}>
      <meshStandardMaterial map={lawn} color={ground.color} roughness={ground.roughness} />
    </mesh>
  )
}
