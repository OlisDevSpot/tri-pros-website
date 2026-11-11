import type { BufferGeometry } from 'three'
import assert from 'node:assert/strict'

import { mergeBoxes } from '@/features/trade-scenes/ui/lib/merge-boxes'

function uvOf(geometry: BufferGeometry, keep: (nx: number, ny: number, nz: number) => boolean) {
  const normal = geometry.getAttribute('normal')
  const uv = geometry.getAttribute('uv')
  const us: number[] = []
  const vs: number[] = []
  for (let i = 0; i < normal.count; i++) {
    if (keep(normal.getX(i), normal.getY(i), normal.getZ(i))) {
      us.push(uv.getX(i))
      vs.push(uv.getY(i))
    }
  }
  const range = (values: number[]) => [Math.min(...values), Math.max(...values)] as const
  return { u: range(us), v: range(vs), count: us.length }
}

const near = (a: number, b: number) => Math.abs(a - b) < 1e-4
const top = (_nx: number, ny: number) => ny > 0.9
const east = (nx: number) => nx > 0.9

const flat = mergeBoxes([{ size: [3, 0.1, 2], position: [10, 0, 5] }], 0, 'metres')
const flatTop = uvOf(flat, top)
assert.ok(flatTop.count > 0 && near(flatTop.u[0], 8.5) && near(flatTop.u[1], 11.5) && near(flatTop.v[0], 4) && near(flatTop.v[1], 6), 'a_box_face_maps_in_metres')
const flatEast = uvOf(flat, east)
assert.ok(flatEast.count > 0 && near(flatEast.u[0], 4) && near(flatEast.u[1], 6) && near(flatEast.v[0], -0.05) && near(flatEast.v[1], 0.05), 'a_box_face_maps_in_metres_on_x_faces')

const tilted = mergeBoxes([{ size: [2, 0.04, 4], position: [0, 0, 0], rotation: [0.1, 0, 0] }], 0, 'metres')
const tiltedTop = uvOf(tilted, top)
assert.ok(tiltedTop.count > 0 && near(tiltedTop.u[1] - tiltedTop.u[0], 2) && near(tiltedTop.v[1] - tiltedTop.v[0], 4), 'a_tilted_slab_keeps_its_size')

const rounded = mergeBoxes([{ size: [1, 0.5, 1], position: [0, 0, 0] }], 0.03, 'metres')
const roundedTop = uvOf(rounded, top)
assert.ok(roundedTop.count > 0 && roundedTop.u[1] - roundedTop.u[0] <= 1 + 1e-4, 'a_rounded_box_stays_within_its_size')

const unchanged = uvOf(mergeBoxes([{ size: [3, 0.1, 2], position: [10, 0, 5] }]), top)
assert.ok(near(unchanged.u[0], 0) && near(unchanged.u[1], 1) && near(unchanged.v[0], 0) && near(unchanged.v[1], 1), 'the_default_is_unchanged')

console.log('verify-material-textures: ok')
