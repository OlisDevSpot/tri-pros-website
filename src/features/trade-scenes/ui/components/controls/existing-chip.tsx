'use client'

import type { ReactNode } from 'react'
import type { SceneChangeSlot } from '@/features/trade-scenes/types'
import type { Wear } from '@/shared/modules/construction/core/constants/enums'
import type { ResolvedHomeMaterial } from '@/shared/modules/construction/core/types'

import { Fragment } from 'react'

import { CONTROLS_CLASSES } from '@/features/trade-scenes/constants/controls-classes'
import { AIR_SEALING_LABELS, CONTROLS_COPY, GUTTER_COLOR_COPY, GUTTER_LABELS, HOME_MATERIAL_LABELS, PAINT_COLOR_COPY, SCOPES_AND_ADDONS_COPY, WEAR_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { WEAR_TONES } from '@/features/trade-scenes/constants/wear-tones'
import { useApplySceneChange } from '@/features/trade-scenes/hooks/use-apply-scene-change'
import { ChoicePill } from '@/features/trade-scenes/ui/components/controls/choice-pill'
import { ConditionMenuGroup } from '@/features/trade-scenes/ui/components/controls/condition-menu-group'
import { ControlsChip } from '@/features/trade-scenes/ui/components/controls/controls-chip'
import { ValueMenu } from '@/features/trade-scenes/ui/components/controls/value-menu'
import { CoveringWearFields } from '@/features/trade-scenes/ui/components/panel/covering-wear-fields'
import { GutterColors } from '@/features/trade-scenes/ui/components/panel/gutter-colors'
import { GutterWearDots } from '@/features/trade-scenes/ui/components/panel/gutter-wear-dots'
import { PaintColors } from '@/features/trade-scenes/ui/components/panel/paint-colors'
import { PaintWearFields } from '@/features/trade-scenes/ui/components/panel/paint-wear-fields'
import { WearDots } from '@/features/trade-scenes/ui/components/panel/wear-dots'

interface ExistingChipProps {
  // The material's own slot, or gutters' or air sealing's.
  slot: SceneChangeSlot
  // Every slot, for the ones that ride with heating & cooling: its equipment and AC size.
  slots: readonly SceneChangeSlot[]
  // Null for gutters and air sealing, whose Condition rides on a slot of its own; an absent material has none either.
  material: ResolvedHomeMaterial | null
}

function currentLabel(slot: SceneChangeSlot): string {
  // Modify says Missing for gutters or air sealing not set, but on the chip a home with none reads as having none.
  if (slot.id === 'gutters' && slot.current === null) {
    return GUTTER_LABELS.none
  }
  if (slot.id === 'air-sealing' && slot.current === null) {
    return AIR_SEALING_LABELS.none
  }
  return slot.options.find(option => option.value === slot.current)?.label ?? SCOPES_AND_ADDONS_COPY.notSet
}

// What the home has today, as the chip says it: the option, the AC size on heating & cooling, and the Condition. Its menu
// sets the option and holds whatever else rides with it.
export function ExistingChip({ slot, slots, material }: ExistingChipProps) {
  const applyChange = useApplySceneChange()
  const riding = (id: string) => slots.find(candidate => candidate.id === id) ?? null
  const equipment = slot.id === 'heating-cooling' ? riding('hvac-components') : null
  const acTons = slot.id === 'heating-cooling' ? riding('ac-tons') : null
  const gutterWearSlot = slot.id === 'gutters' ? riding('gutter-wear') : null
  const rated = material !== null && !material.absent ? material : null
  const wear = rated?.wear ?? (gutterWearSlot?.current as Wear | null | undefined) ?? null
  const text = [currentLabel(slot), acTons?.current ? currentLabel(acTons) : null, wear ? WEAR_LABELS[wear] : null].filter(part => part !== null).join(CONTROLS_COPY.systems.valueJoin)
  // Picks among a slot's options as a pill: a short list that sits on one row inside the menu, under its name.
  const rider = (riders: SceneChangeSlot) => (
    <>
      <div data-menu-header className={CONTROLS_CLASSES.menuHeader}>{riders.name}</div>
      <div className={CONTROLS_CLASSES.menuRow}>
        <ChoicePill
          label={riders.name}
          value={riders.current ?? ''}
          options={riders.options.map(option => option.value)}
          labels={Object.fromEntries(riders.options.map(option => [option.value, option.label]))}
          onChange={value => applyChange(riders.change(value))}
        />
      </div>
    </>
  )
  const colors = (header: string, picker: ReactNode) => (
    <>
      <div data-menu-header className={CONTROLS_CLASSES.menuHeader}>{header}</div>
      <div className={CONTROLS_CLASSES.menuRow}>{picker}</div>
    </>
  )
  const groups = [
    equipment && { id: equipment.id, body: rider(equipment) },
    acTons && { id: acTons.id, body: rider(acTons) },
    slot.id === 'exterior-paint' ? { id: 'colors', body: colors(PAINT_COLOR_COPY.colors, <PaintColors side="existing" />) } : null,
    gutterWearSlot && { id: 'colors', body: colors(GUTTER_COLOR_COPY.header, <GutterColors side="existing" />) },
    (rated || gutterWearSlot) && {
      id: 'condition',
      body: (
        <ConditionMenuGroup wear={wear}>
          {rated && <WearDots material={rated} label={HOME_MATERIAL_LABELS[rated.id]} />}
          {gutterWearSlot && <GutterWearDots slot={gutterWearSlot} />}
          {rated?.id === 'exterior-paint' && <PaintWearFields />}
          {rated?.id === 'roof' && <CoveringWearFields />}
        </ConditionMenuGroup>
      ),
    },
  ].filter(group => group !== null)

  return (
    <ValueMenu
      label={slot.name}
      options={slot.options}
      value={slot.current}
      onPick={value => applyChange(slot.change(value))}
      staysOpenOn={value => slot.id === 'gutters' && value === 'present'}
      extra={groups.length > 0 && groups.map((group, index) => (
        <Fragment key={group.id}>
          {index > 0 && <div aria-hidden className={CONTROLS_CLASSES.menuSeparator} />}
          {group.body}
        </Fragment>
      ))}
      trigger={(
        <ControlsChip data-existing-chip={slot.id} variant="value" tone={wear ? WEAR_TONES[wear] : undefined} caret>
          {text}
        </ControlsChip>
      )}
    />
  )
}
