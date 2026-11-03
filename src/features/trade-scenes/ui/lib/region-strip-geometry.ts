import type { LotLayout, LotOrigin } from '@/features/trade-scenes/types'

import { BufferGeometry, Float32BufferAttribute } from 'three'

import { metresOf } from '@/features/trade-scenes/lib/tile-units'

// One quad per run of picked tiles along a row, each corner on the grade at its own z, so a strip follows the slope
// between two rows without a height map. UVs are in metres, so a texture keeps its size whatever the run's length.
export function regionStripGeometry(lot: LotLayout, origin: LotOrigin, heightAt: (z: number) => number, mask: Uint8Array, picks: (i: number) => boolean, raise: number): BufferGeometry {
  const { originX, frontZ, tile } = origin
  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const pushQuad = (c0: number, c1: number, r: number) => {
    const x0 = originX + metresOf(c0, tile)
    const x1 = originX + metresOf(c1, tile)
    const zBack = frontZ - metresOf(r + 1, tile)
    const zFront = frontZ - metresOf(r, tile)
    const yBack = heightAt(zBack) + raise
    const yFront = heightAt(zFront) + raise
    const a = [x0, yBack, zBack]
    const b = [x1, yBack, zBack]
    const c = [x1, yFront, zFront]
    const d = [x0, yFront, zFront]
    // The ground strip's winding, back row to front: counter-clockwise from above, so the face looks up.
    for (const vertex of [a, c, b, a, d, c]) {
      positions.push(...vertex)
      normals.push(0, 1, 0)
      uvs.push(vertex[0], vertex[2])
    }
  }
  for (let r = 0; r < lot.rows; r++) {
    let runStart = -1
    for (let c = 0; c <= lot.cols; c++) {
      const i = r * lot.cols + c
      const picked = c < lot.cols && mask[i] !== 1 && picks(i)
      if (picked && runStart < 0) {
        runStart = c
      }
      else if (!picked && runStart >= 0) {
        pushQuad(runStart, c, r)
        runStart = -1
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  return geometry
}
