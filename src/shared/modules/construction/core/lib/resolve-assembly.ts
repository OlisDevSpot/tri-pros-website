import type { Assembly, ExistingConditions, PartCopy, PartDefinition, ResolvedPart, ScopeInstall } from '@/shared/modules/construction/core/types'

import { SCOPE_INSTALLS } from '@/shared/modules/construction/core/constants/scope-installs'

interface ResolveInput {
  existing: ExistingConditions
  proposedScopeIds: readonly string[]
  view: 'existing' | 'proposed'
}

function copyFor(part: PartDefinition, material: string | null, condition: ResolvedPart['condition']): PartCopy {
  if (material === null) {
    return part.absentCopy ?? { label: `No ${part.id.replaceAll('-', ' ')}`, detail: '' }
  }
  const definition = part.materials[material]
  return definition.conditionCopy?.[condition] ?? definition.copy
}

// One resolver for every assembly: parts, forms and copy are data, so a new assembly never adds a branch here.
export function resolveAssembly(assembly: Assembly, { existing, proposedScopeIds, view }: ResolveInput, installs: Partial<Record<string, ScopeInstall>> = SCOPE_INSTALLS): ResolvedPart[] {
  const installed = new Map<string, string>()
  if (view === 'proposed') {
    for (const scopeId of proposedScopeIds) {
      const entry = installs[scopeId]
      if (entry?.assembly !== assembly.id) {
        continue
      }
      for (const { part, material } of entry.installs) {
        const definition = assembly.parts.find(candidate => candidate.id === part)
        if (!definition) {
          throw new Error(`Scope ${scopeId} installs part "${part}", which assembly ${assembly.id} does not have`)
        }
        const materialDefinition = definition.materials[material]
        if (!materialDefinition) {
          throw new Error(`Scope ${scopeId} installs material "${material}" on part "${part}", which does not offer it`)
        }
        if (materialDefinition.forms && (existing.form === null || !materialDefinition.forms.includes(existing.form))) {
          throw new Error(`Scope ${scopeId} installs ${part} material "${material}", which cannot be built on a ${existing.form ?? 'unknown'} form`)
        }
        installed.set(part, material)
      }
    }
  }

  // A part the current form lacks (a ridge vent on a flat roof) is skipped on purpose, along with any install aimed at it.
  return assembly.parts
    .filter(part => !part.forms || (existing.form !== null && part.forms.includes(existing.form)))
    .map((part) => {
      const installedMaterial = installed.get(part.id)
      const material = installedMaterial ?? existing.parts[part.id]?.material ?? null
      const condition = installedMaterial ? 'installed' : existing.parts[part.id]?.condition ?? 'absent'
      const copy = copyFor(part, material, condition)
      const definition = material === null ? null : part.materials[material]
      return {
        id: part.id,
        group: part.group,
        role: part.role,
        material,
        condition,
        label: copy.label,
        detail: copy.detail,
        thermal: definition?.thermal ?? null,
        water: definition?.water ?? null,
      }
    })
}
