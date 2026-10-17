import type { Material, Object3D } from 'three'

import { Mesh } from 'three'

interface GhostBase {
  opacity: number
  transparent: boolean
  depthWrite: boolean
}

function baseOf(material: Material): GhostBase {
  const recorded = material.userData.ghostBase as GhostBase | undefined
  if (recorded) {
    return recorded
  }
  const base = { opacity: material.opacity, transparent: material.transparent, depthWrite: material.depthWrite }
  material.userData.ghostBase = base
  return base
}

// Fades everything under the root at once, so the zoomed assembly reads through the house; glass keeps its own see-through
// share. three compiles `transparent` into the program, so flipping it needs a recompile, done only on the flip.
export function applyGhost(root: Object3D, opacity: number): void {
  const ghosted = opacity < 1
  root.traverse((object) => {
    if (!(object instanceof Mesh)) {
      return
    }
    // A ghost casting a full shadow would darken the yard around the zoomed kit; the shadow goes with the depth.
    const castsShadow = (object.userData.ghostCastShadow ??= object.castShadow) as boolean
    object.castShadow = castsShadow && opacity > 0.5
    const materials: Material[] = Array.isArray(object.material) ? object.material : [object.material]
    for (const material of materials) {
      const base = baseOf(material)
      const transparent = ghosted || base.transparent
      if (material.transparent !== transparent) {
        material.transparent = transparent
        material.needsUpdate = true
      }
      material.opacity = base.opacity * opacity
      // Depth holds through the first half of the fade, so rooms do not draw through each other mid-glide.
      material.depthWrite = base.depthWrite && opacity > 0.5
    }
  })
}
