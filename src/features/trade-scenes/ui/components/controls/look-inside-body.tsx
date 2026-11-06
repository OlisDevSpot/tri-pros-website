'use client'

import type { HomeSystemId, SystemPartId, TradeSceneInputs } from '@/features/trade-scenes/types'

import { STEP_DEPTHS } from '@/features/trade-scenes/constants/look-inside'
import { useEmphasizePart } from '@/features/trade-scenes/hooks/use-emphasize-part'
import { useSceneTargets } from '@/features/trade-scenes/hooks/use-scene-targets'
import { listedRows } from '@/features/trade-scenes/lib/listed-rows'
import { peels } from '@/features/trade-scenes/lib/peels'
import { systemPartRows } from '@/features/trade-scenes/lib/system-parts-shown'
import { PartList } from '@/features/trade-scenes/ui/components/panel/part-list'
import { PeelControl } from '@/features/trade-scenes/ui/components/panel/peel-control'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

interface LookInsideBodyProps {
  system: HomeSystemId
}

// Up close the card opens its system: the peel where it has one, then every system part it shows, whole parts and pieces in one list.
export function LookInsideBody({ system }: LookInsideBodyProps) {
  const targets = useSceneTargets()
  const emphasized = useSceneInputs((state: TradeSceneInputs) => state.emphasizedPart)
  const emphasize = useEmphasizePart()
  // Only a stepped system draws its parts apart, each with its pin; the wall, looked inside whole, draws none of its own, so a
  // pick on one would only fade the wall.
  const picks = system in STEP_DEPTHS
  return (
    <div className="grid gap-3 border-t border-border pt-3">
      {peels(system) && <PeelControl />}
      {/* The list hands back the ids of the rows it was given. */}
      <PartList parts={listedRows(systemPartRows(system, targets))} emphasized={emphasized} onEmphasize={picks ? partId => emphasize(partId as SystemPartId) : undefined} />
    </div>
  )
}
