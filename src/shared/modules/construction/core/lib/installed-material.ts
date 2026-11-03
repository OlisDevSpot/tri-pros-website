import type { EfficiencyUpgradeId } from '@/shared/modules/construction/core/constants/efficiency-upgrades'
import type { ScopeId } from '@/shared/modules/construction/core/constants/scope-ids'
import type { PartMaterialDefinition, ScopeInstall } from '@/shared/modules/construction/core/types'

import { ASSEMBLIES } from '@/shared/modules/construction/core/constants/assemblies'
import { SCOPE_INSTALLS } from '@/shared/modules/construction/core/constants/scope-installs'

export function installedMaterialId(install: ScopeInstall['installs'][number], efficiencyUpgrades: readonly EfficiencyUpgradeId[]): string {
  return efficiencyUpgrades.flatMap(upgrade => install.swapsWith?.[upgrade] ?? []).at(0) ?? install.material
}

export function installedMaterial(scopeId: ScopeId, efficiencyUpgrades: readonly EfficiencyUpgradeId[]): PartMaterialDefinition {
  const entry = SCOPE_INSTALLS[scopeId]
  if (!entry) {
    throw new Error(`Scope ${scopeId} has no installs`)
  }
  const [install] = entry.installs
  const material = ASSEMBLIES[entry.assembly].parts.find(part => part.id === install.part)?.materials[installedMaterialId(install, efficiencyUpgrades)]
  if (!material) {
    throw new Error(`Scope ${scopeId} installs a material its assembly does not offer`)
  }
  return material
}
