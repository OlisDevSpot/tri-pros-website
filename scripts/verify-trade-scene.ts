import type { RemodelRoiFormValues } from '@/features/calculators/remodel-roi-calculator/schemas/form'
import type { AssemblyKit } from '@/features/trade-scenes/constants/assembly-kits'
import type { SceneSavings, TradeSceneInputs } from '@/features/trade-scenes/types'
import type { AssemblyId } from '@/shared/modules/construction/core/constants/assembly-ids'
import type { BillCutAddOnId } from '@/shared/modules/construction/core/constants/bill-cut-add-ons'
import type { PropertyProfile, Weather } from '@/shared/modules/construction/core/types'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { createRemodelRoiDefaults, createTradePicks } from '@/features/calculators/remodel-roi-calculator/constants/form-defaults'
import { projectRemodelRoi } from '@/features/calculators/remodel-roi-calculator/lib/project-remodel-roi'
import { resolveRemodelRoiConfig } from '@/features/calculators/remodel-roi-calculator/lib/resolve-config'
import { ASSEMBLY_KITS } from '@/features/trade-scenes/constants/assembly-kits'
import { ASSEMBLY_SCREENS } from '@/features/trade-scenes/constants/assembly-screens'
import { INFER_EXISTING_CONDITIONS } from '@/features/trade-scenes/constants/existing-conditions'
import * as HOME_SCENE_COPY from '@/features/trade-scenes/constants/home-scene-copy'
import { ANCHOR_PIN_LABELS, ASSEMBLY_HEADINGS, ASSEMBLY_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { HOME_SCENE_DEFAULTS } from '@/features/trade-scenes/constants/home-scene-defaults'
import { KIT_FLOW } from '@/features/trade-scenes/constants/roof-attic-flows'
import { SAVINGS_CATEGORIES } from '@/features/trade-scenes/constants/savings-categories'
import { SCENE_WEATHERS } from '@/features/trade-scenes/constants/scene-controls'
import { castResidents } from '@/features/trade-scenes/lib/cast-residents'
import { comfortFromReadings } from '@/features/trade-scenes/lib/comfort-from-readings'
import { homeRoofForm } from '@/features/trade-scenes/lib/home-roof-form'
import { resolveScene } from '@/features/trade-scenes/lib/resolve-scene'
import { heatRibbonPaths, rainRibbonPath } from '@/features/trade-scenes/lib/ribbon-paths'
import { savingsFigures } from '@/features/trade-scenes/lib/savings-figures'
import { scopePreviewPatch } from '@/features/trade-scenes/lib/scope-preview-patch'
import { viewModeOf } from '@/features/trade-scenes/lib/view-mode-of'
import { yearBuiltRanges } from '@/shared/constants/enums/customers'
import { ROOF_ATTIC } from '@/shared/modules/construction/core/constants/assemblies/roof-attic'
import { CLIMATE_PRESETS, CLIMATES, HEAT_WEATHER_PROFILES } from '@/shared/modules/construction/core/constants/climate-presets'
import { insulationLevels, roofTypes } from '@/shared/modules/construction/core/constants/enums'
import { SCOPE_INSTALLS } from '@/shared/modules/construction/core/constants/scope-installs'
import { inferRoofAtticExistingConditions } from '@/shared/modules/construction/core/lib/assemblies/roof-attic/infer-existing-conditions'
import { combineCuts } from '@/shared/modules/construction/core/lib/combine-cuts'
import { cutFor } from '@/shared/modules/construction/core/lib/cut-for'
import { relativeHeatFlow } from '@/shared/modules/construction/core/lib/relative-heat-flow'
import { relativeWaterFlow } from '@/shared/modules/construction/core/lib/relative-water-flow'
import { resolveAssembly } from '@/shared/modules/construction/core/lib/resolve-assembly'
import { resolveTradeBillCuts } from '@/shared/modules/construction/core/lib/resolve-trade-bill-cuts'
import { seasonOf } from '@/shared/modules/construction/core/lib/season-of'
import { thermalWalk } from '@/shared/modules/construction/core/lib/thermal-walk'

const VIEWS = ['existing', 'proposed'] as const
const ADD_ON_PICKS: readonly BillCutAddOnId[][] = [[], ['cool-roof']]

const TEAR_OFF = 'bd60ca1b-548b-821d-bd96-011624aa0fbb'
const TORCH_DOWN = '31a0ca1b-548b-8013-9ad6-fbb929ef9b06'
const ATTIC_REPLACEMENT = 'a5f0ca1b-548b-838a-89da-8134c5bfc738'
const RADIANT_BARRIER = 'c050ca1b-548b-825d-b707-01aff56ca25d'
const REDECK = 'a2c0ca1b-548b-8296-a58d-01b88fb83405'
const GUTTERS = '0e90ca1b-548b-8388-8bae-81bd2bb61e4b'
const TILE_RESET = '90d0ca1b-548b-82da-96b5-81a9f501bcce'
const FULL_BUILD = [TEAR_OFF, ATTIC_REPLACEMENT, RADIANT_BARRIER]
const SCOPE_SETS: Record<string, string[]> = {
  'full build': FULL_BUILD,
  'roof only': [TEAR_OFF, GUTTERS],
  'attic only': [ATTIC_REPLACEMENT, RADIANT_BARRIER],
}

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
assert.equal(unknown.savings.cuts.electric.bill, 0, 'no bill typed')
assert.equal(unknown.meterSpeed, unknown.equipmentLoad, 'with no bill typed, the meter follows the heat flow')

// Criterion 1: readings, paint and savings all come from the one set of resolved parts.
for (const roofType of roofTypes) {
  const property = profile({ yearBuilt: '1950-1978', roofType, insulationLevel: 'low' })
  const existing = inferRoofAtticExistingConditions(property)
  for (const weather of SCENE_WEATHERS) {
    for (const climate of CLIMATES) {
      for (const view of VIEWS) {
        for (const addOns of ADD_ON_PICKS) {
          for (const [setName, scopeIds] of Object.entries(SCOPE_SETS)) {
            const label = `${roofType} · ${weather} · ${climate} · ${view} · [${addOns.join(',')}] · ${setName}`
            checkOneScene({ label, property, existing, weather, climate, view, addOns, scopeIds })
          }
        }
      }
    }
  }
}

function checkOneScene({ label, property, existing, weather, climate, view, addOns, scopeIds }: {
  label: string
  property: PropertyProfile
  existing: ReturnType<typeof inferRoofAtticExistingConditions>
  weather: Weather
  climate: (typeof CLIMATES)[number]
  view: TradeSceneInputs['view']
  addOns: BillCutAddOnId[]
  scopeIds: string[]
}) {
  const scene = resolveScene(inputs({ property, weather, climate, view, addOns, proposedScopeIds: scopeIds, bills: BILLS }), cuts)
  const target = roofAttic(scene)
  const parts = resolveAssembly(ROOF_ATTIC, { existing, proposedScopeIds: scopeIds, view, addOns })
  assert.deepEqual(target.parts, parts, `${label}: parts`)
  assert.equal(target.form, existing.form, `${label}: form`)
  assert.equal(target.basis, existing.basis, `${label}: basis`)

  // A scope counts toward savings only when one of its installs lands in the resolved parts, an add-on only when its swap is drawn.
  const installed = (id: string) => parts.find(part => part.id === id && part.condition === 'installed')
  const landedScopes = scopeIds.flatMap(scopeId => SCOPE_INSTALLS[scopeId]!.installs.some(install => installed(install.part)) ? [SCOPE_INSTALLS[scopeId]!] : [])
  const trades = ROOF_ATTIC.trades.filter(trade => landedScopes.some(entry => entry.trade === trade))
  const drawnAddOns = addOns.filter(addOn => landedScopes.some(entry => entry.installs.some((install) => {
    const swap = install.swapsWith?.[addOn]
    return swap !== undefined && installed(install.part)?.material === swap
  })))
  // Bills are facts: the weather never hides one.
  for (const category of SAVINGS_CATEGORIES) {
    const combined = combineCuts({ trades, addOns: drawnAddOns }, category, cuts)
    const cut = trades.length === 0 ? cutFor(BILLS[category], [], 0) : cutFor(BILLS[category], combined.parts, combined.combined)
    assert.deepEqual(scene.savings.cuts[category], cut, `${label}: ${category} cut`)
  }
  // Cool shingles are drawn only by a tear-off on a pitched home, and cut only the electric bill.
  const coolDrawn = existing.form === 'pitched' && view === 'proposed' && scopeIds.includes(TEAR_OFF) && addOns.includes('cool-roof')
  assert.equal(scene.savings.cuts.electric.parts.some(part => part.source === 'cool-roof'), coolDrawn, `${label}: cool-roof cut only with a drawn cool covering`)
  assert.ok(!scene.savings.cuts.gas.parts.some(part => part.source === 'cool-roof'), `${label}: cool roof never cuts gas`)
  assert.equal(scene.meterSpeed, weather === 'rain' ? 0 : scene.savings.cuts.electric.after / scene.savings.cuts.electric.bill, `${label}: the meter follows the typed electric bill`)
  if (weather === 'rain') {
    assert.equal(target.mode, 'water', `${label}: mode`)
    assert.deepEqual(target.water, relativeWaterFlow(parts, 'rain'), `${label}: water`)
    assert.equal(target.heat, null, `${label}: no heat in rain`)
    assert.equal(target.walk, null, `${label}: no walk in rain`)
    assert.equal(scene.readings, null, `${label}: no readings in rain`)
    assert.equal(scene.comfort, null, `${label}: no comfort in rain`)
    assert.equal(scene.equipmentLoad, 0, `${label}: equipment rests in rain`)
    assert.equal(scene.meterSpeed, 0, `${label}: meter rests in rain`)
    return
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

  if (view === 'existing') {
    assert.deepEqual(scene.savings.cuts.electric.parts, [], `${label}: today saves nothing`)
    assert.equal(scene.meterSpeed, 1, `${label}: today the meter runs the whole bill`)
  }
}

// The pinned savings: a pitched re-roof with cool shingles in summer cuts the attic and the cool roof; a torch-down on a pitched home lands nothing.
const coolSummer = resolveScene(inputs({ property: profile({ yearBuilt: '1950-1978', roofType: 'shingle', insulationLevel: 'low' }), view: 'proposed', proposedScopeIds: FULL_BUILD, addOns: ['cool-roof'], bills: BILLS }), cuts)
assert.deepEqual(coolSummer.savings.cuts.electric.parts.map(part => part.source), ['attic-and-basement', 'cool-roof'])
const torchDownOnPitched = resolveScene(inputs({ property: profile({ roofType: 'shingle' }), view: 'proposed', proposedScopeIds: [TORCH_DOWN], addOns: ['cool-roof'], bills: BILLS }), cuts)
assert.equal(roofAttic(torchDownOnPitched).parts.find(part => part.id === 'covering')?.condition, 'worn', 'a membrane cannot go on a pitched roof')
assert.deepEqual(torchDownOnPitched.savings.cuts.electric.parts, [], 'so the roof trade saves nothing')
assert.deepEqual(torchDownOnPitched.savings.repairsByTrade, {}, 'and has no repairs to avoid')

// The cool roof counts only when its covering is drawn: these land roof work but leave the covering as it is.
const noCoolCovering: [string, PropertyProfile['roofType'], string[]][] = [
  ['redeck', 'shingle', [REDECK]],
  ['gutters', 'shingle', [GUTTERS]],
  ['tile reset', 'tile', [TILE_RESET]],
  ['flat + tear-off', 'flat', [TEAR_OFF]],
]
for (const [name, roofType, proposedScopeIds] of noCoolCovering) {
  const scene = resolveScene(inputs({ property: profile({ roofType }), view: 'proposed', proposedScopeIds, addOns: ['cool-roof'], bills: BILLS }), cuts)
  assert.ok(scene.savings.repairsByTrade['roof-and-gutters'], `${name}: the roof trade lands`)
  assert.ok(!scene.savings.cuts.electric.parts.some(part => part.source === 'cool-roof'), `${name}: no cool-roof part without a cool covering`)
}
const coolTearOff = resolveScene(inputs({ property: profile({ roofType: 'shingle' }), view: 'proposed', proposedScopeIds: [TEAR_OFF], addOns: ['cool-roof'], bills: BILLS }), cuts)
assert.deepEqual(coolTearOff.savings.cuts.electric.parts, [{ source: 'cool-roof', percent: 8 }], 'a shingle tear-off draws cool shingles, so the cool roof counts')

// A typed cut applies to the proposed build, never to today's figures.
const typedBills: TradeSceneInputs['bills'] = { ...BILLS, electric: { now: 300, cut: { mode: 'percent', value: 30 } } }
const typedToday = resolveScene(inputs({ property: profile({ roofType: 'shingle' }), view: 'existing', proposedScopeIds: [TEAR_OFF], bills: typedBills }), cuts)
assert.equal(typedToday.savings.cuts.electric.after, typedToday.savings.cuts.electric.bill, 'today keeps the whole bill')
assert.equal(typedToday.meterSpeed, 1, 'today the meter runs the whole bill')
const typedProposed = resolveScene(inputs({ property: profile({ roofType: 'shingle' }), view: 'proposed', proposedScopeIds: [TEAR_OFF], bills: typedBills }), cuts)
assert.equal(typedProposed.savings.cuts.electric.after, 210, 'the proposed build honours the typed cut, as the ROI calculator does')
assert.equal(typedProposed.meterSpeed, 0.7)

// Repairs: every trade with a landed scope, working number unless overridden, monthly in whole dollars.
const repairs = resolveScene(inputs({ view: 'proposed', proposedScopeIds: [TEAR_OFF, ATTIC_REPLACEMENT] }), cuts).savings
assert.deepEqual(repairs.repairsByTrade, { 'roof-and-gutters': { value: 400, source: 'working' }, 'attic-and-basement': { value: 0, source: 'working' } })
assert.equal(repairs.repairsMonthly, 33)
const overridden = resolveScene(inputs({ view: 'proposed', proposedScopeIds: [TEAR_OFF], repairsOverrides: { 'roof-and-gutters': 600 } }), cuts).savings
assert.deepEqual(overridden.repairsByTrade, { 'roof-and-gutters': { value: 600, source: 'input' } })
assert.equal(overridden.repairsMonthly, 50)
assert.equal(resolveScene(inputs({ view: 'proposed', proposedScopeIds: [TEAR_OFF], weather: 'rain' }), cuts).savings.repairsMonthly, 33, 'repairs do not depend on the weather')

// Savings figures: a bill with no cut, or no typed bill, shows nothing rather than $0.
const billCut = (bill: number, after: number): SceneSavings['cuts']['electric'] => ({ bill, parts: [], combined: bill === 0 ? 0 : 1 - after / bill, after, typed: false })
const landedRepairs: SceneSavings['repairsByTrade'] = { 'roof-and-gutters': { value: 400, source: 'working' } }
const oneBill = savingsFigures({ cuts: { electric: billCut(300, 210), gas: billCut(0, 0) }, repairsMonthly: 33, repairsByTrade: landedRepairs })
assert.deepEqual(oneBill, { bills: { electric: 90, gas: null }, repairs: 33, total: 123 }, 'one bill typed, the other empty')
const electricOnly = savingsFigures({ cuts: { electric: billCut(300, 210), gas: billCut(0, 0) }, repairsMonthly: 0, repairsByTrade: landedRepairs })
assert.equal(electricOnly.total, null, 'a single figure has nothing to total')
const nothingLanded = savingsFigures({ cuts: { electric: billCut(300, 300), gas: billCut(120, 120) }, repairsMonthly: 0, repairsByTrade: {} })
assert.deepEqual(nothingLanded, { bills: { electric: null, gas: null }, repairs: null, total: null }, 'nothing landed')
const noGasCut = savingsFigures({ cuts: { electric: billCut(300, 210), gas: billCut(120, 120) }, repairsMonthly: 33, repairsByTrade: landedRepairs })
assert.equal(noGasCut.bills.gas, null, 'a gas bill with no cut shows no figure')
const bothBills = savingsFigures({ cuts: { electric: billCut(300, 210), gas: billCut(120, 100) }, repairsMonthly: 33, repairsByTrade: landedRepairs })
assert.equal(bothBills.total, 90 + 20 + 33, 'together sums the shown figures')

// Criterion 3: the dollars the scene shows a homeowner equal the Remodel ROI calculator's for the same bill and picks.
const roiConfig = resolveRemodelRoiConfig()
const roiPicks = createTradePicks()
function roiCut(category: 'electric' | 'gas', bill: TradeSceneInputs['bills']['electric'], picks: (form: RemodelRoiFormValues) => void) {
  const form = createRemodelRoiDefaults(roiConfig)
  form.bills[category] = bill
  picks(form)
  return projectRemodelRoi(form, roiConfig).cuts[category]
}
const roiCases: { name: string, category: 'electric' | 'gas', weather: Weather, scopeIds: string[], addOns: BillCutAddOnId[], picks: (form: RemodelRoiFormValues) => void }[] = [
  { name: 'summer electric, tear-off + cool roof', category: 'electric', weather: 'summer', scopeIds: [TEAR_OFF], addOns: ['cool-roof'], picks: (form) => { form.trades['roof-and-gutters'] = { ...roiPicks['roof-and-gutters'], coolRoof: true } } },
  { name: 'winter gas, attic insulation', category: 'gas', weather: 'winter', scopeIds: [ATTIC_REPLACEMENT], addOns: [], picks: (form) => { form.trades['attic-and-basement'] = roiPicks['attic-and-basement'] } },
]
for (const { name, category, weather, scopeIds, addOns, picks } of roiCases) {
  const now = category === 'electric' ? 300 : 120
  for (const cut of [{ mode: 'trades', value: null }, { mode: 'percent', value: 30 }, { mode: 'amount', value: 25 }] as const) {
    const bill = { now, cut }
    const scene = resolveScene(inputs({ property: profile({ roofType: 'shingle' }), view: 'proposed', weather, proposedScopeIds: scopeIds, addOns, bills: { ...BILLS, [category]: bill } }), cuts).savings
    const roi = roiCut(category, bill, picks)
    const sceneCut = scene.cuts[category]
    assert.ok(roi.combined > 0, `${name} (${cut.mode}): the ROI cuts this bill, so the match is not vacuous`)
    assert.equal(sceneCut.combined, roi.combined, `${name} (${cut.mode}): combined equals the ROI's`)
    assert.equal(sceneCut.after, roi.after, `${name} (${cut.mode}): after equals the ROI's`)
    assert.deepEqual(sceneCut.parts, roi.parts, `${name} (${cut.mode}): the same parts`)
  }
}

// Criterion 2: "your" only over a recorded basis, across every roof type × era × insulation; the copy never mentions solar.
for (const roofType of [...roofTypes, null]) {
  for (const yearBuilt of [...yearBuiltRanges, null]) {
    for (const insulationLevel of [...insulationLevels, null]) {
      for (const view of VIEWS) {
        for (const weather of SCENE_WEATHERS) {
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
assert.equal(rainToday.savings.cuts.electric.bill, 0, 'rain hides no bill')
const rainWater = roofAttic(rainToday).water!
assert.ok(rainToday.leak.soakedPartIds.length > 0, 'worn parts soak')
assert.deepEqual(rainToday.leak.soakedPartIds, Object.keys(rainWater.soaked).filter(id => rainWater.soaked[id] > 0), 'only parts that actually soak')
const rainReroof = resolveScene(inputs({ property: shingleR11, weather: 'rain', view: 'proposed', proposedScopeIds: [TEAR_OFF] }), cuts)
assert.equal(rainReroof.leak.reachesInside, 0, 'a re-roof keeps the rain out')
assert.deepEqual(rainReroof.leak.soakedPartIds, [], 'zero-valued soaks are not listed')
assert.equal(resolveScene(inputs({ property: shingleR11, weather: 'summer' }), cuts).leak.reachesInside, 0, 'no leak outside rain')

// Normal: a mild afternoon the scene opens on.
assert.equal(HOME_SCENE_DEFAULTS.weather, 'normal', 'the scene opens in Normal')
assert.equal(SCENE_WEATHERS[0], 'normal')
const sceneIn = (weather: Weather, patch: Partial<TradeSceneInputs> = {}) => resolveScene(inputs({ property: shingleR11, weather, ...patch }), cuts)
const normalToday = sceneIn('normal')
assert.ok(normalToday.readings !== null && roofAttic(normalToday).mode === 'thermal' && roofAttic(normalToday).heat !== null, 'Normal draws readings, thermal mode and heat')
assert.ok(normalToday.equipmentLoad < sceneIn('summer').equipmentLoad, 'normal equipment load is below summer\'s')
const ceilingGap = (weather: Weather) => sceneIn(weather).readings!.innerSurface - sceneIn(weather, { view: 'proposed', proposedScopeIds: FULL_BUILD, addOns: ['cool-roof'] }).readings!.innerSurface
assert.ok(ceilingGap('normal') < ceilingGap('summer'), 'today vs build ceiling gap: normal < summer')
const noNormalKit: Partial<Record<AssemblyId, AssemblyKit>> = { 'roof-attic': { anchor: 'roof', weathers: ['summer', 'winter', 'rain'] } }
const noNormal = resolveScene(inputs({ property: shingleR11, weather: 'normal' }), cuts, noNormalKit)
assert.equal(roofAttic(noNormal).mode, null, 'a kit without Normal has no close-up mode')
assert.ok(noNormal.readings !== null, 'the home still reads Normal')
for (const view of VIEWS) {
  for (const weather of SCENE_WEATHERS) {
    assert.ok(sceneIn(weather, { view }).heading.lead.length > 0, `${view} · ${weather}: heading lead`)
  }
}

// Cool roof off: the covering stays standard and the roof cuts nothing.
const coolOff = resolveScene(inputs({ property: shingleR11, weather: 'summer', view: 'proposed', proposedScopeIds: [TEAR_OFF], addOns: [], bills: BILLS }), cuts)
assert.ok(!coolOff.savings.cuts.electric.parts.some(part => part.source === 'roof-and-gutters' || part.source === 'cool-roof'), 'no roof part in the cut')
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
const figures = (residents: ReturnType<typeof castResidents>) => residents.map(resident => resident.figure)
assert.deepEqual(figures(cast('Single woman', null)), ['woman'], 'a single woman is played by the woman figure')
assert.deepEqual(figures(cast('Single man', null)), ['man'])
assert.deepEqual(figures(cast(null, null)), ['man', 'woman'], 'the neutral couple is one of each')
assert.deepEqual(figures(cast('Family', null)), ['man', 'woman', 'man', 'woman'])

// A weather the kit does not draw: the assembly still resolves, with no mode and no flow.
const noRainKit: Partial<Record<AssemblyId, AssemblyKit>> = { 'roof-attic': { anchor: 'roof', weathers: ['summer', 'winter'] } }
const unsupported = roofAttic(resolveScene(inputs({ property: shingleR11, weather: 'rain' }), cuts, noRainKit))
assert.equal(unsupported.mode, null, 'a kit without rain has no mode in rain')
assert.equal(unsupported.water, null)
assert.equal(unsupported.heat, null)
const noSummerKit: Partial<Record<AssemblyId, AssemblyKit>> = { 'roof-attic': { anchor: 'roof', weathers: ['winter', 'rain'] } }
const noSummer = resolveScene(inputs({ property: shingleR11, weather: 'summer' }), cuts, noSummerKit)
assert.equal(roofAttic(noSummer).walk, null, 'a kit without summer draws no walk in summer')
assert.equal(roofAttic(noSummer).heat, null)
assert.equal(noSummer.comfort, 'strained', 'the home still reads the weather')
assert.ok(noSummer.readings !== null)
assert.equal(roofAttic(resolveScene(inputs({ property: shingleR11, weather: 'rain' }), cuts)).mode, 'water', 'the registered kit draws rain')

// The assembly kit's flows: the ribbons the rep points at must tell the same story as the model.
const flatR11 = profile({ yearBuilt: '1950-1978', roofType: 'flat', insulationLevel: 'low' })
for (const [label, property, roofScope] of [['gable', shingleR11, TEAR_OFF], ['flat', flatR11, TORCH_DOWN]] as const) {
  const kitFlows = (weather: Weather, view: 'existing' | 'proposed', scopeIds: string[], addOns: BillCutAddOnId[], peel = 1) => {
    const target = roofAttic(resolveScene(inputs({ property, weather, view, proposedScopeIds: scopeIds, addOns }), cuts))
    return { target, form: homeRoofForm(target.form), peel }
  }
  const heatEnd = (weather: 'summer' | 'winter', view: 'existing' | 'proposed', scopeIds: string[], addOns: BillCutAddOnId[]) => {
    const { target, form, peel } = kitFlows(weather, view, scopeIds, addOns)
    assert.ok(target.heat, `${label} ${weather}: heat`)
    const paths = heatRibbonPaths(form, target.parts, target.heat, seasonOf(weather)!, peel)
    assert.ok(paths, `${label} ${weather}: heat paths`)
    return paths
  }
  const build = [roofScope, ATTIC_REPLACEMENT, RADIANT_BARRIER]
  const withoutBarrier = [roofScope, ATTIC_REPLACEMENT]
  const today = heatEnd('summer', 'existing', [], [])
  for (const [buildLabel, scopeIds, addOns] of [['build', build, ['cool-roof']], ['build, no cool roof', build, []], ['no barrier', withoutBarrier, ['cool-roof']], ['no barrier, no cool roof', withoutBarrier, []]] as const) {
    const proposed = heatEnd('summer', 'proposed', [...scopeIds], [...addOns])
    const end = (paths: typeof today) => paths.main.widths.at(-1) ?? 0
    assert.ok(end(proposed) < end(today) * 0.6, `${label} summer ${buildLabel}: the ribbon into the room narrows well below today's`)
    const winter = heatEnd('winter', 'proposed', [...scopeIds], [...addOns])
    assert.equal(winter.reflected !== null, scopeIds.includes(RADIANT_BARRIER), `${label} winter ${buildLabel}: the barrier arc shows only with the barrier`)
  }
  assert.equal(heatEnd('winter', 'existing', [], []).reflected, null, `${label}: no barrier arc today`)
  const coolSummer = kitFlows('summer', 'proposed', build, ['cool-roof'])
  assert.equal(heatEnd('summer', 'proposed', build, ['cool-roof']).reflected?.widths[0], coolSummer.target.heat?.reflected, `${label}: the summer bounce is the covering's reflected share`)

  // Summer and winter run at full flow, so the main ribbon arrives at 1; Normal arrives at its flow share of that, continuous with what the walk carries.
  for (const [firstLabel, view, scopeIds, addOns] of [['today', 'existing', [], []], ['build with cool roof', 'proposed', build, ['cool-roof']]] as const) {
    const summerPaths = heatEnd('summer', view, [...scopeIds], [...addOns])
    const winterPaths = heatEnd('winter', view, [...scopeIds], [...addOns])
    const { target: normalTarget, form: normalForm, peel: normalPeel } = kitFlows('normal', view, [...scopeIds], [...addOns])
    assert.ok(normalTarget.heat, `${label} normal ${firstLabel}: heat`)
    const normalPaths = heatRibbonPaths(normalForm, normalTarget.parts, normalTarget.heat, seasonOf('normal')!, normalPeel)
    assert.ok(normalPaths, `${label} normal ${firstLabel}: heat paths`)
    assert.equal(summerPaths.main.widths[0], 1, `${label} summer ${firstLabel}: the ribbon still arrives whole`)
    assert.equal(winterPaths.main.widths[0], 1, `${label} winter ${firstLabel}: the ribbon still arrives whole`)
    assert.ok(Math.abs(normalPaths.main.widths[0] - summerPaths.main.widths[0] * HEAT_WEATHER_PROFILES.normal.flow) < 1e-9, `${label} normal ${firstLabel}: the first ribbon width is the flow share of summer's`)
    const first = normalPaths.main.widths[0]
    assert.ok(Math.abs(first - (normalTarget.heat.boundaries[0] + normalTarget.heat.reflected)) < 1e-9, `${label} normal ${firstLabel}: what arrives is what the walk carries plus what it sends back`)
  }

  const rain = (view: 'existing' | 'proposed', scopeIds: string[]) => {
    const { target, form, peel } = kitFlows('rain', view, scopeIds, [])
    assert.ok(target.water, `${label} rain: water`)
    const path = rainRibbonPath(form, target.parts, target.water, peel)
    assert.ok(path, `${label} rain: path`)
    return path
  }
  const leak = rain('existing', [])
  assert.ok(leak.drip, `${label}: today's rain reaches the ceiling and drips`)
  assert.ok((leak.path.points.at(-1)?.[1] ?? 1) < 0, `${label}: today's rain ends under the ceiling`)
  const shed = rain('proposed', [roofScope])
  assert.equal(shed.drip, null, `${label}: a new roof does not drip`)
  assert.equal(shed.path.points.at(-1)?.[2], KIT_FLOW.gutterZ, `${label}: a new roof's rain ends in the gutter`)
}

// Every string the screen can show, from every copy object, says "your" only in the recorded-basis title and never mentions solar.
const SAMPLE_ARGS: readonly unknown[][] = [
  ...['electric', 'gas'].map(category => [category]),
  ...SCENE_WEATHERS.map(weather => [weather]),
  ...Object.values(HOME_SCENE_COPY.ERA_PHRASE).map(phrase => [phrase]),
  ...CLIMATES.flatMap(climate => (['normal', 'summer', 'winter'] as const).map(weather => [climate, weather])),
]
function copyStrings(value: unknown, path: string): [string, string][] {
  if (typeof value === 'string') {
    return [[path, value]]
  }
  if (typeof value === 'function') {
    const fn = value as (...args: unknown[]) => unknown
    // A sample the function cannot take (a weather where it wants a bill) throws and is skipped; every function must take one.
    const lines = SAMPLE_ARGS.filter(args => args.length >= fn.length).flatMap((args) => {
      try {
        return copyStrings(fn(...args), `${path}(${args.join(', ')})`)
      }
      catch {
        return []
      }
    })
    assert.ok(lines.length > 0, `${path}: the copy walk found arguments it takes`)
    return lines
  }
  if (value !== null && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, entry]) => copyStrings(entry, `${path}.${key}`))
  }
  return []
}
// The recorded title is the one line allowed "your"; the heading loop above proves it shows only over a recorded basis.
const RECORDED_TITLE = /^ASSEMBLY_HEADINGS\.[\w-]+\.title\.recorded\(/
const screenCopy = Object.entries(HOME_SCENE_COPY).flatMap(([name, value]) => copyStrings(value, name))
assert.ok(screenCopy.some(([path]) => path.startsWith('SAVINGS_COPY.')) && screenCopy.some(([path]) => path.startsWith('PANEL_COPY.')), 'the copy walk reaches the savings and panel copy')
for (const [path, line] of screenCopy) {
  assert.ok(RECORDED_TITLE.test(path) || !/\byour\b/i.test(line), `${path}: no "your" (${line})`)
  assert.ok(!/solar/i.test(line), `${path}: never solar (${line})`)
}

// A registered kit needs its existing conditions, its heading copy, its upgrades label, its anchor's pin label and its lazy
// drawing, or the home throws, shows a pin that opens nothing, or lists work under no name. The drawing's map loads
// three.js, so its keys are read from the source text.
const kitComponentKeys = new Set([...readFileSync(join('src/features/trade-scenes/constants/assembly-kit-components.ts'), 'utf8').matchAll(/^\s+'([\w-]+)': dynamic\(/gm)].map(match => match[1]))
for (const [id, kit] of Object.entries(ASSEMBLY_KITS) as [AssemblyId, AssemblyKit | undefined][]) {
  assert.ok(kit, `${id}: registered`)
  assert.ok(INFER_EXISTING_CONDITIONS[id], `${id}: existing conditions are inferred`)
  assert.ok(ASSEMBLY_HEADINGS[id], `${id}: has heading copy`)
  assert.ok(ASSEMBLY_LABELS[id], `${id}: has a label over its upgrades`)
  assert.ok(ANCHOR_PIN_LABELS[kit.anchor], `${id}: its anchor ${kit.anchor} has a pin label`)
  assert.ok(kitComponentKeys.has(id), `${id}: has a drawing in ASSEMBLY_KIT_COMPONENTS`)
  assert.ok((ASSEMBLY_SCREENS[id]?.length ?? 0) > 0, `${id}: has an assembly screen with at least one block`)
}

// The resolver tier stays free of three.js, so the resolver and these scripts never pull a renderer in.
const THREE_IMPORT = /^\s*import\s[^;]*?\sfrom\s+'(?:three|three\/[^']*|@react-three\/[^']*)'|^\s*import\s+'(?:three|three\/[^']*|@react-three\/[^']*)'|\bimport\(\s*'(?:three|three\/[^']*|@react-three\/[^']*)'/m
const pureTier = ['lib', 'constants'].flatMap(folder => readdirSync(join('src/features/trade-scenes', folder), { recursive: true, encoding: 'utf8' })
  .filter(file => /\.tsx?$/.test(file))
  .map(file => join('src/features/trade-scenes', folder, file)))
for (const file of [...pureTier, 'src/features/trade-scenes/types.ts']) {
  assert.ok(!THREE_IMPORT.test(readFileSync(file, 'utf8')), `${file}: imports three.js, so it belongs under ui/`)
}
assert.ok(THREE_IMPORT.test('import type { Mesh } from \'three\'\n') && THREE_IMPORT.test('import {\n  useFrame,\n} from \'@react-three/fiber\'\n') && THREE_IMPORT.test('import { mergeGeometries } from \'three/examples/jsm/utils/BufferGeometryUtils.js\'\n'), 'the three.js import check catches what it guards')

// Picking work on Today shows the build at once, but unticking, or any change while already on the build, never writes the view.
const ROOF_GROUP = [TEAR_OFF, GUTTERS]
const pickOnToday = scopePreviewPatch({ view: 'existing', proposedScopeIds: [], addOns: [] }, ROOF_GROUP, [TEAR_OFF], false)
assert.equal(pickOnToday.patch.view, 'proposed', 'today + a pick switches to the build')
assert.deepEqual(pickOnToday.patch.proposedScopeIds, [TEAR_OFF], 'the pick lands in the scope list')
const untickOnToday = scopePreviewPatch({ view: 'existing', proposedScopeIds: [TEAR_OFF], addOns: [] }, ROOF_GROUP, [], false)
assert.ok(!('view' in untickOnToday.patch), 'today + unticking stays on Today')
const repickOnToday = scopePreviewPatch({ view: 'existing', proposedScopeIds: [TEAR_OFF], addOns: [] }, ROOF_GROUP, [TEAR_OFF], true)
assert.ok(!('view' in repickOnToday.patch), 'today + the same set re-picked stays on Today')
const pickOnBuild = scopePreviewPatch({ view: 'proposed', proposedScopeIds: [], addOns: [] }, ROOF_GROUP, [TEAR_OFF], false)
assert.ok(!('view' in pickOnBuild.patch), 'build + a pick writes no view')
const otherGroupKept = scopePreviewPatch({ view: 'existing', proposedScopeIds: [ATTIC_REPLACEMENT], addOns: [] }, ROOF_GROUP, [GUTTERS], true)
assert.deepEqual(otherGroupKept.patch.proposedScopeIds, [ATTIC_REPLACEMENT, GUTTERS], 'scopes outside the group are kept')
const seeded = scopePreviewPatch({ view: 'proposed', proposedScopeIds: [], addOns: [] }, ROOF_GROUP, [TEAR_OFF], false)
assert.deepEqual(seeded.patch.addOns, ['cool-roof'], 'a tear-off seeds the cool roof the first time')
assert.equal(seeded.settlesCoolRoof, true, 'seeding settles the cool roof')
const settled = scopePreviewPatch({ view: 'proposed', proposedScopeIds: [], addOns: [] }, ROOF_GROUP, [TEAR_OFF], true)
assert.deepEqual(settled.patch.addOns, [], 'a settled cool roof is not seeded again')
assert.equal(settled.settlesCoolRoof, false, 'nothing new is settled')

assert.equal(viewModeOf(false), 'partial-open', 'no thermal camera is the partial-open view')
assert.equal(viewModeOf(true), 'thermal', 'the thermal camera is the thermal view')

console.log('verify-trade-scene: ok')
