import type { BufferGeometry, WebGLProgramParametersWithUniforms } from 'three'
import type { TextureRequest } from '@/features/trade-scenes/ui/lib/texture-store'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Color, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, ShaderLib, ShaderMaterial, Texture, UniformsUtils } from 'three'

import { GROUND_MATERIAL_INDEX, GROUND_MATERIALS, GROUND_WEAR_INDEX } from '@/features/trade-scenes/constants/ground-materials'
import { GROUND_WEAR_LOOKS } from '@/features/trade-scenes/constants/ground-wear-looks'
import { ATTIC_JOIST_XS, ATTIC_SPANS, HOUSE, WALL_TOP_Y } from '@/features/trade-scenes/constants/home-geometry'
import { LOT_PALETTE } from '@/features/trade-scenes/constants/home-lot'
import { HOME_PAINT_KEYS } from '@/features/trade-scenes/constants/home-thermal-zones'
import { DEFAULT_LAYOUT } from '@/features/trade-scenes/constants/layout-fixtures'
import { CONCRETE_TEXTURE, SOLID_MAP_KEY, STUCCO_TEXTURE, TEXTURE_SETS } from '@/features/trade-scenes/constants/material-textures'
import { isStuccoFinish } from '@/features/trade-scenes/constants/system-parts'
import { atticInsulationBoxes, atticInsulationTop, insulationTextureSet } from '@/features/trade-scenes/lib/attic-insulation-boxes'
import { packAppearance, readAppearance } from '@/features/trade-scenes/lib/ground-appearance'
import { groundDraw, lotTextureRequests } from '@/features/trade-scenes/lib/ground-draw'
import { roofUndersideY } from '@/features/trade-scenes/lib/roof-underside'
import { nextTextureBinding } from '@/features/trade-scenes/lib/texture-binding'
import { textureMapUrls } from '@/features/trade-scenes/lib/texture-map-urls'
import { wearShift } from '@/features/trade-scenes/lib/wear-shift'
import { groundStripGeometry } from '@/features/trade-scenes/ui/lib/ground-strip-geometry'
import { mergeBoxes } from '@/features/trade-scenes/ui/lib/merge-boxes'
import { patchTexturedShader } from '@/features/trade-scenes/ui/lib/patch-textured-material'
import { readyLoader } from '@/features/trade-scenes/ui/lib/ready-loader'
import { createTextureStore } from '@/features/trade-scenes/ui/lib/texture-store'
import { createThermalPaintSet, paintThermal } from '@/features/trade-scenes/ui/lib/thermal-paint-set'
import { wallSkinLook } from '@/features/trade-scenes/ui/lib/wall-skin-look'
import { wornColor } from '@/features/trade-scenes/ui/lib/worn-color'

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

function fakeLoads() {
  const calls: { request: TextureRequest, resolve: (texture: Texture) => void, reject: (error: Error) => void }[] = []
  const load = (request: TextureRequest) => new Promise<Texture>((resolve, reject) => {
    calls.push({ request, resolve, reject })
  })
  const online: (() => void)[] = []
  const whenOnline = (retry: () => void) => {
    online.push(retry)
  }
  const reconnect = () => online.splice(0).forEach(retry => retry())
  return { calls, load, whenOnline, reconnect }
}

function disposable() {
  const texture = new Texture()
  let disposed = 0
  texture.addEventListener('dispose', () => {
    disposed++
  })
  return { texture, disposed: () => disposed }
}

const tick = (ms = 0) => new Promise(resolve => setTimeout(resolve, ms))
const STONE = { url: '/scenes/textures/stucco/g.ktx2', tileMetres: 2 }

{
  const fake = fakeLoads()
  const store = createTextureStore(fake.load, { lingerMs: 0, whenOnline: fake.whenOnline })
  let heard = 0
  store.acquire(STONE, () => heard++)
  store.acquire(STONE, () => heard++)
  const { texture } = disposable()
  fake.calls[0].resolve(texture)
  await tick()
  assert.ok(fake.calls.length === 1 && heard === 2 && store.get(STONE.url) === texture, 'one_load_per_url')
}

{
  const fake = fakeLoads()
  const store = createTextureStore(fake.load, { lingerMs: 0, whenOnline: fake.whenOnline })
  const release = store.acquire(STONE, () => {})
  const map = disposable()
  fake.calls[0].resolve(map.texture)
  await tick()
  release()
  await tick()
  assert.ok(map.disposed() === 1 && store.get(STONE.url) === null, 'released_maps_leave_memory')
}

