import type { BillCutAddOnId } from '@/shared/modules/construction/core/constants/bill-cut-add-ons'
import type { Assembly, ExistingConditions, PartMaterialDefinition, PropertyProfile, ScopeInstall } from '@/shared/modules/construction/core/types'
import assert from 'node:assert/strict'

import { readFileSync } from 'node:fs'

import { yearBuiltRanges } from '@/shared/constants/enums/customers'
import { ASSEMBLIES } from '@/shared/modules/construction/core/constants/assemblies'
import { ASSEMBLY_IDS } from '@/shared/modules/construction/core/constants/assembly-ids'
import { insulationLevels, roofTypes } from '@/shared/modules/construction/core/constants/enums'
import { SCOPE_INSTALLS } from '@/shared/modules/construction/core/constants/scope-installs'
import { tradeSlugs } from '@/shared/modules/construction/core/constants/trade-slugs'
import { inferRoofAtticExistingConditions } from '@/shared/modules/construction/core/lib/assemblies/roof-attic/infer-existing-conditions'
import { relativeHeatFlow } from '@/shared/modules/construction/core/lib/relative-heat-flow'
import { relativeWaterFlow } from '@/shared/modules/construction/core/lib/relative-water-flow'
import { resolveAssembly } from '@/shared/modules/construction/core/lib/resolve-assembly'

const liveSlugs = new Set<string>(tradeSlugs)

// The registry: five assemblies, each keyed by its own id, trades live, parts unique, every part drawable.
assert.deepEqual(Object.keys(ASSEMBLIES).sort(), [...ASSEMBLY_IDS].sort(), 'one entry per assembly id')
for (const id of ASSEMBLY_IDS) {
  const assembly = ASSEMBLIES[id]
  assert.equal(assembly.id, id, `${id}: id matches its key`)
  assert.ok(assembly.trades.length > 0 && assembly.trades.every(trade => liveSlugs.has(trade)), `${id}: trades are live slugs`)
  const partIds = assembly.parts.map(part => part.id)
  assert.equal(new Set(partIds).size, partIds.length, `${id}: part ids are unique`)
  for (const part of assembly.parts) {
    const materials = Object.entries(part.materials)
    assert.ok(materials.length > 0, `${id}/${part.id}: has a material`)
    for (const [material, definition] of materials) {
      assert.ok(definition.copy.label && definition.copy.detail, `${id}/${part.id}/${material}: has homeowner copy`)
      assert.ok(!definition.forms || definition.forms.every(form => assembly.forms?.includes(form)), `${id}/${part.id}/${material}: forms exist on the assembly`)
      const reflectance = definition.thermal?.reflectance
      const rValue = definition.thermal?.rValue
      assert.ok(reflectance === undefined || (reflectance >= 0 && reflectance <= 1), `${id}/${part.id}/${material}: reflectance ${reflectance} is within 0..1`)
      assert.ok(rValue === undefined || rValue >= 0, `${id}/${part.id}/${material}: R-value ${rValue} is zero or more`)
    }
    assert.ok(!part.forms || part.forms.every(form => assembly.forms?.includes(form)), `${id}/${part.id}: forms exist on the assembly`)
  }
}

