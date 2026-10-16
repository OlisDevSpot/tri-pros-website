import type { AssemblyKit } from '@/features/trade-scenes/constants/assembly-kits'
import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { AssemblyId } from '@/shared/modules/construction/core/constants/assembly-ids'
import type { BillCutAddOnId } from '@/shared/modules/construction/core/constants/bill-cut-add-ons'
import type { PropertyProfile, Weather } from '@/shared/modules/construction/core/types'
import assert from 'node:assert/strict'

import { HOME_SCENE_DEFAULTS } from '@/features/trade-scenes/constants/home-scene-defaults'
import { castResidents } from '@/features/trade-scenes/lib/cast-residents'
import { comfortFromReadings } from '@/features/trade-scenes/lib/comfort-from-readings'
import { resolveScene } from '@/features/trade-scenes/lib/resolve-scene'
import { yearBuiltRanges } from '@/shared/constants/enums/customers'
import { ROOF_ATTIC } from '@/shared/modules/construction/core/constants/assemblies/roof-attic'
import { CLIMATE_PRESETS, CLIMATES } from '@/shared/modules/construction/core/constants/climate-presets'
import { insulationLevels, roofTypes } from '@/shared/modules/construction/core/constants/enums'
import { SCOPE_INSTALLS } from '@/shared/modules/construction/core/constants/scope-installs'
import { inferRoofAtticExistingConditions } from '@/shared/modules/construction/core/lib/assemblies/roof-attic/infer-existing-conditions'
import { combineCuts } from '@/shared/modules/construction/core/lib/combine-cuts'
import { cutFor } from '@/shared/modules/construction/core/lib/cut-for'
import { relativeHeatFlow } from '@/shared/modules/construction/core/lib/relative-heat-flow'
import { relativeWaterFlow } from '@/shared/modules/construction/core/lib/relative-water-flow'
import { resolveAssembly } from '@/shared/modules/construction/core/lib/resolve-assembly'
import { resolveTradeBillCuts } from '@/shared/modules/construction/core/lib/resolve-trade-bill-cuts'
import { thermalWalk } from '@/shared/modules/construction/core/lib/thermal-walk'

const WEATHERS = ['summer', 'winter', 'rain'] as const satisfies readonly Weather[]
const VIEWS = ['existing', 'proposed'] as const
const ADD_ON_PICKS: readonly BillCutAddOnId[][] = [[], ['cool-roof']]

const TEAR_OFF = 'bd60ca1b-548b-821d-bd96-011624aa0fbb'
const TORCH_DOWN = '31a0ca1b-548b-8013-9ad6-fbb929ef9b06'
const ATTIC_REPLACEMENT = 'a5f0ca1b-548b-838a-89da-8134c5bfc738'
const RADIANT_BARRIER = 'c050ca1b-548b-825d-b707-01aff56ca25d'
const FULL_BUILD = [TEAR_OFF, ATTIC_REPLACEMENT, RADIANT_BARRIER]

const cuts = resolveTradeBillCuts()
const BILLS: TradeSceneInputs['bills'] = {
  electric: { now: 300, cut: { mode: 'trades', value: null } },
  gas: { now: 120, cut: { mode: 'trades', value: null } },
}

const profile = (facts: Partial<PropertyProfile>): PropertyProfile => ({ ...HOME_SCENE_DEFAULTS.property, ...facts })
const inputs = (overrides: Partial<TradeSceneInputs>): TradeSceneInputs => ({ ...HOME_SCENE_DEFAULTS, ...overrides })
function roofAttic(scene: ReturnType<typeof resolveScene>) {
  const target = scene.assemblies['roof-attic']
  assert.ok(target, 'roof-attic resolves')
  return target
}

// The defaults: an all-unknown profile and household still resolve, with typical wording and a neutral couple.
const unknown = resolveScene(HOME_SCENE_DEFAULTS, cuts)
assert.equal(roofAttic(unknown).basis, 'typical')
assert.equal(unknown.heading.title, 'What is above a typical ceiling')
assert.equal(unknown.heading.eyebrow, 'Roof & attic, x-rayed')
assert.equal(unknown.residents.length, 2, 'an all-null input casts two residents')
assert.ok(unknown.residents.every(resident => resident.role === 'adult' && resident.age === 'middle'), 'a neutral couple')
assert.equal(unknown.savings.cut?.bill, 0, 'no bill typed')
assert.equal(unknown.meterSpeed, unknown.equipmentLoad, 'with no bill typed, the meter follows the heat flow')

