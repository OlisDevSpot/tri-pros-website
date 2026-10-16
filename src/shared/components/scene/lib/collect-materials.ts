import type { Material, Object3D } from 'three'

import { Mesh } from 'three'

export function collectMaterials(root: Object3D): Material[] {
  const found = new Set<Material>()
  root.traverse((object) => {
    if (object instanceof Mesh) {
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        found.add(material)
      }
    }
  })
  return [...found]
}
