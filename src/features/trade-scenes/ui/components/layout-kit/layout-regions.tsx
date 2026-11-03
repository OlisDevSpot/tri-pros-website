'use client'

import type { BufferGeometry } from 'three'
import type { GroundLayer, GroundMaterialId, LotLayout, ResolvedLayout } from '@/features/trade-scenes/types'

import { useEffect, useMemo } from 'react'

import { GROUND_MATERIAL_INDEX, GROUND_MATERIALS } from '@/features/trade-scenes/constants/ground-materials'
import { groundMaterialAt } from '@/features/trade-scenes/lib/ground-material-at'
import { pickLayer } from '@/features/trade-scenes/lib/pick-layer'
import { regionStripGeometry } from '@/features/trade-scenes/ui/lib/region-strip-geometry'
import { ignoreRaycast } from '@/shared/components/scene/lib/ignore-raycast'

interface LayoutRegionsProps {
  lot: LotLayout
  resolved: ResolvedLayout
  layer: GroundLayer
}

interface RegionStrip {
  id: GroundMaterialId
  geometry: BufferGeometry
}

function materialsIn(lot: LotLayout, layer: GroundLayer, mask: Uint8Array): GroundMaterialId[] {
  const values = new Set<number>()
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] !== 1) {
      values.add(pickLayer(lot, layer, i))
    }
  }
  return [...values].map(groundMaterialAt).filter((id): id is GroundMaterialId => id !== null && id !== 'sod')
}

// Sod is the base strip itself, so only the other materials lie on it. A double-tap passes through them to the ground.
export function LayoutRegions({ lot, resolved, layer }: LayoutRegionsProps) {
  const strips = useMemo<RegionStrip[]>(() => {
    const { origin, heightAt, mask } = resolved
    return materialsIn(lot, layer, mask).map((id) => {
      const value = GROUND_MATERIAL_INDEX[id]
      const geometry = regionStripGeometry(lot, origin, heightAt, mask, i => pickLayer(lot, layer, i) === value, GROUND_MATERIALS[id].look.raise)
      return { id, geometry }
    })
  }, [lot, resolved, layer])
  // R3F leaves a geometry passed as a prop alone, so every strip of a superseded set is disposed here.
  useEffect(() => () => strips.forEach(strip => strip.geometry.dispose()), [strips])

  return (
    <group>
      {strips.map(({ id, geometry }) => (
        <mesh key={id} geometry={geometry} receiveShadow raycast={ignoreRaycast}>
          <meshStandardMaterial color={GROUND_MATERIALS[id].look.color} roughness={GROUND_MATERIALS[id].look.roughness} />
        </mesh>
      ))}
    </group>
  )
}
