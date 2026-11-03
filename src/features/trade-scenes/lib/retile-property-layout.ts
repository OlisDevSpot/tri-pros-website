import type { LotEdge, LotGate, Mass, PropertyLayout, RoomStandIn, TileRect } from '@/features/trade-scenes/types'

function resample(map: Uint8Array, cols: number, rows: number, nextCols: number, nextRows: number, scale: number): Uint8Array {
  const next = new Uint8Array(nextCols * nextRows)
  for (let r = 0; r < nextRows; r++) {
    const sourceRow = Math.min(rows - 1, Math.floor((r + 0.5) / scale))
    for (let c = 0; c < nextCols; c++) {
      const sourceCol = Math.min(cols - 1, Math.floor((c + 0.5) / scale))
      next[r * nextCols + c] = map[sourceRow * cols + sourceCol]
    }
  }
  return next
}

export function retilePropertyLayout(layout: PropertyLayout, tile: number): PropertyLayout {
  if (tile === layout.tile) {
    return layout
  }
  const scale = layout.tile / tile
  const cols = Math.max(1, Math.round(layout.lot.cols * scale))
  const rows = Math.max(1, Math.round(layout.lot.rows * scale))
  const scaled = (n: number, max: number) => Math.min(max, Math.round(n * scale))
  // Scaling both boundaries keeps abutting shapes abutting; rounding a size on its own would not.
  const rect = <T extends TileRect>(shape: T): T => {
    const c0 = scaled(shape.c0, cols - 1)
    const r0 = scaled(shape.r0, rows - 1)
    return {
      ...shape,
      c0,
      r0,
      cols: Math.max(1, scaled(shape.c0 + shape.cols, cols) - c0),
      rows: Math.max(1, scaled(shape.r0 + shape.rows, rows) - r0),
    }
  }
  const alongSide = (side: LotEdge['side']) => (side === 'left' || side === 'right' ? rows : cols)

  return {
    ...layout,
    tile,
    lot: {
      ...layout.lot,
      cols,
      rows,
      existing: resample(layout.lot.existing, layout.lot.cols, layout.lot.rows, cols, rows, scale),
      proposed: resample(layout.lot.proposed, layout.lot.cols, layout.lot.rows, cols, rows, scale),
      edges: layout.lot.edges.map((edge): LotEdge => ({ ...edge, from: scaled(edge.from, alongSide(edge.side)), to: scaled(edge.to, alongSide(edge.side)) })),
      gates: layout.lot.gates.map((gate): LotGate => ({ ...gate, row: scaled(gate.row, rows - 1) })),
      grade: { ...layout.lot.grade, padEndRow: scaled(layout.lot.grade.padEndRow, rows) },
    },
    house: {
      ...layout.house,
      masses: layout.house.masses.map((mass): Mass => rect(mass)),
      rooms: layout.house.rooms.map((room): RoomStandIn => ({ ...room, span: rect(room.span) })),
    },
  }
}
