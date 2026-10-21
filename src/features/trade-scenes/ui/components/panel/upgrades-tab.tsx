'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { AssemblyId } from '@/shared/modules/construction/core/constants/assembly-ids'

import { useId } from 'react'

import { ASSEMBLY_KITS } from '@/features/trade-scenes/constants/assembly-kits'
import { ASSEMBLY_LABELS, PANEL_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { ScopeChips } from '@/features/trade-scenes/ui/components/panel/scope-chips'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'

// Every assembly the home can open offers its work here, whichever one is zoomed.
const KIT_ASSEMBLIES = Object.keys(ASSEMBLY_KITS) as AssemblyId[]

export function UpgradesTab() {
  const view = useSceneInputs((state: TradeSceneInputs) => state.view)
  const headingId = useId()

  return (
    <div className="grid gap-6">
      {view === 'existing' && <p className="text-sm text-muted-foreground">{PANEL_COPY.workHint}</p>}
      {KIT_ASSEMBLIES.map(assemblyId => (
        <section key={assemblyId} aria-labelledby={`${headingId}-${assemblyId}`} className="grid gap-3">
          <h2 id={`${headingId}-${assemblyId}`} className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{ASSEMBLY_LABELS[assemblyId]}</h2>
          <ScopeChips assemblyId={assemblyId} />
        </section>
      ))}
    </div>
  )
}
