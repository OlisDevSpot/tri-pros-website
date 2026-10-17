'use client'

import type { PieceLayout } from '@/shared/components/scene/types'

import { useMemo } from 'react'
import { BoxGeometry, CylinderGeometry } from 'three'

import { COVERING_BASE, EAVE_RUN, HOUSE, SLOPE_LENGTH } from '@/features/trade-scenes/constants/home-geometry'
import { COVERING_COLORS } from '@/features/trade-scenes/constants/home-palette'
import { SHAKE, SHINGLE, TILE } from '@/features/trade-scenes/lib/home-roof-layout'
import { layoutShakes } from '@/features/trade-scenes/lib/shake-layout'
import { layoutShingles } from '@/features/trade-scenes/lib/shingle-layout'
import { layoutTiles } from '@/features/trade-scenes/lib/tile-layout'
import { useOwnedGeometry } from '@/shared/components/scene/hooks/use-owned-geometry'
import { InstancedPieces } from '@/shared/components/scene/ui/instanced-pieces'

interface RoofCoveringProps {
  material: string | null
  worn: boolean
  zFrom: number
  zTo: number
  seed: number
}

type Course = 'shingle' | 'shake' | 'pan' | 'cap'

// A half-pipe whose axis runs down the slope; `upper` picks the cap's arc over the pan's.
function halfPipe(upper: boolean): CylinderGeometry {
  const geometry = new CylinderGeometry(TILE.radius, TILE.radius, TILE.length, 12, 1, true, upper ? 0 : Math.PI, Math.PI)
  geometry.rotateZ(Math.PI / 2)
  return geometry
}

// The covering laid course by course in the slope's own frame, each kind of piece in one instanced draw.
export function RoofCovering({ material, worn, zFrom, zTo, seed }: RoofCoveringProps) {
  const geometries: Record<Course, BoxGeometry | CylinderGeometry> = {
    shingle: useOwnedGeometry(() => new BoxGeometry(SHINGLE.length, SHINGLE.thickness, 1), []),
    shake: useOwnedGeometry(() => new BoxGeometry(SHAKE.length, SHAKE.thickness, 1), []),
    pan: useOwnedGeometry(() => halfPipe(false), []),
    cap: useOwnedGeometry(() => halfPipe(true), []),
  }

  const courses = useMemo((): { course: Course, pieces: PieceLayout[] }[] => {
    const area = { seed, worn, xFrom: -EAVE_RUN, xTo: SLOPE_LENGTH + COVERING_BASE * Math.tan(HOUSE.pitch), zFrom, zTo, base: COVERING_BASE }
    if (material === 'tile') {
      const { pans, caps } = layoutTiles(area, TILE)
      return [{ course: 'pan', pieces: pans }, { course: 'cap', pieces: caps }]
    }
    if (material === 'wood-shake') {
      return [{ course: 'shake', pieces: layoutShakes(area, SHAKE) }]
    }
    return [{ course: 'shingle', pieces: layoutShingles(area, SHINGLE) }]
  }, [material, worn, zFrom, zTo, seed])

  const colours = COVERING_COLORS[material ?? 'shingle'] ?? COVERING_COLORS.shingle
  const color = worn ? colours.worn : colours.new
  const tile = material === 'tile'

  return (
    <>
      {courses.map(({ course, pieces }) => (
        <InstancedPieces
          key={course}
          geometry={geometries[course]}
          pieces={pieces}
          color={color}
          stretchToWidth={!tile}
          roughness={worn ? 0.95 : 0.8}
          doubleSided={tile}
        />
      ))}
    </>
  )
}