// Every scope install names a real part and material, and some form of its assembly can hold all of it at once;
// the resolver would otherwise throw or skip it in a meeting. The live check adds the Notion side.
for (const [scopeId, entry] of Object.entries(SCOPE_INSTALLS)) {
  if (!entry) {
    continue
  }
  const assembly: Assembly = ASSEMBLIES[entry.assembly]
  const installed = entry.installs.map(({ part, material, swapsWith }) => {
    const partDefinition = assembly.parts.find(candidate => candidate.id === part)
    assert.ok(partDefinition, `${scopeId}: ${entry.assembly} has no part ${part}`)
    const materialDefinition = partDefinition.materials[material]
    assert.ok(materialDefinition, `${scopeId}: ${entry.assembly}/${part} has no material ${material}`)
    // A swap built on fewer forms would drop the covering while the add-on's bill cut still counts.
    for (const [addOn, swap] of Object.entries(swapsWith ?? {})) {
      const swapDefinition: PartMaterialDefinition | undefined = partDefinition.materials[swap]
      assert.ok(swapDefinition, `${scopeId}: ${addOn} swaps ${entry.assembly}/${part} to ${swap}, which it does not offer`)
      assert.deepEqual(swapDefinition.forms, materialDefinition.forms, `${scopeId}: ${addOn}'s ${swap} builds on the same forms as ${material}`)
    }
    return { partForms: partDefinition.forms, materialForms: materialDefinition.forms }
  })
  const holds = (form: string | null) => installed.every(({ partForms, materialForms }) =>
    [partForms, materialForms].every(forms => !forms || (form !== null && forms.includes(form))))
  assert.ok((assembly.forms ?? [null]).some(holds), `${scopeId}: no single ${entry.assembly} form holds everything it installs`)
}

// Thermal assemblies list parts inside to out; the first part is the one facing the living space.
const livingSpaceFacePart = {
  'roof-attic': 'ceiling',
  'crawl-space': 'subfloor',
  'exterior-wall': 'drywall',
  'hvac-attic': 'air-handler',
} as const
for (const [id, partId] of Object.entries(livingSpaceFacePart)) {
  assert.equal(ASSEMBLIES[id as keyof typeof livingSpaceFacePart].parts[0]?.id, partId, `${id}: first part faces the living space`)
}
for (const id of ASSEMBLY_IDS) {
  if (ASSEMBLIES[id].modes.summer === 'thermal')
    assert.ok(id in livingSpaceFacePart, `${id}: thermal assembly has a pinned living-space face`)
}
for (const id of ASSEMBLY_IDS) {
  assert.ok(Object.keys(ASSEMBLIES[id].modes).length > 0, `${id}: carries at least one mode`)
}
assert.equal(ASSEMBLIES['roof-attic'].modes.rain, 'water', 'the roof sheds rain')
assert.equal(ASSEMBLIES['yard-ground'].modes.rain, 'water', 'the yard takes rain')
assert.equal(ASSEMBLIES['roof-attic'].readings?.outerGroup, 'roof', 'the roof group lies outside the attic air')
assert.deepEqual(ASSEMBLIES['roof-attic'].parts.filter(part => part.edge).map(part => part.id).sort(), ['drip-edge', 'gutter'], 'the edge fittings collect shed water')
assert.equal(ASSEMBLIES['yard-ground'].parts.find(part => part.id === 'irrigation')?.materials['line-and-heads']?.water?.demand, undefined, 'irrigation supplies; the surface sets demand')

assert.equal(ASSEMBLIES['crawl-space'].appliesTo?.({ yearBuilt: null, roofType: null, foundationType: 'slab', hvacType: null, insulationLevel: null, windowsType: null, hvacComponents: null }), false, 'no crawl space on a slab')
assert.equal(ASSEMBLIES['crawl-space'].appliesTo?.({ yearBuilt: null, roofType: null, foundationType: 'raised', hvacType: null, insulationLevel: null, windowsType: null, hvacComponents: null }), true, 'a crawl space on a raised foundation')
assert.deepEqual([...ASSEMBLIES['crawl-space'].trades].sort(), ['attic-and-basement', 'foundation-and-crawl-space'], 'the crawl space belongs to attic and basement and to foundation and crawl space, raised foundations only')

const roofAttic = ASSEMBLIES['roof-attic']
const profile = (patch: Partial<PropertyProfile>): PropertyProfile => ({ yearBuilt: '1950-1978', roofType: 'shingle', foundationType: 'slab', hvacType: 'central', insulationLevel: 'low', windowsType: null, hvacComponents: null, ...patch })

