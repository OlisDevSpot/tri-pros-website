import type { PieceLayout } from '@/shared/components/scene/types'

// Laid in a slope's own frame: x runs eave to ridge, y is the roof normal, z runs along the ridge.
export interface CourseArea {
  seed: number
  worn: boolean
  xFrom: number
  xTo: number
  zFrom: number
  zTo: number
  base: number
}

// Deterministic, so a remount or a second open draws the same roof.
function seeded(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6D2B79F5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Exaggerated past true size: a real 5 in course would alias into a grey blur at house scale on an iPad.
export const SHINGLE = { exposure: 0.21, length: 0.34, tab: 0.46, gap: 0.014, thickness: 0.026 } as const
export const TILE = { exposure: 0.33, length: 0.44, radius: 0.105 } as const
export const SHAKE = { exposure: 0.25, length: 0.42, minWidth: 0.13, maxWidth: 0.3, gap: 0.012, thickness: 0.03 } as const

export function layoutShingles({ seed, worn, xFrom, xTo, zFrom, zTo, base }: CourseArea): PieceLayout[] {
  const random = seeded(seed)
  const pieces: PieceLayout[] = []
  let row = 0
  for (let start = xFrom; start < xTo - SHINGLE.length / 2; start += SHINGLE.exposure, row++) {
    const stagger = row % 2 === 0 ? 0 : SHINGLE.tab / 2
    for (let left = zFrom - stagger; left < zTo; left += SHINGLE.tab) {
      const z0 = Math.max(left + SHINGLE.gap / 2, zFrom)
      const z1 = Math.min(left + SHINGLE.tab - SHINGLE.gap / 2, zTo)
      if (z1 - z0 < 0.04) {
        continue
      }
      const roll = random()
      if (worn && roll < 0.05) {
        continue
      }
      pieces.push({
        x: start + SHINGLE.length / 2,
        y: base + SHINGLE.thickness / 2 + 0.01,
        z: (z0 + z1) / 2,
        width: z1 - z0,
        tilt: worn && roll > 0.95 ? -0.3 : -0.06,
        shade: worn ? 0.74 + random() * 0.38 : 0.9 + random() * 0.16,
      })
    }
  }
  return pieces
}

// Barrel tile in two courses: pans open upward, caps lap the seams between them.
export function layoutTiles({ seed, worn, xFrom, xTo, zFrom, zTo, base }: CourseArea): { pans: PieceLayout[], caps: PieceLayout[] } {
  const random = seeded(seed)
  const pans: PieceLayout[] = []
  const caps: PieceLayout[] = []
  const column = TILE.radius * 1.15
  for (let start = xFrom; start < xTo - TILE.length / 2; start += TILE.exposure) {
    let index = 0
    for (let z = zFrom + TILE.radius; z <= zTo - TILE.radius; z += column, index++) {
      const roll = random()
      if (worn && roll < 0.04) {
        continue
      }
      const isCap = index % 2 === 1
      const piece: PieceLayout = {
        x: start + TILE.length / 2,
        y: base + (isCap ? TILE.radius * 0.55 : TILE.radius * 1.02),
        z,
        width: TILE.length,
        tilt: worn && roll > 0.96 ? -0.16 : -0.05,
        shade: worn ? 0.72 + random() * 0.34 : 0.88 + random() * 0.18,
      }
      ;(isCap ? caps : pans).push(piece)
    }
  }
  return { pans, caps }
}

// Split shakes vary in width course to course, and the worn ones curl and split.
export function layoutShakes({ seed, worn, xFrom, xTo, zFrom, zTo, base }: CourseArea): PieceLayout[] {
  const random = seeded(seed)
  const pieces: PieceLayout[] = []
  for (let start = xFrom; start < xTo - SHAKE.length / 2; start += SHAKE.exposure) {
    let left = zFrom - random() * SHAKE.maxWidth
    while (left < zTo) {
      const width = SHAKE.minWidth + random() * (SHAKE.maxWidth - SHAKE.minWidth)
      const z0 = Math.max(left + SHAKE.gap / 2, zFrom)
      const z1 = Math.min(left + width - SHAKE.gap / 2, zTo)
      left += width
      if (z1 - z0 < 0.04) {
        continue
      }
      const roll = random()
      pieces.push({
        x: start + SHAKE.length / 2 + (random() - 0.5) * 0.04,
        y: base + SHAKE.thickness / 2 + 0.012,
        z: (z0 + z1) / 2,
        width: z1 - z0,
        tilt: worn && roll > 0.9 ? -0.24 : -0.08 - random() * 0.03,
        shade: worn ? 0.66 + random() * 0.5 : 0.84 + random() * 0.3,
      })
    }
  }
  return pieces
}

// Rafters, joists and studs share one grid, the way a framer lays them out from one end.
export function framingGrid(from: number, to: number, spacing: number): number[] {
  const count = Math.floor((to - from) / spacing) + 1
  return Array.from({ length: count }, (_, index) => from + index * spacing)
}
