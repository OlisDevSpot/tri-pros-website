import type { ProposalFormSchema } from '../schemas/form-schema'
import type { PortfolioMatch } from '@/shared/modules/projects/core/types'

export interface ProposalStep<P> {
  title: string
  shortLabel: string
  accessor: string
  description: string
  Component: (props: P) => React.ReactNode
}

/**
 * Partial form-state seed applied over `baseDefaultValues` (section-shallow).
 * Derived from `ProposalFormSchema` — never hand-mirrored.
 */
export interface OverrideProposalValues {
  priceDisplayMode?: ProposalFormSchema['priceDisplayMode']
  project?: Partial<ProposalFormSchema['project']>
  funding?: Partial<ProposalFormSchema['funding']>
}

export type ProposalContextTab = 'customer' | 'visit'

/** One card of the results carousel: a finished project and the trade it is filed under, when the catalog knows it. */
export interface ResultsCard {
  match: PortfolioMatch
  trade: string | null
}

/** A labelled run of carousel cards: the proposal's own trades first, then the crews' other work. */
export interface ResultsGroup {
  kind: 'same-trade' | 'other'
  label: string
  cards: ResultsCard[]
}
