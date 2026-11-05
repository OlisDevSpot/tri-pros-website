'use client'

import type { ThermalTagData } from '@/features/trade-scenes/lib/thermal-tag'
import type { BoxSpec, SystemLit, SystemPartId, TradeSceneInputs } from '@/features/trade-scenes/types'

import { useMemo } from 'react'

import { HOUSE } from '@/features/trade-scenes/constants/home-geometry'
import { clipBoxes, stepStarts } from '@/features/trade-scenes/lib/step-cut-back'
import { systemPartTag } from '@/features/trade-scenes/lib/system-part-tag'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

interface AtticStepsProps {
  part: SystemPartId
  // The system up close, which steps this part open when it is one of its steps.
  lit: SystemLit | null
  thermal: Readonly<ThermalTagData>
  // Memoized or module-level: a new list rebuilds the geometry.
  boxes: readonly BoxSpec[]
  color: string
  radius?: number
  roughness?: number
  castShadow?: boolean
}

// One box-built system part laid flat across the house: a layer of the attic floor, the ceiling under it, or a flat roof's,
// which lie straight over its joist space. Stepped, it starts a step past the cut and shows nothing back to the cut; what
// lies the far side of the cut drops its tag, so it takes the ghost with the rest of the house. It reads the peel itself, so
// a drag redraws only this part.
export function AtticSteps({ part, lit, thermal, boxes, color, radius, roughness, castShadow }: AtticStepsProps) {
  const peel = useSceneInputs((state: TradeSceneInputs) => lit === null ? 0 : state.peel)
  const start = lit === null ? undefined : stepStarts(lit.system, lit.shown, peel).get(part)
  const pieces = useMemo(() => start === undefined
    ? { shown: boxes, rest: [] }
    : { shown: clipBoxes(boxes, 0, start, Infinity), rest: clipBoxes(boxes, 0, -Infinity, HOUSE.cutX) }, [boxes, start])
  const look = { color, radius, roughness, castShadow }
  return (
    <group userData={thermal}>
      {pieces.rest.length > 0 && <MergedBoxes boxes={pieces.rest} {...look} />}
      {pieces.shown.length > 0 && (
        <group userData={systemPartTag(part)}>
          <MergedBoxes boxes={pieces.shown} {...look} />
        </group>
      )}
    </group>
  )
}
