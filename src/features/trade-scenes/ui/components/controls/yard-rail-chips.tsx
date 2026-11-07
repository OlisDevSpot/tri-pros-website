'use client'

import { YARD_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { useLayoutEditor, useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { useResolvedLayout } from '@/features/trade-scenes/contexts/resolved-layout-context'
import { yardBuildChanges } from '@/features/trade-scenes/lib/yard-picks'
import { presentYards } from '@/features/trade-scenes/lib/yards'
import { RailChip } from '@/features/trade-scenes/ui/components/controls/rail-chip'

// The Lot group's chips: the yards the lot has, a house built to a lot line leaving one out, each marked where the build
// changes it. Mounted only where the lot is data.
export function YardRailChips() {
  const resolved = useResolvedLayout()
  const editor = useLayoutEditorApi()
  const held = useLayoutEditor(state => state.yard)
  return presentYards(resolved.yards).map(yard => (
    <RailChip
      key={yard}
      id={yard}
      label={YARD_LABELS[yard]}
      changed={yardBuildChanges(resolved.layout, resolved.yards, yard)}
      pressed={held === yard}
      onPress={() => editor.setState(state => ({ yard: state.yard === yard ? null : yard, selected: null }))}
    />
  ))
}
