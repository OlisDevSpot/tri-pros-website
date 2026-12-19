'use client'

import type { LoanType } from '@/shared/constants/enums'
import type { FinanceOption } from '@/shared/db/schema'

import { CheckIcon } from 'lucide-react'

import { LOAN_COPY, NO_PREPAYMENT_PENALTY } from '@/features/proposal-flow/constants/funding-copy'
import { longestTerm, offeredLoanTypes, termsOfLoan } from '@/features/proposal-flow/lib/loan-terms'
import { LoanTermTile } from '@/features/proposal-flow/ui/components/proposal/loan-term-tile'
import { RadioGroup } from '@/shared/components/ui/radio-group'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group'
import { cn } from '@/shared/lib/utils'

interface Props {
  options: FinanceOption[]
  /** The term on screen; its loan type is the one shown. Null only while the terms load. */
  shown: FinanceOption | null
  disabled: boolean
  onSelect: (optionId: number) => void
  onSelectLoan: (loanType: LoanType) => void
}

export function LoanTermPicker({ options, shown, disabled, onSelect, onSelectLoan }: Props) {
  const offered = offeredLoanTypes(options)

  // Radix radio values are strings; option ids are numbers.
  function select(next: string) {
    const option = options.find(o => String(o.id) === next)
    if (option) {
      onSelect(option.id)
    }
  }

  return (
    <div className="border-t border-border py-4">
      {/* As tall as the switch on a touch screen, so the row is the same height with one loan type as with two. */}
      <div className="flex min-h-11 items-center justify-between gap-3 pointer-coarse:min-h-12.5">
        <p className="text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase">Pick a term</p>
        {offered.length > 1 && shown && (
          <ToggleGroup
            type="single"
            variant="segmented"
            aria-label="Loan type"
            value={shown.loanType}
            disabled={disabled}
            // Radix sends '' when the pressed option is pressed again; one loan is always shown.
            onValueChange={next => next && onSelectLoan(next as LoanType)}
          >
            {offered.map(loanType => <ToggleGroupItem key={loanType} value={loanType} className="px-3.5 font-bold pointer-coarse:h-11">{LOAN_COPY[loanType].name}</ToggleGroupItem>)}
          </ToggleGroup>
        )}
      </div>
      <div className="mt-1 mb-3.5 grid gap-1 text-sm font-bold whitespace-nowrap text-muted-foreground @min-[700px]/proposal:flex @min-[700px]/proposal:items-center @min-[700px]/proposal:gap-0">
        <p className="flex items-center gap-1.5">
          <CheckIcon className="size-3.5" aria-hidden />
          {NO_PREPAYMENT_PENALTY}
        </p>
        {/* Every loan's line and every loan's tiles share one grid cell and cross-fade, so the cell is as tall as the
            tallest and nothing under it moves when the loan changes. */}
        <span className="hidden px-1.5 @min-[700px]/proposal:inline" aria-hidden>·</span>
        <div className="grid">
          {offered.length === 0 && <p className="col-start-1 row-start-1">&nbsp;</p>}
          {offered.map(loanType => (
            <p
              key={loanType}
              inert={loanType !== shown?.loanType}
              className={cn(
                'col-start-1 row-start-1 transition-[opacity,visibility] duration-200 motion-reduce:transition-none',
                loanType === shown?.loanType ? 'opacity-100' : 'invisible opacity-0',
              )}
            >
              {LOAN_COPY[loanType].line}
            </p>
          ))}
        </div>
      </div>
      <div className="grid">
        {offered.length === 0 && (
          <div className="col-start-1 row-start-1 grid grid-cols-3 gap-2" aria-hidden>
            {[0, 1, 2].map(i => <Skeleton key={i} className="h-15 rounded-xl @min-[700px]/proposal:h-17" />)}
          </div>
        )}
        {offered.map((loanType) => {
          const terms = termsOfLoan(options, loanType)
          const on = loanType === shown?.loanType
          return (
            <RadioGroup
              key={loanType}
              aria-label={`${LOAN_COPY[loanType].name} loan term`}
              inert={!on}
              value={on && shown ? String(shown.id) : ''}
              disabled={disabled}
              onValueChange={select}
              className={cn(
                'col-start-1 row-start-1 grid-cols-3 gap-2 transition-[opacity,translate,visibility] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none',
                on ? 'opacity-100' : 'invisible translate-y-2 opacity-0',
              )}
            >
              {terms.map(option => (
                <LoanTermTile key={option.id} option={option} checked={on && option.id === shown?.id} badged={option === longestTerm(terms)} disabled={disabled} />
              ))}
            </RadioGroup>
          )
        })}
      </div>
    </div>
  )
}
