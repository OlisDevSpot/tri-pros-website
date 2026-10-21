'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { AssemblyId } from '@/shared/modules/construction/core/constants/assembly-ids'

import { useId, useMemo } from 'react'

import { PANEL_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { offersCoolRoof, scopeFallbackLabel, scopeGroupsForAssembly, tradeFallbackLabel } from '@/features/trade-scenes/lib/scope-chip-options'
import { scopePreviewPatch } from '@/features/trade-scenes/lib/scope-preview-patch'
import { CoolRoofChip } from '@/features/trade-scenes/ui/components/panel/cool-roof-chip'
import { ScopeChipGroup } from '@/features/trade-scenes/ui/components/panel/scope-chip-group'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { useConstructionCatalog } from '@/shared/modules/construction/core/hooks/use-construction-catalog'

interface ScopeChipsProps {
  assemblyId: AssemblyId
}

export function ScopeChips({ assemblyId }: ScopeChipsProps) {
  const proposedScopeIds = useSceneInputs((state: TradeSceneInputs) => state.proposedScopeIds)
  const coolRoof = useSceneInputs((state: TradeSceneInputs) => state.addOns.includes('cool-roof'))
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const { scopesById, tradesBySlug } = useConstructionCatalog()
  const hintId = useId()

  const groups = useMemo(() => scopeGroupsForAssembly(assemblyId), [assemblyId])
  const coolRoofOffered = offersCoolRoof(proposedScopeIds)

  // The cool roof turns on by itself only the first time a roof that can take it is previewed, as the ROI calculator
  // defaults it; after that, or once the agent touches the chip, it stays as set.
  function previewGroup(groupScopeIds: readonly string[], nextInGroup: string[]) {
    const state = inputs.getState()
    const { patch, settlesCoolRoof } = scopePreviewPatch(state, groupScopeIds, nextInGroup, state.coolRoofSettled)
    inputs.setState(settlesCoolRoof ? { ...patch, coolRoofSettled: true } : patch)
  }

  function setCoolRoof(on: boolean) {
    const others = inputs.getState().addOns.filter(addOn => addOn !== 'cool-roof')
    inputs.setState({ coolRoofSettled: true, addOns: on ? [...others, 'cool-roof'] : others })
  }

  return (
    <div className="grid gap-4">
      {groups.map((group) => {
        const groupOffersCoolRoof = offersCoolRoof(group.scopeIds)
        return (
          <div key={group.trade} className="grid gap-1.5">
            <ScopeChipGroup
              label={tradesBySlug.get(group.trade)?.name ?? tradeFallbackLabel(group.trade)}
              scopeIds={group.scopeIds}
              selected={proposedScopeIds}
              nameOf={scopeId => scopesById.get(scopeId)?.name ?? scopeFallbackLabel(scopeId)}
              onChange={next => previewGroup(group.scopeIds, next)}
            >
              {groupOffersCoolRoof && <CoolRoofChip pressed={coolRoof} disabled={!coolRoofOffered} describedBy={coolRoofOffered ? undefined : hintId} onPressedChange={setCoolRoof} />}
            </ScopeChipGroup>
            {groupOffersCoolRoof && !coolRoofOffered && <p id={hintId} className="text-xs text-muted-foreground">{PANEL_COPY.coolRoofHint}</p>}
          </div>
        )
      })}
    </div>
  )
}
