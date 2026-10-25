'use client'

import type { HomeMaterialChange, TradeSceneInputs } from '@/features/trade-scenes/types'

import { useCallback } from 'react'

import { currentYear } from '@/features/trade-scenes/lib/current-year'
import { homeMaterialPatch } from '@/features/trade-scenes/lib/home-material-patch'
import { useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'

// One write for every home material change, so a New material and the picks it can no longer take land together.
export function useSetHomeMaterial(): (change: HomeMaterialChange) => void {
  const store = useSceneInputsApi<TradeSceneInputs>()
  return useCallback((change: HomeMaterialChange) => {
    store.setState(state => homeMaterialPatch(state, change, currentYear()))
  }, [store])
}
