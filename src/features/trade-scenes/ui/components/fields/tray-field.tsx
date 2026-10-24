'use client'

import type { ReactNode } from 'react'
import type { ChoiceFieldProps } from '@/features/trade-scenes/types'

import { CircleHelpIcon } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useId, useRef } from 'react'

import { FIELD_GLYPH_STROKE } from '@/features/trade-scenes/constants/field-glyphs'
import { UNKNOWN_CHOICE } from '@/features/trade-scenes/constants/scene-controls'
import { useTrayGroup } from '@/features/trade-scenes/contexts/tray-group-context'
import { FieldLabelRow } from '@/features/trade-scenes/ui/components/fields/field-label-row'
import { SCENE_MOTION } from '@/shared/components/scene/constants/scene-motion'
import { AccordionContent, AccordionItem, AccordionTrigger } from '@/shared/components/ui/accordion'
import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group'

interface TrayFieldProps<T extends string> extends ChoiceFieldProps<T> {
  id: string
  glyph?: (option: T) => ReactNode
}

// A long list costs one row until it is opened, so the card stays short enough to scan while the house stays in view.
export function TrayField<T extends string>({ id, label, value, options, labels, glyph, onChange }: TrayFieldProps<T>) {
  const labelId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const { closeTray } = useTrayGroup()
  const reduceMotion = useReducedMotion()
  const tiles = [...options.filter(option => option !== UNKNOWN_CHOICE), ...options.filter(option => option === UNKNOWN_CHOICE)]

  return (
    // The accordion's own height keyframes and clipping are turned off: the tray reveals on transform and opacity only,
    // and a clipped tray would cut the focus ring of its edge tiles. Important, because the keyframe classes match with
    // the same specificity and come later in the sheet.
    // No border override: any width set here beats the section's divider, so the item keeps the accordion's hairline
    // under every row but the last, the same rule the section draws.
    // Radix wraps the row in an h3, and headings take the display face; the row reads in the body face like every field.
    <AccordionItem value={id} className="[&>h3]:[font-family:inherit] *:data-[slot=accordion-content]:animate-none! *:data-[slot=accordion-content]:overflow-visible">
      <AccordionTrigger
        ref={triggerRef}
        // The row stays as slim as the study's, and its hit area reaches 44 px past it.
        className="relative min-h-9 items-center gap-2 py-0 after:absolute after:inset-x-0 after:-inset-y-1 hover:no-underline [&>svg]:translate-y-0"
      >
        <FieldLabelRow
          id={labelId}
          label={label}
          action={value === UNKNOWN_CHOICE
            ? <span className="text-sm font-semibold text-muted-foreground italic">{labels[value]}</span>
            : (
                <span className="inline-flex items-baseline gap-1.5 text-sm font-bold text-foreground">
                  {glyph && <span className="flex self-center">{glyph(value)}</span>}
                  {labels[value]}
                </span>
              )}
        />
      </AccordionTrigger>
      <AccordionContent className="pt-1 pb-0">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 4, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          // A tray is a quick reveal under the finger, not a move of the scene, so it runs shorter than the scene's timing.
          transition={{ ...SCENE_MOTION.transition, duration: 0.2 }}
        >
          <ToggleGroup
            type="single"
            aria-labelledby={labelId}
            value={value}
            onValueChange={(next) => {
              const picked = options.find(option => option === next)
              if (picked !== undefined) {
                onChange(picked)
              }
              closeTray()
              // The picked tile goes with the tray, so focus returns to the row instead of falling to the page.
              triggerRef.current?.focus()
            }}
            className="grid w-full grid-cols-[repeat(auto-fill,minmax(72px,1fr))] items-stretch gap-1.5"
          >
            {tiles.map(option => (
              // An off tile keeps its sunken fill on hover and brightens its text, as a segmented option does; the
              // toggle's hover wash would swap the well for a lighter fill.
              <ToggleGroupItem
                key={option}
                value={option}
                className="h-auto min-h-16 flex-col gap-1.5 rounded-lg bg-tab-track px-1 py-1.5 text-xs leading-tight font-bold whitespace-normal text-muted-foreground first:rounded-lg last:rounded-lg data-[state=off]:hover:bg-tab-track data-[state=off]:hover:text-foreground data-[state=on]:bg-control-selected data-[state=on]:text-foreground"
              >
                {option === UNKNOWN_CHOICE
                  ? <CircleHelpIcon aria-hidden className="size-6" strokeWidth={FIELD_GLYPH_STROKE} />
                  : glyph?.(option)}
                <span>{labels[option]}</span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </motion.div>
      </AccordionContent>
    </AccordionItem>
  )
}
