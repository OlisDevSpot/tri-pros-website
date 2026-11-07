'use client'

import { Toolbar } from 'radix-ui'

import { CONTROLS_CLASSES } from '@/features/trade-scenes/constants/controls-classes'
import { CONTROLS_COPY, YARD_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { useLayoutEditor, useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { useResolvedLayout } from '@/features/trade-scenes/contexts/resolved-layout-context'
import { yardBuildChanges } from '@/features/trade-scenes/lib/yard-picks'
import { presentYards } from '@/features/trade-scenes/lib/yards'

// The Lot group's chips: the yards the lot has, a house built to a lot line leaving one out, each marked where the build
// changes it. Mounted only where the lot is data.
export function YardRailChips() {
  const resolved = useResolvedLayout()
  const editor = useLayoutEditorApi()
  const held = useLayoutEditor(state => state.yard)
  return presentYards(resolved.yards).map((yard) => {
    const changed = yardBuildChanges(resolved.layout, resolved.yards, yard)
    return (
      <Toolbar.Button
        key={yard}
        data-rail-chip={yard}
        // The dot is drawn only; the name says it.
        aria-label={changed ? CONTROLS_COPY.systems.changedByBuild(YARD_LABELS[yard]) : undefined}
        aria-pressed={held === yard}
        onClick={() => editor.setState(state => ({ yard: state.yard === yard ? null : yard, selected: null }))}
        className={CONTROLS_CLASSES.railChip}
      >
        {changed && <span aria-hidden data-build-dot className="size-1.5 shrink-0 rounded-full bg-primary" />}
        {YARD_LABELS[yard]}
      </Toolbar.Button>
    )
  })
}
