import assert from 'node:assert/strict'

import { ASSEMBLIES } from '@/shared/modules/construction/core/constants/assemblies'
import { ASSEMBLY_IDS } from '@/shared/modules/construction/core/constants/assembly-ids'
import { tradeSlugs } from '@/shared/modules/construction/core/constants/trade-slugs'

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
    }
    assert.ok(!part.forms || part.forms.every(form => assembly.forms?.includes(form)), `${id}/${part.id}: forms exist on the assembly`)
  }
}
assert.equal(ASSEMBLIES['crawl-space'].appliesTo?.({ yearBuilt: null, roofType: null, foundationType: 'slab', hvacType: null, insulationLevel: null }), false, 'no crawl space on a slab')
assert.equal(ASSEMBLIES['crawl-space'].appliesTo?.({ yearBuilt: null, roofType: null, foundationType: 'raised', hvacType: null, insulationLevel: null }), true, 'a crawl space on a raised foundation')
assert.deepEqual([...ASSEMBLIES['crawl-space'].trades].sort(), ['attic-and-basement', 'foundation-and-crawl-space'], 'D17')

console.log('✓ construction model')
