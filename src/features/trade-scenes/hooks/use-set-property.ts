'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { PropertyProfile } from '@/shared/modules/construction/core/types'

import { useCallback } from 'react'

import { currentYear } from '@/features/trade-scenes/lib/current-year'
import { propertyPatch } from '@/features/trade-scenes/lib/property-patch'
import { useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'

// One write for every home fact, so a roof change and the picks it can no longer take land together.
export function useSetProperty(): (patch: Partial<PropertyProfile>) => void {
  const store = useSceneInputsApi<TradeSceneInputs>()
  return useCallback((patch: Partial<PropertyProfile>) => {
    store.setState(state => propertyPatch(state, patch, currentYear()))
  }, [store])
}
