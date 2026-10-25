'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { useEffect } from 'react'

import { useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'

// Cleanup runs on close and on unmount, so a tab switch or a folded card never leaves the camera low.
export function useCrawlCameraFocus(open: boolean) {
  const store = useSceneInputsApi<TradeSceneInputs>()
  useEffect(() => {
    if (!open) {
      return
    }
    store.setState({ cameraFocus: 'under-floor' })
    return () => store.setState({ cameraFocus: null })
  }, [open, store])
}
