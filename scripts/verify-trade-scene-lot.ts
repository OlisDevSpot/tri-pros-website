import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { FRONT_DOOR, HOUSE } from '@/features/trade-scenes/constants/home-geometry'
import { GARAGE, GRADE, GROUND_ROWS, LOT, STREET_Z, WALK } from '@/features/trade-scenes/constants/home-lot'
import { garageBoxes } from '@/features/trade-scenes/lib/garage-boxes'
import { lotBoxes } from '@/features/trade-scenes/lib/lot-boxes'
import { lotHeightAt } from '@/features/trade-scenes/lib/lot-height-at'

function near(actual: number, expected: number, tolerance: number, label: string) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${label}: ${actual} is not within ${tolerance} of ${expected}`)
}
const EPS = 1e-9

assert.equal(LOT.left, -8.5, 'the lot starts 8.5 m left of the origin')
near(LOT.front, 10.1, EPS, 'the lot front')
near(LOT.back, -23.4, EPS, 'the lot back')
near(LOT.right, 13.92, EPS, 'the lot right')
assert.equal(GARAGE.x0, HOUSE.halfLength, 'the garage starts at the house wall')
assert.equal(GARAGE.z1, HOUSE.halfDepth, 'the garage is flush with the house front')
near(GARAGE.x1 - GARAGE.x0, 6.4, EPS, 'the garage width')
near(GARAGE.z1 - GARAGE.z0, 6.6, EPS, 'the garage depth')
assert.deepEqual(GARAGE.door, { width: 4.88, height: 2.13 }, 'the garage door size')

assert.equal(lotHeightAt(0), 0, 'the pad is level')
assert.equal(lotHeightAt(GRADE.padEnd), 0, 'the pad ends at padEnd')
near(lotHeightAt(LOT.front - 1e-9), -0.45, 1e-6, 'the front yard falls to the sidewalk')
near(lotHeightAt((STREET_Z.curb + STREET_Z.farCurb) / 2), -0.6, EPS, 'the street is below the pad')
GROUND_ROWS.forEach(([z, y], i) => {
  if (i > 0) {
    assert.ok(z > GROUND_ROWS[i - 1][0], `ground row ${i} lies beyond the one before`)
  }
  assert.ok([0, -0.45, -0.6].includes(y), `ground row ${i} sits at a known grade`)
  near(lotHeightAt(z), y, EPS, `the grade at ground row ${i}`)
  if (i > 0) {
    const [zPrev, yPrev] = GROUND_ROWS[i - 1]
    near(lotHeightAt((z + zPrev) / 2), (y + yPrev) / 2, EPS, `the grade halfway to ground row ${i}`)
  }
})

const lot = lotBoxes()
lot.blockWalls.slice(0, 3).forEach((wall, i) => near(wall.size[1], 1.83, EPS, `property wall ${i} height`))
lot.blockWalls.slice(3).forEach((wall, i) => {
  const cap = lot.wallCaps[3 + i]
  const top = cap.position[1] + cap.size[1] / 2
  assert.ok(top - lotHeightAt(cap.position[2]) <= 1.07 + EPS, `the low front wall segment ${i} stays within 1.07 m, cap included`)
  assert.ok(wall.position[1] + wall.size[1] / 2 <= top, `the low front wall segment ${i} carries its cap`)
})

const pitched = garageBoxes('pitched')
const flat = garageBoxes('low-slope')
assert.equal(pitched.doorMouldings.length, 32, 'door mouldings')
assert.equal(pitched.doorFields.length, 24, 'door fields')
assert.equal(pitched.doorWindows.length, 8, 'door windows')
assert.equal(pitched.doorLines.length, 3, 'door section joints')
const faceOf = (box: { size: readonly number[], position: readonly number[] }) => box.position[2] + box.size[2] / 2
const faces = [pitched.door[0], pitched.doorMouldings[0], pitched.doorFields[0], pitched.doorWindows[0], pitched.doorLines[0], pitched.trim[0]].map(faceOf)
faces.forEach((a, i) => faces.slice(i + 1).forEach((b, j) => {
  assert.ok(Math.abs(a - b) >= 0.002, `door surfaces ${i} and ${i + 1 + j} do not share a plane`)
}))

assert.equal(pitched.membrane.length, 0, 'a pitched garage has no membrane')
assert.equal(pitched.slopes.length, 2, 'a pitched garage has two slopes')
assert.equal(flat.slopes.length, 0, 'a flat garage has no slopes')
assert.equal(flat.fascia.length, 0, 'a flat garage has no fascia')
assert.equal(flat.membrane.length, 1, 'a flat garage has a membrane')

assert.ok(FRONT_DOOR.along >= WALK.x0 && FRONT_DOOR.along <= WALK.x1, 'the door opens onto the walk')

const DRIVE = { x0: GARAGE.x0 + 0.15, x1: GARAGE.x1 - 0.15 }
lot.mulch.forEach((bed, i) => {
  const x0 = bed.position[0] - bed.size[0] / 2
  const x1 = bed.position[0] + bed.size[0] / 2
  assert.ok(x1 <= WALK.x0 || x0 >= WALK.x1, `mulch bed ${i} clears the walk`)
  assert.ok(x1 <= DRIVE.x0 || x0 >= DRIVE.x1, `mulch bed ${i} clears the driveway`)
})

const read = (path: string) => readFileSync(path, 'utf8')
assert.ok(!/home-lot/.test(read('src/features/trade-scenes/constants/home-geometry.ts')), 'home-geometry does not import home-lot')
const uiSources = readdirSync('src/features/trade-scenes/ui', { recursive: true, encoding: 'utf8' }).filter(file => file.endsWith('.tsx'))
uiSources.forEach((file) => {
  assert.ok(!/\b(?:garageBoxes|lotBoxes)\(/.test(read(join('src/features/trade-scenes/ui', file))), `${file} reads the module-level box lists`)
})

console.log('verify-trade-scene-lot: ok')
