import type { HomeSystemRow, UpgradeRowBlockedLine, UpgradeRowState } from '@/features/trade-scenes/types'
import type { EfficiencyUpgradeId } from '@/shared/modules/construction/core/constants/efficiency-upgrades'
import type { HomeFacts } from '@/shared/modules/construction/core/types'

import { PART_COPY, ROOF_TYPE_LABELS, SCOPES_AND_ADDONS_COPY, WEAR_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { baseIncludedLabel, existingParts } from '@/features/trade-scenes/lib/part-offers'
import { offersEfficiencyUpgrade } from '@/features/trade-scenes/lib/scope-chip-options'
import { ASSEMBLIES } from '@/shared/modules/construction/core/constants/assemblies'
import { SCOPE_INSTALLS } from '@/shared/modules/construction/core/constants/scope-installs'
import { resolveHomeMaterials } from '@/shared/modules/construction/core/lib/resolve-home-materials'

// An efficiency upgrade counts only while a pick can take it: the store keeps the cool roof on with no covering picked.
export function upgradeRowState(row: HomeSystemRow, picks: readonly string[], efficiencyUpgrades: readonly EfficiencyUpgradeId[]): UpgradeRowState {
  const picked = row.scopeIds.find(scopeId => picks.includes(scopeId)) ?? null
  const coolRoofOffered = offersEfficiencyUpgrade(picks, 'cool-roof')
  const coolRoofOn = efficiencyUpgrades.includes('cool-roof') && coolRoofOffered
  return {
    picked,
    holdsCoolRoof: offersEfficiencyUpgrade(row.offer.scopeIds, 'cool-roof'),
    holdsR8: offersEfficiencyUpgrade(row.offer.scopeIds, 'r8-ducts'),
    coolRoofOffered,
    coolRoofOn,
    r8On: efficiencyUpgrades.includes('r8-ducts') && picked !== null,
    installsCoolShingle: picked !== null && coolRoofOn && (SCOPE_INSTALLS[picked]?.installs ?? []).some(install => install.swapsWith?.['cool-roof'] === 'cool-shingle'),
  }
}

export function upgradeRowExistingLine(row: HomeSystemRow, facts: HomeFacts): string {
  const { offer, existing: part, material } = row
  const { roofType } = facts.property
  // The inference draws shingles for a metal or unset roof, so the covering reads the profile instead.
  if (offer.partId === 'covering' && (roofType === null || roofType === 'metal')) {
    return roofType === 'metal' ? ROOF_TYPE_LABELS.metal : SCOPES_AND_ADDONS_COPY.notSet
  }
  if (material === null) {
    return `${part.label} · ${PART_COPY.condition[part.condition]}`
  }
  // The part's own label already says how it has aged ("Worn shingles"), which would repeat or contradict the wear beside it.
  const plainLabel = (part.material === null ? undefined : ASSEMBLIES[offer.assemblyId].parts.find(candidate => candidate.id === offer.partId)?.materials[part.material]?.copy.label) ?? part.label
  const wear = resolveHomeMaterials(facts)[material]?.wear ?? null
  return `${plainLabel} · ${wear === null ? SCOPES_AND_ADDONS_COPY.notSet : WEAR_LABELS[wear]}`
}

export function upgradeRowBlockedLine(row: HomeSystemRow, facts: HomeFacts, picks: readonly string[]): UpgradeRowBlockedLine | null {
  switch (row.blocked) {
    case null:
      return null
    case 'base-included':
      return { included: true, text: baseIncludedLabel(row.offer.assemblyId, picks, existingParts(row.offer.assemblyId, facts)) }
    case 'no-offer-for-unit':
      return { included: false, text: SCOPES_AND_ADDONS_COPY.unitBlocked[facts.property.hvacType === 'portable' ? 'portable' : 'wall-mounted'] }
    default:
      return { included: false, text: SCOPES_AND_ADDONS_COPY.blocked[row.blocked] }
  }
}
