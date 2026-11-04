import type { BoxSpec, FenceAxis, FenceBoxes, FenceKindId, FenceLine, FenceMap, GroundLayer, LotBounds, LotOrigin, Mass, PropertyLayout } from '@/features/trade-scenes/types'
import { HOUSE } from '@/features/trade-scenes/constants/home-geometry'
import { GARAGE, LOT } from '@/features/trade-scenes/constants/home-lot'
import { fenceCellIndex, fenceCellTiles, fenceGridOf } from '@/features/trade-scenes/lib/fence-cells'
import { alongZ, boards, capsOf, graded, lifted, LOW_WALL_BODY, rails, run, WALL_CAP, WALL_H, WALL_T } from '@/features/trade-scenes/lib/lot-box-parts'
import { worldRectOf } from '@/features/trade-scenes/lib/tile-at'
import { metresOf } from '@/features/trade-scenes/lib/tile-units'

type Built = { [List in keyof FenceBoxes]: BoxSpec[] }

// One height stretch of a fence line in world metres. `lo` < `hi` along the line (x on an across line, z on an along
// one); the board ends sit inside them where the line meets a lot line, and the rails stand off toward the lot's middle.
interface FencePiece {
  axis: FenceAxis
  kind: FenceKindId
  height: number
  at: number
  railAt: number
  lo: number
  hi: number
  boardLo: number
  boardHi: number
}

interface Ground {
  heightAt: (z: number) => number
  padEnd: number
}

const RAIL_OFFSET = 0.03

// A front-yard stretch builds no taller than the 42 in cap, so a block wall there is built low; a low wall already is.
function shownAt(kind: FenceKindId, capped: boolean): { kind: FenceKindId, height: number } {
  if (kind === 'lowWall') {
    return { kind, height: LOT.frontFence }
  }
  if (capped) {
    return { kind: kind === 'blockWall' ? 'lowWall' : kind, height: LOT.frontFence }
  }
  return { kind, height: LOT.wall.height }
}

interface HeightStretch { from: number, to: number, kind: FenceKindId, height: number }

// An across line stands wholly in front of the face or behind it; an along line is capped up to the face row and full
// past it, and stays one stretch where both heights are the same.
function heightStretches(axis: FenceAxis, line: number, from: number, to: number, kind: FenceKindId, faceRow: number): HeightStretch[] {
  if (axis === 'across') {
    return [{ from, to, ...shownAt(kind, line <= faceRow) }]
  }
  const capped = { from, to: Math.min(to, faceRow), ...shownAt(kind, true) }
  const full = { from: Math.max(from, faceRow), to, ...shownAt(kind, false) }
  if (capped.from >= capped.to || full.from >= full.to) {
    return [capped.from < capped.to ? capped : full]
  }
  return capped.kind === full.kind && capped.height === full.height ? [{ ...capped, to }] : [capped, full]
}

function emptyBoxes(): Built {
  return { blockWalls: [], wallCaps: [], fenceBoards: [], fenceRails: [], vinylParts: [], compositeBoards: [], compositePosts: [], ironwork: [], chainPosts: [], chainMesh: [] }
}

function wallOnGrade(piece: FencePiece, ground: Ground, body: number, out: Built) {
  const { at, lo, hi } = piece
  out.blockWalls.push(...graded(ground.heightAt, ground.padEnd, at - WALL_T / 2, at + WALL_T / 2, lo, hi, body, 0))
  out.wallCaps.push(...graded(ground.heightAt, ground.padEnd, at - WALL_CAP.width / 2, at + WALL_CAP.width / 2, lo, hi, WALL_CAP.height, body))
}

function blockWall(piece: FencePiece, ground: Ground, out: Built) {
  const { at, lo, hi } = piece
  if (piece.axis === 'across') {
    const wall = lifted(run(lo, at, hi, at, WALL_H, WALL_T), ground.heightAt(at))
    out.blockWalls.push(wall)
    out.wallCaps.push(...capsOf([wall], WALL_CAP))
  }
  else if (hi <= ground.padEnd) {
    const wall = run(at, lo, at, hi, WALL_H, WALL_T)
    out.blockWalls.push(wall)
    out.wallCaps.push(...capsOf([wall], WALL_CAP))
  }
  else {
    wallOnGrade(piece, ground, WALL_H, out)
  }
}

function lowWall(piece: FencePiece, ground: Ground, out: Built) {
  const { at, lo, hi } = piece
  if (piece.axis === 'across') {
    const y = ground.heightAt(at)
    out.blockWalls.push(lifted(run(lo, at, hi, at, LOW_WALL_BODY, WALL_T), y))
    out.wallCaps.push(lifted(run(lo, at, hi, at, WALL_CAP.height, WALL_CAP.width), y + LOW_WALL_BODY))
  }
  else {
    wallOnGrade(piece, ground, LOW_WALL_BODY, out)
  }
}

function woodFence(piece: FencePiece, ground: Ground, out: Built) {
  const { at, railAt, lo, hi, boardLo, boardHi, height } = piece
  const railHeights = [height - 0.08, 0.3]
  if (piece.axis === 'across') {
    const y = ground.heightAt(at)
    out.fenceBoards.push(...boards(boardLo, boardHi, at, height).map(board => lifted(board, y)))
    out.fenceRails.push(...rails(lo, hi, railAt, railHeights).map(rail => lifted(rail, y)))
    return
  }
  out.fenceBoards.push(...boards(boardLo, boardHi, at, height).map(alongZ).map(board => lifted(board, ground.heightAt(board.position[2]))))
  for (const y of railHeights) {
    out.fenceRails.push(...graded(ground.heightAt, ground.padEnd, railAt - 0.02, railAt + 0.02, lo, hi, 0.09, y - 0.045))
  }
}

