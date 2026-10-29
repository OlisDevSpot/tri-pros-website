'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { useEffect } from 'react'

import { usePanelCollapsed } from '@/features/trade-scenes/hooks/use-panel-collapsed'
import { useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'

// A row left open under a folded card is not being looked at, so the focus follows the card as well as the row. Cleanup runs on
// close, fold and unmount, so a tab switch or a folded card never leaves the camera low.
export function useCrawlCameraFocus(open: boolean) {
  const store = useSceneInputsApi<TradeSceneInputs>()
  const [folded] = usePanelCollapsed()
  const looking = open && !folded
  useEffect(() => {
    if (!looking) {
      return
    }
    store.setState({ cameraFocus: 'under-floor' })
    return () => store.setState({ cameraFocus: null })
  }, [looking, store])
}
