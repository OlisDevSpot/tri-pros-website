import type { FenceLine, GridVertex, LineRange, LotLayout, LotOrigin } from '@/features/trade-scenes/types'
import { fenceLineAt } from '@/features/trade-scenes/lib/lot-fences'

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

// A hit on a wall's face sits off the wall's own line, and near a crossing grid line that line can be the nearer one.
// So both lines in reach are tried, nearest first, and the first that carries a fence wins; across wins a tie, so a tap
// on a grid vertex finds the same line every time.
export function fenceLineNear(origin: LotOrigin, lot: Grid, lines: readonly FenceLine[], x: number, z: number, within: number): FenceLine | null {
  const { originX, frontZ, tile } = origin
  const col = (x - originX) / tile
  const row = (frontZ - z) / tile
  const acrossLine = clamp(Math.round(row), lot.rows)
  const alongLine = clamp(Math.round(col), lot.cols)
  const candidates = [
    { axis: 'across', line: acrossLine, cell: clamp(Math.floor(col), lot.cols - 1), off: Math.abs(row - acrossLine) * tile },
    { axis: 'along', line: alongLine, cell: clamp(Math.floor(row), lot.rows - 1), off: Math.abs(col - alongLine) * tile },
  ] as const
  for (const { axis, line, cell } of [...candidates].filter(c => c.off <= within).sort((a, b) => a.off - b.off)) {
    const found = fenceLineAt(lines, axis, line, cell)
    if (found) {
      return found
    }
  }
  return null
}