// Basis: "recorded" only when every input was recorded and draws exactly.
for (const roofType of [...roofTypes, null]) {
  for (const yearBuilt of [...yearBuiltRanges, null]) {
    for (const insulationLevel of [...insulationLevels, null]) {
      const existing = inferRoofAtticExistingConditions(profile({ roofType, yearBuilt, insulationLevel }))
      const exact = roofType === 'shingle' || roofType === 'tile' || roofType === 'flat' || roofType === 'woodshake'
      const expected = yearBuilt === null ? 'typical' : exact && insulationLevel !== null ? 'recorded' : 'era-typical'
      assert.equal(existing.basis, expected, `basis for ${roofType}/${yearBuilt}/${insulationLevel}`)
      const coveringForms = roofAttic.parts.find(part => part.id === 'covering')!.materials[existing.parts.covering.material!]!.forms as readonly string[] | undefined
      assert.ok(!coveringForms || coveringForms.includes(existing.form!), `inferred covering fits its form for ${roofType}`)
      for (const part of resolveAssembly(roofAttic, { existing, proposedScopeIds: [], view: 'existing' })) {
        assert.ok(part.label && part.detail, `${roofType}/${yearBuilt}/${insulationLevel}: ${part.id} has wording`)
      }
    }
  }
}

// Form and covering follow the roof type.
assert.equal(inferRoofAtticExistingConditions(profile({ roofType: 'flat' })).form, 'low-slope')
assert.equal(inferRoofAtticExistingConditions(profile({ roofType: 'flat' })).parts.covering.material, 'membrane')
assert.equal(inferRoofAtticExistingConditions(profile({ roofType: 'tile' })).parts.covering.material, 'tile')
assert.equal(inferRoofAtticExistingConditions(profile({ roofType: 'metal' })).parts.covering.material, 'shingle', 'nearest drawing')
const shakeHome = inferRoofAtticExistingConditions(profile({ roofType: 'woodshake' }))
assert.equal(shakeHome.parts.covering.material, 'wood-shake', 'shakes draw as themselves')
assert.equal(shakeHome.parts.deck.material, 'spaced-boards', 'shakes sit on spaced boards')
assert.equal(shakeHome.basis, 'recorded', 'a recorded wood-shake profile is exact')
assert.equal(inferRoofAtticExistingConditions(profile({ insulationLevel: 'medium' })).parts['attic-insulation'].material, 'batts-r19')
assert.equal(inferRoofAtticExistingConditions(profile({ insulationLevel: null, yearBuilt: 'Post-2014' })).parts['attic-insulation'].material, 'batts-r30', 'era fallback')

// Spaced boards only ever sit under wood shakes.
for (const yearBuilt of yearBuiltRanges) {
  for (const roofType of roofTypes) {
    const deck = inferRoofAtticExistingConditions(profile({ roofType, yearBuilt })).parts.deck.material
    assert.equal(deck, roofType === 'woodshake' ? 'spaced-boards' : 'plywood', `deck for ${roofType}/${yearBuilt}`)
  }
}

// A low-slope roof with no recorded insulation draws no batts; a recorded level still does.
assert.equal(inferRoofAtticExistingConditions(profile({ roofType: 'flat', insulationLevel: null })).parts['attic-insulation'].material, null, 'no era guess under a flat roof')
assert.equal(inferRoofAtticExistingConditions(profile({ roofType: 'flat', insulationLevel: null })).parts['attic-insulation'].condition, 'absent')
assert.equal(inferRoofAtticExistingConditions(profile({ roofType: 'flat', insulationLevel: 'low' })).parts['attic-insulation'].material, 'batts-r11')

// A new covering that cannot be fastened to spaced boards brings its solid deck.
const TEAR_OFF = 'bd60ca1b-548b-821d-bd96-011624aa0fbb'
for (const roofType of roofTypes) {
  const parts = resolveAssembly(roofAttic, { existing: inferRoofAtticExistingConditions(profile({ roofType })), proposedScopeIds: [TEAR_OFF], view: 'proposed' })
  const covering = parts.find(part => part.id === 'covering')!.material
  const deck = parts.find(part => part.id === 'deck')!.material
  assert.ok(!(['shingle', 'cool-shingle', 'tile'].includes(covering!) && deck === 'spaced-boards'), `tear-off on ${roofType} never leaves a covering on spaced boards`)
}
const shakeTearOff = resolveAssembly(roofAttic, { existing: shakeHome, proposedScopeIds: [TEAR_OFF], view: 'proposed' }).find(part => part.id === 'deck')!
assert.equal(shakeTearOff.material, 'plywood')
assert.equal(shakeTearOff.condition, 'installed')
assert.equal(shakeTearOff.label, 'New solid decking, needed for the new roof')

