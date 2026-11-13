import { CanvasTexture, RepeatWrapping } from 'three'

import { seededRandom } from '@/features/trade-scenes/lib/seeded-random'

const SIZE = 128
// How many streaks one tile holds, each one pixel wide and this many pixels long, fading to `tail` of its strength at its
// uphill end. A working number, set by shot.
const STREAKS = 70
const LENGTH = [12, 48] as const
const TAIL = 0.2

function grey(strength: number): string {
  const value = Math.round(strength * 255)
  return `rgb(${value}, ${value}, ${value})`
}

// Water running down a roof in thin streaks of varied length, brightest at the front of each. A strength in grey for the
// material's alphaMap, as the rot stain keeps its own: a canvas keeps no colour under a fully clear pixel, so a white-on-clear
// map would darken each streak's edge as it mips down.
export function createSheenTexture(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const context = canvas.getContext('2d')!
  context.fillStyle = grey(0)
  context.fillRect(0, 0, SIZE, SIZE)
  context.globalCompositeOperation = 'lighten'
  const random = seededRandom(23)
  for (let index = 0; index < STREAKS; index++) {
    const x = 1 + Math.floor(random() * (SIZE - 2))
    const tail = random() * SIZE
    const length = LENGTH[0] + random() * (LENGTH[1] - LENGTH[0])
    // The texture is flipped onto the roof, so the canvas's top is downhill: each streak's front is its top end. Drawn again
    // a tile above and below, so a streak across the edge carries on into the next tile.
    for (const shift of [-SIZE, 0, SIZE]) {
      const from = tail + shift
      const gradient = context.createLinearGradient(0, from, 0, from - length)
      gradient.addColorStop(0, grey(TAIL))
      gradient.addColorStop(1, grey(1))
      context.fillStyle = gradient
      context.fillRect(x, from - length, 1, length)
    }
  }
  const texture = new CanvasTexture(canvas)
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  // Its grey is a strength, not a colour, so it stays out of sRGB.
  return texture
}
