import type { CoveringPiece } from '@/features/trade-scenes/types'

import { COVERING_DIRT } from '@/features/trade-scenes/constants/covering-wear'
import { seededRandom } from '@/features/trade-scenes/lib/seeded-random'

interface DirtWave {
  x: number
  z: number
  phase: number
}

const WAVES = 3

function dirtWaves(seed: number): DirtWave[] {
  const random = seededRandom(seed)
  const [shortest, longest] = COVERING_DIRT.patchWavelength
  return Array.from({ length: WAVES }, () => {
    const angle = random() * Math.PI
    const frequency = (Math.PI * 2) / (shortest + random() * (longest - shortest))
    return { x: Math.cos(angle) * frequency, z: Math.sin(angle) * frequency, phase: random() * Math.PI * 2 }
  })
}

function patchAt(waves: readonly DirtWave[], x: number, z: number): number {
  const [low, high] = COVERING_DIRT.patch
  const sum = waves.reduce((total, wave) => total + Math.sin(wave.x * x + wave.z * z + wave.phase), 0) / waves.length
  return low + ((sum + 1) / 2) * (high - low)
}

// Long waves rather than noise per piece, so neighbouring pieces carry nearly the same dirt and it gathers in soft patches.
export function dirtPatch(x: number, z: number, seed: number): number {
  return patchAt(dirtWaves(seed), x, z)
}

// Written in the order the pieces are drawn, so a span of a longer layout keeps each piece's marks with that piece.
export function writePieceMarks(target: Float32Array, pieces: readonly CoveringPiece[], seed: number): void {
  const waves = dirtWaves(seed)
  pieces.forEach((piece, index) => {
    target[index * 3] = patchAt(waves, piece.x, piece.z)
    target[index * 3 + 1] = piece.crack ?? 0
    target[index * 3 + 2] = piece.broken ?? 0
  })
}
