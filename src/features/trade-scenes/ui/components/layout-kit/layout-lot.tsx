'use client'

import type { TradeSceneInputs, WeatherSky } from '@/features/trade-scenes/types'

import { LOT_PALETTE } from '@/features/trade-scenes/constants/home-lot'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { BLUEPRINT_OMIT_TAG } from '@/features/trade-scenes/constants/scene-load'
import { useLayoutEditor } from '@/features/trade-scenes/contexts/layout-editor-context'
import { useResolvedLayout } from '@/features/trade-scenes/contexts/resolved-layout-context'
import { useLotDrawHandlers } from '@/features/trade-scenes/hooks/use-lot-draw-handlers'
import { LotPlants } from '@/features/trade-scenes/ui/components/home-kit/lot-plants'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'
import { Neighbours } from '@/features/trade-scenes/ui/components/home-kit/neighbours'
import { LayoutGround } from '@/features/trade-scenes/ui/components/layout-kit/layout-ground'
import { LayoutRegionOutlines } from '@/features/trade-scenes/ui/components/layout-kit/layout-region-outlines'
import { LayoutRegions } from '@/features/trade-scenes/ui/components/layout-kit/layout-regions'
import { LayoutTileGrid } from '@/features/trade-scenes/ui/components/layout-kit/layout-tile-grid'
import { LotDrawPreview } from '@/features/trade-scenes/ui/components/layout-kit/lot-draw-preview'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

interface LayoutLotProps {
  ground: WeatherSky['ground']
}

// A double-tap looks at the spot it lands on: the ground, the paving and the walls take it, and the thin pieces lying on
// them pass it through to what is underneath.
export function LayoutLot({ ground }: LayoutLotProps) {
  const resolved = useResolvedLayout()
  const layer = useSceneInputs((state: TradeSceneInputs) => state.view)
  const handlers = useLotDrawHandlers(resolved)
  const mode = useLayoutEditor(state => state.mode)
  const selected = useLayoutEditor(state => state.selected)
  const { boxes } = resolved
  const fence = resolved.fenceBoxes[layer]
  return (
    <group>
      <group userData={BLUEPRINT_OMIT_TAG}>
        <LayoutGround ground={ground} resolved={resolved} handlers={handlers} />
        <LotPlants />
        <Neighbours />
      </group>
      <LayoutRegions lot={resolved.layout.lot} resolved={resolved} layer={layer} />
      {mode === 'draw' && (
        <>
          <LayoutTileGrid resolved={resolved} />
          <LayoutRegionOutlines resolved={resolved} selected={selected} />
          <LotDrawPreview resolved={resolved} />
        </>
      )}
      <MergedBoxes boxes={boxes.asphalt} color={LOT_PALETTE.asphalt} roughness={0.95} receiveShadow />
      <MergedBoxes boxes={boxes.concrete} color={HOME_PALETTE.path} roughness={0.9} castShadow receiveShadow />
      {fence.blockWalls.length > 0 && <MergedBoxes boxes={fence.blockWalls} color={HOME_PALETTE.blockWall} radius={0.01} roughness={0.95} castShadow receiveShadow />}
      {fence.wallCaps.length > 0 && <MergedBoxes boxes={fence.wallCaps} color={LOT_PALETTE.wallCap} roughness={0.9} castShadow receiveShadow />}
      {fence.fenceBoards.length > 0 && <MergedBoxes boxes={fence.fenceBoards} color={LOT_PALETTE.fenceBoard} roughness={0.85} castShadow receiveShadow />}
      {fence.fenceRails.length > 0 && <MergedBoxes boxes={fence.fenceRails} color={LOT_PALETTE.fenceRail} roughness={0.9} castShadow ignoreTaps />}
    </group>
  )
}
