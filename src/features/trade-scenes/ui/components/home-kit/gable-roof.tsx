'use client'

import type { PartState } from '@/features/trade-scenes/lib/part-state'

import { useMemo } from 'react'
import { ExtrudeGeometry, Shape } from 'three'

import { ROOF_TRIM } from '@/features/trade-scenes/constants/home-details'
import { COVERING_BASE, DOWNSPOUTS, HOUSE, RAFTER_ORIGIN_Y, RIDGE_Y, ROOF_HALF_LENGTH, WALL_TOP_Y } from '@/features/trade-scenes/constants/home-geometry'
import { COVERING_COLORS, HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { facesSummerSun } from '@/features/trade-scenes/lib/faces-summer-sun'
import { thermalTag } from '@/features/trade-scenes/lib/thermal-tag'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'
import { RoofSlope } from '@/features/trade-scenes/ui/components/home-kit/roof-slope'
import { useOwnedGeometry } from '@/shared/components/scene/hooks/use-owned-geometry'

interface GableRoofProps {
  covering: PartState
  deck: PartState
  underlayment: PartState
  radiantBarrier: PartState
  ridgeVent: PartState
  gutter: PartState
}

const { halfLength: L, halfDepth: D, wallThickness: T, pitch } = HOUSE
const EAVE_Y = RAFTER_ORIGIN_Y - HOUSE.eaveOverhang * Math.tan(pitch)
const GUTTER = { size: ROOF_TRIM.gutter.size, out: D + HOUSE.eaveOverhang + ROOF_TRIM.gutter.outset, y: EAVE_Y - ROOF_TRIM.gutter.drop }
const DOWNSPOUT = DOWNSPOUTS.pitched.size
// The gable triangles carry on the stucco of the end walls below them, so they warm with them in the sun.
const LEFT_GABLE_ZONE = facesSummerSun(-1, 0) ? 'sunlit' : 'exterior'
const RIGHT_GABLE_ZONE = facesSummerSun(1, 0) ? 'sunlit' : 'exterior'

// The triangle of stucco under each rake, from the wall top up to the underside of the deck.
function gableGeometry(): ExtrudeGeometry {
  const shape = new Shape()
  shape.moveTo(-D, WALL_TOP_Y)
  shape.lineTo(D, WALL_TOP_Y)
  shape.lineTo(D, RAFTER_ORIGIN_Y)
  shape.lineTo(0, RIDGE_Y)
  shape.lineTo(-D, RAFTER_ORIGIN_Y)
  shape.closePath()
  const geometry = new ExtrudeGeometry(shape, { depth: T, bevelEnabled: false })
  geometry.rotateY(Math.PI / 2)
  return geometry
}

export function GableRoof({ covering, deck, underlayment, radiantBarrier, ridgeVent, gutter }: GableRoofProps) {
  const gable = useOwnedGeometry(gableGeometry, [])
  const coveringColour = (COVERING_COLORS[covering.material ?? 'shingle'] ?? COVERING_COLORS.shingle)[covering.worn ? 'worn' : 'new']
  const vented = ridgeVent.material !== null

  const ridge = useMemo(() => [{
    size: [ROOF_HALF_LENGTH * 2, vented ? 0.09 : 0.06, vented ? 0.42 : 0.34] as const,
    position: [0, RIDGE_Y + (COVERING_BASE + 0.04) / Math.cos(pitch), 0] as const,
  }], [vented])

  // The back gutter runs the whole eave; the front one only where the near slope is kept.
  const gutters = useMemo(() => gutter.material === null
    ? []
    : [
        { size: [ROOF_HALF_LENGTH * 2, GUTTER.size, GUTTER.size] as const, position: [0, GUTTER.y, -GUTTER.out] as const },
        { size: [ROOF_HALF_LENGTH - HOUSE.cutX, GUTTER.size, GUTTER.size] as const, position: [(ROOF_HALF_LENGTH + HOUSE.cutX) / 2, GUTTER.y, GUTTER.out] as const },
        ...DOWNSPOUTS.pitched.at.map(([x, z]) => ({ size: [DOWNSPOUT, GUTTER.y, DOWNSPOUT] as const, position: [x, GUTTER.y / 2, z] as const })),
      ], [gutter.material])

  return (
    <group>
      <group userData={thermalTag(LEFT_GABLE_ZONE)}>
        <mesh geometry={gable} position={[-L, 0, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={HOME_PALETTE.stucco} roughness={0.92} />
        </mesh>
      </group>
      <group userData={thermalTag(RIGHT_GABLE_ZONE)}>
        <mesh geometry={gable} position={[L - T, 0, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={HOME_PALETTE.stucco} roughness={0.92} />
        </mesh>
      </group>

      <RoofSlope face="back" zFrom={-ROOF_HALF_LENGTH} zTo={ROOF_HALF_LENGTH} trimmedEnds={['from', 'to']} covering={covering} deck={deck} underlayment={underlayment} radiantBarrier={radiantBarrier} />
      <RoofSlope face="front" zFrom={HOUSE.cutX} zTo={ROOF_HALF_LENGTH} trimmedEnds={['to']} covering={covering} deck={deck} underlayment={underlayment} radiantBarrier={radiantBarrier} />

      <group userData={thermalTag(null, vented ? 'ridge-vent' : 'covering')}>
        <MergedBoxes boxes={ridge} color={vented ? HOME_PALETTE.ridgeVent : coveringColour} radius={0.025} roughness={0.85} />
      </group>
      {gutters.length > 0 && (
        <group userData={thermalTag(null, 'gutter')}>
          <MergedBoxes boxes={gutters} color={gutter.worn ? HOME_PALETTE.gutterWorn : HOME_PALETTE.gutter} radius={0.03} roughness={0.55} castShadow />
        </group>
      )}
    </group>
  )
}
