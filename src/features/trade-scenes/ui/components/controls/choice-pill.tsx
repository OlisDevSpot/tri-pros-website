'use client'

import type { ChoiceFieldProps } from '@/features/trade-scenes/types'

import { CONTROLS_CLASSES } from '@/features/trade-scenes/constants/controls-classes'
import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group'

// Not sure sits inside the pill as one more option, so a missing fact reads as a choice still to make.
export function ChoicePill<T extends string>({ label, value, options, labels, onChange }: ChoiceFieldProps<T>) {
  return (
    <ToggleGroup
      aria-label={label}
      type="single"
      value={value}
      onValueChange={(next) => {
        // A single toggle group sends '' when the pressed option is tapped again; that tap keeps the pick.
        const picked = options.find(option => option === next)
        if (picked !== undefined) {
          onChange(picked)
        }
      }}
      className={CONTROLS_CLASSES.pill}
    >
      {options.map(option => (
        <ToggleGroupItem key={option} value={option} className={CONTROLS_CLASSES.pillItem}>
          {labels[option]}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