// A low-slope roof has no ridge vent part at all.
const flat = inferRoofAtticExistingConditions(profile({ roofType: 'flat' }))
assert.ok(!resolveAssembly(roofAttic, { existing: flat, proposedScopeIds: [], view: 'existing' }).some(part => part.id === 'ridge-vent'))
assert.ok(resolveAssembly(roofAttic, { existing: inferRoofAtticExistingConditions(profile({})), proposedScopeIds: [], view: 'existing' }).some(part => part.id === 'ridge-vent'))

// Proposed view installs what the previewed scopes install; the existing view ignores them.
const fakeInstalls: Partial<Record<string, ScopeInstall>> = {
  'scope-reroof': { assembly: 'roof-attic', installs: [{ part: 'covering', material: 'cool-shingle' }, { part: 'ice-and-water', material: 'membrane' }] },
  'scope-elsewhere': { assembly: 'exterior-wall', installs: [{ part: 'paint', material: 'cool' }] },
}
const existing = inferRoofAtticExistingConditions(profile({}))
const proposed = resolveAssembly(roofAttic, { existing, proposedScopeIds: ['scope-reroof', 'scope-elsewhere', 'scope-unknown'], view: 'proposed' }, fakeInstalls)
const covering = proposed.find(part => part.id === 'covering')!
assert.equal(covering.material, 'cool-shingle')
assert.equal(covering.condition, 'installed')
assert.equal(proposed.find(part => part.id === 'ice-and-water')!.condition, 'installed')
assert.equal(proposed.find(part => part.id === 'rafters')!.condition, 'retained')
assert.equal(resolveAssembly(roofAttic, { existing, proposedScopeIds: ['scope-reroof'], view: 'existing' }, fakeInstalls).find(part => part.id === 'covering')!.condition, 'worn')
assert.equal(proposed.find(part => part.id === 'ice-and-water')!.label, 'Self-sealing eave membrane')
assert.equal(resolveAssembly(roofAttic, { existing, proposedScopeIds: [], view: 'existing' }).find(part => part.id === 'ice-and-water')!.label, 'No eave membrane', 'absent copy')
assert.equal(covering.thermal?.reflectance, 0.3)

// Install data fails loudly; an unknown scope id is a no-op.
const installView = (installs: Partial<Record<string, ScopeInstall>>, form: ExistingConditions) => resolveAssembly(roofAttic, { existing: form, proposedScopeIds: ['s'], view: 'proposed' }, installs)
const onlyInstall = (part: string, material: string): Partial<Record<string, ScopeInstall>> => ({ s: { assembly: 'roof-attic', installs: [{ part, material }] } })
const coveringOf = (parts: ReturnType<typeof installView>) => parts.find(part => part.id === 'covering')!
const asExisting = (form: ExistingConditions) => coveringOf(resolveAssembly(roofAttic, { existing: form, proposedScopeIds: [], view: 'proposed' }, {}))
assert.deepEqual(coveringOf(installView(onlyInstall('covering', 'shingle'), flat)), asExisting(flat), 'mismatched covering install is skipped (covering stays as existing): shingle on a low-slope roof')
assert.deepEqual(coveringOf(installView(onlyInstall('covering', 'membrane'), existing)), asExisting(existing), 'mismatched covering install is skipped (covering stays as existing): membrane on a pitched roof')
assert.equal(installView(onlyInstall('covering', 'membrane'), flat).find(part => part.id === 'covering')!.material, 'membrane')
assert.equal(installView(onlyInstall('covering', 'tile'), existing).find(part => part.id === 'covering')!.condition, 'installed')
assert.throws(() => installView(onlyInstall('chimney', 'brick'), existing), /s.*chimney/, 'unknown part')
assert.throws(() => installView(onlyInstall('covering', 'slate'), existing), /s.*slate.*covering/, 'unknown material')
assert.deepEqual(resolveAssembly(roofAttic, { existing, proposedScopeIds: ['nope'], view: 'proposed' }, {}), resolveAssembly(roofAttic, { existing, proposedScopeIds: [], view: 'proposed' }, {}), 'unknown scope id is a no-op')

