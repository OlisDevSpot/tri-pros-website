import type { EfficiencyUpgradeId } from '@/shared/modules/construction/core/constants/efficiency-upgrades'
import type { TradeSlug } from '@/shared/modules/construction/core/constants/trade-slugs'

import { ASSEMBLIES } from '@/shared/modules/construction/core/constants/assemblies'
import { SCOPE_INSTALLS } from '@/shared/modules/construction/core/constants/scope-installs'

// Only a covering with a version for the upgrade can take it; a tile reset installs a covering but has none.
export function offersEfficiencyUpgrade(scopeIds: readonly string[], upgrade: EfficiencyUpgradeId): boolean {
  return scopeIds.some(scopeId => SCOPE_INSTALLS[scopeId]?.installs.some(install => install.swapsWith?.[upgrade] !== undefined) ?? false)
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
