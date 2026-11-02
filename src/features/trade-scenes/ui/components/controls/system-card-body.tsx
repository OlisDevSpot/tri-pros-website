'use client'

import type { ReactNode } from 'react'
import type { HomeSystemId, SceneChangeSlotId, TradeSceneInputs } from '@/features/trade-scenes/types'

import { CONTROLS_CLASSES } from '@/features/trade-scenes/constants/controls-classes'
import { CONTROLS_COPY, EFFICIENCY_UPGRADE_LABELS, PANEL_COPY, PART_LABELS, SCENE_VIEW_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { NO_CHANGE_CHOICE } from '@/features/trade-scenes/constants/scene-controls'
import { useApplySceneChange } from '@/features/trade-scenes/hooks/use-apply-scene-change'
import { useSceneTargets } from '@/features/trade-scenes/hooks/use-scene-targets'
import { currentYear } from '@/features/trade-scenes/lib/current-year'
import { sceneChangeSlots } from '@/features/trade-scenes/lib/scene-change-slots'
import { upgradeRowBlockedLine, upgradeRowState } from '@/features/trade-scenes/lib/upgrade-row-state'
import { upgradeRows } from '@/features/trade-scenes/lib/upgrade-rows'
import { ExistingChip } from '@/features/trade-scenes/ui/components/controls/existing-chip'
import { ProposedChip } from '@/features/trade-scenes/ui/components/controls/proposed-chip'
import { ShingleColors } from '@/features/trade-scenes/ui/components/panel/shingle-colors'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { cn } from '@/shared/lib/utils'

interface SystemCardBodyProps {
  system: HomeSystemId
}

// Today and the Tri Pros build, one row each. The side the scene is not showing dims, but its chips still work.
export function SystemCardBody({ system }: SystemCardBodyProps) {
  const state = useSceneInputs((inputs: TradeSceneInputs) => inputs)
  const targets = useSceneTargets()
  const applyChange = useApplySceneChange()
  const year = currentYear()
  const slots = sceneChangeSlots(state, targets, year)
  const slotOf = (id: SceneChangeSlotId) => slots.find(slot => slot.id === id)
  const facts = { property: state.property, materials: state.homeMaterials, year }
  const picks = state.proposedScopeIds
  const rows = upgradeRows(facts, picks, state.efficiencyUpgrades).find(entry => entry.id === system)?.rows ?? []
  // The materials the system's rows are made of, as far as the home has them; gutters rides with the roof.
  const materials = [...new Set(rows.flatMap(row => row.material === null ? [] : [row.material]))]
    .filter(id => targets.home[id] !== undefined)

  const existing = materials.flatMap(id => [
    <ExistingChip key={id} slot={slotOf(id)!} slots={slots} material={targets.home[id]!} />,
    ...id === 'roof' ? [<ExistingChip key="gutters" slot={slotOf('gutters')!} slots={slots} material={null} />] : [],
  ])

  // Inside the menu the colours line up with its header, and the line pill, which wraps at the menu's width, keeps a
  // radius that reads at two rows.
  const shingleColors = (
    <div className="px-1.5 pb-1.5 [&_[data-slot=toggle-group]]:rounded-[18px]">
      <ShingleColors />
    </div>
  )

  const proposed = rows.flatMap((row): ReactNode[] => {
    const id = `build:${row.part}` as const
    const label = PART_LABELS[row.part]
    const words = CONTROLS_COPY.systems.buildChips[row.part]
    if (row.blocked !== null) {
      const line = upgradeRowBlockedLine(row, facts, picks)!
      return [<ProposedChip key={id} id={id} kind="reason" label={label} text={words.add} reason={line.text} included={line.included} />]
    }
    const slot = slotOf(id)!
    const { holdsCoolRoof, holdsR8, installsCoolShingle } = upgradeRowState(row, picks, state.efficiencyUpgrades)
    const chips: ReactNode[] = [
      row.scopeIds.length === 1
        ? (
            <ProposedChip
              key={id}
              id={id}
              kind="toggle"
              text={slot.current === NO_CHANGE_CHOICE ? words.add : words.short(slot.options.find(option => option.value === slot.current)!.label)}
              on={slot.current !== NO_CHANGE_CHOICE}
              onToggle={() => applyChange(slot.change(slot.current === NO_CHANGE_CHOICE ? row.scopeIds[0] : NO_CHANGE_CHOICE))}
            />
          )
        : <ProposedChip key={id} id={id} kind="menu" label={label} add={words.add} short={words.short} slot={slot} extra={installsCoolShingle && shingleColors} />,
    ]
    const upgrade = (upgradeId: 'cool-roof' | 'r8-ducts', hint: string | null) => {
      const upgradeSlot = slotOf(`upgrade:${upgradeId}`)
      const key = `upgrade:${upgradeId}`
      if (upgradeSlot) {
        const on = upgradeSlot.current === 'on'
        return <ProposedChip key={key} id={key} kind="toggle" text={EFFICIENCY_UPGRADE_LABELS[upgradeId]} on={on} onToggle={() => applyChange(upgradeSlot.change(on ? 'off' : 'on'))} />
      }
      return hint === null ? null : <ProposedChip key={key} id={key} kind="reason" label={EFFICIENCY_UPGRADE_LABELS[upgradeId]} text={EFFICIENCY_UPGRADE_LABELS[upgradeId]} reason={hint} included={false} />
    }
    // The R-8 step comes only with new ducts, which the chip beside it already says.
    return [...chips, holdsCoolRoof && upgrade('cool-roof', PANEL_COPY.efficiencyUpgradeHints['cool-roof']), holdsR8 && upgrade('r8-ducts', null)]
  })

  const dimmed = state.view === 'existing' ? 'proposed' : 'existing'
  const sideRow = (side: 'existing' | 'proposed', chips: ReactNode) => (
    <div data-system-row={side} data-dimmed={dimmed === side || undefined} className="grid gap-1.5">
      <span className={CONTROLS_CLASSES.capsLabel}>{SCENE_VIEW_LABELS[side]}</span>
      <div
        className={cn(
          'flex flex-wrap items-center gap-1.5 *:transition-opacity *:duration-220 motion-reduce:*:transition-none',
          dimmed === side && '*:opacity-45 *:hover:opacity-85 *:focus-visible:opacity-85 *:data-[state=open]:opacity-85',
        )}
      >
        {chips}
      </div>
    </div>
  )

  return (
    <>
      {/* Only a home with no crawl space has nothing to show today. */}
      {sideRow('existing', existing.length === 0 ? <span className="text-xs text-muted-foreground">{CONTROLS_COPY.systems.noCrawlSpace}</span> : existing)}
      {sideRow('proposed', rows.length === 0 ? <span className="text-xs text-muted-foreground">{CONTROLS_COPY.systems.noneOnSlab}</span> : proposed)}
    </>
  )
}
