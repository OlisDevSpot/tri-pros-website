import type { BufferGeometry } from 'three'
import type { TintedBoxes, Vec3 } from '@/features/trade-scenes/types'

import { BufferAttribute, Color, Euler, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

import { seededRandom } from '@/features/trade-scenes/lib/seeded-random'
import { mergeBoxes } from '@/features/trade-scenes/ui/lib/merge-boxes'

// Unindexed with a colour per vertex, so a whole plant, or a whole street of houses, merges into one draw call under a
// single vertexColors material. Each triangle takes its own shade within `jitter`, which reads as leaf and stucco variety.
export function tintVertices(geometry: BufferGeometry, hex: string, jitter = 0, seed = 1): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  if (flat !== geometry) {
    geometry.dispose()
  }
  const count = flat.getAttribute('position').count
  const colors = new Float32Array(count * 3)
  const random = seededRandom(seed)
  const shade = new Color()
  for (let i = 0; i < count; i += 3) {
    shade.set(hex).multiplyScalar(1 + (random() - 0.5) * jitter)
    for (let vertex = i; vertex < Math.min(i + 3, count); vertex++) {
      colors.set([shade.r, shade.g, shade.b], vertex * 3)
    }
  }
  flat.setAttribute('color', new BufferAttribute(colors, 3))
  // A merge needs every part to carry the same attributes.
  if (flat.getAttribute('uv') === undefined) {
    flat.setAttribute('uv', new Float32BufferAttribute(new Float32Array(count * 2), 2))
  }
  return flat
}

// Turned about y first, so a part's own lean (x, z) stays relative to the way it faces.
export function placeGeometry(geometry: BufferGeometry, position: Vec3, rotation: Vec3 = [0, 0, 0], scale: Vec3 = [1, 1, 1]): BufferGeometry {
  geometry.applyMatrix4(new Matrix4().compose(new Vector3(...position), new Quaternion().setFromEuler(new Euler(...rotation, 'YXZ')), new Vector3(...scale)))
  return geometry
}

// The parts' own normals are dropped and rebuilt over the merge, so the hip roofs and the hand-built strips light alike.
export function mergeTinted(parts: readonly BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(parts.map((part) => {
    part.deleteAttribute('normal')
    return part
  }))
  parts.forEach(part => part.dispose())
  if (!merged) {
    throw new Error('mergeTinted: the tinted parts could not be merged into one geometry')
  }
  merged.computeVertexNormals()
  return merged
}

// A painted surface's marks in one draw, each list in its own colour. Square boxes only: the merge's rebuilt normals come out flat
// on square faces but would facet a rounded edge. Null when there is nothing to draw, since a merge needs a first part.
export function mergeTintedBoxes(lists: readonly TintedBoxes[]): BufferGeometry | null {
  const parts = lists.filter(list => list.boxes.length > 0).map(list => tintVertices(mergeBoxes(list.boxes), list.color))
  return parts.length > 0 ? mergeTinted(parts) : null
}
