import type { RoofType, Wear } from '@/shared/modules/construction/core/constants/enums'
import type { HomeMaterialFacts, ResolvedPart } from '@/shared/modules/construction/core/types'
import assert from 'node:assert/strict'
import { COVERING_WEAR_KINDS_BY_ROOF, COVERING_WEAR_START } from '@/features/trade-scenes/constants/covering-wear'
import { HOME_SCENE_DEFAULTS } from '@/features/trade-scenes/constants/home-scene-defaults'
import { WEAR_AMOUNT } from '@/features/trade-scenes/constants/wear-looks'
import { coveringWearInForce } from '@/features/trade-scenes/lib/covering-wear-in-force'
import { homeMaterialPatch } from '@/features/trade-scenes/lib/home-material-patch'
import { partState } from '@/features/trade-scenes/lib/part-state'
import { ASSEMBLIES } from '@/shared/modules/construction/core/constants/assemblies'
import { HOME_MATERIAL_FACTS_UNSET } from '@/shared/modules/construction/core/constants/home-materials'
import { SCOPE_IDS } from '@/shared/modules/construction/core/constants/scope-ids'
import { inferRoofAtticExistingConditions } from '@/shared/modules/construction/core/lib/assemblies/roof-attic/infer-existing-conditions'
import { resolveAssembly } from '@/shared/modules/construction/core/lib/resolve-assembly'
import { resolveHomeMaterials } from '@/shared/modules/construction/core/lib/resolve-home-materials'

const YEAR = 2026
const tileProperty = { ...HOME_SCENE_DEFAULTS.property, roofType: 'tile' as const }
const roofAt = (wear: Wear) => resolveHomeMaterials({ property: tileProperty, materials: { ...HOME_MATERIAL_FACTS_UNSET, wear: { roof: wear } }, year: YEAR }).roof

assert.deepEqual(COVERING_WEAR_START.new, { dirt: 'none', cracked: 'none', misaligned: 'none', broken: 'none', missing: 'none', curling: 'none', split: 'none' })
assert.deepEqual(COVERING_WEAR_START.good, { dirt: 'light', cracked: 'none', misaligned: 'none', broken: 'none', missing: 'none', curling: 'none', split: 'none' })
assert.deepEqual(COVERING_WEAR_START.fair, { dirt: 'light', cracked: 'light', misaligned: 'light', broken: 'none', missing: 'none', curling: 'light', split: 'light' })
assert.deepEqual(COVERING_WEAR_START.worn, { dirt: 'moderate', cracked: 'moderate', misaligned: 'moderate', broken: 'light', missing: 'moderate', curling: 'moderate', split: 'moderate' })
assert.deepEqual(COVERING_WEAR_START.failing, { dirt: 'heavy', cracked: 'heavy', misaligned: 'heavy', broken: 'moderate', missing: 'heavy', curling: 'heavy', split: 'heavy' })

assert.deepEqual(COVERING_WEAR_KINDS_BY_ROOF, {
  tile: ['dirt', 'cracked', 'misaligned', 'broken'],
  shingle: ['dirt', 'missing', 'curling'],
  woodshake: ['dirt', 'split', 'curling'],
  flat: ['dirt'],
  metal: [],
})

assert.deepEqual(coveringWearInForce(roofAt('fair'), {}, 'tile'), COVERING_WEAR_START.fair, 'the wear sets the start')
assert.equal(coveringWearInForce(roofAt('worn'), { dirt: 'heavy' }, 'tile').dirt, 'heavy', 'a level the rep set wins')
assert.equal(coveringWearInForce(roofAt('worn'), { dirt: 'heavy' }, 'tile').cracked, 'moderate', 'and leaves the others at the start')
assert.deepEqual(coveringWearInForce(roofAt('new'), { dirt: 'heavy' }, 'tile'), COVERING_WEAR_START.new, 'a new covering shows none')
assert.deepEqual(coveringWearInForce(undefined, { dirt: 'heavy' }, 'tile'), COVERING_WEAR_START.new, 'no roof, no wear')

