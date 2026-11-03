'use client'

import type { TradeSceneInputs, WeatherSky } from '@/features/trade-scenes/types'

import { LOT_PALETTE } from '@/features/trade-scenes/constants/home-lot'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { BLUEPRINT_OMIT_TAG } from '@/features/trade-scenes/constants/scene-load'
import { useResolvedLayout } from '@/features/trade-scenes/contexts/resolved-layout-context'
import { LotPlants } from '@/features/trade-scenes/ui/components/home-kit/lot-plants'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'
import { Neighbours } from '@/features/trade-scenes/ui/components/home-kit/neighbours'
import { LayoutGround } from '@/features/trade-scenes/ui/components/layout-kit/layout-ground'
import { LayoutRegions } from '@/features/trade-scenes/ui/components/layout-kit/layout-regions'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

interface LayoutLotProps {
  ground: WeatherSky['ground']
}

// A double-tap looks at the spot it lands on: the ground, the paving and the walls take it, and the thin pieces lying on
// them pass it through to what is underneath.
export function LayoutLot({ ground }: LayoutLotProps) {
  const resolved = useResolvedLayout()
  const lot = useSceneInputs((state: TradeSceneInputs) => state.layout.lot)
  const layer = useSceneInputs((state: TradeSceneInputs) => state.view)
  const { boxes } = resolved
  return (
    <group>
      <group userData={BLUEPRINT_OMIT_TAG}>
        <LayoutGround ground={ground} resolved={resolved} handlers={null} />
        <LotPlants />
        <Neighbours />
      </group>
      <LayoutRegions lot={lot} resolved={resolved} layer={layer} />
      <MergedBoxes boxes={boxes.asphalt} color={LOT_PALETTE.asphalt} roughness={0.95} receiveShadow />
      <MergedBoxes boxes={boxes.concrete} color={HOME_PALETTE.path} roughness={0.9} castShadow receiveShadow />
      <MergedBoxes boxes={boxes.blockWalls} color={HOME_PALETTE.blockWall} radius={0.01} roughness={0.95} castShadow receiveShadow />
      <MergedBoxes boxes={boxes.wallCaps} color={LOT_PALETTE.wallCap} roughness={0.9} castShadow receiveShadow />
      <MergedBoxes boxes={boxes.fenceBoards} color={LOT_PALETTE.fenceBoard} roughness={0.85} castShadow receiveShadow />
      <MergedBoxes boxes={boxes.fenceRails} color={LOT_PALETTE.fenceRail} roughness={0.9} castShadow ignoreTaps />
    </group>
  )
}
