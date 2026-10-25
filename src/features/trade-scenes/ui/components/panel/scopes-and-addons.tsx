'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { ScopeId } from '@/shared/modules/construction/core/constants/scope-ids'

import { useMemo, useState } from 'react'

import { HOME_PRIMARY_ASSEMBLY } from '@/features/trade-scenes/constants/scene-controls'
import { currentYear } from '@/features/trade-scenes/lib/current-year'
import { existingParts, partOffers } from '@/features/trade-scenes/lib/part-offers'
import { scopeFallbackLabel } from '@/features/trade-scenes/lib/scope-chip-options'
import { ScopeOrAddonRow } from '@/features/trade-scenes/ui/components/panel/scope-or-addon-row'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { useConstructionCatalog } from '@/shared/modules/construction/core/hooks/use-construction-catalog'

const OFFERS = partOffers(HOME_PRIMARY_ASSEMBLY)

export function ScopesAndAddons() {
  const property = useSceneInputs((state: TradeSceneInputs) => state.property)
  const homeMaterials = useSceneInputs((state: TradeSceneInputs) => state.homeMaterials)
  const picks = useSceneInputs((state: TradeSceneInputs) => state.proposedScopeIds)
  const coolRoof = useSceneInputs((state: TradeSceneInputs) => state.efficiencyUpgrades.includes('cool-roof'))
  const { scopesById } = useConstructionCatalog()
  // One row's options open at a time, so the list stays one glance of what the build changes.
  const [openPart, setOpenPart] = useState<string | null>(null)
  const facts = useMemo(() => ({ property, materials: homeMaterials, year: currentYear() }), [property, homeMaterials])
  const existing = useMemo(() => existingParts(HOME_PRIMARY_ASSEMBLY, facts), [facts])

  const scopeName = (scopeId: ScopeId) => scopesById.get(scopeId)?.name ?? scopeFallbackLabel(scopeId)

  return (
    <div className="grid">
      {OFFERS.map(offer => (
        <ScopeOrAddonRow
          key={offer.partId}
          offer={offer}
          facts={facts}
          picks={picks}
          existing={existing}
          coolRoof={coolRoof}
          scopeName={scopeName}
          open={openPart === offer.partId}
          onOpenChange={next => setOpenPart(next ? offer.partId : null)}
        />
      ))}
    </div>
  )
}
