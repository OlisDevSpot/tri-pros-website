'use client'

import { Label } from '@/shared/components/ui/label'
import { Switch } from '@/shared/components/ui/switch'

interface Props {
  checked: boolean
  disabled: boolean
  onCheckedChange: (on: boolean) => void
}

export function PayAllCashSwitch({ checked, disabled, onCheckedChange }: Props) {
  return (
    <div className="grid gap-3 pb-4 @min-[700px]/proposal:grid-cols-[minmax(0,1fr)_auto] @min-[700px]/proposal:items-center">
      <p className="font-sans text-xl font-medium whitespace-nowrap">How you’ll pay</p>
      {/* The label wraps the switch, so the whole row toggles it and names it. On a phone it is a row of its own. */}
      <Label className="min-h-12 cursor-pointer justify-between gap-2.5 rounded-xl border border-border bg-band px-3.5 text-base font-bold whitespace-nowrap has-disabled:cursor-not-allowed has-disabled:opacity-55 @min-[700px]/proposal:min-h-11 @min-[700px]/proposal:border-0 @min-[700px]/proposal:bg-transparent @min-[700px]/proposal:px-0">
        Pay all cash
        <Switch checked={checked} disabled={disabled} onCheckedChange={onCheckedChange} className="h-6.5 w-11 disabled:opacity-100" thumbClassName="size-5.5" />
      </Label>
    </div>
  )
}
