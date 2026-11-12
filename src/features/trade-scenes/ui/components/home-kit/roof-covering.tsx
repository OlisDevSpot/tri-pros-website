'use client'

import type { CoveringLook } from '@/features/trade-scenes/lib/covering-look'
import type { CoveringPiece } from '@/features/trade-scenes/types'
import type { PieceLayout } from '@/shared/components/scene/types'

import { useMemo } from 'react'
import { BoxGeometry, CylinderGeometry } from 'three'

import { TILE_WEAR } from '@/features/trade-scenes/constants/covering-wear'
import { COVERING_BASE, COVERING_EAVE_X, HOUSE, SLOPE_LENGTH } from '@/features/trade-scenes/constants/home-geometry'
import { COVERING_COLORS } from '@/features/trade-scenes/constants/home-palette'
import { BLUEPRINT_OMIT_TAG } from '@/features/trade-scenes/constants/scene-load'
import { coveringShares } from '@/features/trade-scenes/lib/covering-look'
import { SHAKE, SHINGLE, TILE } from '@/features/trade-scenes/lib/home-roof-layout'
import { wornValue } from '@/features/trade-scenes/lib/part-state'
import { piecesInSpan } from '@/features/trade-scenes/lib/pieces-in-span'
import { layoutShakes } from '@/features/trade-scenes/lib/shake-layout'
import { layoutShingles } from '@/features/trade-scenes/lib/shingle-layout'
import { layoutTiles } from '@/features/trade-scenes/lib/tile-layout'
import { TexturedMaterial } from '@/features/trade-scenes/ui/components/home-kit/textured-material'
import { wornColor } from '@/features/trade-scenes/ui/lib/worn-color'
import { useOwnedGeometry } from '@/shared/components/scene/hooks/use-owned-geometry'
import { InstancedPieces } from '@/shared/components/scene/ui/instanced-pieces'

interface RoofCoveringProps {
  look: CoveringLook
  zFrom: number
  zTo: number
  // Wider than `zFrom..zTo` when another part of the slope lays the same courses on past either end, so no joint shows.
  layout: readonly [number, number]
  seed: number
  // Replaces the covering's new tone, for a shingle the build installs in a picked colour.
  newTone: string | null
}

type Course = 'shingle' | 'shake' | 'pan' | 'cap'

// A half-pipe whose axis runs down the slope; `upper` picks the cap's arc over the pan's.
function halfPipe(upper: boolean): CylinderGeometry {
  const geometry = new CylinderGeometry(TILE.radius, TILE.radius, TILE.length, 12, 1, true, upper ? 0 : Math.PI, Math.PI)
  geometry.rotateZ(Math.PI / 2)
  return geometry
}

// The covering laid course by course in the slope's own frame, each kind of piece in one instanced draw.
export function RoofCovering({ look, zFrom, zTo, layout, seed, newTone }: RoofCoveringProps) {
  const { material, wear, reused } = look
  const { dirt, cracked, misaligned, broken, missing, curling, split } = look.levels
  const geometries: Record<Course, BoxGeometry | CylinderGeometry> = {
    shingle: useOwnedGeometry(() => new BoxGeometry(SHINGLE.length, SHINGLE.thickness, 1), []),
    shake: useOwnedGeometry(() => new BoxGeometry(SHAKE.length, SHAKE.thickness, 1), []),
    pan: useOwnedGeometry(() => halfPipe(false), []),
    cap: useOwnedGeometry(() => halfPipe(true), []),
  }

  // Laid once over the layout's run; a step that moves `zFrom` only takes another span of the same courses.
  const laid = useMemo((): { course: Course, pieces: PieceLayout[], trimmed: boolean }[] => {
    const [layoutFrom, layoutTo] = layout
    const shares = coveringShares({ dirt, cracked, misaligned, broken, missing, curling, split })
    const area = { seed, wear, shares, reused, xFrom: COVERING_EAVE_X, xTo: SLOPE_LENGTH + COVERING_BASE * Math.tan(HOUSE.pitch), zFrom: layoutFrom, zTo: layoutTo, base: COVERING_BASE }
    if (material === 'tile') {
      const replacementTint = wornColor(COVERING_COLORS.tile.new, COVERING_COLORS.tile.worn, wear * TILE_WEAR.replacementFreshness)
      const { pans, caps } = layoutTiles(area, TILE)
      const tinted = (tiles: CoveringPiece[]) => tiles.map(tile => (tile.replacement ? { ...tile, tint: replacementTint } : tile))
      return [{ course: 'pan', pieces: tinted(pans), trimmed: false }, { course: 'cap', pieces: tinted(caps), trimmed: false }]
    }
    if (material === 'wood-shake') {
      return [{ course: 'shake', pieces: layoutShakes(area, SHAKE), trimmed: true }]
    }
    return [{ course: 'shingle', pieces: layoutShingles(area, SHINGLE), trimmed: true }]
  }, [material, wear, reused, dirt, cracked, misaligned, broken, missing, curling, split, layout, seed])
  const courses = useMemo(() => laid.map(({ course, pieces, trimmed }) => ({ course, pieces: piecesInSpan(pieces, zFrom, zTo, trimmed) })), [laid, zFrom, zTo])

  const colours = COVERING_COLORS[material ?? 'shingle'] ?? COVERING_COLORS.shingle
  const color = wornColor(newTone ?? colours.new, colours.worn, wear)
  const tile = material === 'tile'

  return (
    <group userData={BLUEPRINT_OMIT_TAG}>
      {courses.map(({ course, pieces }) => (
        <InstancedPieces
          key={course}
          geometry={geometries[course]}
          pieces={pieces}
          color={color}
          stretchToWidth={!tile}
          roughness={wornValue(0.8, 0.95, wear)}
          doubleSided={tile}
        >
          {course === 'shingle' ? <TexturedMaterial set="shingle" map="grey" color="#ffffff" roughness={wornValue(0.8, 0.95, wear)} /> : undefined}
        </InstancedPieces>
      ))}
    </group>
  )
}
