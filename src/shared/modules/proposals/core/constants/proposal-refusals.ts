import type { MoveForwardRefusal } from '@/shared/modules/proposals/core/lib/proposal-lock'

// Reasons the proposal DAL and service give when they refuse a write; the client matches on them.
export const PROPOSAL_REFUSALS = {
  frozen: 'proposal_frozen',
  invalidCashDown: 'invalid_cash_down',
  depositOverCap: 'deposit_over_cap',
  notSendable: 'proposal_not_sendable',
  customerEmailMissing: 'customer_email_missing',
} as const

// Shown to the homeowner as they are, so each is a whole sentence.
export const MOVE_FORWARD_REFUSAL_COPY = {
  signed: 'This agreement has already been signed.',
  approved: 'This proposal is already approved. Your consultant will call you about the next steps.',
  declined: 'This proposal is no longer active. Please contact your consultant about an updated proposal.',
} as const satisfies Record<MoveForwardRefusal, string>
