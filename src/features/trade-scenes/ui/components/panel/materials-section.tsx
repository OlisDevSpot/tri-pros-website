'use client'

import type { HomeMaterialId } from '@/shared/modules/construction/core/constants/home-material-ids'

import { useState } from 'react'
import { useSceneTargets } from '@/features/trade-scenes/hooks/use-scene-targets'
import { MaterialRow } from '@/features/trade-scenes/ui/components/panel/material-row'
import { WearHeader } from '@/features/trade-scenes/ui/components/panel/wear-header'
import { HOME_MATERIAL_IDS } from '@/shared/modules/construction/core/constants/home-material-ids'

// What the home has now: one row per material it has, each rated on its own dots. The roof's form, set under Structure,
// decides which materials the roof can take.
export function MaterialsSection() {
  const { home } = useSceneTargets()
  // One row's choices open at a time, so the list stays one glance of the home's condition.
  const [openId, setOpenId] = useState<HomeMaterialId | null>(null)

  return (
    // A card too narrow for a 150 px name beside five 36 px dots stacks each row: the dots go under the name instead.
    <div className="@container grid">
      <WearHeader />
      {HOME_MATERIAL_IDS.map((id) => {
        const material = home[id]
        return material && (
          <MaterialRow key={id} id={id} material={material} open={openId === id} onOpenChange={next => setOpenId(next ? id : null)} />
        )
      })}
    </div>
  )
}
