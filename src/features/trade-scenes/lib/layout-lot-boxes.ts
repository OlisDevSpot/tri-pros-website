import type { BoxSpec, LayoutLotBoxes, LotBounds, LotEdgeKind, LotOrigin, PropertyLayout } from '@/features/trade-scenes/types'
import { GROUND_MATERIAL_INDEX } from '@/features/trade-scenes/constants/ground-materials'
import { HOUSE } from '@/features/trade-scenes/constants/home-geometry'
import { GARAGE, GRADE, LOT, STREET_BAND } from '@/features/trade-scenes/constants/home-lot'
import { boards, capsOf, onGrade, padToFront, run, SLAB, STOOP, streetBand } from '@/features/trade-scenes/lib/lot-box-parts'
import { metresOf } from '@/features/trade-scenes/lib/tile-units'

const H = LOT.wall.height
const T = LOT.wall.thickness
const CAP = { height: LOT.wall.capHeight, width: LOT.wall.capWidth }
// The cap rides on the wall, so together they stay inside the 42 in limit.
const LOW_WALL_BODY = LOT.frontFence - LOT.wall.capHeight
const APRON_MIN_TILES = 4
// A paver driveway still meets the street over the city's concrete apron.
const APRON_LIST = new Map<number, 'concrete' | 'asphalt'>([
  [GROUND_MATERIAL_INDEX.concrete, 'concrete'],
  [GROUND_MATERIAL_INDEX.pavers, 'concrete'],
  [GROUND_MATERIAL_INDEX.asphalt, 'asphalt'],
])

function lifted(box: BoxSpec, y: number): BoxSpec {
  return { ...box, position: [box.position[0], box.position[1] + y, box.position[2]] }
}

// Boards and rails are built along x; a side fence runs along z.
function alongZ(box: BoxSpec): BoxSpec {
  return { size: [box.size[2], box.size[1], box.size[0]], position: [box.position[2], box.position[1], box.position[0]] }
}

function rails(x0: number, x1: number, z: number, heights: readonly number[]): BoxSpec[] {
  return heights.map(y => ({ size: [x1 - x0, 0.09, 0.04], position: [(x0 + x1) / 2, y, z] }))
}

