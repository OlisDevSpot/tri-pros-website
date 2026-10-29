'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { ScopeId } from '@/shared/modules/construction/core/constants/scope-ids'

import { useMemo, useState } from 'react'

import { HOME_SYSTEM_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { currentYear } from '@/features/trade-scenes/lib/current-year'
import { scopeFallbackLabel } from '@/features/trade-scenes/lib/scope-chip-options'
import { upgradeRows } from '@/features/trade-scenes/lib/upgrade-rows'
import { ScopeOrAddonRow } from '@/features/trade-scenes/ui/components/panel/scope-or-addon-row'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { useConstructionCatalog } from '@/shared/modules/construction/core/hooks/use-construction-catalog'

export function ScopesAndAddons() {
  const property = useSceneInputs((state: TradeSceneInputs) => state.property)
  const homeMaterials = useSceneInputs((state: TradeSceneInputs) => state.homeMaterials)
  const picks = useSceneInputs((state: TradeSceneInputs) => state.proposedScopeIds)
  const efficiencyUpgrades = useSceneInputs((state: TradeSceneInputs) => state.efficiencyUpgrades)
  const { scopesById } = useConstructionCatalog()
  // One row's options open at a time across every system, so the list stays one glance of what the build changes.
  const [openPart, setOpenPart] = useState<string | null>(null)
  const facts = useMemo(() => ({ property, materials: homeMaterials, year: currentYear() }), [property, homeMaterials])
  const systems = useMemo(() => upgradeRows(facts, picks, efficiencyUpgrades), [facts, picks, efficiencyUpgrades])

  const scopeName = (scopeId: ScopeId) => scopesById.get(scopeId)?.name ?? scopeFallbackLabel(scopeId)

  return (
    <div className="grid gap-4">
      {systems.map(({ id, rows }) => (
        <section key={id} aria-labelledby={`upgrade-system-${id}`} className="grid">
          <h3 id={`upgrade-system-${id}`} className="px-1 pt-1 text-xs font-bold tracking-wider text-muted-foreground uppercase">{HOME_SYSTEM_LABELS[id]}</h3>
          {rows.map(row => (
            <ScopeOrAddonRow
              key={row.offer.partId}
              row={row}
              facts={facts}
              picks={picks}
              efficiencyUpgrades={efficiencyUpgrades}
              scopeName={scopeName}
              open={openPart === row.offer.partId}
              onOpenChange={next => setOpenPart(next ? row.offer.partId : null)}
            />
          ))}
        </section>
      ))}
    </div>
  )
}