// A bad needsBase fails loudly, even on a home whose deck it would not touch.
function withShingleBase(needsBase: { part: string, replaces: readonly string[], with: string }): Assembly {
  return {
    ...roofAttic,
    parts: roofAttic.parts.map(part => part.id === 'covering'
      ? { ...part, materials: { ...part.materials, shingle: { ...part.materials.shingle, needsBase: { ...needsBase, copy: { label: 'Base', detail: 'Base.' } } } } }
      : part),
  }
}
const installShingle = (assembly: Assembly) => resolveAssembly(assembly, { existing, proposedScopeIds: ['s'], view: 'proposed' }, onlyInstall('covering', 'shingle'))
assert.throws(() => installShingle(withShingleBase({ part: 'chimney', replaces: ['spaced-boards'], with: 'plywood' })), /shingle.*chimney/, 'needsBase on an unknown part')
assert.throws(() => installShingle(withShingleBase({ part: 'deck', replaces: ['spaced-boards'], with: 'osb' })), /shingle.*osb.*deck/, 'needsBase with an unknown material')

// The cool roof is an add-on on Roof & gutters: it swaps the covering only where the scope names a swap.
const ROOF_OVERLAY = '32f0ca1b-548b-804e-9fa1-f5009c68668e'
const ROOF_TORCH_DOWN = '31a0ca1b-548b-8013-9ad6-fbb929ef9b06'
const TILE_RESET = '90d0ca1b-548b-82da-96b5-81a9f501bcce'
const tileHome = inferRoofAtticExistingConditions(profile({ roofType: 'tile' }))
function proposedPart(form: ExistingConditions, scopeId: string, addOns: readonly BillCutAddOnId[] | undefined, partId: string) {
  return resolveAssembly(roofAttic, { existing: form, proposedScopeIds: [scopeId], view: 'proposed', addOns }).find(part => part.id === partId)!
}
assert.equal(proposedPart(existing, TEAR_OFF, [], 'covering').material, 'shingle', 'tear-off without the cool roof installs standard shingles')
assert.equal(proposedPart(existing, TEAR_OFF, undefined, 'covering').material, 'shingle', 'no add-ons by default')
assert.equal(proposedPart(existing, TEAR_OFF, ['ducts'], 'covering').material, 'shingle', 'an add-on with no swap leaves the covering alone')
assert.equal(proposedPart(existing, TEAR_OFF, ['cool-roof'], 'covering').material, 'cool-shingle', 'tear-off with the cool roof installs cool shingles')
assert.equal(proposedPart(existing, TEAR_OFF, ['cool-roof'], 'covering').condition, 'installed')
assert.equal(proposedPart(existing, ROOF_OVERLAY, ['cool-roof'], 'covering').material, 'cool-shingle', 'overlay with the cool roof installs cool shingles')
assert.equal(proposedPart(flat, ROOF_TORCH_DOWN, [], 'covering').material, 'membrane', 'torch down without the cool roof')
assert.equal(proposedPart(flat, ROOF_TORCH_DOWN, ['cool-roof'], 'covering').material, 'cool-membrane', 'torch down with the cool roof installs a cool membrane')
assert.equal(proposedPart(tileHome, TILE_RESET, ['cool-roof'], 'covering').material, 'tile', 'tile reset ignores the cool roof')
assert.equal(proposedPart(existing, TEAR_OFF, ['cool-roof'], 'covering').thermal?.reflectance, 0.3, 'the swapped covering carries its own thermal data')
// The swap runs before the deck pass, so cool shingles over spaced boards still bring their solid deck.
assert.equal(proposedPart(shakeHome, TEAR_OFF, ['cool-roof'], 'covering').material, 'cool-shingle')
assert.equal(proposedPart(shakeHome, TEAR_OFF, ['cool-roof'], 'deck').material, 'plywood', 'cool shingles on a shake home bring solid decking')
const shakesOrCool: Partial<Record<string, ScopeInstall>> = { s: { assembly: 'roof-attic', installs: [{ part: 'covering', material: 'wood-shake', swapsWith: { 'cool-roof': 'cool-shingle' } }] } }
const shakeDeck = (addOns: readonly BillCutAddOnId[]) => resolveAssembly(roofAttic, { existing: shakeHome, proposedScopeIds: ['s'], view: 'proposed', addOns }, shakesOrCool).find(part => part.id === 'deck')!.material
assert.equal(shakeDeck([]), 'spaced-boards', 'shakes need no solid deck')
assert.equal(shakeDeck(['cool-roof']), 'plywood', 'only the swapped material needs the deck, so the deck pass must see the swap')

