'use client'

import type { LayoutEditorState } from '@/features/trade-scenes/lib/create-layout-editor'

import { CONTROLS_CLASSES } from '@/features/trade-scenes/constants/controls-classes'
import { LAYOUT_EDITOR_COPY } from '@/features/trade-scenes/constants/layout-editor-copy'
import { useLayoutEditor, useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group'

const MODES = ['orbit', 'draw'] as const satisfies readonly LayoutEditorState['mode'][]

export function LayoutModeToggle() {
  const editor = useLayoutEditorApi()
  const mode = useLayoutEditor(state => state.mode)
  const copy = LAYOUT_EDITOR_COPY.mode

  return (
    <section className="grid gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className={CONTROLS_CLASSES.capsLabel}>{copy.title}</h3>
        <span className="text-xs text-muted-foreground">{copy.hint}</span>
      </div>
      <ToggleGroup
        type="single"
        variant="segmented"
        size="sm"
        aria-label={copy.title}
        value={mode}
        onValueChange={(value) => {
          const next = MODES.find(m => m === value)
          if (next) {
            editor.setState({ mode: next })
          }
        }}
      >
        {MODES.map(m => <ToggleGroupItem key={m} value={m}>{copy[m]}</ToggleGroupItem>)}
      </ToggleGroup>
    </section>
  )
}
