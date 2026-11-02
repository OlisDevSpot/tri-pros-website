'use client'

import type { SceneChangeSlot } from '@/features/trade-scenes/types'

import { CONTROLS_CLASSES } from '@/features/trade-scenes/constants/controls-classes'
import { CONTROLS_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { ControlsChip } from '@/features/trade-scenes/ui/components/controls/controls-chip'
import { ValueMenu } from '@/features/trade-scenes/ui/components/controls/value-menu'

interface MissingChipsProps {
  // The missing facts' slots.
  slots: readonly SceneChangeSlot[]
  onPick: (slot: SceneChangeSlot, value: string) => void
}

// An empty search offers what is still missing, each fact opening the same menu it opens everywhere else.
export function MissingChips({ slots, onPick }: MissingChipsProps) {
  return (
    <div className="pt-3.5">
      <div data-missing-title className={CONTROLS_CLASSES.groupTitle}>{CONTROLS_COPY.facts.missing}</div>
      <div className="flex flex-wrap items-center gap-1.5">
        {slots.map(slot => (
          <ValueMenu
            key={slot.id}
            label={slot.name}
            options={slot.options}
            value={slot.current}
            onPick={value => onPick(slot, value)}
            trigger={(
              <ControlsChip data-missing-chip={slot.id} variant="miss" keyLabel={slot.name} caret>
                {CONTROLS_COPY.facts.missing}
              </ControlsChip>
            )}
          />
        ))}
      </div>
    </div>
  )
}
