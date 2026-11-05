'use client'

import type { SystemLit, TradeSceneInputs } from '@/features/trade-scenes/types'

import { useState } from 'react'

import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { useEased } from '@/shared/components/scene/hooks/use-eased'

// Leaving, the steps close in this many redraws at most, each one a rebuild of the stepped system parts.
const LEAVING_STEPS = 20

// How far the steps stand open. Looking inside they follow the peel at once; leaving, the system is held up close while its
// ghost eases home (`lit` is that held system), and the steps ease shut with it from where they stood instead of closing in
// one frame. Read by each stepped part itself, so a drag redraws only them.
export function useStepPeel(lit: SystemLit | null): number {
  const looking = useSceneInputs((state: TradeSceneInputs) => state.lookInside)
  const live = useSceneInputs((state: TradeSceneInputs) => lit !== null && state.lookInside ? state.peel : 0)
  const [shown, setShown] = useState(live)
  if (looking && shown !== live) {
    setShown(live)
  }
  const leaving = !looking && lit !== null
  useEased(looking ? live : 0, (value) => {
    if (leaving) {
      setShown(Math.round(value * LEAVING_STEPS) / LEAVING_STEPS)
    }
  })
  return looking ? live : leaving ? shown : 0
}