// Criterion 1: readings, paint and savings all come from the one set of resolved parts.
for (const roofType of roofTypes) {
  const property = profile({ yearBuilt: '1950-1978', roofType, insulationLevel: 'low' })
  const existing = inferRoofAtticExistingConditions(property)
  for (const weather of WEATHERS) {
    for (const climate of CLIMATES) {
      for (const view of VIEWS) {
        for (const addOns of ADD_ON_PICKS) {
          const label = `${roofType} · ${weather} · ${climate} · ${view} · [${addOns.join(',')}]`
          const scene = resolveScene(inputs({ property, weather, climate, view, addOns, proposedScopeIds: FULL_BUILD, bills: BILLS }), cuts)
          const target = roofAttic(scene)
          const parts = resolveAssembly(ROOF_ATTIC, { existing, proposedScopeIds: FULL_BUILD, view, addOns })
          assert.deepEqual(target.parts, parts, `${label}: parts`)
          assert.equal(target.form, existing.form, `${label}: form`)
          assert.equal(target.basis, existing.basis, `${label}: basis`)

          if (weather === 'rain') {
            assert.equal(target.mode, 'water', `${label}: mode`)
            assert.deepEqual(target.water, relativeWaterFlow(parts, 'rain'), `${label}: water`)
            assert.equal(target.heat, null, `${label}: no heat in rain`)
            assert.equal(target.walk, null, `${label}: no walk in rain`)
            assert.equal(scene.readings, null, `${label}: no readings in rain`)
            assert.equal(scene.comfort, null, `${label}: no comfort in rain`)
            assert.equal(scene.equipmentLoad, 0, `${label}: equipment rests in rain`)
            assert.equal(scene.meterSpeed, 0, `${label}: meter rests in rain`)
            assert.equal(scene.savings.category, null, `${label}: no bill category in rain`)
            assert.equal(scene.savings.cut, null, `${label}: no cut in rain`)
            continue
          }

          const walk = thermalWalk(ROOF_ATTIC, parts, weather, climate)
          const heat = relativeHeatFlow(ROOF_ATTIC, parts, weather, climate)
          assert.equal(target.mode, 'thermal', `${label}: mode`)
          assert.equal(target.water, null, `${label}: no water in ${weather}`)
          assert.deepEqual(target.walk, walk, `${label}: walk`)
          assert.deepEqual(scene.readings, walk.readings, `${label}: readings`)
          assert.deepEqual(target.heat?.parts, heat.parts, `${label}: heat paint`)
          assert.deepEqual(target.heat, heat, `${label}: heat ribbons`)
          assert.equal(scene.comfort, comfortFromReadings(walk.readings, CLIMATE_PRESETS[climate][weather].setpoint), `${label}: comfort`)
          assert.equal(scene.equipmentLoad, heat.boundaries.at(-1), `${label}: equipment load`)

          // A scope counts toward savings only when one of its installs lands in the resolved parts.
          const landed = (scopeId: string) => SCOPE_INSTALLS[scopeId]!.installs.some(install => parts.find(part => part.id === install.part)?.condition === 'installed')
          const trades = ROOF_ATTIC.trades.filter(trade => FULL_BUILD.some(scopeId => SCOPE_INSTALLS[scopeId]?.trade === trade && landed(scopeId)))
          const category = weather === 'summer' ? 'electric' : 'gas'
          const combined = combineCuts({ trades, addOns }, category, cuts)
          const cut = cutFor(BILLS[category], combined.parts, combined.combined)
          assert.equal(scene.savings.category, category, `${label}: category`)
          assert.deepEqual(scene.savings.cut, cut, `${label}: savings cut`)
          assert.equal(scene.meterSpeed, cut.after / cut.bill, `${label}: the meter follows the typed bill`)
          if (view === 'existing') {
            assert.deepEqual(scene.savings.cut?.parts, [], `${label}: today saves nothing`)
            assert.equal(scene.meterSpeed, 1, `${label}: today the meter runs the whole bill`)
          }
        }
      }
    }
  }
}

