'use client'
// Step text repeats in real content, so index keys are the stable choice.
/* eslint-disable react/no-array-index-key */

import type { ParsedSowPhase } from '@/features/proposal-flow/lib/parse-sow-section'

import { useState } from 'react'

import { SCOPE_PHASE_STICKY_TOP_PX } from '@/features/proposal-flow/constants/scope-sticky'
import { useIsStuck } from '@/features/proposal-flow/hooks/use-is-stuck'
import { cn } from '@/shared/lib/utils'

interface Props {
  phase: ParsedSowPhase
  index: number
}

export function ScopePhaseRow({ phase, index }: Props) {
  const [title, setTitle] = useState<HTMLDivElement | null>(null)
  const stuck = useIsStuck(title, SCOPE_PHASE_STICKY_TOP_PX)

  return (
    <li className="grid @min-[700px]/proposal:grid-cols-[210px_minmax(0,1fr)] @min-[700px]/proposal:gap-6 @min-[700px]/proposal:px-5">
      {/* The title sticks under the part's bar while its steps pass, and the next phase pushes it out. On a phone it spans the well, so it carries the well's fill and its own padding; from 700px it holds its column beside the steps. A screen too short to spare the row pins nothing. */}
      <div
        ref={setTitle}
        className={cn(
          'sticky top-[calc(var(--scope-eyebrow-h)+var(--scope-part-bar-h))] z-1 grid grid-cols-[minmax(0,1fr)_auto] content-start gap-x-2.5 gap-y-0.5 bg-(--card) px-4 pt-3 pb-2 [@media(max-height:480px)]:static',
          // A short phone keeps the pinned rows inside what it can spare: tighter padding and a title of two lines at most.
          '@max-[699px]/proposal:[@media(max-height:700px)]:pt-2 @max-[699px]/proposal:[@media(max-height:700px)]:pb-1',
          '@min-[700px]/proposal:grid-cols-[auto_minmax(0,1fr)] @min-[700px]/proposal:self-start @min-[700px]/proposal:px-0 @min-[700px]/proposal:pt-4 @min-[700px]/proposal:pb-4.5',
          stuck && 'shadow-[0_1px_0_var(--border)] @min-[700px]/proposal:shadow-none',
        )}
      >
        {/* On a phone the number is a faint numeral at the top right, out of the title's way; from 700px it leads the title. */}
        <span className="col-start-2 row-span-2 row-start-1 text-2xl leading-none font-semibold tracking-[-0.015em] tabular-nums opacity-30 @min-[700px]/proposal:col-start-1 @min-[700px]/proposal:row-span-1 @min-[700px]/proposal:text-sm @min-[700px]/proposal:leading-6 @min-[700px]/proposal:tracking-normal @min-[700px]/proposal:text-primary @min-[700px]/proposal:opacity-100">
          {String(index + 1).padStart(2, '0')}
        </span>
        <b title={phase.title} className="col-start-1 row-start-1 leading-6 font-bold @max-[699px]/proposal:[@media(max-height:700px)]:line-clamp-2 @min-[700px]/proposal:col-start-2">{phase.title}</b>
        <small className="col-start-1 text-sm font-bold text-muted-foreground tabular-nums @min-[700px]/proposal:col-start-2">{`${phase.steps.length} ${phase.steps.length === 1 ? 'step' : 'steps'}`}</small>
      </div>
      <ul className="grid gap-2 px-4 pb-4 @min-[700px]/proposal:gap-2.25 @min-[700px]/proposal:px-0 @min-[700px]/proposal:pt-4 @min-[700px]/proposal:pb-4.5">
        {phase.steps.map((step, j) => (
          <li key={j} className="grid grid-cols-[10px_minmax(0,1fr)] gap-2 leading-[1.45] before:mt-2.25 before:size-1.25 before:rounded-full before:bg-border-strong before:content-[''] @min-[700px]/proposal:grid-cols-[18px_minmax(0,1fr)] @min-[700px]/proposal:gap-2.5 @min-[700px]/proposal:before:ml-1 @min-[700px]/proposal:before:size-1.5">
            {step}
          </li>
        ))}
      </ul>
    </li>
  )
}
