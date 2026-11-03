import type { PropertyLayout, RoomStandIn, TileRect } from '@/features/trade-scenes/types'
import { GROUND_MATERIAL_INDEX } from '@/features/trade-scenes/constants/ground-materials'
import { HOUSE, PARTITIONS_X } from '@/features/trade-scenes/constants/home-geometry'
import { GARAGE, GRADE, LOT, WALK } from '@/features/trade-scenes/constants/home-lot'
import { tilesOf } from '@/features/trade-scenes/lib/tile-units'

// Superseded by paintTiles in the next change.
function fill(map: Uint8Array, cols: number, rect: TileRect, value: number) {
  const rows = map.length / cols
  const c1 = Math.min(cols, rect.c0 + rect.cols)
  const r1 = Math.min(rows, rect.r0 + rect.rows)
  for (let r = Math.max(0, rect.r0); r < r1; r++) {
    for (let c = Math.max(0, rect.c0); c < c1; c++) {
      map[r * cols + c] = value
    }
  }
}

export function defaultLayout(tile: number): PropertyLayout {
  const cols = tilesOf(LOT.right - LOT.left, tile)
  const rows = tilesOf(LOT.front - LOT.back, tile)

  // Ends exclusive, so two rectangles that share a metre edge share a tile edge.
  const rect = (x0: number, x1: number, zNear: number, zFar: number): TileRect => {
    const c0 = tilesOf(x0 - LOT.left, tile)
    const r0 = tilesOf(LOT.front - zNear, tile)
    return { c0, r0, cols: tilesOf(x1 - LOT.left, tile) - c0, rows: tilesOf(LOT.front - zFar, tile) - r0 }
  }

  const main = { ...rect(-HOUSE.halfLength, HOUSE.halfLength, HOUSE.halfDepth, -HOUSE.halfDepth), id: 'main', stories: 1 as const, role: 'main' as const }
  const garage = { ...rect(GARAGE.x0, GARAGE.x1, GARAGE.z1, GARAGE.z0), id: 'garage', stories: 1 as const, role: 'garage' as const }

  const inner = HOUSE.halfLength - HOUSE.wallThickness
  const room = (kind: RoomStandIn['kind'], x0: number, x1: number): RoomStandIn => {
    const c0 = tilesOf(x0 - LOT.left, tile)
    return { massId: 'main', kind, span: { c0, r0: main.r0, cols: tilesOf(x1 - LOT.left, tile) - c0, rows: main.rows }, story: 1 }
  }

  const index = GROUND_MATERIAL_INDEX
  const existing = new Uint8Array(cols * rows).fill(index.sod)
  fill(existing, cols, rect(GARAGE.x0 + 0.15, GARAGE.x1 - 0.15, LOT.front, GARAGE.z1), index.concrete)
  fill(existing, cols, rect(WALK.x0, WALK.x1, LOT.front, HOUSE.halfDepth + 0.9), index.concrete)
  // The three beds of lot-boxes.ts: two along the house front, one down the left side yard.
  fill(existing, cols, rect(-3.75 - 2.3, -3.75 + 2.3, HOUSE.halfDepth + 0.85 + 0.65, HOUSE.halfDepth + 0.85 - 0.65), index.mulch)
  fill(existing, cols, rect(2.6 - 2.2, 2.6 + 2.2, HOUSE.halfDepth + 0.85 + 0.65, HOUSE.halfDepth + 0.85 - 0.65), index.mulch)
  fill(existing, cols, rect(LOT.left + 0.1, LOT.left + 1.6, GRADE.padEnd, LOT.gateZ), index.mulch)

  const gateRow = tilesOf(LOT.front - LOT.gateZ, tile)

  return {
    version: 1,
    tile,
    lot: {
      cols,
      rows,
      existing,
      proposed: new Uint8Array(cols * rows),
      edges: [
        { side: 'left', kind: 'blockWall', from: 0, to: gateRow },
        { side: 'right', kind: 'blockWall', from: 0, to: gateRow },
        { side: 'back', kind: 'blockWall', from: 0, to: cols },
        { side: 'left', kind: 'lowWall', from: gateRow, to: rows },
        { side: 'right', kind: 'none', from: gateRow, to: rows },
        { side: 'front', kind: 'none', from: 0, to: cols },
      ],
      gates: [
        { side: 'left', row: gateRow, kind: 'woodFence' },
        { side: 'right', row: gateRow, kind: 'woodFence' },
      ],
      grade: { padEndRow: tilesOf(LOT.front - GRADE.padEnd, tile), walkDrop: -GRADE.walk, streetDrop: -GRADE.street },
    },
    house: {
      masses: [main, garage],
      roof: 'gable',
      foundation: 'raised',
      rooms: [
        room('bed', -inner, PARTITIONS_X[0]),
        room('living', PARTITIONS_X[0], PARTITIONS_X[1]),
        room('kitchen', PARTITIONS_X[1], inner),
      ],
    },
    source: 'default',
  }
}
