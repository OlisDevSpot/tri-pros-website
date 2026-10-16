'use client'

import type { ReactNode } from 'react'

import { CheckIcon } from 'lucide-react'
import { useId } from 'react'

import { SCOPE_CHIP_CLASS } from '@/features/trade-scenes/constants/scene-controls'
import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group'

interface ScopeChipGroupProps {
  label: string
  scopeIds: readonly string[]
  selected: readonly string[]
  nameOf: (scopeId: string) => string
  onChange: (next: string[]) => void
  // An add-on chip that belongs with this trade's work, drawn after its scopes.
  children?: ReactNode
}

export function ScopeChipGroup({ label, scopeIds, selected, nameOf, onChange, children }: ScopeChipGroupProps) {
  const labelId = useId()
  return (
    <div className="grid gap-2">
      <span id={labelId} className="text-sm font-semibold">{label}</span>
      <div className="flex flex-wrap gap-2">
        <ToggleGroup
          aria-labelledby={labelId}
          type="multiple"
          variant="outline"
          value={scopeIds.filter(scopeId => selected.includes(scopeId))}
          onValueChange={onChange}
          className="flex-wrap justify-start gap-2 data-[variant=outline]:shadow-none"
        >
          {scopeIds.map(scopeId => (
            <ToggleGroupItem key={scopeId} value={scopeId} className={SCOPE_CHIP_CLASS}>
              <CheckIcon aria-hidden className="hidden size-3.5 group-data-[state=on]/chip:block" />
              {nameOf(scopeId)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {children}
      </div>
    </div>
  )
}
