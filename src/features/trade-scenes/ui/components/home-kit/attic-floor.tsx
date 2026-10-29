'use client'

import type { PartState } from '@/features/trade-scenes/lib/part-state'
import type { BoxSpec } from '@/features/trade-scenes/types'

import { useMemo } from 'react'

import { HOME_FADE_TAGS } from '@/features/trade-scenes/constants/home-fades'
import { ATTIC_JOIST_XS, ATTIC_SPANS, HOUSE, WALL_TOP_Y } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { atticInsulationBoxes, atticJoistDepth } from '@/features/trade-scenes/lib/attic-insulation-boxes'
import { thermalTag } from '@/features/trade-scenes/lib/thermal-tag'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'
import { wornColor } from '@/features/trade-scenes/ui/lib/worn-color'

interface AtticFloorProps {
  lowSlope: boolean
  insulation: PartState
}

const { halfDepth: D, wallThickness: T, joistWidth } = HOUSE
const FULL_SPAN = D * 2 - T

const spanOf = ({ from, to }: { from: number, to: number }) => ({ depth: to - from, centre: (from + to) / 2 })
const OPEN_SPAN = spanOf(ATTIC_SPANS.open)
const COMPLETE_SPAN = spanOf(ATTIC_SPANS.complete)

// A flat roof's joists over the kitchen carry the roof kept there out to the front, so they always run the full span.
const runsFullSpan = (x: number, lowSlope: boolean) => lowSlope && x > HOUSE.cutX

function joists(depth: number, lowSlope: boolean): BoxSpec[] {
  return ATTIC_JOIST_XS.map((x) => {
    const full = runsFullSpan(x, lowSlope)
    return { size: [joistWidth, depth, full ? FULL_SPAN : OPEN_SPAN.depth], position: [x, WALL_TOP_Y + depth / 2, full ? T / 2 : OPEN_SPAN.centre] }
  })
}

function completeJoists(depth: number, lowSlope: boolean): BoxSpec[] {
  return ATTIC_JOIST_XS.filter(x => !runsFullSpan(x, lowSlope))
    .map(x => ({ size: [joistWidth, depth, COMPLETE_SPAN.depth], position: [x, WALL_TOP_Y + depth / 2, COMPLETE_SPAN.centre] }))
}

export function AtticFloor({ lowSlope, insulation }: AtticFloorProps) {
  // Under a flat roof the roof joists are the ceiling joists, so the whole joist space is this deep.
  const joistDepth = atticJoistDepth(lowSlope)
  const framing = useMemo(() => joists(joistDepth, lowSlope), [joistDepth, lowSlope])
  const completeFraming = useMemo(() => completeJoists(joistDepth, lowSlope), [joistDepth, lowSlope])
  const blankets = useMemo(() => {
    if (insulation.material === null) {
      return { open: [], complete: [] }
    }
    return {
      open: atticInsulationBoxes(insulation.material, lowSlope, ATTIC_SPANS.open),
      complete: atticInsulationBoxes(insulation.material, lowSlope, ATTIC_SPANS.complete),
    }
  }, [insulation.material, lowSlope])
  const insulationColour = wornColor(HOME_PALETTE.insulationNew, HOME_PALETTE.insulationWorn, insulation.wear)

  return (
    <group userData={thermalTag('attic')}>
      <MergedBoxes boxes={framing} color={HOME_PALETTE.lumber} />
      {blankets.open.length > 0 && (
        <group userData={thermalTag(null, 'attic-insulation')}>
          <MergedBoxes boxes={blankets.open} color={insulationColour} radius={0.03} roughness={1} />
        </group>
      )}
      <group userData={HOME_FADE_TAGS.complete}>
        <MergedBoxes boxes={completeFraming} color={HOME_PALETTE.lumber} />
        {blankets.complete.length > 0 && (
          <group userData={thermalTag(null, 'attic-insulation')}>
            <MergedBoxes boxes={blankets.complete} color={insulationColour} radius={0.03} roughness={1} />
          </group>
        )}
      </group>
    </group>
  )
}