{
  const fake = fakeLoads()
  const store = createTextureStore(fake.load, { lingerMs: 50, whenOnline: fake.whenOnline })
  const release = store.acquire(STONE, () => {})
  const map = disposable()
  fake.calls[0].resolve(map.texture)
  await tick()
  release()
  store.acquire(STONE, () => {})
  await tick(80)
  assert.ok(map.disposed() === 0 && store.get(STONE.url) === map.texture && fake.calls.length === 1, 'reacquired_within_linger_is_kept')
}

{
  const fake = fakeLoads()
  const store = createTextureStore(fake.load, { lingerMs: 0, whenOnline: fake.whenOnline })
  let heard = 0
  const release = store.acquire(STONE, () => heard++)
  release()
  await tick()
  const late = disposable()
  fake.calls[0].resolve(late.texture)
  await tick()
  assert.ok(late.disposed() === 1 && heard === 0 && store.get(STONE.url) === null, 'a_late_arrival_is_thrown_away')
}

{
  const fake = fakeLoads()
  const store = createTextureStore(fake.load, { lingerMs: 0, whenOnline: fake.whenOnline })
  let heard = 0
  store.acquire(STONE, () => heard++)
  fake.calls[0].reject(new Error('offline'))
  await tick()
  const quiet = store.get(STONE.url) === null && heard === 0
  fake.reconnect()
  const retried = fake.calls.length === 2
  const { texture } = disposable()
  fake.calls[1]?.resolve(texture)
  await tick()
  assert.ok(quiet && retried && heard === 1 && store.get(STONE.url) === texture, 'a_failure_retries_on_reconnect')
}

{
  const fake = fakeLoads()
  const store = createTextureStore(fake.load, { lingerMs: 50, whenOnline: fake.whenOnline })
  const release = store.acquire(STONE, () => {})
  release()
  fake.calls[0].reject(new Error('offline'))
  await tick()
  fake.reconnect()
  assert.equal(fake.calls.length, 1, 'a_failure_with_no_holders_does_not_retry')
}

const waiting = nextTextureBinding({ shown: 'a', wanted: 'a' }, 'b', false)
const arrived = nextTextureBinding(waiting.state, 'b', true)
assert.ok(waiting.state.shown === 'a' && waiting.release === null && arrived.state.shown === 'b' && arrived.release === 'a', 'the_shown_maps_stay_until_the_new_ones_are_ready')

const pickedBack = nextTextureBinding(nextTextureBinding({ shown: 'a', wanted: 'a' }, 'b', false).state, 'a', true)
assert.ok(pickedBack.state.shown === 'a' && pickedBack.release === null, 'a_pick_back_before_arrival_releases_nothing_shown')

{
  const shader = {
    vertexShader: ShaderLib.standard.vertexShader,
    fragmentShader: ShaderLib.standard.fragmentShader,
    uniforms: UniformsUtils.clone(ShaderLib.standard.uniforms),
  } as WebGLProgramParametersWithUniforms
  const uniforms = { uMapIn: { value: 0 }, uMapTint: { value: new Color(1, 1, 1) } }
  patchTexturedShader(shader, uniforms)
  const fragment = shader.fragmentShader
  const vertex = shader.vertexShader
  const afterUv = vertex.slice(vertex.indexOf('#include <uv_vertex>'))
  const instancing = afterUv.slice(afterUv.indexOf('#ifdef USE_INSTANCING'), afterUv.indexOf('#endif'))
  assert.ok(
    fragment.includes('uniform float uMapIn;')
    && fragment.includes('uniform vec3 uMapTint;')
    && !fragment.includes('#include <map_fragment>')
    && shader.uniforms.uMapIn === uniforms.uMapIn
    && shader.uniforms.uMapTint === uniforms.uMapTint
    && vertex.includes('#include <uv_vertex>')
    && afterUv.includes('#ifdef USE_INSTANCING')
    && ['vMapUv =', 'vNormalMapUv =', 'vRoughnessMapUv ='].every(write => instancing.includes(write)),
    'the_patch_declares_and_shares_its_uniforms',
  )
}

