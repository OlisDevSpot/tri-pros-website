/* eslint-disable perfectionist/sort-imports -- load-env must run before any module that reads process.env */
import './lib/load-env'
import assert from 'node:assert/strict'
import process from 'node:process'
import { ASSEMBLIES } from '@/shared/modules/construction/core/constants/assemblies'
import { SCOPE_INSTALLS } from '@/shared/modules/construction/core/constants/scope-installs'
import { catalogSource } from '@/shared/modules/construction/sources'

// Scope ids are Notion ids, so tsc cannot see a renamed, recreated or re-parented scope; this read-only check can.
async function main() {
  const [trades, scopes] = await Promise.all([catalogSource.getTrades(), catalogSource.getScopes()])
  const slugByTradeId = new Map(trades.map(trade => [trade.id, trade.slug]))
  const scopeById = new Map(scopes.map(scope => [scope.id, scope]))

  for (const [scopeId, entry] of Object.entries(SCOPE_INSTALLS)) {
    if (!entry) {
      continue
    }
    const scope = scopeById.get(scopeId)
    assert.ok(scope, `SCOPE_INSTALLS key ${scopeId} is not a live scope (renamed or recreated in Notion?)`)
    const assembly = ASSEMBLIES[entry.assembly]
    const slug = slugByTradeId.get(scope.tradeId)
    assert.ok(slug && (assembly.trades as readonly string[]).includes(slug), `${scope.name} (${scopeId}) belongs to ${slug}, not a trade of ${entry.assembly}`)
    for (const { part, material } of entry.installs) {
      const definition = assembly.parts.find(candidate => candidate.id === part)
      assert.ok(definition, `${scope.name}: ${entry.assembly} has no part ${part}`)
      assert.ok(material in definition.materials, `${scope.name}: ${part} has no material ${material}`)
    }
  }

  // The work list: live scopes of every assembly's trades with no entry yet (no chip, no drawing change).
  for (const assembly of Object.values(ASSEMBLIES)) {
    for (const slug of assembly.trades) {
      const unmapped = scopes.filter(scope => slugByTradeId.get(scope.tradeId) === slug && !SCOPE_INSTALLS[scope.id])
      for (const scope of unmapped) {
        console.log(`  ${assembly.id} · ${slug} · unmapped: ${scope.id} ${scope.name} (${scope.kind})`)
      }
    }
  }
  console.log(`✓ scope installs (${Object.keys(SCOPE_INSTALLS).length} mapped)`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
