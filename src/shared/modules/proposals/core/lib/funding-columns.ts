import type { ProposalIncentiveRow } from '@/shared/db/schema'
import type { FundingData } from '@/shared/modules/proposals/core/schemas'

import { toCents } from '@/shared/modules/proposals/core/lib/financials'
import { incentiveRowsToDomain } from '@/shared/modules/proposals/incentives/lib/incentive-rows'

interface FundingSourceRow {
  startingTcpCents: number | null
  depositAmountCents: number | null
  cashInDealCents: number | null
  miscPriceCents: number | null
  incentives: ProposalIncentiveRow[]
}

export interface FundingColumns {
  startingTcpCents: number
  depositAmountCents: number | null
  cashInDealCents: number
  miscPriceCents: number | null
}

/**
 * THE only sanctioned way to build façade inputs from a server row
 *  (cents columns + incentive rows → flat dollars `FundingData`, derived
 *  JIT at the call site — Option 3 ruling 2026-07-27; NEVER materialized on
 *  the row). Takes the whole row-shape on purpose: hand-rolling this and
 *  forgetting `incentives` silently inflates finalTcp. Live RHF form state
 *  is the only other legitimate `FundingData` source.
 */
export function toFundingInputs(row: FundingSourceRow): FundingData {
  return {
    startingTcp: (row.startingTcpCents ?? 0) / 100,
    depositAmount: row.depositAmountCents == null ? null : row.depositAmountCents / 100,
    cashInDeal: (row.cashInDealCents ?? 0) / 100,
    ...(row.miscPriceCents == null ? {} : { miscPrice: row.miscPriceCents / 100 }),
    incentives: incentiveRowsToDomain(row.incentives),
  }
}

/**
 * Form dollars → column cents. Incentives are NOT here — they are rows
 *  (proposalService.incentives.replace).
 */
export function fundingDomainToColumns(
  data: Pick<FundingData, 'startingTcp' | 'depositAmount' | 'cashInDeal' | 'miscPrice'>,
): FundingColumns {
  return {
    startingTcpCents: toCents(data.startingTcp),
    depositAmountCents: data.depositAmount == null ? null : toCents(data.depositAmount),
    cashInDealCents: toCents(data.cashInDeal),
    miscPriceCents: data.miscPrice == null ? null : toCents(data.miscPrice),
  }
}
