'use client'

import type { FundingChoice } from '@/features/proposal-flow/hooks/use-funding-choice'

import { InfoIcon, LockIcon } from 'lucide-react'

import { FINANCING_STARTS_AT, FUNDING_CLOSED_NOTE, FUNDING_LOCKED_NOTE, fundingSmallPrint } from '@/features/proposal-flow/constants/funding-copy'
import { useAssumedRate } from '@/features/proposal-flow/hooks/use-assumed-rate'
import { hasCents, pickMoneyFormat } from '@/features/proposal-flow/lib/money-format'
import { CashDownControl } from '@/features/proposal-flow/ui/components/proposal/cash-down-control'
import { FoldAway } from '@/features/proposal-flow/ui/components/proposal/fold-away'
import { LoanTermPicker } from '@/features/proposal-flow/ui/components/proposal/loan-term-picker'
import { PayAllCashSwitch } from '@/features/proposal-flow/ui/components/proposal/pay-all-cash-switch'
import { PaymentPanel } from '@/features/proposal-flow/ui/components/proposal/payment-panel'
import { RateRow } from '@/features/proposal-flow/ui/components/proposal/rate-row'

interface Props {
  choice: FundingChoice
}

export function PayCard({ choice }: Props) {
  const { allCash, canFinance, locked, loanShown, options, shownOption } = choice
  const assumed = useAssumedRate(shownOption, locked)
  const amounts = [choice.finalTcp, choice.deposit, choice.cash, choice.financed]
  const cents = hasCents(amounts)
  const format = pickMoneyFormat(amounts)
  // A loan appears only where one may be claimed: never on a frozen card with no term stored, and not once the terms
  // have loaded empty. While they load, their sections hold their final size.
  const loan = loanShown && (choice.optionsLoading || shownOption !== null)
  // The small print is about loans, so a frozen card that was paid in cash does not carry it. While the terms load it
  // holds the room of its longest wording.
  const smallPrint = loan && canFinance && !(locked && allCash)

  return (
    <div className="rounded-xl border border-border bg-card p-5 shadow-raised">
      <PayAllCashSwitch checked={allCash} disabled={locked || !canFinance} onCheckedChange={choice.setAllCash} />
      {locked && (
        <p className="mb-4 flex gap-2.5 rounded-lg bg-status-info-bg px-3.5 py-3 text-sm font-bold text-status-info-fg">
          <LockIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          {choice.closed ? FUNDING_CLOSED_NOTE : FUNDING_LOCKED_NOTE}
        </p>
      )}
      {!canFinance && allCash && <p className="mb-4 text-xs text-muted-foreground">{`${FINANCING_STARTS_AT}, so this project is paid in cash.`}</p>}
      <FoldAway open={!allCash}>
        <CashDownControl
          cash={choice.cash}
          deposit={choice.deposit}
          finalTcp={choice.finalTcp}
          stops={choice.stops}
          disabled={locked}
          cents={cents}
          format={format}
          onChange={choice.setCash}
        />
        {loan && <LoanTermPicker options={options} shown={shownOption} disabled={locked} onSelect={choice.selectOption} onSelectLoan={choice.selectLoanType} />}
        {loan && <RateRow shown={shownOption} assumed={assumed} disabled={locked} />}
      </FoldAway>
      {(allCash || loan) && (
        <PaymentPanel
          allCash={allCash}
          shown={shownOption}
          assumedRate={assumed.rate}
          finalTcp={choice.finalTcp}
          deposit={choice.deposit}
          cash={choice.cash}
          financed={choice.financed}
          cents={cents}
          format={format}
        />
      )}
      {smallPrint && (
        <p className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-2.5 px-0.5 text-sm text-muted-foreground">
          <InfoIcon className="mt-0.5 size-4" aria-hidden />
          {fundingSmallPrint(choice.optionsLoading || options.some(option => option.loanType === 'secured'))}
        </p>
      )}
    </div>
  )
}
