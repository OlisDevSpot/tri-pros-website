import type { LotLayout, LotOrigin, TileRect, WorldRect } from '@/features/trade-scenes/types'
import { metresOf } from '@/features/trade-scenes/lib/tile-units'

// Bounds are tested in metres, as the lot's bounds are built, so a point on the far edge never floors into the last tile.
export function tileAt(origin: LotOrigin, lot: LotLayout, x: number, z: number): readonly [col: number, row: number] | null {
  const { originX, frontZ, tile } = origin
  if (x < originX || x >= originX + metresOf(lot.cols, tile) || z > frontZ || z <= frontZ - metresOf(lot.rows, tile)) {
    return null
  }
  return [Math.min(lot.cols - 1, Math.floor((x - originX) / tile)), Math.min(lot.rows - 1, Math.floor((frontZ - z) / tile))]
}

export function worldRectOf(origin: LotOrigin, rect: TileRect): WorldRect {
  const { originX, frontZ, tile } = origin
  return {
    x0: originX + metresOf(rect.c0, tile),
    x1: originX + metresOf(rect.c0 + rect.cols, tile),
    z0: frontZ - metresOf(rect.r0 + rect.rows, tile),
    z1: frontZ - metresOf(rect.r0, tile),
  }
}
