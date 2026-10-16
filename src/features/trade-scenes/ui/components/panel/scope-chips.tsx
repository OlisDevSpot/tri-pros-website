'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { useId, useMemo, useRef } from 'react'

import { PANEL_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { HOME_PRIMARY_ASSEMBLY } from '@/features/trade-scenes/constants/scene-controls'
import { offersCoolRoof, scopeFallbackLabel, scopeGroupsForAssembly, tradeFallbackLabel } from '@/features/trade-scenes/lib/scope-chip-options'
import { CoolRoofChip } from '@/features/trade-scenes/ui/components/panel/cool-roof-chip'
import { ScopeChipGroup } from '@/features/trade-scenes/ui/components/panel/scope-chip-group'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { useConstructionCatalog } from '@/shared/modules/construction/core/hooks/use-construction-catalog'

export function ScopeChips() {
  const zoom = useSceneInputs((state: TradeSceneInputs) => state.zoom)
  const view = useSceneInputs((state: TradeSceneInputs) => state.view)
  const proposedScopeIds = useSceneInputs((state: TradeSceneInputs) => state.proposedScopeIds)
  const coolRoof = useSceneInputs((state: TradeSceneInputs) => state.addOns.includes('cool-roof'))
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const { scopesById, tradesBySlug } = useConstructionCatalog()
  const hintId = useId()
  // The cool roof turns on by itself only the first time a roof that can take it is previewed, as the ROI calculator
  // defaults it; after that, or once the agent touches the chip, it stays as set.
  const coolRoofSettled = useRef(false)

  const groups = useMemo(() => scopeGroupsForAssembly(zoom ?? HOME_PRIMARY_ASSEMBLY), [zoom])
  const coolRoofOffered = offersCoolRoof(proposedScopeIds)

  function previewGroup(groupScopeIds: readonly string[], nextInGroup: string[]) {
    const { proposedScopeIds: current, addOns } = inputs.getState()
    const next = [...current.filter(scopeId => !groupScopeIds.includes(scopeId)), ...nextInGroup]
    const seedCoolRoof = !coolRoofSettled.current && offersCoolRoof(next)
    if (seedCoolRoof) {
      coolRoofSettled.current = true
    }
    inputs.setState({
      proposedScopeIds: next,
      addOns: seedCoolRoof && !addOns.includes('cool-roof') ? [...addOns, 'cool-roof'] : addOns,
    })
  }

  function setCoolRoof(on: boolean) {
    coolRoofSettled.current = true
    const others = inputs.getState().addOns.filter(addOn => addOn !== 'cool-roof')
    inputs.setState({ addOns: on ? [...others, 'cool-roof'] : others })
  }

  return (
    <section className="grid gap-3">
      <div className="grid gap-0.5">
        <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{PANEL_COPY.work}</h2>
        {view === 'existing' && <p className="text-sm text-muted-foreground">{PANEL_COPY.workHint}</p>}
      </div>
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
    </section>
  )
}
