'use client'

import type { SceneChangeSlot } from '@/features/trade-scenes/types'

import { CONTROLS_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { ModifyResultRow } from '@/features/trade-scenes/ui/components/controls/modify-result-row'

interface ModifyResultsProps {
  query: string
  results: readonly { slot: SceneChangeSlot, hit: string | null }[]
  // The change last applied from here, so its row flashes.
  applied: { id: string, count: number } | null
  onApply: (slot: SceneChangeSlot, value: string) => void
}

export function ModifyResults({ query, results, applied, onApply }: ModifyResultsProps) {
  if (results.length === 0) {
    return <p data-no-results className="py-4 text-xs text-muted-foreground">{CONTROLS_COPY.modify.noResults(query)}</p>
  }
  return (
    <div className="pt-3.5">
      {results.map(({ slot, hit }, index) => (
        <ModifyResultRow
          key={slot.id}
          slot={slot}
          hit={hit}
          lead={index === 0}
          flash={applied?.id === slot.id ? applied.count : 0}
          onApply={value => onApply(slot, value)}
        />
      ))}
    </div>
  )
}