// Every assembly resolves both views with no assembly-specific branch.
function neutralExisting(id: keyof typeof ASSEMBLIES): ExistingConditions {
  const assembly: Assembly = ASSEMBLIES[id]
  return {
    form: assembly.forms?.[0] ?? null,
    parts: Object.fromEntries(assembly.parts.map(part => [part.id, { material: Object.keys(part.materials)[0], condition: 'worn' as const }])),
    basis: 'typical',
  }
}
for (const id of ASSEMBLY_IDS) {
  for (const view of ['existing', 'proposed'] as const) {
    const parts = resolveAssembly(ASSEMBLIES[id], { existing: neutralExisting(id), proposedScopeIds: [], view })
    assert.ok(parts.length > 0 && parts.every(part => part.label && part.detail), `${id}/${view} resolves with wording`)
    const profiles = ASSEMBLIES[id].modes.summer === 'thermal'
      ? [relativeHeatFlow(parts, 'summer'), relativeHeatFlow(parts, 'winter')]
      : [relativeWaterFlow(parts)]
    for (const profile of profiles) {
      assert.equal(profile.boundaries.length, parts.length + 1, `${id}/${view}: one boundary per part edge`)
      profile.boundaries.forEach((flow, index) => {
        assert.ok(Number.isFinite(flow) && flow >= 0 && flow <= 1, `${id}/${view}: flow ${flow} is within 0..1`)
        assert.ok(index === 0 || flow <= profile.boundaries[index - 1] + 1e-12, `${id}/${view}: flow never grows along the walk`)
      })
    }
    if (ASSEMBLIES[id].modes.summer === 'thermal') {
      const summer = profiles[0]
      assert.ok(Math.abs(summer.boundaries[0] - (1 - summer.reflected)) < 1e-12, `${id}/${view}: first boundary is what the surface lets in`)
    }
  }
}

const resolverSource = readFileSync('src/shared/modules/construction/core/lib/resolve-assembly.ts', 'utf8')
for (const id of ASSEMBLY_IDS) {
  assert.ok(!resolverSource.includes(`'${id}'`), `the resolver has no ${id} branch`)
}

// Heat and water flow, drawn relative: nothing here is a number the homeowner sees.
const before = resolveAssembly(roofAttic, { existing, proposedScopeIds: [], view: 'existing' })
const atticInstalls: Partial<Record<string, ScopeInstall>> = {
  'scope-attic': { assembly: 'roof-attic', installs: [{ part: 'attic-insulation', material: 'blown-r38' }] },
  'scope-cool': { assembly: 'roof-attic', installs: [{ part: 'covering', material: 'cool-shingle' }] },
}
const after = resolveAssembly(roofAttic, { existing, proposedScopeIds: ['scope-attic', 'scope-cool'], view: 'proposed' }, atticInstalls)

