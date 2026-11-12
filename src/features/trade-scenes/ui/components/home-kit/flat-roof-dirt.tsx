'use client'

import type { ThermalTagData } from '@/features/trade-scenes/lib/thermal-tag'
import type { StainBoxes, SystemLit } from '@/features/trade-scenes/types'
import type { RoofForm } from '@/shared/modules/construction/core/constants/roof-forms'

import { useMemo } from 'react'

import { STEP_CUTS } from '@/features/trade-scenes/constants/look-inside'
import { useStepPeel } from '@/features/trade-scenes/hooks/use-step-peel'
import { isCutawaySystem } from '@/features/trade-scenes/lib/is-cutaway-system'
import { stepBottom, stepStarts } from '@/features/trade-scenes/lib/step-cut-back'
import { systemPartTag } from '@/features/trade-scenes/lib/system-part-tag'
import { PaintStains } from '@/features/trade-scenes/ui/components/home-kit/paint-stains'

interface FlatRoofDirtProps {
  form: RoofForm
  lit: SystemLit | null
  thermal: boolean
  // Tag for the Thermal lens, the one the membrane under the dirt wears.
  coveringTag: Readonly<ThermalTagData>
  // Memoized: a new list rebuilds the geometry.
  lists: readonly StainBoxes[]
}

function only(lists: readonly StainBoxes[], keep: (x: number) => boolean): StainBoxes[] {
  return lists.map(list => ({ ...list, boxes: list.boxes.filter(({ position }) => keep(position[0])) }))
}

// The dirt on the membrane steps open with it, as AtticSteps steps the membrane: from its step's start on, the stains sit under the
// covering's part tag, and those behind the cut sit outside it and take the ghost with the rest of the house. A stain goes by its
// centre, whole or not at all. The peel only re-filters; the lists are laid once.
export function FlatRoofDirt({ form, lit, thermal, coveringTag, lists }: FlatRoofDirtProps) {
  const peel = useStepPeel(lit)
  const start = lit === null ? undefined : stepStarts(lit.system, form, lit.shown, peel).get('covering')
  const split = start !== undefined && lit !== null && stepBottom(lit.shown) !== 'covering'
  const cut = lit !== null && isCutawaySystem(lit.system) ? STEP_CUTS[form][lit.system] : undefined
  const rest = useMemo(() => split && cut !== undefined ? only(lists, x => x <= cut) : [], [lists, split, cut])
  const shown = useMemo(() => split ? only(lists, x => x >= start!) : lists, [lists, split, start])
  return (
    <group userData={coveringTag}>
      {rest.length > 0 && <PaintStains lists={rest} thermal={thermal} />}
      <group userData={systemPartTag('covering')}>
        <PaintStains lists={shown} thermal={thermal} />
      </group>
    </group>
  )
}
