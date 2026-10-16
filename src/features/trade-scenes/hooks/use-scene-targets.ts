'use client'

import type { SceneTargets, TradeSceneInputs } from '@/features/trade-scenes/types'

import { useMemo } from 'react'

import { resolveScene } from '@/features/trade-scenes/lib/resolve-scene'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { resolveTradeBillCuts } from '@/shared/modules/construction/core/lib/resolve-trade-bill-cuts'

const selectInputs = (state: TradeSceneInputs) => state

export function useSceneTargets(): SceneTargets {
  const inputs = useSceneInputs(selectInputs)
  // Parsed once per mount: the cuts are code defaults today, and read app settings once those exist.
  const cuts = useMemo(() => resolveTradeBillCuts(), [])
  // Every store write replaces the state object, so identity is the right dependency.
  return useMemo(() => resolveScene(inputs, cuts), [inputs, cuts])
}
