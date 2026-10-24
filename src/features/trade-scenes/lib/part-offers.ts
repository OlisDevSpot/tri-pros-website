import type { AssemblyId } from '@/shared/modules/construction/core/constants/assembly-ids'
import type { RoofType } from '@/shared/modules/construction/core/constants/enums'
import type { ScopeId } from '@/shared/modules/construction/core/constants/scope-ids'
import type { PropertyProfile, ResolvedPart } from '@/shared/modules/construction/core/types'

import { INFER_EXISTING_CONDITIONS } from '@/features/trade-scenes/constants/existing-conditions'
import { ASSEMBLIES } from '@/shared/modules/construction/core/constants/assemblies'
import { SCOPE_INSTALLS } from '@/shared/modules/construction/core/constants/scope-installs'
import { SCOPES_BY_EXISTING_ROOF } from '@/shared/modules/construction/core/constants/scopes-by-existing-roof'
import { redeckAllowed } from '@/shared/modules/construction/core/lib/redeck-allowed'
import { resolveAssembly } from '@/shared/modules/construction/core/lib/resolve-assembly'

export interface PartOffer {
  partId: string
  scopeIds: ScopeId[]
  dependsOnRoof: boolean
}

export type OfferBlockedReason = 'roof-not-set' | 'nothing-on-roof' | 'needs-tear-off' | 'base-included'

interface OfferContext {
  roofType: RoofType | null
  picks: readonly string[]
  existing: readonly ResolvedPart[]
  assemblyId: AssemblyId
}

const ROOF_SCOPE_IDS: ReadonlySet<string> = new Set(Object.values(SCOPES_BY_EXISTING_ROOF).flat())

export function partOffers(assemblyId: AssemblyId): PartOffer[] {
  const byPart = new Map<string, ScopeId[]>()
  for (const [scopeId, entry] of Object.entries(SCOPE_INSTALLS)) {
    const part = entry?.assembly === assemblyId ? entry.installs[0]?.part : undefined
    if (part !== undefined) {
      byPart.set(part, [...byPart.get(part) ?? [], scopeId as ScopeId])
    }
  }
  const parts = ASSEMBLIES[assemblyId].parts
  const ordered = [...parts].reverse().filter(part => byPart.has(part.id))
  // Edge parts (drip edge, gutters) sit past the surfaces they trim.
  const offers = [...ordered.filter(part => !('edge' in part && part.edge)), ...ordered.filter(part => 'edge' in part && part.edge)]
  return offers.map((part) => {
    const scopeIds = byPart.get(part.id) ?? []
    return { partId: part.id, scopeIds, dependsOnRoof: scopeIds.some(id => ROOF_SCOPE_IDS.has(id)) }
  })
}

export function existingParts(assemblyId: AssemblyId, property: PropertyProfile): ResolvedPart[] {
  return resolveAssembly(ASSEMBLIES[assemblyId], { existing: INFER_EXISTING_CONDITIONS[assemblyId]!(property), proposedScopeIds: [], view: 'existing' })
}

// A base only counts as included when the existing part is one the base replaces; otherwise it stays and is offered on its own.
function picksBases(assemblyId: AssemblyId, picks: readonly string[]) {
  const assembly = ASSEMBLIES[assemblyId]
  return picks.flatMap((pick) => {
    const entry = SCOPE_INSTALLS[pick]
    if (entry?.assembly !== assemblyId) {
      return []
    }
    return entry.installs.flatMap((install) => {
      const needsBase = assembly.parts.find(part => part.id === install.part)?.materials[install.material]?.needsBase
      return needsBase ? [needsBase] : []
    })
  })
}

function includedBase(partId: string, ctx: Pick<OfferContext, 'picks' | 'existing' | 'assemblyId'>) {
  const existingMaterial = ctx.existing.find(part => part.id === partId)?.material
  return picksBases(ctx.assemblyId, ctx.picks).find(base => base.part === partId && existingMaterial != null && base.replaces.includes(existingMaterial))
}

export function offeredScopes(offer: PartOffer, ctx: OfferContext): { scopeIds: ScopeId[], blocked: OfferBlockedReason | null } {
  if (!offer.dependsOnRoof) {
    return { scopeIds: offer.scopeIds, blocked: null }
  }
  if (ctx.roofType === null) {
    return { scopeIds: [], blocked: 'roof-not-set' }
  }
  const roofType = ctx.roofType
  const onRoof = offer.scopeIds.filter(id => SCOPES_BY_EXISTING_ROOF[roofType].includes(id))
  if (onRoof.length === 0) {
    return { scopeIds: [], blocked: 'nothing-on-roof' }
  }
  if (includedBase(offer.partId, ctx)) {
    return { scopeIds: [], blocked: 'base-included' }
  }
  if (offer.partId === 'deck' && !redeckAllowed(ctx.picks)) {
    return { scopeIds: [], blocked: 'needs-tear-off' }
  }
  return { scopeIds: onRoof, blocked: null }
}

export function baseIncludedLabel(assemblyId: AssemblyId, picks: readonly string[], existing: readonly ResolvedPart[]): string | null {
  const bases = picksBases(assemblyId, picks)
  return bases.flatMap(base => includedBase(base.part, { assemblyId, picks, existing }) ?? []).at(0)?.copy.label ?? null
}

export function keepOffered(picks: readonly string[], ctx: Omit<OfferContext, 'picks'>): string[] {
  const offers = partOffers(ctx.assemblyId).filter(offer => offer.dependsOnRoof)
  let kept = [...picks]
  for (;;) {
    const next = kept.filter((pick) => {
      const offer = offers.find(candidate => (candidate.scopeIds as string[]).includes(pick))
      return offer === undefined || (offeredScopes(offer, { ...ctx, picks: kept }).scopeIds as string[]).includes(pick)
    })
    if (next.length === kept.length) {
      return next
    }
    kept = next
  }
}

export function alsoNewLabels(assemblyId: AssemblyId, property: PropertyProfile, scopeId: ScopeId): string[] {
  const own = new Set(partOffers(assemblyId).map(offer => offer.partId))
  return resolveAssembly(ASSEMBLIES[assemblyId], { existing: INFER_EXISTING_CONDITIONS[assemblyId]!(property), proposedScopeIds: [scopeId], view: 'proposed' })
    .filter(part => part.condition === 'installed' && !own.has(part.id))
    .map(part => part.label)
}
