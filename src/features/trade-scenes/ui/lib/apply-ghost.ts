import type { Material, Object3D } from 'three'
import type { HomeFade, HomeFadeLevels } from '@/features/trade-scenes/types'

import { Mesh } from 'three'

import { HOME_FADES_SHOWN } from '@/features/trade-scenes/constants/home-fades'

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

function fadeOf(node: Object3D, levels: HomeFadeLevels): number {
  const fade = node.userData.homeFade as HomeFade | undefined
  return fade === undefined ? 1 : levels[fade]
}

function ghostMesh(mesh: Mesh, opacity: number): void {
  // A ghost casting a full shadow would darken the yard around the zoomed kit; the shadow goes with the depth.
  const castsShadow = (mesh.userData.ghostCastShadow ??= mesh.castShadow) as boolean
  mesh.castShadow = castsShadow && opacity > 0.5
  const visible = (mesh.userData.ghostVisible ??= mesh.visible) as boolean
  mesh.visible = visible && opacity > 0
  const ghosted = opacity < 1
  const materials: Material[] = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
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
}

// The product rides down the walk rather than each mesh climbing its own ancestors: this runs on every ease frame.
function walk(object: Object3D, opacity: number, levels: HomeFadeLevels): void {
  const own = opacity * fadeOf(object, levels)
  if (object instanceof Mesh) {
    ghostMesh(object, own)
  }
  const children = object.children
  for (let index = 0, count = children.length; index < count; index++) {
    walk(children[index], own, levels)
  }
}

// Fades everything under the root at once, so the zoomed assembly reads through the house, and each fade-tagged group's
// parts by its level on top; glass keeps its own see-through share. Tags are read up to the scene, so a subtree that mounts
// late still takes the fades above it. three compiles `transparent` into the program, so flipping it needs a recompile,
// done only on the flip.
export function applyGhost(root: Object3D, opacity: number, levels: HomeFadeLevels = HOME_FADES_SHOWN): void {
  let start = opacity
  for (let node = root.parent; node !== null; node = node.parent) {
    start *= fadeOf(node, levels)
  }
  walk(root, start, levels)
}
