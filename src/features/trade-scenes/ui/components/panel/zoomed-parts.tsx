'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { AssemblyId } from '@/shared/modules/construction/core/constants/assembly-ids'

import { useEmphasizePart } from '@/features/trade-scenes/hooks/use-emphasize-part'
import { useSceneTargets } from '@/features/trade-scenes/hooks/use-scene-targets'
import { PartList } from '@/features/trade-scenes/ui/components/panel/part-list'
import { PeelControl } from '@/features/trade-scenes/ui/components/panel/peel-control'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

interface ZoomedPartsProps {
  zoom: AssemblyId
}

// The close-up's controls: the peel and the numbered part list. Mounted only while zoomed, so the resolved scene is read
// here only then.
export function ZoomedParts({ zoom }: ZoomedPartsProps) {
  const targets = useSceneTargets()
  const emphasized = useSceneInputs((state: TradeSceneInputs) => state.emphasizedPart)
  const emphasize = useEmphasizePart()
  const parts = targets.assemblies[zoom]?.parts
  if (!parts) {
    return null
  }
  return (
    <div className="grid gap-4">
      <PeelControl />
      <PartList parts={parts} emphasized={emphasized} onEmphasize={emphasize} />
    </div>
  )
}
