'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { HomeMaterialId } from '@/shared/modules/construction/core/constants/home-material-ids'
import type { ResolvedHomeMaterial } from '@/shared/modules/construction/core/types'

import { ChevronDownIcon } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useId } from 'react'

import { AC_TON_LABELS, GUTTER_LABELS, HOME_MATERIAL_LABELS, HOME_MATERIAL_OPTION_LABELS, HOME_MATERIALS_COPY, SCOPES_AND_ADDONS_COPY, WEAR_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { TRAY_REVEAL_TRANSITION } from '@/features/trade-scenes/constants/tray-reveal'
import { WEAR_TONES } from '@/features/trade-scenes/constants/wear-tones'
import { useCrawlCameraFocus } from '@/features/trade-scenes/hooks/use-crawl-camera-focus'
import { MaterialChoices } from '@/features/trade-scenes/ui/components/panel/material-choices'
import { WearDots } from '@/features/trade-scenes/ui/components/panel/wear-dots'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { toneClasses } from '@/shared/constants/status-tones'
import { cn } from '@/shared/lib/utils'
import { ageBandOf } from '@/shared/modules/construction/core/lib/age-band-of'
import { bandsOf } from '@/shared/modules/construction/core/lib/resolve-home-materials'

interface MaterialRowProps {
  id: HomeMaterialId
  material: ResolvedHomeMaterial
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function MaterialRow({ id, material, open, onOpenChange }: MaterialRowProps) {
  const property = useSceneInputs((state: TradeSceneInputs) => state.property)
  const gutters = useSceneInputs((state: TradeSceneInputs) => state.homeMaterials.gutters)
  const acTons = useSceneInputs((state: TradeSceneInputs) => state.homeMaterials.acTons)
  const choicesId = useId()
  const reduceMotion = useReducedMotion()
  useCrawlCameraFocus(open && id === 'crawl-insulation')

  const name = HOME_MATERIAL_LABELS[id]
  const optionLabels: Record<string, string> = HOME_MATERIAL_OPTION_LABELS[id]
  const option = material.option === null ? SCOPES_AND_ADDONS_COPY.notSet : optionLabels[material.option] ?? material.option
  const kind = [
    option,
    id === 'roof' && gutters !== null ? GUTTER_LABELS[gutters].toLowerCase() : null,
    id === 'heating-cooling' && acTons !== null ? AC_TON_LABELS[acTons] : null,
  ].filter(part => part !== null).join(' · ')

  const { wear } = material
  const [from, to] = wear === null ? [0, null] : ageBandOf(bandsOf(id, property), wear)
  const standing = material.absent
    ? HOME_MATERIALS_COPY.nothingToRate
    : wear === null
      ? HOME_MATERIALS_COPY.setWear
      : to === null
        ? HOME_MATERIALS_COPY.bandFrom(WEAR_LABELS[wear], String(from))
        : HOME_MATERIALS_COPY.band(WEAR_LABELS[wear], String(from), String(to))
  // A wear the rep set reads in its tone; the era's guess stays quiet and slanted, as a dashed dot does.
  const standingClass = wear !== null && material.wearBasis === 'recorded'
    ? cn('font-bold', toneClasses(WEAR_TONES[wear]).text)
    : 'font-semibold text-muted-foreground italic'

  // 309px is the widest title (Heating & cooling) beside the 180px of dots; the other two files switch at the same width.
  return (
    <div className="border-b border-dashed last:border-b-0">
      <div className="grid items-center @min-[309px]:grid-cols-[minmax(0,1fr)_auto]">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={open ? choicesId : undefined}
          onClick={() => onOpenChange(!open)}
          className="grid min-w-0 cursor-pointer gap-0.5 rounded-md py-2.5 pr-1 text-left outline-none hover:bg-row-hover focus-visible:ring-[3px] focus-visible:ring-ring/50 pressed:bg-row-press"
        >
          <span className="text-sm leading-tight font-bold whitespace-nowrap">{name}</span>
          <span className="truncate text-xs text-muted-foreground">{kind}</span>
          <span className="flex items-center justify-between gap-1.5">
            <span className={cn('text-xs', standingClass)}>{standing}</span>
            <motion.span
              aria-hidden
              initial={false}
              animate={{ rotate: open ? 180 : 0 }}
              transition={open && !reduceMotion ? TRAY_REVEAL_TRANSITION : { duration: 0 }}
              className="flex shrink-0 items-center text-muted-foreground"
            >
              <ChevronDownIcon className="size-4" />
            </motion.span>
          </span>
        </button>
        <WearDots material={material} label={name} />
      </div>
      {open && (
        <motion.div
          id={choicesId}
          initial={reduceMotion ? false : { opacity: 0, y: 4, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={TRAY_REVEAL_TRANSITION}
          className="pb-3"
        >
          <MaterialChoices id={id} />
        </motion.div>
      )}
    </div>
  )
}
