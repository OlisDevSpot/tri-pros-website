'use client'

import type { PartState } from '@/features/trade-scenes/lib/part-state'
import type { BoxSpec } from '@/features/trade-scenes/types'

import { useMemo } from 'react'

import { HOUSE, LOW_SLOPE, WALL_TOP_Y } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { framingGrid } from '@/features/trade-scenes/lib/home-roof-layout'
import { laidInsulationDepth } from '@/features/trade-scenes/lib/laid-insulation-depth'
import { thermalTag } from '@/features/trade-scenes/lib/thermal-tag'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'

interface AtticFloorProps {
  lowSlope: boolean
  insulation: PartState
}

const { halfLength: L, halfDepth: D, wallThickness: T, joistWidth } = HOUSE
const BACK_INNER = -D + T
const SPAN = HOUSE.atticFrontZ - BACK_INNER
const SPAN_CENTRE = BACK_INNER + SPAN / 2
const FULL_SPAN = D * 2 - T
const JOIST_XS = framingGrid(-L + T + joistWidth, L - T - joistWidth, HOUSE.framingSpacing)

// The floor is cut back with the ceiling, except that a flat roof's joists carry the roof kept over the kitchen to the front.
function joists(depth: number, lowSlope: boolean): BoxSpec[] {
  return JOIST_XS.map((x) => {
    const full = lowSlope && x > HOUSE.cutX
    return { size: [joistWidth, depth, full ? FULL_SPAN : SPAN], position: [x, WALL_TOP_Y + depth / 2, full ? T / 2 : SPAN_CENTRE] }
  })
}

// Batts sit between the joists, so a thin blanket leaves the joist tops showing, which is the tell of an under-insulated
// attic; anything deeper than the joists runs on over them. Blown insulation is one even blanket.
function insulationBoxes(material: string, depth: number, joistDepth: number): BoxSpec[] {
  if (material.startsWith('blown')) {
    return [{ size: [L * 2 - T * 2, depth, SPAN], position: [0, WALL_TOP_Y + depth / 2, SPAN_CENTRE] }]
  }
  const between = Math.min(depth, joistDepth)
  const bays = JOIST_XS.slice(1).map((x, index) => {
    const from = JOIST_XS[index] + joistWidth / 2
    const to = x - joistWidth / 2
    return { size: [to - from - 0.01, between, SPAN] as const, position: [(from + to) / 2, WALL_TOP_Y + between / 2, SPAN_CENTRE] as const }
  })
  const over = depth - joistDepth
  return over > 0.01
    ? [...bays, { size: [L * 2 - T * 2, over, SPAN], position: [0, WALL_TOP_Y + joistDepth + over / 2, SPAN_CENTRE] }]
    : bays
}

export function AtticFloor({ lowSlope, insulation }: AtticFloorProps) {
  // Under a flat roof the roof joists are the ceiling joists, so the whole joist space is this deep.
  const joistDepth = lowSlope ? LOW_SLOPE.joistSpace : HOUSE.joistDepth
  const framing = useMemo(() => joists(joistDepth, lowSlope), [joistDepth, lowSlope])
  const blanket = useMemo(() => {
    if (insulation.material === null) {
      return []
    }
    return insulationBoxes(insulation.material, laidInsulationDepth(insulation.material, lowSlope), joistDepth)
  }, [insulation.material, lowSlope, joistDepth])

  return (
    <group userData={thermalTag('attic')}>
      <MergedBoxes boxes={framing} color={HOME_PALETTE.lumber} />
      {blanket.length > 0 && (
        <group userData={thermalTag(null, 'attic-insulation')}>
          <MergedBoxes boxes={blanket} color={insulation.worn ? HOME_PALETTE.insulationWorn : HOME_PALETTE.insulationNew} radius={0.03} roughness={1} />
        </group>
      )}
    </group>
  )
}