const patchState = (coveringWear: HomeMaterialFacts['coveringWear']) => ({ property: tileProperty, homeMaterials: { ...HOME_MATERIAL_FACTS_UNSET, coveringWear, paintWear: { stains: 'heavy' as const }, wear: { 'roof': 'worn' as const, 'exterior-paint': 'worn' as const } }, proposedScopeIds: [], efficiencyUpgrades: [] })
assert.deepEqual(homeMaterialPatch(patchState({ dirt: 'heavy' }), { kind: 'wear', id: 'roof', wear: 'good' }, YEAR).homeMaterials?.coveringWear, { dirt: 'heavy' }, 'a wear change keeps the rep\'s levels')
const roofBack = homeMaterialPatch(patchState({ dirt: 'heavy' }), { kind: 'era-guess', id: 'roof' }, YEAR)
assert.deepEqual(roofBack.homeMaterials?.coveringWear, {}, 'back to the era guess clears them')
assert.equal(roofBack.homeMaterials?.wear.roof, undefined, 'with the wear')
assert.deepEqual(roofBack.homeMaterials?.paintWear, { stains: 'heavy' }, 'and leaves the paint\'s alone')
assert.deepEqual(homeMaterialPatch(patchState({ dirt: 'heavy' }), { kind: 'era-guess', id: 'exterior-paint' }, YEAR).homeMaterials?.coveringWear, { dirt: 'heavy' }, 'the paint\'s era guess leaves the roof\'s alone')

const recordedOnTile = { cracked: 'heavy', missing: 'heavy' } as const
assert.equal(coveringWearInForce(roofAt('worn'), recordedOnTile, 'tile').cracked, 'heavy')
assert.equal(coveringWearInForce(roofAt('worn'), recordedOnTile, 'tile').missing, 'moderate', 'a shingle kind recorded under tile does not count on tile')
assert.equal(coveringWearInForce(roofAt('worn'), recordedOnTile, 'shingle').missing, 'heavy', 'and comes back when the roof is shingle')
assert.equal(coveringWearInForce(roofAt('worn'), recordedOnTile, 'shingle').cracked, 'moderate', 'where the tile kind stops counting')
assert.deepEqual(coveringWearInForce(roofAt('worn'), recordedOnTile, 'metal'), COVERING_WEAR_START.worn, 'metal draws shingle\'s starting amounts, never a recorded level')

const factsFor = (roofType: RoofType) => ({ property: { ...HOME_SCENE_DEFAULTS.property, roofType }, materials: { ...HOME_MATERIAL_FACTS_UNSET, wear: { roof: 'worn' as const } }, year: YEAR })
const roofParts = (roofType: RoofType, scopes: string[], view: 'existing' | 'proposed' = 'proposed') => {
  const facts = factsFor(roofType)
  return resolveAssembly(ASSEMBLIES['roof-attic'], { existing: inferRoofAtticExistingConditions(facts, resolveHomeMaterials(facts)), proposedScopeIds: scopes, view })
}
const coveringOf = (parts: readonly ResolvedPart[]) => parts.find(part => part.id === 'covering')!

const reset = roofParts('tile', [SCOPE_IDS.roofTileReset])
assert.equal(coveringOf(reset).condition, 'installed', 'the part list and savings still read an install')
assert.equal(coveringOf(reset).reused, true)
assert.equal(coveringOf(reset).wear, 'worn', 'it keeps the old tile\'s wear')
assert.equal(partState(reset, 'covering').wear, WEAR_AMOUNT.worn, 'so it draws in the weathered colour')
assert.equal(reset.find(part => part.id === 'underlayment')!.reused, undefined, 'the waterproofing under it is new')
assert.equal(partState(reset, 'underlayment').wear, 0)

assert.equal(coveringOf(roofParts('tile', [SCOPE_IDS.roofTileReset], 'existing')).reused, undefined, 'the existing view reuses nothing')

const onShingle = roofParts('shingle', [SCOPE_IDS.roofTileReset])
assert.equal(coveringOf(onShingle).material, 'tile')
assert.equal(coveringOf(onShingle).reused, undefined, 'there were no tiles to reuse')
assert.equal(partState(onShingle, 'covering').wear, 0, 'so it draws new')

const tearOff = roofParts('tile', [SCOPE_IDS.roofTearOff])
assert.equal(coveringOf(tearOff).reused, undefined, 'a tear-off lays a new covering')
assert.equal(partState(tearOff, 'covering').wear, 0)

const redeck = roofParts('tile', [SCOPE_IDS.roofRedeck])
assert.equal(partState(redeck, 'covering').wear, WEAR_AMOUNT.worn, 'a redeck alone leaves the covering as it was')

console.log('✓ covering wear')
