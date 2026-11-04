import type { BoxSpec, Vec3 } from '@/features/trade-scenes/types'

import { PACKAGE_UNIT } from '@/features/trade-scenes/constants/home-equipment-sizes'
import { COVERING_BASE, HOUSE, LOW_SLOPE_ROOF_Y } from '@/features/trade-scenes/constants/home-geometry'
import { SHINGLE } from '@/features/trade-scenes/lib/home-roof-layout'
import { roofUndersideY } from '@/features/trade-scenes/lib/roof-underside'

export interface PackageUnitPlacement {
  /** Where the unit's base centre stands, on top of its curb. */
  position: Vec3
  curb: BoxSpec
}

const CURB_MARGIN = 0.1
// Sunk into the covering at the low edge so the curb never floats on the slope. A working number.
const CURB_SINK = 0.02
const COVERED_OFFSET = (COVERING_BASE + SHINGLE.thickness) / Math.cos(HOUSE.pitch)

// The covered surface's height at world z, on either slope.
function slopeY(z: number): number {
  return roofUndersideY(z, 'pitched') + COVERED_OFFSET
}

// A level curb under the unit: on the flat roof a plain upstand, on the far slope tall enough at the low edge, the one
// toward the back eave, that the unit's base is level across the pitch.
export function packageUnitPlacement(lowSlope: boolean, scale: number): PackageUnitPlacement {
  const [length, , depth] = PACKAGE_UNIT.size
  const footprint: readonly [number, number] = [length * scale + CURB_MARGIN, depth * scale + CURB_MARGIN]
  if (lowSlope) {
    const { x, z } = PACKAGE_UNIT.flat
    return {
      position: [x, LOW_SLOPE_ROOF_Y + PACKAGE_UNIT.curbHeight, z],
      curb: { size: [footprint[0], PACKAGE_UNIT.curbHeight, footprint[1]], position: [x, LOW_SLOPE_ROOF_Y + PACKAGE_UNIT.curbHeight / 2, z] },
    }
  }
  const x = PACKAGE_UNIT.gableX
  const z = PACKAGE_UNIT.gableZ
  const top = slopeY(z + footprint[1] / 2) + PACKAGE_UNIT.curbHeight
  const bottom = slopeY(z - footprint[1] / 2) - CURB_SINK
  return {
    position: [x, top, z],
    curb: { size: [footprint[0], top - bottom, footprint[1]], position: [x, (top + bottom) / 2, z] },
  }
}

// The duct the unit's air comes down: from its underside, through the curb and the deck, into the top of the trunk.
export function packageUnitDrop({ position: [x, top, z] }: PackageUnitPlacement): BoxSpec {
  const [width, depth] = PACKAGE_UNIT.drop
  const bottom = PACKAGE_UNIT.trunk.top
  return { size: [width, top - bottom, depth], position: [x, (top + bottom) / 2, z] }
}
