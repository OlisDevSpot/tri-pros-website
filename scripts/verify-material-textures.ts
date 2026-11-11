import type { BufferGeometry } from 'three'
import assert from 'node:assert/strict'
import { Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, ShaderMaterial, Texture } from 'three'

import { HOME_PAINT_KEYS } from '@/features/trade-scenes/constants/home-thermal-zones'
import { SOLID_MAP_KEY } from '@/features/trade-scenes/constants/material-textures'
import { textureMapUrls } from '@/features/trade-scenes/lib/texture-map-urls'
import { mergeBoxes } from '@/features/trade-scenes/ui/lib/merge-boxes'
import { createThermalPaintSet, paintThermal } from '@/features/trade-scenes/ui/lib/thermal-paint-set'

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

function thermalMaterialOf(solid: boolean) {
  const material = new MeshStandardMaterial({ transparent: true, map: new Texture() })
  if (solid) {
    material.userData[SOLID_MAP_KEY] = true
  }
  const group = new Group()
  group.userData.thermalZone = 'exterior'
  const mesh = new Mesh(undefined, material)
  group.add(mesh)
  const values = Object.fromEntries(HOME_PAINT_KEYS.map((key, index) => [key, index / HOME_PAINT_KEYS.length])) as Parameters<typeof createThermalPaintSet>[0]
  paintThermal(group, createThermalPaintSet(values), new Set())
  return mesh.material
}

assert.ok(thermalMaterialOf(true) instanceof ShaderMaterial, 'a_ghosted_textured_wall_paints_solid')
assert.ok(thermalMaterialOf(false) instanceof MeshBasicMaterial, 'a_real_decal_keeps_its_shape')

const gravel = textureMapUrls('gravel', 'own')
assert.ok(gravel.color === '/scenes/textures/gravel/c.ktx2' && gravel.sibling === '/scenes/textures/gravel/g.ktx2', 'an_own_map_names_its_grey_sibling')
const tuscan = textureMapUrls('pavers-courtyard', { blend: 'tuscan' })
assert.ok(tuscan.color === '/scenes/textures/pavers-courtyard/c-tuscan.ktx2' && tuscan.sibling === null && tuscan.normal === '/scenes/textures/pavers-courtyard/n.ktx2', 'a_blend_names_its_own_file')
assert.equal(textureMapUrls('stucco', 'grey').sibling, null, 'a_grey_only_set_has_no_sibling')

console.log('verify-material-textures: ok')
