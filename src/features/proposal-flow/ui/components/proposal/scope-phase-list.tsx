import type { ParsedSowPhase } from '@/features/proposal-flow/lib/parse-sow-section'

import { ScopePhaseRow } from '@/features/proposal-flow/ui/components/proposal/scope-phase-row'

interface Props {
  phases: ParsedSowPhase[]
  headHeight: number
}

export function ScopePhaseList({ phases, headHeight }: Props) {
  if (phases.length === 0) {
    return null
  }
  const steps = phases.reduce((sum, phase) => sum + phase.steps.length, 0)

  return (
    <section className="surface-well -mx-4 border-y border-border @min-[700px]/proposal:-mx-5">
      <div className="flex items-baseline justify-between gap-3 px-4 pt-3.5 pb-2.5 @min-[700px]/proposal:px-5 @min-[700px]/proposal:pt-4 @min-[700px]/proposal:pb-3">
        <h4 className="text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase">How we’ll do it</h4>
        <span className="text-sm font-bold whitespace-nowrap tabular-nums">{`${steps} ${steps === 1 ? 'step' : 'steps'} in ${phases.length} ${phases.length === 1 ? 'phase' : 'phases'}`}</span>
      </div>
      <ol className="*:border-t *:border-border">
        {phases.map((phase, i) => (
          // eslint-disable-next-line react/no-array-index-key -- phase titles repeat in real content
          <ScopePhaseRow key={i} phase={phase} index={i} headHeight={headHeight} />
        ))}
      </ol>
    </section>
  )
}
