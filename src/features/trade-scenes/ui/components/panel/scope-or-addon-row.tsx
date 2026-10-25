'use client'

import type { PartOffer } from '@/features/trade-scenes/lib/part-offers'
import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { ScopeId } from '@/shared/modules/construction/core/constants/scope-ids'
import type { HomeFacts, ResolvedPart } from '@/shared/modules/construction/core/types'

import { CheckIcon, ChevronDownIcon, InfoIcon } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useId } from 'react'

import { EFFICIENCY_UPGRADE_LABELS, PANEL_COPY, PART_COPY, PART_LABELS, ROOF_TYPE_LABELS, SCOPES_AND_ADDONS_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { HOME_PRIMARY_ASSEMBLY } from '@/features/trade-scenes/constants/scene-controls'
import { SCOPE_VERBS } from '@/features/trade-scenes/constants/scope-verbs'
import { TRAY_REVEAL_TRANSITION } from '@/features/trade-scenes/constants/tray-reveal'
import { efficiencyUpgradePatch } from '@/features/trade-scenes/lib/efficiency-upgrade-patch'
import { alsoNewLabels, baseIncludedLabel, offeredScopes, partWear } from '@/features/trade-scenes/lib/part-offers'
import { offersEfficiencyUpgrade } from '@/features/trade-scenes/lib/scope-chip-options'
import { scopePick } from '@/features/trade-scenes/lib/scope-pick'
import { EfficiencyUpgradeChip } from '@/features/trade-scenes/ui/components/panel/efficiency-upgrade-chip'
import { useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group'
import { toneClasses } from '@/shared/constants/status-tones'
import { cn } from '@/shared/lib/utils'
import { resolveHomeMaterials } from '@/shared/modules/construction/core/lib/resolve-home-materials'

// Radix toggle groups carry strings, so "No change" travels as a value no scope id can take.
const NO_CHANGE = 'no-change'

interface ScopeOrAddonRowProps {
  offer: PartOffer
  facts: HomeFacts
  picks: readonly string[]
  existing: readonly ResolvedPart[]
  coolRoof: boolean
  scopeName: (scopeId: ScopeId) => string
  open: boolean
  onOpenChange: (open: boolean) => void
}

// The shared accordion is not used: its trigger sits in a heading, which the app sets in the display face, and the
// row reads in the body face.
export function ScopeOrAddonRow({ offer, facts, picks, existing, coolRoof, scopeName, open, onOpenChange }: ScopeOrAddonRowProps) {
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const nameId = useId()
  const optionsId = useId()
  const hintId = useId()
  const reduceMotion = useReducedMotion()
  const success = toneClasses('success').text

  const { roofType } = facts.property
  const wear = partWear(HOME_PRIMARY_ASSEMBLY, offer.partId, resolveHomeMaterials(facts))
  const { scopeIds, blocked } = offeredScopes(offer, { roofType, picks, existing, assemblyId: HOME_PRIMARY_ASSEMBLY, wear })
  const picked = scopeIds.find(scopeId => picks.includes(scopeId)) ?? null
  const holdsCoolRoof = offersEfficiencyUpgrade(offer.scopeIds, 'cool-roof')
  const coolRoofOffered = offersEfficiencyUpgrade(picks, 'cool-roof')
  const alsoNew = picked === null ? [] : alsoNewLabels(HOME_PRIMARY_ASSEMBLY, facts, picked)

  const part = existing.find(candidate => candidate.id === offer.partId)
  // The inference draws shingles for a metal or unset roof, so the covering reads the profile instead.
  const existingState = offer.partId === 'covering' && (roofType === null || roofType === 'metal')
    ? (roofType === 'metal' ? ROOF_TYPE_LABELS.metal : SCOPES_AND_ADDONS_COPY.notSet)
    : part && `${part.label} · ${PART_COPY.condition[part.condition]}`

  function pick(next: string) {
    // Tapping the pick again would leave the part with no option on; "No change" is how a part goes back.
    if (next === '') {
      return
    }
    const scopeId = scopeIds.find(candidate => candidate === next) ?? null
    inputs.setState(scopePick(inputs.getState(), offer, scopeId))
  }

  function setCoolRoof(on: boolean) {
    inputs.setState(efficiencyUpgradePatch(inputs.getState(), 'cool-roof', on))
  }

  const name = (
    <span className="grid min-w-0 flex-1 gap-0.5 text-left">
      <span id={nameId} className="text-sm font-bold">{PART_LABELS[offer.partId]}</span>
      {existingState && <span className="text-xs text-muted-foreground">{existingState}</span>}
    </span>
  )

  // A part with nothing to pick says why, or what the covering already brings to it, in a line of its own: the reason
  // is a sentence, too long for the column the verbs share.
  if (blocked !== null) {
    return (
      <div className="grid min-h-14 gap-1 border-b border-dashed px-1 py-2.5 last:border-b-0">
        {name}
        {blocked === 'base-included'
          ? (
              <span className={cn('inline-flex items-center gap-1.5 text-xs font-bold', success)}>
                <CheckIcon aria-hidden className="size-3.5 shrink-0" strokeWidth={3} />
                {baseIncludedLabel(HOME_PRIMARY_ASSEMBLY, picks, existing)}
              </span>
            )
          : (
              <span className="inline-flex items-start gap-1.5 text-xs font-semibold text-muted-foreground">
                <InfoIcon aria-hidden className="mt-px size-3.5 shrink-0" />
                <span className="text-pretty">{SCOPES_AND_ADDONS_COPY.blocked[blocked]}</span>
              </span>
            )}
      </div>
    )
  }

  const options = [{ value: NO_CHANGE, label: SCOPES_AND_ADDONS_COPY.noChange }, ...scopeIds.map(scopeId => ({ value: scopeId, label: scopeName(scopeId) }))]
  const showsCoolRoof = holdsCoolRoof && coolRoof && coolRoofOffered

  return (
    <div className="border-b border-dashed last:border-b-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? optionsId : undefined}
        onClick={() => onOpenChange(!open)}
        className="flex min-h-14 w-full cursor-pointer items-center gap-2 rounded-md px-1 py-2.5 outline-none hover:bg-row-hover focus-visible:ring-[3px] focus-visible:ring-ring/50 pressed:bg-row-press"
      >
        {name}
        {picked === null
          ? <span className="text-sm font-bold">{SCOPES_AND_ADDONS_COPY.noChange}</span>
          : (
              <span className={cn('inline-flex max-w-50 items-center gap-1.5 text-right text-sm leading-tight font-bold', success)}>
                <CheckIcon aria-hidden className="size-4 shrink-0" strokeWidth={3} />
                {SCOPES_AND_ADDONS_COPY.verbs[SCOPE_VERBS[picked]]}
                {showsCoolRoof && ` ${SCOPES_AND_ADDONS_COPY.coolRoof}`}
              </span>
            )}
        {/* It turns with the options as they open, and back at once as they go. */}
        <motion.span
          aria-hidden
          initial={false}
          animate={{ rotate: open ? 180 : 0 }}
          transition={open && !reduceMotion ? TRAY_REVEAL_TRANSITION : { duration: 0 }}
          className="flex shrink-0 text-muted-foreground"
        >
          <ChevronDownIcon className="size-4" />
        </motion.span>
      </button>
      {open && (
        <motion.div
          id={optionsId}
          initial={reduceMotion ? false : { opacity: 0, y: 4, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={TRAY_REVEAL_TRANSITION}
          className="grid gap-1 pt-1 pb-3"
        >
          <ToggleGroup type="single" aria-labelledby={nameId} value={picked ?? NO_CHANGE} onValueChange={pick} className="grid w-full gap-1">
            {options.map(({ value, label }) => (
              // An off option keeps its sunken fill on hover; its ring answers the pointer instead.
              <ToggleGroupItem
                key={value}
                value={value}
                className="group/option h-auto min-h-11 justify-start gap-2.5 rounded-lg bg-tab-track px-3 py-2 text-left text-sm font-semibold whitespace-normal first:rounded-lg last:rounded-lg data-[state=off]:hover:bg-tab-track data-[state=on]:bg-control-selected data-[state=on]:text-foreground"
              >
                <span aria-hidden className="size-4 shrink-0 rounded-full border-2 border-indicator group-hover/option:border-muted-foreground group-data-[state=on]/option:border-5 group-data-[state=on]/option:border-primary" />
                <span className="grid gap-0.5">
                  {label}
                  {value === picked && alsoNew.length > 0 && (
                    <span className="text-xs font-normal text-muted-foreground">{SCOPES_AND_ADDONS_COPY.alsoNew(alsoNew.join(', '))}</span>
                  )}
                </span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {holdsCoolRoof && (
            <>
              <EfficiencyUpgradeChip label={EFFICIENCY_UPGRADE_LABELS['cool-roof']} pressed={coolRoof && coolRoofOffered} disabled={!coolRoofOffered} describedBy={coolRoofOffered ? undefined : hintId} onPressedChange={setCoolRoof} />
              {!coolRoofOffered && <p id={hintId} className="px-1 text-xs text-muted-foreground">{PANEL_COPY.coolRoofHint}</p>}
            </>
          )}
        </motion.div>
      )}
    </div>
  )
}
