'use client'

import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ChoiceFieldProps } from '@/features/trade-scenes/types'

import { useId } from 'react'

import { UNKNOWN_CHOICE } from '@/features/trade-scenes/constants/scene-controls'
import { FieldLabelRow } from '@/features/trade-scenes/ui/components/fields/field-label-row'
import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group'
import { cn } from '@/shared/lib/utils'

interface SegmentedFieldProps<T extends string> extends ChoiceFieldProps<T> {
  icons?: Partial<Record<T, LucideIcon>>
  // Long option lists wrap into rows of this many, so every option keeps a tappable width. The cell is the target, so
  // its padding stays slim and the longest label ("Not sure" in four, "Single woman" in three) fits the panel's width.
  columns?: number
  // Slim is a pill sized to its options for two- and three-way choices; "Not sure" leaves it for the label row's link.
  size?: 'default' | 'slim'
  labelAction?: ReactNode
}

export function SegmentedField<T extends string>({ label, value, options, labels, icons, columns = options.length, size = 'default', labelAction, onChange }: SegmentedFieldProps<T>) {
  const labelId = useId()
  const slim = size === 'slim'
  const shown = slim ? options.filter(option => option !== UNKNOWN_CHOICE) : options
  return (
    // A slim pair's track carries an edge the study's pill has not, so it sits 2 px closer to its label and the row keeps
    // the study's rhythm.
    <div className={cn('grid', slim ? 'gap-1' : 'gap-1.5')}>
      <FieldLabelRow id={labelId} label={label} action={labelAction} />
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
        className={slim ? 'w-fit rounded-full' : 'grid w-full'}
        style={slim ? undefined : { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {shown.map((option) => {
          const Icon: LucideIcon | undefined = icons?.[option]
          return (
            <ToggleGroupItem
              key={option}
              value={option}
              className={cn(
                'gap-1.5',
                // The slim pill keeps the study's 36 px; its hit area reaches 44 px past it.
                slim
                  ? 'relative h-9 rounded-full px-3.5 font-bold after:absolute after:inset-x-0 after:-inset-y-1 first:rounded-full last:rounded-full'
                  : 'h-11 px-1',
              )}
            >
              {Icon && <Icon aria-hidden />}
              <span className="truncate">{labels[option]}</span>
            </ToggleGroupItem>
          )
        })}
      </ToggleGroup>
    </div>
  )
}
