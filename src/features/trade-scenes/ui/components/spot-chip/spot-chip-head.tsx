'use client'

import type { HomeSystemId } from '@/features/trade-scenes/types'

import { PanelRightOpenIcon, PencilIcon } from 'lucide-react'

import { HOME_SYSTEM_LABELS, QUICK_EDIT_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { useSceneControls } from '@/features/trade-scenes/contexts/scene-controls-context'
import { useSceneTapClaim } from '@/features/trade-scenes/hooks/use-scene-tap-claim'

interface SpotChipHeadProps {
  system: HomeSystemId
}

// The name picks the system as its rail chip does and claims its tap, which lands on the scene too, so an open Systems stays
// open.
export function SpotChipHead({ system }: SpotChipHeadProps) {
  const { pickFromChip } = useSceneControls()
  const { claimTap } = useSceneTapClaim()
  const label = HOME_SYSTEM_LABELS[system]
  const open = () => {
    claimTap()
    pickFromChip(system)
  }
  return (
    <>
      <button
        type="button"
        data-spot-chip={system}
        aria-label={QUICK_EDIT_COPY.openCard(label)}
        onClick={open}
        className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full pr-2.5 pl-3.5 text-base font-bold whitespace-nowrap text-foreground outline-none hover:bg-hover pressed:bg-press focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {label}
        <PanelRightOpenIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      </button>
      <button
        type="button"
        disabled
        aria-label={QUICK_EDIT_COPY.edit(label)}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none disabled:opacity-50"
      >
        <PencilIcon aria-hidden className="size-4" />
      </button>
    </>
  )
}
