'use client'

import type { SceneChangeSlot } from '@/features/trade-scenes/types'

import { CONTROLS_CLASSES } from '@/features/trade-scenes/constants/controls-classes'
import { CONTROLS_COPY, PROFILE_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { ControlsChip } from '@/features/trade-scenes/ui/components/controls/controls-chip'
import { ValueMenu } from '@/features/trade-scenes/ui/components/controls/value-menu'

interface MissingChipsProps {
  // The missing facts' slots.
  slots: readonly SceneChangeSlot[]
  onPick: (slot: SceneChangeSlot, value: string) => void
}

// An empty search offers what is still missing, each fact opening the same menu it opens everywhere else. A fact the rep
// may not know shows Not sure checked, as it is while missing; a home always has a roof form and sits coastal or inland, so
// those two have none. Not sure is the value already held, and the menu sends no pick for the value it holds, so it never
// writes.
export function MissingChips({ slots, onPick }: MissingChipsProps) {
  return (
    <div className="pt-3.5">
      <div data-missing-title className={CONTROLS_CLASSES.groupTitle}>{CONTROLS_COPY.facts.missing}</div>
      <div className="flex flex-wrap items-center gap-1.5">
        {slots.map((slot) => {
          const unsure = slot.id !== 'roof-form' && slot.id !== 'climate'
          return (
            <ValueMenu
              key={slot.id}
              label={slot.name}
              options={unsure ? [...slot.options, { value: '', label: PROFILE_COPY.unknown }] : slot.options}
              value={unsure ? '' : null}
              onPick={value => onPick(slot, value)}
              trigger={(
                <ControlsChip data-missing-chip={slot.id} variant="miss" keyLabel={slot.name} caret>
                  {CONTROLS_COPY.facts.missing}
                </ControlsChip>
              )}
            />
          )
        })}
      </div>
    </div>
  )
}
