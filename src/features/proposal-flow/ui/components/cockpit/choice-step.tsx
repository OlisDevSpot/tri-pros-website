'use client'

import { useCockpitOpen } from '@/features/proposal-flow/contexts/cockpit-open-context'
import { useProposalDocument } from '@/features/proposal-flow/contexts/proposal-document-context'
import { useGetProposal } from '@/features/proposal-flow/dal/client/queries/use-get-proposal'

import { displayFirstName } from '@/shared/lib/display-first-name'
import { CockpitStep } from './cockpit-step'
import { FundingChoiceTiles } from './funding-choice-tiles'

const CHOICE_POLL_MS = 15_000

export function ChoiceStep() {
  const { proposal, token } = useProposalDocument()
  const { open } = useCockpitOpen()
  // The homeowner's saves refresh only their own session, so while the agent watches, this read follows their device.
  useGetProposal(proposal.id, token, { refetchInterval: open ? CHOICE_POLL_MS : false })
  const first = displayFirstName({ name: proposal.customer?.name ?? '', nickname: null }) ?? ''

  return (
    <CockpitStep number={2} title={first ? `${first}’s choice` : 'The homeowner’s choice'} status="Updates live">
      <FundingChoiceTiles />
    </CockpitStep>
  )
}
