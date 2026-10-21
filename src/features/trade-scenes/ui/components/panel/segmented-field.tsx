'use client'

import type { LucideIcon } from 'lucide-react'

import { useId } from 'react'

import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group'

interface SegmentedFieldProps<T extends string> {
  label: string
  value: T
  options: readonly T[]
  labels: Record<T, string>
  icons?: Partial<Record<T, LucideIcon>>
  // Long option lists wrap into rows of this many, so every option keeps a tappable width. The cell is the target, so
  // its padding stays slim and the longest label ("Unknown" in four, "Single woman" in three) fits the panel's width.
  columns?: number
  onChange: (value: T) => void
}

export function SegmentedField<T extends string>({ label, value, options, labels, icons, columns = options.length, onChange }: SegmentedFieldProps<T>) {
  const labelId = useId()
  return (
    <div className="grid gap-1.5">
      <span id={labelId} className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{label}</span>
      <ToggleGroup
        aria-labelledby={labelId}
        type="single"
        variant="segmented"
        value={value}
        onValueChange={(next) => {
          const picked = options.find(option => option === next)
          if (picked !== undefined) {
            onChange(picked)
          }
        }}
        className="grid w-full"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {options.map((option) => {
          const Icon: LucideIcon | undefined = icons?.[option]
          return (
            <ToggleGroupItem key={option} value={option} className="h-11 gap-1.5 px-1">
              {Icon && <Icon aria-hidden />}
              <span className="truncate">{labels[option]}</span>
            </ToggleGroupItem>
          )
        })}
      </ToggleGroup>
    </div>
  )
}
