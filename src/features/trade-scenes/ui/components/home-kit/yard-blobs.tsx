'use client'

import type { InstancedMesh } from 'three'

import { useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { Color, IcosahedronGeometry, Object3D } from 'three'

import { useOwnedGeometry } from '@/shared/components/scene/hooks/use-owned-geometry'

interface YardBlobsProps {
  /** [x, y, z, radius] */
  blobs: readonly (readonly [number, number, number, number])[]
  color: string
}

// Soft rounded masses for shrubs and tree crowns: the stylized read of foliage, all in one draw.
export function YardBlobs({ blobs, color }: YardBlobsProps) {
  const mesh = useRef<InstancedMesh>(null)
  const invalidate = useThree(state => state.invalidate)
  const geometry = useOwnedGeometry(() => new IcosahedronGeometry(1, 2), [])

  useLayoutEffect(() => {
    const node = mesh.current
    if (!node) {
      return
    }
    const dummy = new Object3D()
    const base = new Color(color)
    const tint = new Color()
    blobs.forEach(([x, y, z, radius], index) => {
      dummy.position.set(x, y, z)
      // Slightly squashed and turned, so no two read as the same sphere.
      dummy.scale.set(radius, radius * 0.86, radius)
      dummy.rotation.set(0, index * 1.7, 0)
      dummy.updateMatrix()
      node.setMatrixAt(index, dummy.matrix)
      node.setColorAt(index, tint.copy(base).multiplyScalar(0.88 + ((index * 41) % 9) / 30))
    })
    node.instanceMatrix.needsUpdate = true
    if (node.instanceColor) {
      node.instanceColor.needsUpdate = true
    }
    node.computeBoundingSphere()
    invalidate()
  }, [blobs, color, invalidate])

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, blobs.length]} key={blobs.length} castShadow>
      <meshStandardMaterial roughness={0.95} />
    </instancedMesh>
  )
}