// The pinned savings: a pitched re-roof with cool shingles in summer cuts the attic and the cool roof; a torch-down on a pitched home lands nothing.
const coolSummer = resolveScene(inputs({ property: profile({ yearBuilt: '1950-1978', roofType: 'shingle', insulationLevel: 'low' }), view: 'proposed', proposedScopeIds: FULL_BUILD, addOns: ['cool-roof'], bills: BILLS }), cuts)
assert.deepEqual(coolSummer.savings.cut?.parts.map(part => part.source), ['attic-and-basement', 'cool-roof'])
const torchDownOnPitched = resolveScene(inputs({ property: profile({ roofType: 'shingle' }), view: 'proposed', proposedScopeIds: [TORCH_DOWN], addOns: ['cool-roof'], bills: BILLS }), cuts)
assert.equal(roofAttic(torchDownOnPitched).parts.find(part => part.id === 'covering')?.condition, 'worn', 'a membrane cannot go on a pitched roof')
assert.deepEqual(torchDownOnPitched.savings.cut?.parts, [], 'so the roof trade saves nothing')
assert.deepEqual(torchDownOnPitched.savings.repairsByTrade, {}, 'and has no repairs to avoid')

// Repairs: every trade with a landed scope, working number unless overridden, monthly in whole dollars.
const repairs = resolveScene(inputs({ view: 'proposed', proposedScopeIds: [TEAR_OFF, ATTIC_REPLACEMENT] }), cuts).savings
assert.deepEqual(repairs.repairsByTrade, { 'roof-and-gutters': { value: 400, source: 'working' }, 'attic-and-basement': { value: 0, source: 'working' } })
assert.equal(repairs.repairsMonthly, 33)
const overridden = resolveScene(inputs({ view: 'proposed', proposedScopeIds: [TEAR_OFF], repairsOverrides: { 'roof-and-gutters': 600 } }), cuts).savings
assert.deepEqual(overridden.repairsByTrade, { 'roof-and-gutters': { value: 600, source: 'input' } })
assert.equal(overridden.repairsMonthly, 50)
assert.equal(resolveScene(inputs({ view: 'proposed', proposedScopeIds: [TEAR_OFF], weather: 'rain' }), cuts).savings.repairsMonthly, 33, 'repairs do not depend on the weather')

// Criterion 2: "your" only over a recorded basis, across every roof type × era × insulation; the copy never mentions solar.
for (const roofType of [...roofTypes, null]) {
  for (const yearBuilt of [...yearBuiltRanges, null]) {
    for (const insulationLevel of [...insulationLevels, null]) {
      for (const view of VIEWS) {
        for (const weather of WEATHERS) {
          const scene = resolveScene(inputs({ property: profile({ roofType, yearBuilt, insulationLevel }), view, weather }), cuts)
          const { basis } = roofAttic(scene)
          const { eyebrow, title, lead } = scene.heading
          const label = `${roofType} · ${yearBuilt} · ${insulationLevel} · ${view} · ${weather}`
          assert.equal(/\byour\b/i.test(title), basis === 'recorded', `${label}: "your" in the title only when recorded (${basis}: ${title})`)
          assert.ok(!/\byour\b/i.test(eyebrow) && !/\byour\b/i.test(lead), `${label}: no "your" outside the title`)
          assert.ok(![eyebrow, title, lead].some(line => /solar/i.test(line)), `${label}: never solar`)
          assert.ok(title.length > 0 && lead.length > 0, `${label}: heading filled`)
          if (basis === 'era-typical') {
            assert.ok(title.startsWith('What homes built ') && title.endsWith(' usually hide'), `${label}: era wording (${title})`)
          }
        }
      }
    }
  }
}

// Comfort: the gap between the ceiling surface and the setpoint, either way.
const readings = (innerSurface: number) => ({ outerSurface: 0, cavityAir: null, innerSurface })
assert.equal(comfortFromReadings(readings(77.5), 76), 'strained', '1.5 °F over is strained')
assert.equal(comfortFromReadings(readings(68.5), 70), 'strained', '1.5 °F under is strained')
assert.equal(comfortFromReadings(readings(77.2), 76), 'fair')
assert.equal(comfortFromReadings(readings(77), 76), 'comfortable', '1.0 °F is comfortable')
assert.equal(comfortFromReadings(readings(69.4), 70), 'comfortable')

const shingleR11 = profile({ yearBuilt: '1950-1978', roofType: 'shingle', insulationLevel: 'low' })
const strained = resolveScene(inputs({ property: shingleR11, weather: 'summer', climate: 'inland', view: 'existing' }), cuts)
assert.equal(strained.comfort, 'strained', `R-11 inland summer today (ceiling ${strained.readings?.innerSurface})`)
const comfortable = resolveScene(inputs({ property: shingleR11, weather: 'summer', climate: 'inland', view: 'proposed', proposedScopeIds: FULL_BUILD, addOns: ['cool-roof'] }), cuts)
assert.equal(comfortable.comfort, 'comfortable', `full build with cool roof inland summer (ceiling ${comfortable.readings?.innerSurface})`)
console.log(`  comfort gaps: today ${(strained.readings!.innerSurface - 76).toFixed(2)} °F, full build ${(comfortable.readings!.innerSurface - 76).toFixed(2)} °F`)