export function layoutLotBoxes(layout: PropertyLayout, origin: LotOrigin, bounds: LotBounds, heightAt: (z: number) => number): LayoutLotBoxes {
  const { tile, lot } = layout
  const rowZ = (row: number) => origin.frontZ - metresOf(row, tile)
  const colX = (col: number) => origin.originX + metresOf(col, tile)
  const padEnd = rowZ(lot.grade.padEndRow)
  const blockWalls: BoxSpec[] = []
  const wallCaps: BoxSpec[] = []
  const fenceBoards: BoxSpec[] = []
  const fenceRails: BoxSpec[] = []

  const blockWall = (wall: BoxSpec) => {
    blockWalls.push(wall)
    wallCaps.push(...capsOf([wall], CAP))
  }

  // A side runs down the front yard's slope, so whatever stands on it is laid on the grade, broken where the pad ends.
  const alongSide = (kind: LotEdgeKind, x: number, zFar: number, zNear: number, inward: number) => {
    const graded = (x0: number, x1: number, thickness: number, raise: number) => zFar < padEnd && padEnd < zNear
      ? padToFront(heightAt, padEnd, zNear, x0, x1, zFar, thickness, raise)
      : [onGrade(heightAt, x0, x1, zFar, zNear, thickness, raise)]
    const wallOnGrade = (body: number) => {
      blockWalls.push(...graded(x - T / 2, x + T / 2, body, 0))
      wallCaps.push(...graded(x - CAP.width / 2, x + CAP.width / 2, CAP.height, body))
    }
    if (kind === 'blockWall' && zNear <= padEnd) {
      blockWall(run(x, zFar, x, zNear, H, T))
    }
    else if (kind === 'blockWall') {
      wallOnGrade(H)
    }
    else if (kind === 'lowWall') {
      wallOnGrade(LOW_WALL_BODY)
    }
    else if (kind === 'woodFence') {
      fenceBoards.push(...boards(zFar, zNear, x, H).map(alongZ).map(board => lifted(board, heightAt(board.position[2]))))
      for (const y of [H - 0.08, 0.3]) {
        fenceRails.push(...graded(x + inward * 0.03 - 0.02, x + inward * 0.03 + 0.02, 0.09, y - 0.045))
      }
    }
  }

  const acrossLot = (kind: LotEdgeKind, z: number, x0: number, x1: number, inward: number, fenceHeight: number) => {
    const y = heightAt(z)
    if (kind === 'blockWall') {
      blockWall(lifted(run(x0, z, x1, z, H, T), y))
    }
    else if (kind === 'lowWall') {
      blockWalls.push(lifted(run(x0, z, x1, z, LOW_WALL_BODY, T), y))
      wallCaps.push(lifted(run(x0, z, x1, z, CAP.height, CAP.width), y + LOW_WALL_BODY))
    }
    else if (kind === 'woodFence') {
      fenceBoards.push(...boards(x0, x1, z, fenceHeight).map(box => lifted(box, y)))
      fenceRails.push(...rails(x0, x1, z + inward * 0.03, [fenceHeight - 0.08, 0.3]).map(box => lifted(box, y)))
    }
  }

  for (const edge of lot.edges) {
    if (edge.side === 'left' || edge.side === 'right') {
      alongSide(edge.kind, edge.side === 'left' ? bounds.left : bounds.right, rowZ(edge.to), rowZ(edge.from), edge.side === 'left' ? 1 : -1)
    }
    else if (edge.side === 'back') {
      acrossLot(edge.kind, bounds.back, colX(edge.from), colX(edge.to), 1, H)
    }
    else {
      // Front-yard fences and walls are capped at 42 in, so a block wall on the front is built low.
      acrossLot(edge.kind === 'blockWall' ? 'lowWall' : edge.kind, bounds.front, colX(edge.from), colX(edge.to), -1, LOT.frontFence)
    }
  }

  // The house is still drawn from its constants, so a gate closes on the house's and the garage's faces, not on a mass.
  for (const gate of lot.gates) {
    const z = rowZ(gate.row)
    const [x0, x1] = gate.side === 'left' ? [bounds.left, -HOUSE.halfLength] : [GARAGE.x1, bounds.right]
    if (gate.kind === 'blockWall') {
      blockWall(run(x0, z, x1, z, H, T))
      continue
    }
    fenceBoards.push(...(gate.side === 'left' ? boards(x0 + T / 2, x1, z, H) : boards(x0, x1 - T / 2, z, H)))
    fenceRails.push(...rails(x0, x1, z - 0.03, gate.side === 'left' ? [H - 0.08, 0.3] : [H - 0.08]))
  }

  const grade = { walk: -lot.grade.walkDrop, street: -lot.grade.streetDrop, curb: GRADE.curb }
  const street = streetBand(bounds.front, grade)
  const curbFace = bounds.front + STREET_BAND.sidewalk + STREET_BAND.parkway + GRADE.curb
  const aprons = { concrete: [] as BoxSpec[], asphalt: [] as BoxSpec[] }
  // Row 0 meets the street: a paved run wide enough to drive crosses the sidewalk and the parkway to the curb.
  let start = 0
  for (let c = 1; c <= lot.cols; c++) {
    if (c < lot.cols && lot.existing[c] === lot.existing[start]) {
      continue
    }
    const list = APRON_LIST.get(lot.existing[start])
    if (list && c - start >= APRON_MIN_TILES) {
      const x0 = colX(start)
      const x1 = colX(c)
      aprons[list].push({ size: [x1 - x0 + 1.2, SLAB, curbFace - bounds.front], position: [(x0 + x1) / 2, grade.walk + SLAB / 2, (bounds.front + curbFace) / 2] })
    }
    start = c
  }

  return {
    blockWalls,
    wallCaps,
    fenceBoards,
    fenceRails,
    concrete: [...aprons.concrete, STOOP, ...street.concrete],
    asphalt: [...street.asphalt, ...aprons.asphalt],
  }
}
