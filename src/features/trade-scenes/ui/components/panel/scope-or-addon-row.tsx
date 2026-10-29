'use client'

import type { HomeSystemRow, TradeSceneInputs } from '@/features/trade-scenes/types'
import type { UpgradePartId } from '@/features/trade-scenes/ui/components/fields/glyphs/part-glyph'
import type { EfficiencyUpgradeId } from '@/shared/modules/construction/core/constants/efficiency-upgrades'
import type { ScopeId } from '@/shared/modules/construction/core/constants/scope-ids'

import type { HomeFacts } from '@/shared/modules/construction/core/types'
import { CheckIcon, ChevronDownIcon, InfoIcon } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'

import { useId } from 'react'
import { EFFICIENCY_UPGRADE_LABELS, PANEL_COPY, PART_COPY, PART_LABELS, ROOF_TYPE_LABELS, SCOPES_AND_ADDONS_COPY, WEAR_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { SCOPE_VERBS } from '@/features/trade-scenes/constants/scope-verbs'
import { TRAY_REVEAL_TRANSITION } from '@/features/trade-scenes/constants/tray-reveal'
import { useCrawlCameraFocus } from '@/features/trade-scenes/hooks/use-crawl-camera-focus'
import { efficiencyUpgradePatch } from '@/features/trade-scenes/lib/efficiency-upgrade-patch'
import { alsoNewLabels, baseIncludedLabel, existingParts } from '@/features/trade-scenes/lib/part-offers'
import { offersEfficiencyUpgrade } from '@/features/trade-scenes/lib/scope-chip-options'
import { scopePick } from '@/features/trade-scenes/lib/scope-pick'
import { PartGlyph } from '@/features/trade-scenes/ui/components/fields/glyphs/part-glyph'
import { EfficiencyUpgradeChip } from '@/features/trade-scenes/ui/components/panel/efficiency-upgrade-chip'
import { OfferKindMark } from '@/features/trade-scenes/ui/components/panel/offer-kind-mark'
import { ShingleColors } from '@/features/trade-scenes/ui/components/panel/shingle-colors'
import { useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group'
import { toneClasses } from '@/shared/constants/status-tones'
import { cn } from '@/shared/lib/utils'
import { ASSEMBLIES } from '@/shared/modules/construction/core/constants/assemblies'
import { SCOPE_INSTALLS } from '@/shared/modules/construction/core/constants/scope-installs'
import { resolveHomeMaterials } from '@/shared/modules/construction/core/lib/resolve-home-materials'

// Radix toggle groups carry strings, so "No change" travels as a value no scope id can take.
const NO_CHANGE = 'no-change'

interface ScopeOrAddonRowProps {
  row: HomeSystemRow
  facts: HomeFacts
  picks: readonly string[]
  efficiencyUpgrades: readonly EfficiencyUpgradeId[]
  scopeName: (scopeId: ScopeId) => string
  open: boolean
  onOpenChange: (open: boolean) => void
}

// The shared accordion is not used: its trigger sits in a heading, which the app sets in the display face, and the
// row reads in the body face.
export function ScopeOrAddonRow({ row, facts, picks, efficiencyUpgrades, scopeName, open, onOpenChange }: ScopeOrAddonRowProps) {
  const { offer, existing: part, material, scopeIds, blocked, kinds } = row
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const nameId = useId()
  const optionsId = useId()
  const hintId = useId()
  const reduceMotion = useReducedMotion()
  useCrawlCameraFocus(open && offer.partId === 'floor-insulation')
  const success = toneClasses('success').text

  const { roofType } = facts.property
  const picked = scopeIds.find(scopeId => picks.includes(scopeId)) ?? null
  const holdsCoolRoof = offersEfficiencyUpgrade(offer.scopeIds, 'cool-roof')
  const holdsR8 = offersEfficiencyUpgrade(offer.scopeIds, 'r8-ducts')
  const coolRoofOffered = offersEfficiencyUpgrade(picks, 'cool-roof')
  const coolRoofOn = efficiencyUpgrades.includes('cool-roof') && coolRoofOffered
  const r8On = efficiencyUpgrades.includes('r8-ducts') && picked !== null
  const alsoNew = picked === null ? [] : alsoNewLabels(offer.assemblyId, facts, picked)
  const installsCoolShingle = picked !== null && coolRoofOn && (SCOPE_INSTALLS[picked]?.installs ?? []).some(install => install.swapsWith?.['cool-roof'] === 'cool-shingle')

  // The part's own label already says how it has aged ("Worn shingles"), which would repeat or contradict the wear beside it.
  const plainLabel = (part.material === null ? undefined : ASSEMBLIES[offer.assemblyId].parts.find(candidate => candidate.id === offer.partId)?.materials[part.material]?.copy.label) ?? part.label
  const wear = material === null ? null : resolveHomeMaterials(facts)[material]?.wear ?? null
  // The inference draws shingles for a metal or unset roof, so the covering reads the profile instead.
  const existingState = offer.partId === 'covering' && (roofType === null || roofType === 'metal')
    ? (roofType === 'metal' ? ROOF_TYPE_LABELS.metal : SCOPES_AND_ADDONS_COPY.notSet)
    : material === null ? `${part.label} · ${PART_COPY.condition[part.condition]}` : `${plainLabel} · ${wear === null ? SCOPES_AND_ADDONS_COPY.notSet : WEAR_LABELS[wear]}`

  function pick(next: string) {
    // Tapping the pick again would leave the part with no option on; "No change" is how a part goes back.
    if (next === '') {
      return
    }
    const scopeId = scopeIds.find(candidate => candidate === next) ?? null
    inputs.setState(scopePick(inputs.getState(), offer, scopeId))
  }

  function setEfficiencyUpgrade(upgrade: EfficiencyUpgradeId, on: boolean) {
    inputs.setState(efficiencyUpgradePatch(inputs.getState(), upgrade, on))
  }

  const tile = (
    <span aria-hidden className={cn('grid size-8 shrink-0 place-items-center rounded-lg transition-colors', picked === null ? 'bg-muted text-muted-foreground' : toneClasses('success').fill)}>
      {/* HOME_SYSTEMS rows are plain strings, but they name only parts the glyph table covers. */}
      <PartGlyph part={offer.partId as UpgradePartId} />
    </span>
  )
  const name = (
    <span className="grid min-w-0 flex-1 gap-0.5 text-left">
      <span id={nameId} className="truncate text-sm font-bold">{PART_LABELS[offer.partId]}</span>
      <span className="text-xs text-muted-foreground">{existingState}</span>
    </span>
  )

  // A part with nothing to pick says why, or what the covering already brings to it, in a line of its own: the reason
  // is a sentence, too long for the column the verbs share.
  if (blocked !== null) {
    const reason = blocked === 'no-offer-for-unit'
      ? SCOPES_AND_ADDONS_COPY.unitBlocked[facts.property.hvacType === 'portable' ? 'portable' : 'wall-mounted']
      : blocked === 'base-included' ? null : SCOPES_AND_ADDONS_COPY.blocked[blocked]
    return (
      <div className="grid min-h-14 gap-1.5 border-b border-dashed px-1 py-2.5 last:border-b-0">
        <span className="flex items-center gap-2.5">
          {tile}
          {name}
        </span>
        <span className="pl-10.5">
          {reason === null
            ? (
                <span className={cn('inline-flex items-center gap-1.5 text-xs font-bold', success)}>
                  <CheckIcon aria-hidden className="size-3.5 shrink-0" strokeWidth={3} />
                  {baseIncludedLabel(offer.assemblyId, picks, existingParts(offer.assemblyId, facts))}
                </span>
              )
            : (
                <span className="inline-flex items-start gap-1.5 text-xs font-semibold text-muted-foreground">
                  <InfoIcon aria-hidden className="mt-px size-3.5 shrink-0" />
                  <span className="text-pretty">{reason}</span>
                </span>
              )}
        </span>
      </div>
    )
  }

  const options = [{ value: NO_CHANGE, label: SCOPES_AND_ADDONS_COPY.noChange }, ...scopeIds.map(scopeId => ({ value: scopeId, label: scopeName(scopeId) }))]
  const pickedKind = picked === null ? undefined : kinds[picked]

  return (
    <div className="border-b border-dashed last:border-b-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? optionsId : undefined}
        onClick={() => onOpenChange(!open)}
        className="flex min-h-14 w-full cursor-pointer items-center gap-2.5 rounded-md px-1 py-2.5 outline-none hover:bg-row-hover focus-visible:ring-[3px] focus-visible:ring-ring/50 pressed:bg-row-press"
      >
        {tile}
        <span className="grid min-w-0 flex-1 gap-1 text-left">
          {name}
          {picked !== null && (
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className={cn('inline-flex items-center gap-1 text-xs leading-tight font-bold', success)}>
                <CheckIcon aria-hidden className="size-3.5 shrink-0" strokeWidth={3} />
                {SCOPES_AND_ADDONS_COPY.verbs[SCOPE_VERBS[picked]]}
                {coolRoofOn && holdsCoolRoof && ` ${SCOPES_AND_ADDONS_COPY.efficiencyUpgradeSuffix['cool-roof']}`}
                {r8On && holdsR8 && ` ${SCOPES_AND_ADDONS_COPY.efficiencyUpgradeSuffix['r8-ducts']}`}
              </span>
              {pickedKind && <OfferKindMark kind={pickedKind} />}
            </span>
          )}
        </span>
        {picked === null && <span className="text-sm font-bold">{SCOPES_AND_ADDONS_COPY.noChange}</span>}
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
            {options.map(({ value, label }) => {
              const kind = value === NO_CHANGE ? undefined : kinds[value as ScopeId]
              return (
                // An off option keeps its sunken fill on hover; its ring answers the pointer instead.
                <ToggleGroupItem
                  key={value}
                  value={value}
                  className="group/option h-auto min-h-11 justify-start gap-2.5 rounded-lg bg-tab-track px-3 py-2 text-left text-sm font-semibold whitespace-normal first:rounded-lg last:rounded-lg data-[state=off]:hover:bg-tab-track data-[state=on]:bg-control-selected data-[state=on]:text-foreground"
                >
                  <span aria-hidden className="size-4 shrink-0 rounded-full border-2 border-indicator group-hover/option:border-muted-foreground group-data-[state=on]/option:border-5 group-data-[state=on]/option:border-primary" />
                  <span className="grid min-w-0 flex-1 gap-0.5">
                    {label}
                    {value === picked && alsoNew.length > 0 && (
                      <span className="text-xs font-normal text-muted-foreground">{SCOPES_AND_ADDONS_COPY.alsoNew(alsoNew.join(', '))}</span>
                    )}
                  </span>
                  {kind && <OfferKindMark kind={kind} />}
                </ToggleGroupItem>
              )
            })}
          </ToggleGroup>
          {holdsCoolRoof && (
            <>
              <EfficiencyUpgradeChip label={EFFICIENCY_UPGRADE_LABELS['cool-roof']} pressed={coolRoofOn} disabled={!coolRoofOffered} describedBy={coolRoofOffered ? undefined : hintId} onPressedChange={on => setEfficiencyUpgrade('cool-roof', on)} />
              {!coolRoofOffered && <p id={hintId} className="px-1 text-xs text-muted-foreground">{PANEL_COPY.efficiencyUpgradeHints['cool-roof']}</p>}
            </>
          )}
          {holdsR8 && (
            <EfficiencyUpgradeChip label={EFFICIENCY_UPGRADE_LABELS['r8-ducts']} pressed={r8On} disabled={picked === null} onPressedChange={on => setEfficiencyUpgrade('r8-ducts', on)} />
          )}
          {installsCoolShingle && <ShingleColors />}
        </motion.div>
      )}
    </div>
  )
}
