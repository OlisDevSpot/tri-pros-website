'use client'

import type { CoveringLook } from '@/features/trade-scenes/lib/covering-look'
import type { PartState } from '@/features/trade-scenes/lib/part-state'
import type { BoxSpec, DrawnGutter, GutterRun, PaintLook, StainBoxes, SystemLit } from '@/features/trade-scenes/types'
import type { Wear } from '@/shared/modules/construction/core/constants/enums'

import { useMemo } from 'react'
import { ExtrudeGeometry, Shape } from 'three'

import { ROOF_TRIM } from '@/features/trade-scenes/constants/home-details'
import { HOME_FADE_TAGS } from '@/features/trade-scenes/constants/home-fades'
import { COVERING_BASE, HOUSE, RAFTER_ORIGIN_Y, RIDGE_Y, ROOF_HALF_LENGTH, WALL_TOP_Y } from '@/features/trade-scenes/constants/home-geometry'
import { COVERING_COLORS, HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { PAINT_WEAR_SHARE } from '@/features/trade-scenes/constants/paint-wear'
import { WEAR_LOOKS } from '@/features/trade-scenes/constants/wear-looks'
import { downspoutBoxes } from '@/features/trade-scenes/lib/downspout-boxes'
import { facesSummerSun } from '@/features/trade-scenes/lib/faces-summer-sun'
import { gutterFasciaStains } from '@/features/trade-scenes/lib/gutter-marks'
import { gutterRuns, stationPoint } from '@/features/trade-scenes/lib/gutter-run'
import { peelingMarks } from '@/features/trade-scenes/lib/paint-peeling'
import { paintedSurfaceStains, roofPeeling, surfaceStainLists } from '@/features/trade-scenes/lib/painted-surface-stains'
import { wornShare } from '@/features/trade-scenes/lib/part-state'
import { gableCracks } from '@/features/trade-scenes/lib/roof-cracks'
import { systemPartTag } from '@/features/trade-scenes/lib/system-part-tag'
import { thermalTag } from '@/features/trade-scenes/lib/thermal-tag'
import { GableVent } from '@/features/trade-scenes/ui/components/home-kit/gable-vent'
import { GableVentBackings } from '@/features/trade-scenes/ui/components/home-kit/gable-vent-backings'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'
import { PaintStains } from '@/features/trade-scenes/ui/components/home-kit/paint-stains'
import { RoofSlope } from '@/features/trade-scenes/ui/components/home-kit/roof-slope'
import { RoofSteps } from '@/features/trade-scenes/ui/components/home-kit/roof-steps'
import { TintedMarks } from '@/features/trade-scenes/ui/components/home-kit/tinted-marks'
import { gutterLook } from '@/features/trade-scenes/ui/lib/gutter-look'
import { wallSkinLook } from '@/features/trade-scenes/ui/lib/wall-skin-look'
import { wornColor } from '@/features/trade-scenes/ui/lib/worn-color'
import { useOwnedGeometry } from '@/shared/components/scene/hooks/use-owned-geometry'

interface GableRoofProps {
  covering: CoveringLook
  deck: PartState
  underlayment: PartState
  radiantBarrier: PartState
  ridgeVent: PartState
  gutter: DrawnGutter | null
  dripEdge: PartState
  iceAndWater: PartState
  shingleTone: string | null
  paint: PaintLook
  // The new fascia boards' colour where the build replaced the rotted fascia; null where it did not.
  fasciaBoards: string | null
  // The wear whose overflow stains the fascia, null where nothing does: the existing gutter's, which a new gutter leaves behind.
  fasciaOverflow: Wear | null
  thermal: boolean
  lit: SystemLit | null
}

const { halfLength: L, halfDepth: D, wallThickness: T, pitch } = HOUSE
// Both parts of the near slope lay their covering from the same end, so its courses run on across the cut unbroken.
const NEAR_SLOPE_LAYOUT = [-ROOF_HALF_LENGTH, ROOF_HALF_LENGTH] as const
// Module-level, so the drip edge's merged geometry is built once rather than on every render.
const BACK_ENDS = ['from', 'to'] as const
const COMPLETE_ENDS = ['from'] as const
// The gable triangles carry on the stucco of the end walls below them, so they warm with them in the sun.
const LEFT_GABLE_ZONE = facesSummerSun(-1, 0) ? 'sunlit' : 'exterior'
const RIGHT_GABLE_ZONE = facesSummerSun(1, 0) ? 'sunlit' : 'exterior'
const NO_STAINS: readonly StainBoxes[] = []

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

const PITCHED_DOWNSPOUTS = downspoutBoxes('pitched')

// Each pair of stations drawn as one box, so the scene still draws the runs until they get their own mesh.
function runBoxes(runs: readonly GutterRun[]): BoxSpec[] {
  const size = ROOF_TRIM.gutter.size
  return runs.flatMap(run => run.stations.slice(1).map((station, index): BoxSpec => {
    const [from, to] = [stationPoint(run.face, run.stations[index]!), stationPoint(run.face, station)]
    const [dx, dy, dz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
    const roll = (run.stations[index]!.roll + station.roll) / 2
    return {
      size: [dx, size, size],
      position: [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2],
      rotation: [roll, dz === 0 ? 0 : -Math.atan2(dz, dx), dy === 0 ? 0 : Math.atan2(dy, Math.hypot(dx, dz))],
    }
  }))
}

export function GableRoof({ covering, deck, underlayment, radiantBarrier, ridgeVent, gutter, dripEdge, iceAndWater, shingleTone, paint, fasciaBoards, fasciaOverflow, thermal, lit }: GableRoofProps) {
  const crackShare = PAINT_WEAR_SHARE[paint.paintWear.cracks]
  const stainShare = PAINT_WEAR_SHARE[paint.paintWear.stains]
  const fadeShare = wornShare(paint.wear)
  const peelingShare = PAINT_WEAR_SHARE[paint.paintWear.peeling]
  // Each kind is placed on its own level, so a change to one leaves the others' placing alone.
  const cracks = useMemo(() => gableCracks(crackShare), [crackShare])
  const stains = useMemo(() => {
    const { left, right } = paintedSurfaceStains('pitched', stainShare, fadeShare).gables
    return { left: surfaceStainLists(left, stainShare, fadeShare), right: surfaceStainLists(right, stainShare, fadeShare) }
  }, [stainShare, fadeShare])
  const peeling = useMemo(() => roofPeeling('pitched', peelingShare).gables, [peelingShare])
  const skin = wallSkinLook(lit, paint.color)
  const marks = useMemo(() => {
    const { crackColor } = WEAR_LOOKS.paint
    return {
      left: [{ boxes: cracks.left, color: crackColor }, ...peelingMarks([peeling.left], skin.peeled)],
      right: [{ boxes: cracks.right, color: crackColor }, ...peelingMarks([peeling.right], skin.peeled)],
    }
  }, [cracks, peeling, skin.peeled])
  const gable = useOwnedGeometry(gableGeometry, [])
  const coveringColours = COVERING_COLORS[covering.material ?? 'shingle'] ?? COVERING_COLORS.shingle
  const coveringColour = wornColor(shingleTone ?? coveringColours.new, coveringColours.worn, covering.wear)
  const vented = ridgeVent.material !== null

  const ridge = useMemo(() => [{
    size: [ROOF_HALF_LENGTH * 2, vented ? 0.09 : 0.06, vented ? 0.42 : 0.34] as const,
    position: [0, RIDGE_Y + (COVERING_BASE + 0.04) / Math.cos(pitch), 0] as const,
  }], [vented])

  const gutterWear = gutter?.wear ?? null
  const gutters = useMemo(() => gutterWear === null ? null : { kept: [...runBoxes(gutterRuns(gutterWear).kept), ...PITCHED_DOWNSPOUTS], complete: runBoxes(gutterRuns(gutterWear).complete) }, [gutterWear])
  const gutterMaterial = useMemo(() => gutter === null ? null : gutterLook(gutter.hex, gutter.wear), [gutter])
  // Cleared to an empty list rather than unmounted, so the frame draws the same meshes either way.
  const fasciaStains = useMemo(() => fasciaOverflow === null ? NO_STAINS : gutterFasciaStains(fasciaOverflow), [fasciaOverflow])

  return (
    <group>
      <group userData={thermalTag(LEFT_GABLE_ZONE)}>
        <group userData={skin.tag}>
          <mesh geometry={gable} position={[-L, 0, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={skin.color} roughness={0.9} />
          </mesh>
        </group>
        <group userData={skin.finish}>
          <TintedMarks lists={marks.left} thermal={thermal} />
          <PaintStains lists={stains.left} thermal={thermal} />
        </group>
        <GableVent side={-1} />
      </group>
      <group userData={thermalTag(RIGHT_GABLE_ZONE)}>
        <group userData={skin.tag}>
          <mesh geometry={gable} position={[L - T, 0, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={skin.color} roughness={0.9} />
          </mesh>
        </group>
        <group userData={skin.finish}>
          <TintedMarks lists={marks.right} thermal={thermal} />
          <PaintStains lists={stains.right} thermal={thermal} />
        </group>
        <GableVent side={1} />
      </group>
      <GableVentBackings />

      <RoofSlope face="back" zFrom={-ROOF_HALF_LENGTH} zTo={ROOF_HALF_LENGTH} trimmedEnds={BACK_ENDS} covering={covering} deck={deck} underlayment={underlayment} radiantBarrier={radiantBarrier} dripEdge={dripEdge} shingleTone={shingleTone} paint={paint} fasciaBoards={fasciaBoards} thermal={thermal} />
      <RoofSteps covering={covering} deck={deck} underlayment={underlayment} radiantBarrier={radiantBarrier} dripEdge={dripEdge} iceAndWater={iceAndWater} shingleTone={shingleTone} layout={NEAR_SLOPE_LAYOUT} paint={paint} fasciaBoards={fasciaBoards} thermal={thermal} lit={lit} />

      <group userData={thermalTag(null, vented ? 'ridge-vent' : 'covering')}>
        <group userData={systemPartTag(vented ? 'ridge-vent' : 'covering')}>
          <MergedBoxes boxes={ridge} color={vented ? HOME_PALETTE.ridgeVent : coveringColour} radius={0.025} roughness={0.85} />
        </group>
      </group>
      {gutters !== null && gutterMaterial !== null && (
        <group userData={thermalTag(null, 'gutter')}>
          <group userData={systemPartTag('gutter')}>
            <MergedBoxes boxes={gutters.kept} color={gutterMaterial.color} radius={0.03} roughness={gutterMaterial.roughness} castShadow />
            <PaintStains lists={fasciaStains} thermal={thermal} />
          </group>
        </group>
      )}

      {/* The props say z, but along the ridge the near slope runs in x. */}
      <group userData={HOME_FADE_TAGS.complete}>
        <RoofSlope face="front" zFrom={-ROOF_HALF_LENGTH} zTo={HOUSE.cutX} layout={NEAR_SLOPE_LAYOUT} trimmedEnds={COMPLETE_ENDS} covering={covering} deck={deck} underlayment={underlayment} radiantBarrier={radiantBarrier} dripEdge={dripEdge} shingleTone={shingleTone} paint={paint} fasciaBoards={fasciaBoards} thermal={thermal} />
        {gutters !== null && gutterMaterial !== null && (
          <group userData={thermalTag(null, 'gutter')}>
            <group userData={systemPartTag('gutter')}>
              <MergedBoxes boxes={gutters.complete} color={gutterMaterial.color} radius={0.03} roughness={gutterMaterial.roughness} castShadow />
            </group>
          </group>
        )}
      </group>
    </group>
  )
}