const summerBefore = relativeHeatFlow(before, 'summer')
const summerAfter = relativeHeatFlow(after, 'summer')
assert.equal(summerBefore.boundaries.length, before.length + 1)
assert.ok(summerAfter.boundaries.at(-1)! < summerBefore.boundaries.at(-1)!, 'R-38 + cool roof lets less heat into the room than R-11')
assert.ok(summerAfter.reflected > summerBefore.reflected, 'the cool roof sends more back to the sky')
for (const profile of [summerBefore, summerAfter]) {
  profile.boundaries.forEach((flow, index) => index > 0 && assert.ok(flow <= profile.boundaries[index - 1] + 1e-12, 'flow never grows as it crosses parts'))
}
assert.ok(summerBefore.parts.covering.outer > summerBefore.parts.ceiling.inner, 'summer: the roof is hotter than the ceiling')

const winter = relativeHeatFlow(before, 'winter')
assert.equal(winter.reflected, 0, 'no reflection in winter')
assert.ok(winter.parts.ceiling.inner > winter.parts.covering.outer, 'winter: the room is warmer than the roof')
assert.ok(relativeHeatFlow(after, 'winter').boundaries.at(-1)! < winter.boundaries.at(-1)!, 'R-38 holds more heat in')

// Drawing scale: Today (R-11) stays readable; the full build is clearly narrower.
const buildOf = (...installs: { part: string, material: string }[]) => resolveAssembly(roofAttic, { existing, proposedScopeIds: ['s'], view: 'proposed' }, { s: { assembly: 'roof-attic', installs } })
const finalSummer = (parts: typeof before) => relativeHeatFlow(parts, 'summer').boundaries.at(-1)!
const r38 = { part: 'attic-insulation', material: 'blown-r38' }
const barrier = { part: 'radiant-barrier', material: 'foil' }
const todayFinal = finalSummer(before)
assert.ok(todayFinal >= 0.3, `Today's summer ribbon stays readable (${todayFinal})`)
assert.ok(finalSummer(buildOf(r38, barrier)) <= 0.4 * todayFinal, 'R-38 + radiant barrier ends at most 0.4 of Today')

// A radiant barrier sits under the deck: it narrows what comes after it, not the ribbon at the shingles.
const barrierSummer = relativeHeatFlow(buildOf(barrier), 'summer')
assert.equal(barrierSummer.boundaries[0], summerBefore.boundaries[0], 'a radiant barrier leaves the first boundary alone')
assert.equal(barrierSummer.reflected, summerBefore.reflected, 'a radiant barrier is not the sky-facing reflection')
const barrierIndex = before.length - 1 - before.findIndex(part => part.id === 'radiant-barrier') + 1
assert.ok(barrierSummer.boundaries[barrierIndex] < summerBefore.boundaries[barrierIndex], 'it narrows the boundary after the barrier')
assert.deepEqual(barrierSummer.boundaries.slice(0, barrierIndex), summerBefore.boundaries.slice(0, barrierIndex), 'nothing before the barrier changes')

const yard = ASSEMBLIES['yard-ground']
const lawnYard = resolveAssembly(yard, { existing: { form: null, basis: 'typical', parts: {
  'native-soil': { material: 'earth', condition: 'retained' },
  'irrigation': { material: 'line-and-heads', condition: 'worn' },
  'base': { material: null, condition: 'absent' },
  'bedding': { material: null, condition: 'absent' },
  'surface': { material: 'lawn', condition: 'worn' },
} }, proposedScopeIds: [], view: 'existing' })
assert.equal(relativeWaterFlow(lawnYard).boundaries[0], 1, 'a watered lawn draws full demand')
const turfYard = lawnYard.map(part => part.id === 'surface' ? { ...part, material: 'turf', water: { demand: 0 } } : part.id === 'irrigation' ? { ...part, material: null, condition: 'absent' as const, water: null } : part)
assert.equal(relativeWaterFlow(turfYard).boundaries[0], 0, 'turf with the sprinklers removed draws nothing')

console.log('✓ construction model')
