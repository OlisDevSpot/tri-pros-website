'use client'

import type { EditorTool } from '@/features/trade-scenes/lib/create-layout-editor'

import { CONTROLS_CLASSES } from '@/features/trade-scenes/constants/controls-classes'
import { LAYOUT_EDITOR_COPY } from '@/features/trade-scenes/constants/layout-editor-copy'
import { useLayoutEditor, useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { FenceBrushRows } from '@/features/trade-scenes/ui/components/layout-editor/fence-brush-rows'
import { GroundBrushRows } from '@/features/trade-scenes/ui/components/layout-editor/ground-brush-rows'
import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group'

const TOOLS = ['ground', 'fence'] as const satisfies readonly EditorTool[]

interface BrushPickerProps {
  // A narrow stage scrolls each row sideways instead of wrapping it.
  narrow: boolean
}

export function BrushPicker({ narrow }: BrushPickerProps) {
  const editor = useLayoutEditorApi()
  const tool = useLayoutEditor(state => state.tool)
  const copy = LAYOUT_EDITOR_COPY.tool

  return (
    <section className="grid gap-2">
      <h3 className={CONTROLS_CLASSES.capsLabel}>{LAYOUT_EDITOR_COPY.brush.title}</h3>
      <ToggleGroup
        type="single"
        variant="segmented"
        size="sm"
        aria-label={copy.title}
        value={tool}
        onValueChange={(value) => {
          const next = TOOLS.find(t => t === value)
          // An open stroke belongs to the tool that began it: the preview would draw it in the other tool's colour and shape.
          if (next) {
            editor.setState({ tool: next, stroke: null })
          }
        }}
      >
        {TOOLS.map(t => <ToggleGroupItem key={t} value={t}>{copy[t]}</ToggleGroupItem>)}
      </ToggleGroup>
      {tool === 'ground' ? <GroundBrushRows narrow={narrow} /> : <FenceBrushRows narrow={narrow} />}
      <p className="text-xs text-muted-foreground">{tool === 'ground' ? LAYOUT_EDITOR_COPY.brush.hint : copy.hint}</p>
    </section>
  )
}
