'use client'

import type { PartState } from '@/features/trade-scenes/lib/part-state'
import type { BoxSpec } from '@/features/trade-scenes/types'

import { useMemo } from 'react'

import { HOME_FADE_TAGS } from '@/features/trade-scenes/constants/home-fades'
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
const FRONT_INNER = D - T
const FULL_SPAN = D * 2 - T
const JOIST_XS = framingGrid(-L + T + joistWidth, L - T - joistWidth, HOUSE.framingSpacing)

interface Span {
  depth: number
  centre: number
}

const spanOf = (from: number, to: number): Span => ({ depth: to - from, centre: (from + to) / 2 })
// Partly open cuts the floor back with the ceiling; the Complete house carries it on to the front wall.
const OPEN_SPAN = spanOf(BACK_INNER, HOUSE.atticFrontZ)
const COMPLETE_SPAN = spanOf(HOUSE.atticFrontZ, FRONT_INNER)

// A flat roof's joists over the kitchen carry the roof kept there out to the front, so they always run the full span.
const runsFullSpan = (x: number, lowSlope: boolean) => lowSlope && x > HOUSE.cutX

function joists(depth: number, lowSlope: boolean): BoxSpec[] {
  return JOIST_XS.map((x) => {
    const full = runsFullSpan(x, lowSlope)
    return { size: [joistWidth, depth, full ? FULL_SPAN : OPEN_SPAN.depth], position: [x, WALL_TOP_Y + depth / 2, full ? T / 2 : OPEN_SPAN.centre] }
  })
}

function completeJoists(depth: number, lowSlope: boolean): BoxSpec[] {
  return JOIST_XS.filter(x => !runsFullSpan(x, lowSlope))
    .map(x => ({ size: [joistWidth, depth, COMPLETE_SPAN.depth], position: [x, WALL_TOP_Y + depth / 2, COMPLETE_SPAN.centre] }))
}

// Batts sit between the joists, so a thin blanket leaves the joist tops showing, which is the tell of an under-insulated
// attic; anything deeper than the joists runs on over them. Blown insulation is one even blanket.
function insulationBoxes(material: string, depth: number, joistDepth: number, span: Span): BoxSpec[] {
  if (material.startsWith('blown')) {
    return [{ size: [L * 2 - T * 2, depth, span.depth], position: [0, WALL_TOP_Y + depth / 2, span.centre] }]
  }
  const between = Math.min(depth, joistDepth)
  const bays = JOIST_XS.slice(1).map((x, index) => {
    const from = JOIST_XS[index] + joistWidth / 2
    const to = x - joistWidth / 2
    return { size: [to - from - 0.01, between, span.depth] as const, position: [(from + to) / 2, WALL_TOP_Y + between / 2, span.centre] as const }
  })
  const over = depth - joistDepth
  return over > 0.01
    ? [...bays, { size: [L * 2 - T * 2, over, span.depth], position: [0, WALL_TOP_Y + joistDepth + over / 2, span.centre] }]
    : bays
}

export function AtticFloor({ lowSlope, insulation }: AtticFloorProps) {
  // Under a flat roof the roof joists are the ceiling joists, so the whole joist space is this deep.
  const joistDepth = lowSlope ? LOW_SLOPE.joistSpace : HOUSE.joistDepth
  const framing = useMemo(() => joists(joistDepth, lowSlope), [joistDepth, lowSlope])
  const completeFraming = useMemo(() => completeJoists(joistDepth, lowSlope), [joistDepth, lowSlope])
  const blankets = useMemo(() => {
    if (insulation.material === null) {
      return { open: [], complete: [] }
    }
    const depth = laidInsulationDepth(insulation.material, lowSlope)
    return {
      open: insulationBoxes(insulation.material, depth, joistDepth, OPEN_SPAN),
      complete: insulationBoxes(insulation.material, depth, joistDepth, COMPLETE_SPAN),
    }
  }, [insulation.material, lowSlope, joistDepth])
  const insulationColour = insulation.worn ? HOME_PALETTE.insulationWorn : HOME_PALETTE.insulationNew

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