{
  let created = 0
  let disposed = 0
  let online = false
  const ready = readyLoader(() => {
    created++
    // Like three's KTX2Loader, the first init's outcome is kept for the loader's life.
    const pending = online ? Promise.resolve() : Promise.reject(new Error('offline'))
    pending.catch(() => {})
    return { init: () => pending, dispose: () => disposed++ }
  })
  const first = await ready().then(() => 'loaded', () => 'failed')
  online = true
  const second = await ready().then(() => 'loaded', () => 'failed')
  const third = await ready().then(() => 'loaded', () => 'failed')
  assert.ok(first === 'failed' && second === 'loaded' && third === 'loaded' && created === 2 && disposed === 1, 'a_failed_transcoder_is_fetched_again')
}

assert.ok(isStuccoFinish('stucco-finish') && !isStuccoFinish('siding') && !isStuccoFinish(null), 'a_stucco_home_takes_the_plaster')

const stuccoSkin = wallSkinLook(null, '#ffffff', true)
const sidingSkin = wallSkinLook(null, '#ffffff', false)
assert.deepEqual(stuccoSkin.texture, STUCCO_TEXTURE, 'the_skin_carries_the_texture')
assert.ok(stuccoSkin.color === '#ffffff' && sidingSkin.texture === undefined && sidingSkin.color === '#ffffff', 'the_skin_carries_the_texture: a siding home keeps flat paint and the colour stays the paint')

const homeKit = (file: string) => readFileSync(`src/features/trade-scenes/ui/components/home-kit/${file}.tsx`, 'utf8').split('\n')
const bodySites: Record<string, number> = { 'house-shell': 5, 'gable-roof': 2, 'foundation': 2, 'low-slope-roof': 3, 'garage': 2, 'garage-gable-end': 1 }
for (const [file, sites] of Object.entries(bodySites)) {
  const lines = homeKit(file)
  const textured = lines.filter(line => /skin\.texture|\{\.\.\.texture\}/.test(line))
  assert.equal(textured.length, sites, `every_body_site_passes_the_skin_texture: ${file} has ${textured.length} of ${sites}`)
  const flatParts = lines.filter(line => /texture/.test(line) && /paint\.trim|FASCIA|COPING|DOOR|fascia|trimColor/.test(line))
  assert.equal(flatParts.length, 0, `every_body_site_passes_the_skin_texture: ${file} textures a trim, fascia or door line`)
}

