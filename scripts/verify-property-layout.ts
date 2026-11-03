import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { GROUND_MATERIAL_IDS, GROUND_MATERIAL_INDEX, GROUND_MATERIALS } from '@/features/trade-scenes/constants/ground-materials'
import { HOUSE } from '@/features/trade-scenes/constants/home-geometry'
import { GARAGE, LOT, WALK } from '@/features/trade-scenes/constants/home-lot'
import { DEFAULT_LAYOUT } from '@/features/trade-scenes/constants/layout-fixtures'
import { FEET_PER_METRE, LAYOUT_TILE } from '@/features/trade-scenes/constants/layout-grid'
import { groundMaterialAt } from '@/features/trade-scenes/lib/ground-material-at'
import { metresOf, tilesOf } from '@/features/trade-scenes/lib/tile-units'

function near(actual: number, expected: number, tolerance: number, label: string) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} is not within ${tolerance} of ${expected}`)
}

near(LAYOUT_TILE * FEET_PER_METRE, 2, 1e-3, 'the tile is two feet')
near(metresOf(tilesOf(12, LAYOUT_TILE), LAYOUT_TILE), 12, LAYOUT_TILE / 2, 'metres survive a round trip through tiles')

assert.equal(GROUND_MATERIAL_IDS.length, 11, 'eleven ground materials')
const scopesSeed = readFileSync('src/shared/db/seeds/data/scopes.ts', 'utf8')
const materialsSeed = readFileSync('src/shared/db/seeds/data/materials.ts', 'utf8')
for (const id of GROUND_MATERIAL_IDS) {
  const material = GROUND_MATERIALS[id]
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

console.log('verify-property-layout: ok')
