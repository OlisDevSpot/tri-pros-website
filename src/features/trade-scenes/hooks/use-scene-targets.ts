'use client'

import type { SceneResolveInputs, SceneTargets, TradeSceneInputs } from '@/features/trade-scenes/types'

import { useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'

import { resolveScene } from '@/features/trade-scenes/lib/resolve-scene'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { resolveTradeBillCuts } from '@/shared/modules/construction/core/lib/resolve-trade-bill-cuts'

// The peel follows every pointer move, so only the inputs the scene resolves from may wake the resolver.
function selectResolveInputs(state: TradeSceneInputs): SceneResolveInputs {
  return {
    property: state.property,
    household: state.household,
    view: state.view,
    weather: state.weather,
    climate: state.climate,
    zoom: state.zoom,
    proposedScopeIds: state.proposedScopeIds,
    addOns: state.addOns,
    bills: state.bills,
    repairsOverrides: state.repairsOverrides,
  }
}

export function useSceneTargets(): SceneTargets {
  // Shallow-equal slices keep their identity, so the memo below re-resolves only when one of these fields is written.
  const inputs = useSceneInputs(useShallow(selectResolveInputs))
  // Parsed once per mount: the cuts are code defaults today, and read app settings once those exist.
  const cuts = useMemo(() => resolveTradeBillCuts(), [])
  return useMemo(() => resolveScene(inputs, cuts), [inputs, cuts])
}
