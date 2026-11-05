'use client'

import type { PartState } from '@/features/trade-scenes/lib/part-state'
import type { BoxSpec, SystemLit, SystemPartId } from '@/features/trade-scenes/types'

import { useMemo } from 'react'

import { HOUSE } from '@/features/trade-scenes/constants/home-geometry'
import { LOOK_INSIDE_WINDOW, PART_PIECES, STEP_DEPTHS } from '@/features/trade-scenes/constants/look-inside'
import { WINDOW_SEAL_LOOKS } from '@/features/trade-scenes/constants/system-part-looks'
import { useStepPeel } from '@/features/trade-scenes/hooks/use-step-peel'
import { clipBoxes, stepCutBack } from '@/features/trade-scenes/lib/step-cut-back'
import { systemPartTag } from '@/features/trade-scenes/lib/system-part-tag'
import { wallBox } from '@/features/trade-scenes/lib/wall-boxes'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'
import { wornColor } from '@/features/trade-scenes/ui/lib/worn-color'

type PieceId = keyof typeof WINDOW_SEAL_LOOKS

interface WindowSealsProps {
  frame: PartState
  // How deep the frame stands in the wall; the seals bead its outer face.
  depth: number
  // Windows up close.
  lit: SystemLit
}

const { wall, opening } = LOOK_INSIDE_WINDOW
const ALONG = wall.run === 'z' ? 2 : 0
const LEFT = opening.along - opening.width / 2
const RIGHT = opening.along + opening.width / 2
const SILL = HOUSE.floorY + opening.sill
const HEAD = HOUSE.floorY + opening.head

// A bead round the frame just inside the opening, on the frame's outer face.
function sealBoxes(depth: number): BoxSpec[] {
  const { width, thickness } = WINDOW_SEAL_LOOKS.seals
  const bead = (along: readonly [number, number], height: readonly [number, number]) => wallBox(wall, along, height, depth / 2 + thickness / 2, thickness)
  return [
    bead([LEFT, RIGHT], [HEAD - width, HEAD]),
    bead([LEFT, RIGHT], [SILL, SILL + width]),
    bead([LEFT, LEFT + width], [SILL + width, HEAD - width]),
    bead([RIGHT - width, RIGHT], [SILL + width, HEAD - width]),
  ]
}

// A band round the opening on the stucco's face, where the flashing laps the wall.
const FLASHING_BOXES: BoxSpec[] = (() => {
  const { width, thickness } = WINDOW_SEAL_LOOKS.flashing
  const band = (along: readonly [number, number], height: readonly [number, number]) => wallBox(wall, along, height, HOUSE.wallThickness / 2 + thickness / 2, thickness)
  return [
    band([LEFT - width, RIGHT + width], [HEAD, HEAD + width]),
    band([LEFT - width, RIGHT + width], [SILL - width, SILL]),
    band([LEFT - width, LEFT], [SILL, HEAD]),
    band([RIGHT, RIGHT + width], [SILL, HEAD]),
  ]
})()

// The framed window's seals and flashing, stepped back from the end toward the camera as its panes are. It reads the peel
// itself, so a drag redraws only it.
export function WindowSeals({ frame, depth, lit }: WindowSealsProps) {
  const peel = useStepPeel(lit)
  const order = useMemo(() => PART_PIECES.frame.filter(id => lit.shown.has(id)) as PieceId[], [lit])
  const seals = useMemo(() => sealBoxes(depth), [depth])
  const pieces = useMemo(() => order.map((id, index): { id: SystemPartId, boxes: BoxSpec[] } => {
    const boxes = id === 'seals' ? seals : FLASHING_BOXES
    const end = Math.max(...boxes.map(box => box.position[ALONG] + box.size[ALONG] / 2))
    return { id, boxes: clipBoxes(boxes, ALONG, -Infinity, end - stepCutBack(index, order.length, peel, STEP_DEPTHS.windows)) }
  }), [order, seals, peel])
  return (
    <>
      {pieces.map(({ id, boxes }) => {
        const look = WINDOW_SEAL_LOOKS[id as PieceId]
        return (
          <group key={id} userData={systemPartTag(id)}>
            <MergedBoxes boxes={boxes} color={wornColor(look.color, look.worn, frame.wear)} />
          </group>
        )
      })}
    </>
  )
}