{
  const covering = homeKit('covering-material').join('\n')
  const shingleChild = covering.match(/if \(shape === 'shingle'\) \{\s*return (<TexturedMaterial[^>]*\/>)/)
  assert.ok(shingleChild !== null && /set="shingle"/.test(shingleChild[1]) && /extend=\{/.test(shingleChild[1]) && (covering.match(/<TexturedMaterial/g) ?? []).length === 1, 'shingles_take_the_grit')
  assert.ok(!homeKit('roof-covering').join('\n').includes('<TexturedMaterial'), 'shingles_take_the_grit: through the covering\'s own material alone')
}

{
  const deep = atticInsulationBoxes('batts-r38', false, ATTIC_SPANS.open)
  const gaps = ATTIC_JOIST_XS.slice(1).map((x, index) => [ATTIC_JOIST_XS[index], x] as const)
  assert.ok(deep.every(({ size, position }) => gaps.some(([from, to]) => position[0] - size[0] / 2 >= from && position[0] + size[0] / 2 <= to)), 'deep_batts_are_one_panel_per_bay')
  const tops = deep.map(({ size, position }) => position[1] + size[1] / 2)
  assert.ok(Math.abs(Math.max(...tops) - (WALL_TOP_Y + 0.31)) < 1e-9, 'deep_batts_stand_above_the_joists')
  const byWall = [...deep].sort((a, b) => Math.abs(a.position[2]) - Math.abs(b.position[2]))
  const topOf = ({ size, position }: (typeof deep)[number]) => position[1] + size[1] / 2
  assert.ok(topOf(byWall[byWall.length - 1]) < topOf(byWall[0]), 'deep_batts_step_down_at_the_eaves: the wall end is lower')
  assert.ok(byWall.every((box, index) => index === 0 || topOf(box) <= topOf(byWall[index - 1]) + 1e-9), 'deep_batts_step_down_at_the_eaves: tops never rise toward the wall')
  assert.ok(deep.every(box => [box.position[2] - box.size[2] / 2, box.position[2] + box.size[2] / 2].every(z => topOf(box) - roofUndersideY(z, 'pitched') <= 1e-9)), 'deep_batts_step_down_at_the_eaves: none rises past the roof underside')
  for (const box of [byWall[0], byWall[byWall.length - 1]]) {
    assert.ok(Math.abs(atticInsulationTop('batts-r38', false, box.position[2]) - topOf(box)) < 1e-9, 'the_top_height_still_reports')
  }
  assert.equal(atticInsulationBoxes('batts-r11', false, ATTIC_SPANS.open).length, ATTIC_JOIST_XS.length - 1, 'shallow_batts_are_unchanged: one box per bay')
  const blown = atticInsulationBoxes('blown-r38', false, ATTIC_SPANS.open)
  assert.ok(blown.every(box => box.size[0] > HOUSE.halfLength), 'shallow_batts_are_unchanged: blown still runs across the joists')
  assert.ok(insulationTextureSet('batts-r38') === 'fiber-batt' && insulationTextureSet('blown-r38') === 'fiber-blown', 'insulation_picks_its_texture_set')
}

{
  const uv = groundStripGeometry([[-3, 0], [5, 0]], 7, 1).getAttribute('uv')
  const position = groundStripGeometry([[-3, 0], [5, 0]], 7, 1).getAttribute('position')
  assert.ok(uv.count > 0 && Array.from({ length: uv.count }, (_, i) => i).every(i => uv.getX(i) === position.getX(i) && uv.getY(i) === position.getZ(i)), 'the_lawn_maps_in_metres')
}

{
  const flatLines = (file: string, pattern: RegExp) => readFileSync(`src/features/trade-scenes/ui/components/${file}.tsx`, 'utf8').split('\n').filter(line => pattern.test(line))
  for (const [file, pattern] of [['home-kit/lot', /concreteJoints|blockWalls|wallCaps|fenceBoards|fenceRails/], ['layout-kit/layout-lot', /wallCaps|fenceBoards|fenceRails/]] as const) {
    const lines = flatLines(file, pattern)
    assert.ok(lines.length > 0 && lines.every(line => !/texture/.test(line)), `joints_and_fences_stay_flat: ${file}`)
  }
}

{
  for (const [id, material] of Object.entries(GROUND_MATERIALS)) {
    const set = material.look.texture
    assert.ok(set === undefined || set in TEXTURE_SETS, `every_textured_material_names_a_set: ${id}`)
  }
  const named = Object.entries(GROUND_MATERIALS).filter(([, material]) => material.look.texture !== undefined).map(([id, material]) => `${id}:${material.look.texture}`).sort()
  assert.deepEqual(named, ['asphalt:asphalt', 'concrete:concrete', 'gravel:gravel', 'mulch:mulch', 'pavers:pavers-courtyard', 'sod:sod-healthy', 'turf:turf'], 'every_textured_material_names_a_set: the set per material')
}

{
  const sodGood = groundDraw('sod', 'good', 0)
  const sodWorn = groundDraw('sod', 'worn', 0)
  const sodFailing = groundDraw('sod', 'failing', 0)
  assert.ok(sodGood?.set === 'sod-healthy' && sodGood.map === 'own' && sodGood.marks === null, 'sod: good draws the healthy lawn with no marks')
  assert.ok(sodWorn?.set === 'sod-worn' && sodWorn.map === 'own' && sodWorn.marks === 'lawn', 'sod: worn draws the worn lawn with its marks')
  assert.ok(sodFailing?.set === 'sod-worn' && sodFailing.marks === 'lawn', 'sod: failing draws the worn lawn with its marks')

  const asphaltNatural = groundDraw('asphalt', 'good', 0)
  assert.ok(asphaltNatural?.set === 'asphalt' && asphaltNatural.map === 'own', 'asphalt: good at appearance 0 draws its own colours')
  const sealed = groundDraw('asphalt', 'good', packAppearance(0, 2))
  assert.ok(sealed?.set === 'asphalt' && sealed.map === 'grey' && sealed.mapTint === '#3d3d40', 'asphalt: good and Sealed draws the grey map tinted')
  for (const appearance of [0, packAppearance(0, 2), packAppearance(0, 4)]) {
    const worn = groundDraw('asphalt', 'worn', appearance)
    assert.ok(worn?.set === 'asphalt-worn' && worn.map === 'own' && worn.mapTint === null, `asphalt: worn keeps its own colours at appearance ${appearance}`)
  }

  const cracked = groundDraw('concrete', 'failing', 0)
  assert.ok(cracked?.set === 'concrete' && cracked.marks === 'paving', 'concrete: failing keeps the concrete and lays paving marks')

  const wornGravel = groundDraw('gravel', 'worn', 0)
  assert.ok(wornGravel?.set === 'gravel' && wornGravel.shade !== null && wornGravel.marks === null, 'gravel: worn keeps the gravel, shaded, with no marks')

  const courtyard = groundDraw('pavers', 'good', 0)
  assert.ok(courtyard?.set === 'pavers-courtyard', 'pavers: appearance 0 draws Courtyard Stone')
  assert.deepEqual(courtyard?.map, { blend: 'dark-gray-pewter-charcoal' }, 'pavers: appearance 0 draws the default blend')
  const herringbone = groundDraw('pavers', 'good', packAppearance(2, 4))
  assert.ok(herringbone?.set === 'pavers-herringbone' && herringbone.map === 'grey' && herringbone.mapTint === '#a36048', 'pavers: Herringbone in Terracotta draws the grey map tinted')

  for (const material of ['dg', 'river-rock', 'dirt', 'pool'] as const) {
    assert.equal(groundDraw(material, 'good', 0), null, `${material}: has no texture`)
  }

  assert.equal(readAppearance('gravel', packAppearance(0, 15))?.color.name, 'Natural', 'an_out_of_range_colour_reads_natural')

  const { lawn, paving } = GROUND_WEAR_LOOKS
  assert.ok(lawn.failing.marks > lawn.worn.marks, 'failing_is_worse_than_worn: lawn bare soil')
  assert.ok(paving.failing.marks > paving.worn.marks && paving.failing.breaks > paving.worn.breaks, 'failing_is_worse_than_worn: paving cracks and breaks')

  const fading = groundDraw('mulch', 'failing', 0)?.shade
  const mulch = GROUND_MATERIALS.mulch.look.color
  assert.ok(fading !== null && fading !== undefined && wearShift(mulch, wornColor(mulch, LOT_PALETTE[fading.tint], fading.amount)).every(channel => channel > 1), 'worn_mulch_fades_lighter')
  const shift = new Color().setRGB(...wearShift(mulch, wornColor(mulch, LOT_PALETTE.fade, 0.3)))
  const fresh = new Color(mulch)
  assert.equal(`#${fresh.multiply(shift).getHexString()}`, wornColor(mulch, LOT_PALETTE.fade, 0.3), 'worn_mulch_fades_lighter: the shift lands today\'s worn colour at the mean')

  const tiles = DEFAULT_LAYOUT.lot.cols * DEFAULT_LAYOUT.lot.rows
  const lot = {
    ...DEFAULT_LAYOUT.lot,
    existing: new Uint8Array(tiles).fill(GROUND_MATERIAL_INDEX.gravel),
    proposed: new Uint8Array(tiles).fill(GROUND_MATERIAL_INDEX.pavers),
    wear: new Uint8Array(tiles).fill(GROUND_WEAR_INDEX.good),
  }
  const requests = lotTextureRequests(lot)
  const held = (set: string) => requests.filter(request => request.set === set)
  assert.ok(held('gravel').length === 1 && held('pavers-courtyard').length === 1, 'both_layers_are_held')
}

{
  assert.deepEqual(CONCRETE_TEXTURE, { set: 'concrete', map: 'own' }, 'every_concrete_part_wears_the_concrete_map')
  const concreteSites: [string, RegExp][] = [['home-kit/foundation', /boxes=\{STEPS\}/], ['home-kit/foundation', /boxes=\{SLAB\}/], ['home-kit/foundation', /boxes=\{STOOP\}/], ['home-kit/condenser-unit', /boxes=\{PAD\}/], ['home-kit/lot', /boxes=\{LOT_BOXES\.concrete\}/], ['layout-kit/layout-lot', /boxes=\{boxes\.concrete\}/]]
  for (const [file, site] of concreteSites) {
    const line = readFileSync(`src/features/trade-scenes/ui/components/${file}.tsx`, 'utf8').split('\n').find(candidate => site.test(candidate))
    assert.ok(line?.includes('texture={CONCRETE_TEXTURE}'), `every_concrete_part_wears_the_concrete_map: ${file}`)
  }
}

console.log('verify-material-textures: ok')
