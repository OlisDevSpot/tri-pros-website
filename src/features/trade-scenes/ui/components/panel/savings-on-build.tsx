'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { SAVINGS_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { Button } from '@/shared/components/ui/button'

// Today saves nothing, so the figures wait for the build, one tap away.
export function SavingsOnBuild() {
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  return (
    <div className="grid justify-items-start gap-3">
      <p className="text-sm text-muted-foreground">{SAVINGS_COPY.savingsOnBuild}</p>
      <Button className="min-h-11" onClick={() => inputs.setState({ view: 'proposed' })}>{SAVINGS_COPY.showBuild}</Button>
    </div>
  )
}
