'use client'

import { CheckIcon } from 'lucide-react'

import { Toggle } from '@/shared/components/ui/toggle'
import { BILL_CUT_ADD_ON_LABELS } from '@/shared/modules/construction/core/constants/bill-cut-add-ons'

interface CoolRoofChipProps {
  pressed: boolean
  disabled: boolean
  describedBy?: string
  onPressedChange: (pressed: boolean) => void
}

// Sits under the covering's options as one more row; the square box marks an add-on to the pick, not a choice among them.
export function CoolRoofChip({ pressed, disabled, describedBy, onPressedChange }: CoolRoofChipProps) {
  return (
    <Toggle
      pressed={pressed}
      disabled={disabled}
      aria-describedby={describedBy}
      onPressedChange={onPressedChange}
      className="group/chip h-auto min-h-11 w-full justify-start gap-2.5 rounded-lg bg-tab-track px-3 py-2 text-sm font-semibold data-[state=off]:hover:bg-tab-track data-[state=on]:bg-control-selected data-[state=on]:text-foreground"
    >
      <span aria-hidden className="grid size-4 shrink-0 place-items-center rounded-sm border-2 border-indicator group-hover/chip:border-muted-foreground group-data-[state=on]/chip:border-primary group-data-[state=on]/chip:bg-primary">
        <CheckIcon className="hidden size-3 text-primary-foreground group-data-[state=on]/chip:block" strokeWidth={3} />
      </span>
      {BILL_CUT_ADD_ON_LABELS['cool-roof']}
    </Toggle>
  )
}