const KIND_BUILDERS: Partial<Record<FenceKindId, (piece: FencePiece, ground: Ground, out: Built) => void>> = {
  blockWall,
  lowWall,
  woodFence,
}

export function layoutFenceBoxes(
  layout: PropertyLayout,
  origin: LotOrigin,
  bounds: LotBounds,
  heightAt: (z: number) => number,
  lines: readonly FenceLine[],
  fenceMask: FenceMap,
  layer: GroundLayer,
): FenceBoxes {
  const { tile, lot, house } = layout
  const main = house.masses.find(mass => mass.role === 'main')
  if (!main) {
    throw new Error('A property layout has one main mass.')
  }
  const faceRow = main.r0
  const rowZ = (row: number) => origin.frontZ - metresOf(row, tile)
  const colX = (col: number) => origin.originX + metresOf(col, tile)
  const ground: Ground = { heightAt, padEnd: rowZ(lot.grade.padEndRow) }
  const worldOf = (axis: FenceAxis, vertex: number) => (axis === 'across' ? colX(vertex) : rowZ(vertex))

  // The house is still drawn from its constants, so a fence that meets a mass closes on the house's and the garage's
  // faces rather than where the mass's tiles stop. `near` is the face on the street or left side of the mass.
  const faceOf = (mass: Mass, axis: FenceAxis, near: boolean): number => {
    if (mass.role === 'main') {
      return axis === 'across' ? (near ? -HOUSE.halfLength : HOUSE.halfLength) : (near ? HOUSE.halfDepth : -HOUSE.halfDepth)
    }
    if (mass.role === 'garage') {
      return axis === 'across' ? (near ? GARAGE.x0 : GARAGE.x1) : (near ? GARAGE.z1 : GARAGE.z0)
    }
    const rect = worldRectOf(origin, mass)
    return axis === 'across' ? (near ? rect.x0 : rect.x1) : (near ? rect.z1 : rect.z0)
  }
  const massOfTile = (index: number) => {
    const c = index % lot.cols
    const r = Math.floor(index / lot.cols)
    return house.masses.find(mass => c >= mass.c0 && c < mass.c0 + mass.cols && r >= mass.r0 && r < mass.r0 + mass.rows)
  }
  // `outward` is +1 at a line's `to` end and -1 at its `from` end.
  const massFaceAt = (axis: FenceAxis, line: number, vertex: number, outward: 1 | -1): number | null => {
    const past = outward > 0 ? vertex : vertex - 1
    if (past >= 0 && past < fenceGridOf(lot, axis).cells && fenceMask[axis][fenceCellIndex(lot, axis, line, past)] === 1) {
      const mass = massOfTile(fenceCellTiles(lot, axis, line, past)[1])
      if (mass) {
        return faceOf(mass, axis, outward > 0)
      }
    }
    for (const mass of house.masses) {
      const [near, far, lo, hi] = axis === 'across'
        ? [mass.c0, mass.c0 + mass.cols, mass.r0, mass.r0 + mass.rows]
        : [mass.r0, mass.r0 + mass.rows, mass.c0, mass.c0 + mass.cols]
      if (line >= lo && line <= hi && (vertex === near || vertex === far)) {
        return faceOf(mass, axis, vertex === near)
      }
    }
    return null
  }

  const out = emptyBoxes()
  const shownKind = (line: FenceLine) => (layer === 'proposed' ? line.proposed ?? line.existing : line.existing)
  // Lines split wherever the other layer changes, so neighbours that show the same kind on this layer build as one.
  const merged: { axis: FenceAxis, line: number, from: number, to: number, kind: FenceKindId }[] = []
  for (const line of lines) {
    const kind = shownKind(line)
    if (!kind) {
      continue
    }
    const last = merged.at(-1)
    if (last && last.axis === line.axis && last.line === line.line && last.to === line.from && last.kind === kind) {
      last.to = line.to
    }
    else {
      merged.push({ axis: line.axis, line: line.line, from: line.from, to: line.to, kind })
    }
  }

  for (const { axis, line, from, to, kind } of merged) {
    const { cells } = fenceGridOf(lot, axis)
    const at = axis === 'across' ? rowZ(line) : colX(line)
    const inward = axis === 'across' ? (line < lot.rows / 2 ? -1 : 1) : (line <= lot.cols / 2 ? 1 : -1)
    for (const stretch of heightStretches(axis, line, from, to, kind, faceRow)) {
      const build = KIND_BUILDERS[stretch.kind]
      if (!build) {
        continue
      }
      // Only the line's own ends meet a mass or a lot line; where the height changes the stretches simply abut.
      const endOf = (vertex: number, outward: 1 | -1) => {
        const lineEnd = outward > 0 ? vertex === to : vertex === from
        const world = (lineEnd ? massFaceAt(axis, line, vertex, outward) : null) ?? worldOf(axis, vertex)
        return { world, inset: lineEnd && (vertex === 0 || vertex === cells) ? WALL_T / 2 : 0 }
      }
      const start = endOf(stretch.from, -1)
      const end = endOf(stretch.to, 1)
      const [low, high] = start.world <= end.world ? [start, end] : [end, start]
      build({
        axis,
        kind: stretch.kind,
        height: stretch.height,
        at,
        railAt: at + inward * RAIL_OFFSET,
        lo: low.world,
        hi: high.world,
        boardLo: low.world + low.inset,
        boardHi: high.world - high.inset,
      }, ground, out)
    }
  }
  return out
}
