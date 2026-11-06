import type { WINDOW_FRAMES } from '@/features/trade-scenes/constants/home-geometry'
import type { BoxSpec, SystemPartId, WindowPieceId } from '@/features/trade-scenes/types'

import { HOUSE } from '@/features/trade-scenes/constants/home-geometry'
import { LOOK_INSIDE_WINDOW, PART_PIECES, STEP_DEPTHS } from '@/features/trade-scenes/constants/look-inside'
import { PANE_LOOKS, SCREEN_STANDOFF } from '@/features/trade-scenes/constants/system-part-looks'
import { clipBoxes, stepCutBack } from '@/features/trade-scenes/lib/step-cut-back'
import { windowBoxes } from '@/features/trade-scenes/lib/window-boxes'

const { wall, opening } = LOOK_INSIDE_WINDOW
// The window's run along its wall, which its steps cut back along, and the axis across the wall, which its pieces stack on.
const ALONG = wall.run === 'z' ? 2 : 0
const ACROSS = wall.run === 'z' ? 0 : 2

// The framed window's shown glazing pieces through its face, outside in: the outer pane cut back furthest from the glass's
// end toward the camera, then the coating and the gas, the inner pane whole, so each shows a strip. `to` is where each piece
// is cut back to.
export function windowPieceBoxes(frame: (typeof WINDOW_FRAMES)[keyof typeof WINDOW_FRAMES], shown: ReadonlySet<SystemPartId>, peel: number): { id: WindowPieceId, boxes: BoxSpec[], to: number }[] {
  const order = PART_PIECES.glazing.filter(id => shown.has(id)) as WindowPieceId[]
  // Inner first, outer second, as the house stacks a double window's panes; a single window has the one.
  const glass = windowBoxes(wall, opening, frame, HOUSE.floorY, HOUSE.wallThickness).glass
  const inner = glass[0].position[ACROSS]
  const outer = glass.at(-1)!.position[ACROSS]
  const toward = Math.sign(inner - outer)
  const paneThickness = PANE_LOOKS['outer-pane'].thickness
  const across: Record<WindowPieceId, number> = {
    'pane': inner,
    'screen': outer - toward * (paneThickness + PANE_LOOKS.screen.thickness) / 2 - toward * SCREEN_STANDOFF,
    'outer-pane': outer,
    'inner-pane': inner,
    'low-e': outer + toward * (paneThickness + PANE_LOOKS['low-e'].thickness) / 2,
    'argon': (inner + outer) / 2,
    'air-gap': (inner + outer) / 2,
  }
  const end = glass[0].position[ALONG] + glass[0].size[ALONG] / 2
  return order.map((id, index) => {
    const size = [...glass[0].size] as [number, number, number]
    const position = [...glass[0].position] as [number, number, number]
    size[ACROSS] = PANE_LOOKS[id].thickness
    position[ACROSS] = across[id]
    const to = end - stepCutBack(index, order.length, peel, STEP_DEPTHS.windows)
    return { id, boxes: clipBoxes([{ size, position }], ALONG, -Infinity, to), to }
  })
}