// Rain: worn layers let water through today; a re-roof stops it.
const rainToday = resolveScene(inputs({ property: shingleR11, weather: 'rain', view: 'existing' }), cuts)
assert.ok(rainToday.leak.reachesInside > 0, 'today the rain reaches inside')
assert.equal(rainToday.savings.category, null)
const rainWater = roofAttic(rainToday).water!
assert.ok(rainToday.leak.soakedPartIds.length > 0, 'worn parts soak')
assert.deepEqual(rainToday.leak.soakedPartIds, Object.keys(rainWater.soaked).filter(id => rainWater.soaked[id] > 0), 'only parts that actually soak')
const rainReroof = resolveScene(inputs({ property: shingleR11, weather: 'rain', view: 'proposed', proposedScopeIds: [TEAR_OFF] }), cuts)
assert.equal(rainReroof.leak.reachesInside, 0, 'a re-roof keeps the rain out')
assert.deepEqual(rainReroof.leak.soakedPartIds, [], 'zero-valued soaks are not listed')
assert.equal(resolveScene(inputs({ property: shingleR11, weather: 'summer' }), cuts).leak.reachesInside, 0, 'no leak outside rain')

// Cool roof off: the covering stays standard and the roof cuts nothing.
const coolOff = resolveScene(inputs({ property: shingleR11, weather: 'summer', view: 'proposed', proposedScopeIds: [TEAR_OFF], addOns: [], bills: BILLS }), cuts)
assert.ok(!coolOff.savings.cut?.parts.some(part => part.source === 'roof-and-gutters' || part.source === 'cool-roof'), 'no roof part in the cut')
assert.equal(roofAttic(coolOff).parts.find(part => part.id === 'covering')?.material, 'shingle')

// Casting.
const cast = (type: TradeSceneInputs['household']['type'], ageGroup: TradeSceneInputs['household']['ageGroup']) => castResidents({ type, ageGroup })
const summary = (residents: ReturnType<typeof castResidents>) => residents.map(resident => `${resident.role}:${resident.age}`).sort()
assert.deepEqual(summary(cast(null, null)), ['adult:middle', 'adult:middle'])
assert.deepEqual(summary(cast('Single man', '25-45')), ['adult:young'])
assert.deepEqual(summary(cast('Single woman', '75-or-older')), ['adult:senior'])
assert.deepEqual(summary(cast('Couple', '45-65')), ['adult:middle', 'adult:middle'])
const familySenior = cast('Family', '65-75')
assert.equal(familySenior.filter(resident => resident.role === 'adult' && resident.age === 'senior').length, 2, 'family/senior: two senior adults')
assert.equal(familySenior.filter(resident => resident.role === 'child').length, 2, 'family/senior: two children')
assert.equal(familySenior.length, 4)
const relativesSenior = cast('Relatives', '75-or-older')
assert.equal(relativesSenior.filter(resident => resident.age === 'middle').length, 1, 'relatives/senior: exactly one middle')
assert.equal(relativesSenior.length, 3)
assert.deepEqual(summary(cast('Relatives', 'under-25')), ['adult:senior', 'adult:young', 'adult:young'])
for (const residents of [familySenior, relativesSenior, cast(null, null)]) {
  assert.equal(new Set(residents.map(resident => resident.id)).size, residents.length, 'resident ids are unique')
}

// A weather the kit does not draw: the assembly still resolves, with no mode and no flow.
const noRainKit: Partial<Record<AssemblyId, AssemblyKit>> = { 'roof-attic': { anchor: 'roof', weathers: ['summer', 'winter'] } }
const unsupported = roofAttic(resolveScene(inputs({ property: shingleR11, weather: 'rain' }), cuts, noRainKit))
assert.equal(unsupported.mode, null, 'a kit without rain has no mode in rain')
assert.equal(unsupported.water, null)
assert.equal(unsupported.heat, null)
assert.equal(roofAttic(resolveScene(inputs({ property: shingleR11, weather: 'rain' }), cuts)).mode, 'water', 'the registered kit draws rain')

console.log('verify-trade-scene: ok')
