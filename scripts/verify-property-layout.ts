import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { GROUND_MATERIAL_IDS, GROUND_MATERIAL_INDEX, GROUND_MATERIALS } from '@/features/trade-scenes/constants/ground-materials'
import { HOUSE } from '@/features/trade-scenes/constants/home-geometry'
import { GARAGE, LOT, WALK } from '@/features/trade-scenes/constants/home-lot'
import { DEFAULT_LAYOUT } from '@/features/trade-scenes/constants/layout-fixtures'
import { FEET_PER_METRE, LAYOUT_TILE } from '@/features/trade-scenes/constants/layout-grid'
import { groundMaterialAt } from '@/features/trade-scenes/lib/ground-material-at'
import { decodePropertyLayout, encodePropertyLayout } from '@/features/trade-scenes/lib/layout-codec'
import { lotRegions, regionAreaM2, regionAt, regionPerimeterM, regionTileIndices } from '@/features/trade-scenes/lib/lot-regions'
import { massMask } from '@/features/trade-scenes/lib/mass-mask'
import { paintTiles, rectBetween } from '@/features/trade-scenes/lib/paint-tiles'
import { regionRings } from '@/features/trade-scenes/lib/region-rings'
import { retilePropertyLayout } from '@/features/trade-scenes/lib/retile-property-layout'
import { metresOf, tilesOf } from '@/features/trade-scenes/lib/tile-units'

