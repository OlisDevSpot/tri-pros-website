import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

import { GROUND_WEAR_LOOKS } from '@/features/trade-scenes/constants/ground-wear-looks'
import { LOT_PALETTE } from '@/features/trade-scenes/constants/home-lot'
import { WEAR_AMOUNT } from '@/features/trade-scenes/constants/wear-looks'
import { seededRandom } from '@/features/trade-scenes/lib/seeded-random'
import { wornColor } from '@/features/trade-scenes/ui/lib/worn-color'

type TexturedLook = 'lawn' | 'paving'
type WornStep = 'fair' | 'worn' | 'failing'

const SIZE = 512
const TILE_METRES = 4
const STAIN_SHARE = 0.12
const STEP_SEEDS: Record<WornStep, number> = { fair: 11, worn: 23, failing: 37 }

// wornColor reaches its second colour at WEAR_AMOUNT.worn, so a share of the way there is that share of it.
const toward = (from: string, to: string, share: number) => wornColor(from, to, Math.min(1, share) * WEAR_AMOUNT.worn)

// A mark drawn across the canvas's edge is drawn again on the far side, so the square tiles without a seam.
function wrapped(draw: (dx: number, dy: number) => void) {
  for (const dx of [-SIZE, 0, SIZE]) {
    for (const dy of [-SIZE, 0, SIZE]) {
      draw(dx, dy)
    }
  }
}

function patches(context: CanvasRenderingContext2D, random: () => number, share: number, colour: string, radius: [number, number]) {
  let covered = 0
  context.fillStyle = colour
  while (covered < share * SIZE * SIZE) {
    const x = random() * SIZE
    const y = random() * SIZE
    const rx = radius[0] + random() * (radius[1] - radius[0])
    const ry = rx * (0.5 + random() * 0.5)
    const turn = random() * Math.PI
    wrapped((dx, dy) => {
      context.beginPath()
      context.ellipse(x + dx, y + dy, rx, ry, turn, 0, Math.PI * 2)
      context.fill()
    })
    covered += Math.PI * rx * ry
  }
}

function drawLawn(context: CanvasRenderingContext2D, random: () => number, step: WornStep, colour: string) {
  const { tint, mix, marks } = GROUND_WEAR_LOOKS.lawn[step]
  const dry = LOT_PALETTE[tint]
  context.fillStyle = toward(colour, dry, mix)
  context.fillRect(0, 0, SIZE, SIZE)
  const shades = [0.5, 0.8, 1, 1.2, 1.5].map(scale => toward(colour, dry, mix * scale))
  context.globalAlpha = 0.55
  for (let i = 0; i < 12000; i++) {
    context.strokeStyle = shades[Math.floor(random() * shades.length)]
    const x = random() * SIZE
    const y = random() * SIZE
    context.beginPath()
    context.moveTo(x, y)
    context.lineTo(x + (random() - 0.5) * 3, y - 2 - random() * 4)
    context.stroke()
  }
  context.globalAlpha = 0.85
  patches(context, random, marks, LOT_PALETTE.bareSoil, [14, 40])
  context.globalAlpha = 1
}

function crack(context: CanvasRenderingContext2D, random: () => number) {
  const points: [number, number][] = [[random() * SIZE, random() * SIZE]]
  let heading = random() * Math.PI * 2
  const segments = 4 + Math.floor(random() * 5)
  for (let s = 0; s < segments; s++) {
    heading += (random() - 0.5) * 1.2
    const length = 14 + random() * 26
    const [x, y] = points[points.length - 1]
    points.push([x + Math.cos(heading) * length, y + Math.sin(heading) * length])
  }
  wrapped((dx, dy) => {
    context.beginPath()
    points.forEach(([x, y], p) => (p === 0 ? context.moveTo(x + dx, y + dy) : context.lineTo(x + dx, y + dy)))
    context.stroke()
  })
}

function drawPaving(context: CanvasRenderingContext2D, random: () => number, step: WornStep, colour: string) {
  const { tint, mix, marks, breaks } = GROUND_WEAR_LOOKS.paving[step]
  context.fillStyle = colour
  context.fillRect(0, 0, SIZE, SIZE)
  // The stains cover a fixed share; how much they show is the step's mix.
  context.globalAlpha = mix
  patches(context, random, STAIN_SHARE, LOT_PALETTE[tint], [24, 70])
  context.globalAlpha = 0.6
  patches(context, random, breaks, LOT_PALETTE.crack, [16, 36])
  context.globalAlpha = 0.9
  context.strokeStyle = LOT_PALETTE.crack
  context.lineWidth = 2
  context.lineJoin = 'round'
  for (let i = 0; i < marks; i++) {
    crack(context, random)
  }
  context.globalAlpha = 1
}

// Flat marks only, seeded so a step looks the same on every render. The canvas covers a 4 m square.
export function createWearTexture(look: TexturedLook, wear: WornStep, colour: string): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const context = canvas.getContext('2d')!
  const random = seededRandom(STEP_SEEDS[wear])
  if (look === 'lawn') {
    drawLawn(context, random, wear, colour)
  }
  else {
    drawPaving(context, random, wear, colour)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  // A region strip's UVs are in metres, unlike the ground strip's, which count its 4 m tiles.
  texture.repeat.set(1 / TILE_METRES, 1 / TILE_METRES)
  texture.anisotropy = 8
  return texture
}
