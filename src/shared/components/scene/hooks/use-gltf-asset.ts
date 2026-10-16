'use client'

import { useGLTF } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import { Mesh } from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'

import { collectMaterials } from '@/shared/components/scene/lib/collect-materials'

type GltfAsset = Exclude<ReturnType<typeof useGLTF>, unknown[]>

// useGLTF caches by URL, so two residents sharing one model (or a remount) share the cached geometry and textures.
// Each use therefore gets its own clone of the scene with its own materials: it can be recoloured and disposed
// without touching anyone else, and only those cloned materials are disposed on unmount. Geometry and textures
// stay with the cache.
export function useGltfAsset(url: string): GltfAsset {
  const gltf = useGLTF(url, true, true)

  const owned = useMemo(() => {
    const scene = clone(gltf.scene)
    scene.traverse((object) => {
      if (object instanceof Mesh) {
        object.material = Array.isArray(object.material) ? object.material.map(m => m.clone()) : object.material.clone()
      }
    })
    return scene
  }, [gltf])

  useEffect(() => () => {
    for (const material of collectMaterials(owned)) {
      material.dispose()
    }
  }, [owned])

  return useMemo(() => ({ ...gltf, scene: owned as GltfAsset['scene'] }), [gltf, owned])
}
