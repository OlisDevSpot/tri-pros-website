'use client'

import type { BoxSpec, HouseWall, PaintLook, StainBoxes, SystemLit, TintedBoxes, WallBand } from '@/features/trade-scenes/types'

import { useMemo } from 'react'

import { LOOK_INSIDE_WALL } from '@/features/trade-scenes/constants/look-inside'
import { WALL_PART_LOOKS } from '@/features/trade-scenes/constants/system-part-looks'
import { useStepPeel } from '@/features/trade-scenes/hooks/use-step-peel'
import { facesSummerSun } from '@/features/trade-scenes/lib/faces-summer-sun'
import { systemPartTag } from '@/features/trade-scenes/lib/system-part-tag'
import { thermalTag } from '@/features/trade-scenes/lib/thermal-tag'
import { wallStepBoxes } from '@/features/trade-scenes/lib/wall-step-boxes'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'
import { PaintMarks } from '@/features/trade-scenes/ui/components/home-kit/paint-marks'
import { PaintStains } from '@/features/trade-scenes/ui/components/home-kit/paint-stains'

interface WallStepsProps {
  // The house's paint, which the patch's paint wears.
  paint: PaintLook
  // Walls up close; its shown parts are the ones the patch draws.
  lit: SystemLit
  // The paint's wear over the patch, lifted off the wall so it goes with the paint as the paint is cut back.
  marks: readonly TintedBoxes[]
  stains: readonly StainBoxes[]
  thermal: boolean
}

const wall: HouseWall = LOOK_INSIDE_WALL.wall
const ALONG = wall.run === 'z' ? 2 : 0
const PAINT_ZONE = facesSummerSun(wall.run === 'z' ? wall.outward : 0, wall.run === 'x' ? wall.outward : 0) ? 'sunlit' : null

// How far a mark reaches along the wall from its middle; a crack or a flake is turned, so it may reach as far as its diagonal.
function reach(box: BoxSpec): number {
  return box.rotation ? Math.hypot(box.size[1], box.size[ALONG]) / 2 : box.size[ALONG] / 2
}

// The wall's patch through its face: the paint cut back furthest from the patch's front end, then each part inside it a step
// less, down to the drywall whole, so each shows a strip. It reads the peel itself, so a drag redraws only it.
export function WallSteps({ paint, lit, marks, stains, thermal }: WallStepsProps) {
  const peel = useStepPeel(lit)
  const pieces = useMemo(() => wallStepBoxes(lit.shown, peel), [lit, peel])
  const paintTo = pieces.find(piece => piece.id === 'paint')?.to
  // A mark the paint's cut reaches goes with the paint it was on.
  const wear = useMemo(() => {
    const kept = <B extends BoxSpec>(boxes: readonly B[]) => paintTo === undefined ? [] : boxes.filter(box => box.position[ALONG] + reach(box) <= paintTo)
    return {
      marks: marks.map(list => ({ ...list, boxes: kept(list.boxes) })),
      stains: stains.map(list => ({ ...list, boxes: kept(list.boxes) })),
    }
  }, [marks, stains, paintTo])

  return (
    <>
      {pieces.map(({ id, boxes }) => {
        const look: { band: WallBand, color?: string } = WALL_PART_LOOKS[id]
        const color = look.color ?? paint.color
        return (
          <group key={id} userData={systemPartTag(id)}>
            {id === 'paint'
              ? (
                  <>
                    <group userData={thermalTag(PAINT_ZONE)}>
                      <MergedBoxes boxes={boxes} color={color} castShadow receiveShadow />
                    </group>
                    <PaintMarks lists={wear.marks} thermal={thermal} />
                    <PaintStains lists={wear.stains} thermal={thermal} />
                  </>
                )
              : <MergedBoxes boxes={boxes} color={color} castShadow receiveShadow />}
          </group>
        )
      })}
    </>
  )
}