function near(actual: number, expected: number, tolerance: number, label: string) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} is not within ${tolerance} of ${expected}`)
}

near(LAYOUT_TILE * FEET_PER_METRE, 2, 1e-3, 'the tile is two feet')
near(metresOf(tilesOf(12, LAYOUT_TILE), LAYOUT_TILE), 12, LAYOUT_TILE / 2, 'metres survive a round trip through tiles')

assert.equal(GROUND_MATERIAL_IDS.length, 11, 'eleven ground materials')
const scopesSeed = readFileSync('src/shared/db/seeds/data/scopes.ts', 'utf8')
const materialsSeed = readFileSync('src/shared/db/seeds/data/materials.ts', 'utf8')
let materialsChecked = 0
for (const id of GROUND_MATERIAL_IDS) {
  const material = GROUND_MATERIALS[id]
  materialsChecked++
  assert.equal(groundMaterialAt(GROUND_MATERIAL_INDEX[id]), id, `${id}: its tile value maps back to it`)
  assert.ok(material.label.length > 0, `${id} has a label`)
  assert.ok(material.sets.length > 0, `${id} sets at least one layer`)
  assert.match(material.look.color, /^#[0-9a-f]{6}$/, `${id} colour is a hex`)
  if (material.sets.includes('proposed')) {
    assert.ok(material.catalog, `${id} is proposable, so it links to the catalog`)
  }
  if (material.catalog) {
    assert.ok(scopesSeed.includes(`'${material.catalog.scopeAccessor}'`), `${id}: scope ${material.catalog.scopeAccessor} is in the seed`)
    assert.ok(materialsSeed.includes(`'${material.catalog.materialAccessor}'`), `${id}: material ${material.catalog.materialAccessor} is in the seed`)
  }
}
assert.equal(materialsChecked, 11, 'the material loop covers all eleven')
assert.deepEqual(GROUND_MATERIALS.pool.sets, ['existing'], 'a pool is only ever existing')
assert.ok(GROUND_MATERIALS.pool.look.raise > 0, 'the pool strip stands above the lawn')
assert.equal(GROUND_MATERIAL_INDEX.sod, 1, 'sod is the first material')
assert.equal(groundMaterialAt(0), null, 'zero is unset')
assert.equal(groundMaterialAt(GROUND_MATERIAL_INDEX.pool), 'pool', 'a tile value maps back to its material')

const literal = String(LAYOUT_TILE)
const holders: string[] = []
function walk(dir: string) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) {
      walk(path)
    }
    else if (/\.tsx?$/.test(name) && !path.endsWith('verify-property-layout.ts') && readFileSync(path, 'utf8').includes(literal)) {
      holders.push(path)
    }
  }
}
walk('src/features/trade-scenes')
walk('scripts')
assert.deepEqual(holders, ['src/features/trade-scenes/constants/layout-grid.ts'], 'the tile size literal lives in one file')

const layout = DEFAULT_LAYOUT
const { lot, house, tile } = layout
assert.equal(lot.existing.length, lot.cols * lot.rows, 'existing covers the grid')
assert.equal(lot.proposed.length, lot.cols * lot.rows, 'proposed covers the grid')
assert.ok(lot.proposed.every(v => v === 0), 'nothing is proposed yet')
assert.equal(house.masses.length, 2, 'a house and a garage')
assert.equal(house.masses.filter(m => m.role === 'main').length, 1, 'one main mass')
const main = house.masses.find(m => m.role === 'main')!
const garage = house.masses.find(m => m.role === 'garage')!
near(metresOf(main.c0, tile), -HOUSE.halfLength - LOT.left, LAYOUT_TILE, 'main mass column')
near(metresOf(main.r0, tile), LOT.front - HOUSE.halfDepth, LAYOUT_TILE, 'main mass row')
near(metresOf(main.cols, tile), 2 * HOUSE.halfLength, LAYOUT_TILE, 'main mass width')
near(metresOf(main.rows, tile), 2 * HOUSE.halfDepth, LAYOUT_TILE, 'main mass depth')
near(metresOf(garage.c0, tile), GARAGE.x0 - LOT.left, LAYOUT_TILE, 'garage column')
near(metresOf(garage.r0, tile), LOT.front - GARAGE.z1, LAYOUT_TILE, 'garage row')
near(metresOf(garage.cols, tile), GARAGE.x1 - GARAGE.x0, LAYOUT_TILE, 'garage width')
near(metresOf(garage.rows, tile), GARAGE.z1 - GARAGE.z0, LAYOUT_TILE, 'garage depth')
near(metresOf(lot.cols, tile), LOT.right - LOT.left, LAYOUT_TILE, 'lot width')
near(metresOf(lot.rows, tile), LOT.front - LOT.back, LAYOUT_TILE, 'lot depth')

const concreteTiles = lot.existing.filter(v => v === GROUND_MATERIAL_INDEX.concrete).length
const concreteMetres2 = (GARAGE.x1 - GARAGE.x0 - 0.3) * (LOT.front - GARAGE.z1) + (WALK.x1 - WALK.x0) * (LOT.front - HOUSE.halfDepth - 0.9)
near(concreteTiles, concreteMetres2 / (tile * tile), 0.1 * concreteMetres2 / (tile * tile), 'driveway and walk tile count')

let mulchRuns = 0
for (let r = 0; r < lot.rows; r++) {
  for (let c = 0; c < lot.cols; c++) {
    if (lot.existing[r * lot.cols + c] === GROUND_MATERIAL_INDEX.mulch && (c === 0 || lot.existing[r * lot.cols + c - 1] !== GROUND_MATERIAL_INDEX.mulch)) {
      const above = r > 0 && lot.existing[(r - 1) * lot.cols + c] === GROUND_MATERIAL_INDEX.mulch
      if (!above) {
        mulchRuns++
      }
    }
  }
}
assert.equal(mulchRuns, 3, 'three separate mulch beds')

for (const mass of house.masses) {
  for (let r = mass.r0; r < mass.r0 + mass.rows; r++) {
    for (let c = mass.c0; c < mass.c0 + mass.cols; c++) {
      assert.equal(lot.existing[r * lot.cols + c], GROUND_MATERIAL_INDEX.sod, `${mass.id} is not painted: (${c}, ${r})`)
    }
  }
}

assert.equal(lot.edges.filter(e => e.kind === 'lowWall').length, 1, 'one low wall')
assert.equal(lot.edges.filter(e => e.kind === 'blockWall').length, 3, 'three block walls')
assert.equal(lot.gates.length, 2, 'two side gates')
assert.equal(layout.source, 'default')
assert.equal(layout.tile, LAYOUT_TILE)

function signedArea(ring: readonly (readonly [number, number])[]) {
  let sum = 0
  for (let i = 0; i < ring.length; i++) {
    const [x0, y0] = ring[i]
    const [x1, y1] = ring[(i + 1) % ring.length]
    sum += x0 * y1 - x1 * y0
  }
  return sum / 2
}

const blank = new Uint8Array(12)
const painted = paintTiles(blank, 4, 3, { c0: 2, r0: 1, cols: 5, rows: 5 }, 7)
assert.notEqual(painted, blank, 'painting returns a new array')
assert.ok(blank.every(v => v === 0), 'painting never mutates its input')
assert.deepEqual([...painted], [0, 0, 0, 0, 0, 0, 7, 7, 0, 0, 7, 7], 'an overhanging rect paints only the 2 x 2 inside the grid')
assert.equal(paintTiles(painted, 4, 3, { c0: 2, r0: 1, cols: 5, rows: 5 }, 7), painted, 'painting the same value again returns the same instance')
const paintMask = new Uint8Array(12)
paintMask[6] = 1
const maskedPaint = paintTiles(painted, 4, 3, { c0: 0, r0: 0, cols: 4, rows: 3 }, 3, paintMask)
assert.equal(maskedPaint[6], 7, 'a masked tile keeps its value')
assert.equal(maskedPaint.filter(v => v === 3).length, 11, 'every unmasked tile takes the paint')
assert.deepEqual([...painted], [0, 0, 0, 0, 0, 0, 7, 7, 0, 0, 7, 7], 'a masked paint never mutates its input')

assert.deepEqual(rectBetween([3, 4], [1, 2]), { c0: 1, r0: 2, cols: 3, rows: 3 }, 'a drag in either direction gives the inclusive rectangle')

const square = regionRings(new Set([0, 1, 4, 5]), 4)
assert.deepEqual(square, [[[0, 0], [2, 0], [2, 2], [0, 2]]], 'a 2 x 2 block is one ring of four corners')
assert.ok(signedArea(square[0]) > 0, 'the outer ring has positive shoelace area over (column, row)')
const ell = regionRings(new Set([0, 1, 4]), 4)
assert.equal(ell.length, 1, 'an L is one ring')
assert.equal(ell[0].length, 6, 'an L has six corners')
const donut = regionRings(new Set([0, 1, 2, 4, 6, 8, 9, 10]), 4)
assert.equal(donut.length, 2, 'a block with its centre missing has an outer ring and a hole')
assert.equal(donut[0].length, 4, 'the donut outer ring has four corners')
assert.equal(donut[1].length, 4, 'the hole has four corners')
assert.ok(signedArea(donut[0]) > 0, 'the donut outer ring has positive shoelace area')
assert.ok(signedArea(donut[1]) < 0, 'the hole has negative shoelace area')
assert.equal(regionRings(new Set([0, 1, 4, 6, 8, 9, 10]), 4).length, 1, 'a gap that meets the outside at a corner is no hole')

const sod = GROUND_MATERIAL_INDEX.sod
const mulch = GROUND_MATERIAL_INDEX.mulch
const concrete = GROUND_MATERIAL_INDEX.concrete
let smallExisting: Uint8Array = new Uint8Array(24).fill(sod)
smallExisting = paintTiles(smallExisting, 6, 4, { c0: 0, r0: 0, cols: 2, rows: 2 }, mulch)
smallExisting = paintTiles(smallExisting, 6, 4, { c0: 4, r0: 0, cols: 2, rows: 2 }, mulch)
smallExisting = paintTiles(smallExisting, 6, 4, { c0: 5, r0: 3, cols: 1, rows: 1 }, 0)
const smallProposed = paintTiles(new Uint8Array(24), 6, 4, { c0: 3, r0: 2, cols: 3, rows: 2 }, concrete)
const smallLot = { ...DEFAULT_LAYOUT.lot, cols: 6, rows: 4, existing: smallExisting, proposed: smallProposed }
const smallMask = new Uint8Array(24)
smallMask[18] = 1
const small = lotRegions(smallLot, smallMask)
assert.equal(small.length, 4, 'the 6 x 4 lot has four regions')
assert.equal(small.filter(r => r.existing === 'mulch').length, 2, 'two separate mulch blocks are two regions')
assert.equal(small.filter(r => r.existing === 'sod').length, 2, 'a different proposed splits the sod')
assert.ok(small.every(r => r.rings.length >= 1), 'every region has an outer ring')
for (let i = 1; i < small.length; i++) {
  const [a, b] = [small[i - 1].bbox, small[i].bbox]
  assert.ok(a.r0 < b.r0 || (a.r0 === b.r0 && a.c0 <= b.c0), 'regions are ordered by bbox row, then column')
}
const at = (c: number, r: number) => regionAt(small, smallLot, smallMask, c, r)
assert.deepEqual([at(1, 1)?.id, at(1, 1)?.existing, at(1, 1)?.proposed, at(1, 1)?.tiles], ['0', 'mulch', null, 4], 'the left mulch block')
assert.deepEqual([at(5, 0)?.id, at(5, 0)?.existing, at(5, 0)?.tiles], ['4', 'mulch', 4], 'the right mulch block')
assert.deepEqual([at(2, 1)?.id, at(2, 1)?.existing, at(2, 1)?.proposed, at(2, 1)?.tiles], ['2', 'sod', null, 9], 'the sod touching the mulch is its own region')
assert.deepEqual([at(4, 3)?.id, at(4, 3)?.existing, at(4, 3)?.proposed, at(4, 3)?.tiles], ['15', 'sod', 'concrete', 5], 'the proposed concrete splits off the sod')
assert.deepEqual(at(1, 1)?.bbox, { c0: 0, r0: 0, cols: 2, rows: 2 }, 'the left mulch bbox')
assert.deepEqual(at(2, 1)?.bbox, { c0: 0, r0: 0, cols: 4, rows: 4 }, 'the sod bbox')
assert.equal(at(0, 3), null, 'a masked tile has no region')
assert.equal(at(5, 3), null, 'an unset tile has no region')
assert.equal(at(6, 0), null, 'a tile off the grid has no region')
for (const region of small) {
  const indices = regionTileIndices(small, smallLot, smallMask, region.id)
  assert.equal(indices.length, region.tiles, `region ${region.id}: one index per tile`)
  assert.ok(indices.every(i => regionAt(small, smallLot, smallMask, i % 6, Math.floor(i / 6)) === region), `region ${region.id}: every index maps back to it`)
}
assert.deepEqual(regionTileIndices(small, smallLot, smallMask, 'nope'), [], 'an unknown region has no tiles')

const block = regionRings(new Set([0, 1, 4, 5, 8, 9]), 4)
const blockRegion = { id: '0', existing: 'sod' as const, proposed: null, tiles: 6, rings: block, bbox: { c0: 0, r0: 0, cols: 2, rows: 3 } }
near(regionPerimeterM(blockRegion, LAYOUT_TILE), 10 * LAYOUT_TILE, 1e-9, 'a 2 x 3 block has a ten-tile perimeter')
near(regionAreaM2(blockRegion, LAYOUT_TILE), 6 * LAYOUT_TILE * LAYOUT_TILE, 1e-9, 'a 2 x 3 block has six tiles of area')

const mask = massMask(layout)
assert.equal(mask.filter(v => v === 1).length, main.cols * main.rows + garage.cols * garage.rows, 'the mass mask covers both masses')
const regions = lotRegions(lot, mask)
const sodRegions = regions.filter(r => r.existing === 'sod').sort((a, b) => b.tiles - a.tiles)
assert.equal(sodRegions.length, 2, 'the lawn and the island between the walk and the driveway')
assert.ok(sodRegions[0].tiles >= 1400, `the lawn holds ${sodRegions[0].tiles} tiles`)
assert.ok(sodRegions[1].tiles <= 100, `the island holds ${sodRegions[1].tiles} tiles`)
for (const region of regions) {
  assert.equal(region.rings.length, 1, `${region.existing} region ${region.id} encloses no hole`)
}
const concreteRegions = regions.filter(r => r.existing === 'concrete').sort((a, b) => b.tiles - a.tiles)
assert.equal(concreteRegions.length, 2, 'the driveway and the walk')
assert.equal(regions.filter(r => r.existing === 'mulch').length, 3, 'three mulch beds')
const driveway = concreteRegions[0]
assert.equal(driveway.bbox.cols, tilesOf(GARAGE.x1 - GARAGE.x0 - 0.3, LAYOUT_TILE), 'the driveway is the garage width less its margins')
near(regionAreaM2(driveway, LAYOUT_TILE), (GARAGE.x1 - GARAGE.x0 - 0.3) * (LOT.front - GARAGE.z1), 2 * LAYOUT_TILE * (LOT.front - GARAGE.z1), 'the driveway area')

const encoded = encodePropertyLayout(layout)
assert.ok(encoded.length < 2000, `the default layout encodes to ${encoded.length} characters`)
assert.equal(encodePropertyLayout(layout), encoded, 'encoding is deterministic')
const decoded = decodePropertyLayout(encoded, LAYOUT_TILE)
assert.ok(decoded, 'the default layout decodes')
assert.deepEqual(
  { ...decoded, lot: { ...decoded.lot, existing: Array.from(decoded.lot.existing), proposed: Array.from(decoded.lot.proposed) } },
  { ...layout, lot: { ...lot, existing: Array.from(lot.existing), proposed: Array.from(lot.proposed) } },
  'the default layout survives a round trip',
)
const wire = JSON.parse(encoded)
function reject(label: string, edit: (w: any) => void) {
  const copy = JSON.parse(encoded)
  edit(copy)
  assert.equal(decodePropertyLayout(JSON.stringify(copy), LAYOUT_TILE), null, label)
}
assert.equal(decodePropertyLayout('not json', LAYOUT_TILE), null, 'not JSON is rejected')
const lastRun = /\*(\d+)$/.exec(wire.lot.existing)
assert.ok(lastRun && Number(lastRun[1]) >= 2, 'the shortened run stays a valid run')
reject('runs one tile short are rejected', (w) => {
  w.lot.existing = w.lot.existing.replace(/\*(\d+)$/, (_m: string, n: string) => `*${Number(n) - 1}`)
})
reject('a zero-count run is rejected', (w) => {
  w.lot.proposed = `0*0,${w.lot.proposed}`
})
reject('a fractional value is rejected', (w) => {
  w.lot.proposed = `1.5*${wire.lot.c * wire.lot.r}`
})
reject('a tile value of 99 is rejected', (w) => {
  w.lot.proposed = `99*${wire.lot.c * wire.lot.r}`
})
reject('a mass past the lot is rejected', (w) => {
  w.house.masses[0].c0 = wire.lot.c - w.house.masses[0].cols + 1
})
reject('overlapping masses are rejected', (w) => {
  Object.assign(w.house.masses[1], { c0: w.house.masses[0].c0, r0: w.house.masses[0].r0, cols: 1, rows: 1 })
})
reject('two mains are rejected', (w) => {
  w.house.masses[1].role = 'main'
})
reject('no main is rejected', (w) => {
  w.house.masses[0].role = 'wing'
})
reject('a huge lot is rejected before anything is allocated', (w) => {
  w.lot.c = 100000
  w.lot.r = 100000
})
reject('an unknown roof is rejected', (w) => {
  w.house.roof = 'dome'
})
reject('a wrong version is rejected', (w) => {
  w._v = 2
})

const half = LAYOUT_TILE / 2
const fine = retilePropertyLayout(layout, half)
assert.equal(retilePropertyLayout(layout, LAYOUT_TILE), layout, 'a same-tile re-tile returns the input')
assert.equal(fine.tile, half)
assert.equal(fine.lot.existing.length, 4 * lot.existing.length, 'half the tile is four times the tiles')
const fineConcrete = fine.lot.existing.filter(v => v === GROUND_MATERIAL_INDEX.concrete).length
near(fineConcrete, 4 * concreteTiles, 0.02 * 4 * concreteTiles, 'concrete area survives a re-tile')
const coarse = retilePropertyLayout(fine, LAYOUT_TILE)
const { id: _id, stories: _s, role: _r, ridgeAxis: _a, ...mainRect } = coarse.house.masses.find(m => m.role === 'main')!
assert.deepEqual(mainRect, { c0: main.c0, r0: main.r0, cols: main.cols, rows: main.rows }, 'the main mass rect survives a round trip through half tiles')
const abutting = {
  ...layout,
  house: { ...layout.house, masses: [
    { ...main, c0: 2, r0: 2, cols: 1, rows: 2 },
    { ...garage, c0: 3, r0: 2, cols: 3, rows: 2 },
  ], rooms: [] },
}
const [leftMass, rightMass] = retilePropertyLayout(abutting, LAYOUT_TILE / 1.5).house.masses
assert.equal(leftMass.c0 + leftMass.cols, rightMass.c0, 'abutting masses still abut at a non-integer scale')
const third = retilePropertyLayout(layout, LAYOUT_TILE / 1.5)
near(third.lot.existing.filter(v => v === GROUND_MATERIAL_INDEX.concrete).length, 2.25 * concreteTiles, 0.05 * 2.25 * concreteTiles, 'concrete area survives a 1.5 re-tile')
const fromFine = decodePropertyLayout(encodePropertyLayout(fine), LAYOUT_TILE)
assert.equal(fromFine?.tile, LAYOUT_TILE, 'a layout encoded at another tile decodes at the asked tile')
assert.equal(fromFine?.lot.cols, lot.cols)

console.log('verify-property-layout: ok')
