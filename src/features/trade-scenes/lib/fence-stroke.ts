import type { FenceAxis, GridVertex, LineRange, LotLayout, LotOrigin } from '@/features/trade-scenes/types'

type Grid = Pick<LotLayout, 'cols' | 'rows'>

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value))

// A diagonal drag is one straight length on the axis it moved most along, never two lengths meeting at a corner.
export function lineRangeBetween(a: GridVertex, b: GridVertex): LineRange | null {
  if (a[0] === b[0] && a[1] === b[1]) {
    return null
  }
  if (Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1])) {
    return { axis: 'across', line: a[1], from: Math.min(a[0], b[0]), to: Math.max(a[0], b[0]) }
  }
  return { axis: 'along', line: a[0], from: Math.min(a[1], b[1]), to: Math.max(a[1], b[1]) }
}

// Across wins a tie, so a tap on a grid vertex lands on one line, the same one every time.
export function fenceCellNear(origin: LotOrigin, lot: Grid, x: number, z: number, within: number): { axis: FenceAxis, line: number, cell: number } | null {
  const { originX, frontZ, tile } = origin
  const col = (x - originX) / tile
  const row = (frontZ - z) / tile
  const acrossLine = clamp(Math.round(row), lot.rows)
  const alongLine = clamp(Math.round(col), lot.cols)
  const acrossOff = Math.abs(row - acrossLine) * tile
  const alongOff = Math.abs(col - alongLine) * tile
  if (acrossOff <= alongOff && acrossOff <= within) {
    return { axis: 'across', line: acrossLine, cell: clamp(Math.floor(col), lot.cols - 1) }
  }
  if (alongOff <= within) {
    return { axis: 'along', line: alongLine, cell: clamp(Math.floor(row), lot.rows - 1) }
  }
  return null
}
