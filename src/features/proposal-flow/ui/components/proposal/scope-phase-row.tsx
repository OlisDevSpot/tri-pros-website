// Step text repeats in real content, so index keys are the stable choice.
/* eslint-disable react/no-array-index-key */

import type { ParsedSowPhase } from '@/features/proposal-flow/lib/parse-sow-section'

interface Props {
  phase: ParsedSowPhase
  index: number
}

export function ScopePhaseRow({ phase, index }: Props) {
  return (
    <li className="grid gap-2.5 px-4 pt-3.5 pb-4 @min-[700px]/proposal:grid-cols-[210px_minmax(0,1fr)] @min-[700px]/proposal:gap-6 @min-[700px]/proposal:px-5 @min-[700px]/proposal:pt-4 @min-[700px]/proposal:pb-4.5">
      {/* On a phone the number is a faint numeral at the top right, out of the title's way; from 700px it leads the title. */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto] content-start gap-x-2.5 gap-y-0.5 @min-[700px]/proposal:grid-cols-[auto_minmax(0,1fr)]">
        <span className="col-start-2 row-span-2 row-start-1 text-2xl leading-none font-semibold tracking-[-0.015em] tabular-nums opacity-30 @min-[700px]/proposal:col-start-1 @min-[700px]/proposal:row-span-1 @min-[700px]/proposal:text-sm @min-[700px]/proposal:leading-6 @min-[700px]/proposal:tracking-normal @min-[700px]/proposal:text-primary @min-[700px]/proposal:opacity-100">
          {String(index + 1).padStart(2, '0')}
        </span>
        <b className="col-start-1 row-start-1 leading-6 font-bold @min-[700px]/proposal:col-start-2">{phase.title}</b>
        <small className="col-start-1 text-sm font-bold text-muted-foreground tabular-nums @min-[700px]/proposal:col-start-2">{`${phase.steps.length} ${phase.steps.length === 1 ? 'step' : 'steps'}`}</small>
      </div>
      <ul className="grid gap-2 @min-[700px]/proposal:gap-2.25">
        {phase.steps.map((step, j) => (
          <li key={j} className="grid grid-cols-[10px_minmax(0,1fr)] gap-2 leading-[1.45] before:mt-2.25 before:size-1.25 before:rounded-full before:bg-border-strong before:content-[''] @min-[700px]/proposal:grid-cols-[18px_minmax(0,1fr)] @min-[700px]/proposal:gap-2.5 @min-[700px]/proposal:before:ml-1 @min-[700px]/proposal:before:size-1.5">
            {step}
          </li>
        ))}
      </ul>
    </li>
  )
}
