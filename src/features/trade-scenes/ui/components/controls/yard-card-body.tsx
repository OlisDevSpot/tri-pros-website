'use client'

import type { FenceKindId, GroundMaterialId, GroundSystemId, LotSide, PropertyLayout, TradeSceneInputs, YardId } from '@/features/trade-scenes/types'

import { FENCE_KINDS } from '@/features/trade-scenes/constants/fence-kinds'
import { GROUND_MATERIALS, GROUND_MATERIALS_BY_LAYER, PROPOSED_KEEP } from '@/features/trade-scenes/constants/ground-materials'
import { CONTROLS_COPY, YARD_SYSTEM_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { GROUND_SYSTEM_IDS } from '@/features/trade-scenes/constants/yards'
import { useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { useResolvedLayout } from '@/features/trade-scenes/contexts/resolved-layout-context'
import { commitLayout } from '@/features/trade-scenes/lib/create-layout-editor'
import { perimeterKindsFor } from '@/features/trade-scenes/lib/perimeter-kinds'
import { setYardBuild, setYardFence, setYardGround, yardFence, yardGroundBuild, yardGroundToday } from '@/features/trade-scenes/lib/yard-picks'
import { ControlsChip } from '@/features/trade-scenes/ui/components/controls/controls-chip'
import { LotPickChip } from '@/features/trade-scenes/ui/components/controls/lot-pick-chip'
import { SystemCardRow } from '@/features/trade-scenes/ui/components/controls/system-card-row'
import { useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'

interface YardCardBodyProps {
  yard: YardId
}

const groundLabel = (id: GroundMaterialId) => GROUND_MATERIALS[id].label
const fenceLabel = (id: FenceKindId) => FENCE_KINDS[id].label

// A yard's systems, as a system card's rows: Today has a chip per system the yard has, the build one per system it can
// take there. Each chip acts on the yard's whole share of its system. Mounted only where the lot is data.
export function YardCardBody({ yard }: YardCardBodyProps) {
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const editor = useLayoutEditorApi()
  const { layout, yards } = useResolvedLayout()
  const { lot } = layout
  // The front yard's 42 in cap is its alone; every other yard's lot lines take the standing kinds.
  const side: LotSide = yard === 'front-yard' ? 'front' : 'back'
  const commit = (write: (current: PropertyLayout) => PropertyLayout) => commitLayout(inputs, editor, write(inputs.getState().layout))
  const ground = GROUND_SYSTEM_IDS.flatMap((system) => {
    const today = yardGroundToday(lot, yards, yard, system)
    return today === null ? [] : [{ system, today, build: yardGroundBuild(lot, yards, yard, system) }]
  })
  const fenceToday = yardFence(layout, yards, yard, 'existing')
  const materialsOf = (system: GroundSystemId, layer: 'existing' | 'proposed') => GROUND_MATERIALS_BY_LAYER[layer]
    .filter(id => GROUND_MATERIALS[id].system === system)
    .map(id => ({ value: id, label: groundLabel(id) }))
  const kindsOf = (layer: 'existing' | 'proposed') => perimeterKindsFor(side, layer).map(id => ({ value: id, label: fenceLabel(id) }))

  return (
    <>
      <SystemCardRow side="existing">
        {ground.map(({ system, today }) => (
          <LotPickChip
            key={system}
            id={`today:${system}`}
            keyLabel={YARD_SYSTEM_LABELS[system]}
            label={YARD_SYSTEM_LABELS[system]}
            options={materialsOf(system, 'existing')}
            value={today.material}
            labelOf={groundLabel}
            wear={today.wear === null ? undefined : { value: today.wear, onPick: wear => commit(current => setYardGround(current, yard, system, { wear })) }}
            onPick={(material) => {
              // Today offers no Keep; only the build's menu ends with it.
              if (material !== PROPOSED_KEEP) {
                commit(current => setYardGround(current, yard, system, { material }))
              }
            }}
          />
        ))}
        <LotPickChip
          id="today:fencing"
          keyLabel={YARD_SYSTEM_LABELS.fencing}
          label={YARD_SYSTEM_LABELS.fencing}
          options={kindsOf('existing')}
          value={fenceToday}
          labelOf={fenceLabel}
          addText={YARD_SYSTEM_LABELS.fencing}
          onPick={kind => commit(current => setYardFence(current, yard, 'existing', kind))}
        />
      </SystemCardRow>
      <SystemCardRow side="proposed">
        {ground.map(({ system, build }) => (
          <LotPickChip
            key={system}
            id={`build:${system}`}
            keyLabel={YARD_SYSTEM_LABELS[system]}
            label={YARD_SYSTEM_LABELS[system]}
            options={materialsOf(system, 'proposed')}
            value={build}
            labelOf={groundLabel}
            proposed
            addText={YARD_SYSTEM_LABELS[system]}
            keep
            onPick={material => commit(current => setYardBuild(current, yard, system, material))}
          />
        ))}
        {fenceToday !== null && (
          <LotPickChip
            id="build:fencing"
            keyLabel={YARD_SYSTEM_LABELS.fencing}
            label={YARD_SYSTEM_LABELS.fencing}
            options={kindsOf('proposed')}
            value={yardFence(layout, yards, yard, 'proposed')}
            labelOf={fenceLabel}
            proposed
            addText={YARD_SYSTEM_LABELS.fencing}
            keep
            onPick={kind => commit(current => setYardFence(current, yard, 'proposed', kind))}
          />
        )}
        <ControlsChip data-lot-chip="build:patio-cover" variant="add" aria-disabled>
          {`${YARD_SYSTEM_LABELS['patio-cover']}${CONTROLS_COPY.systems.valueJoin}${CONTROLS_COPY.facts.soon}`}
        </ControlsChip>
      </SystemCardRow>
    </>
  )
}
