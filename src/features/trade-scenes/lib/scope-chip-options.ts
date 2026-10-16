import type { AssemblyId } from '@/shared/modules/construction/core/constants/assembly-ids'
import type { TradeSlug } from '@/shared/modules/construction/core/constants/trade-slugs'

import { ASSEMBLIES } from '@/shared/modules/construction/core/constants/assemblies'
import { SCOPE_INSTALLS } from '@/shared/modules/construction/core/constants/scope-installs'

export interface ScopeChipGroup {
  trade: TradeSlug
  scopeIds: string[]
}

// Grouped by trade in the registry's order, so a rep finds the roof's work together and the cool roof sits beside it.
export function scopeGroupsForAssembly(assemblyId: AssemblyId): ScopeChipGroup[] {
  const groups: ScopeChipGroup[] = []
  for (const [scopeId, install] of Object.entries(SCOPE_INSTALLS)) {
    if (install?.assembly !== assemblyId) {
      continue
    }
    const group = groups.find(entry => entry.trade === install.trade)
    if (group) {
      group.scopeIds.push(scopeId)
    }
    else {
      groups.push({ trade: install.trade, scopeIds: [scopeId] })
    }
  }
  return groups
}

// Only a covering with a cool version can take the add-on; a tile reset installs a covering but has none.
export function offersCoolRoof(scopeIds: readonly string[]): boolean {
  return scopeIds.some(scopeId => SCOPE_INSTALLS[scopeId]?.installs.some(install => install.swapsWith?.['cool-roof'] !== undefined) ?? false)
}

// The catalog names scopes, and it may still be loading or unreachable offline; the first part a scope installs names it until then.
export function scopeFallbackLabel(scopeId: string): string {
  const scope = SCOPE_INSTALLS[scopeId]
  const install = scope?.installs[0]
  const material = scope && install
    ? ASSEMBLIES[scope.assembly].parts.find(part => part.id === install.part)?.materials[install.material]
    : undefined
  return material?.conditionCopy?.installed?.label ?? material?.copy.label ?? 'Scope'
}

export function tradeFallbackLabel(trade: TradeSlug): string {
  const words = trade.replaceAll('-', ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}
