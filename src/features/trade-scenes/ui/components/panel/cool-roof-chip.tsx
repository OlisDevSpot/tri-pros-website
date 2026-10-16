'use client'

import { CheckIcon, PlusIcon } from 'lucide-react'

import { SCOPE_CHIP_CLASS } from '@/features/trade-scenes/constants/scene-controls'
import { Toggle } from '@/shared/components/ui/toggle'
import { BILL_CUT_ADD_ON_LABELS } from '@/shared/modules/construction/core/constants/bill-cut-add-ons'

interface CoolRoofChipProps {
  pressed: boolean
  disabled: boolean
  describedBy?: string
  onPressedChange: (pressed: boolean) => void
}

export function CoolRoofChip({ pressed, disabled, describedBy, onPressedChange }: CoolRoofChipProps) {
  return (
    <Toggle variant="outline" pressed={pressed} disabled={disabled} aria-describedby={describedBy} onPressedChange={onPressedChange} className={SCOPE_CHIP_CLASS}>
      {/* The plus marks an add-on to the roof work, not a scope of its own. */}
      <PlusIcon aria-hidden className="size-3.5 group-data-[state=on]/chip:hidden" />
      <CheckIcon aria-hidden className="hidden size-3.5 group-data-[state=on]/chip:block" />
      {BILL_CUT_ADD_ON_LABELS['cool-roof']}
    </Toggle>
  )
}
