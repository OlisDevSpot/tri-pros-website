import type { VisitQuickState } from '@/shared/modules/meetings/conversations/constants/visit-quick-messages'
import type { VisitMessageVars } from '@/shared/modules/meetings/conversations/types'
import type { ConversationMessageItem } from '@/shared/modules/voip/conversations/types'
import type { QuickMessageContext } from '@/shared/modules/voip/quick-messages/types'

import { VISIT_QUICK_CHIP_COMMANDS } from '@/shared/modules/meetings/conversations/constants/visit-quick-messages'
import { VISIT_ONLY_FIELDS, VISIT_TEXT_FIELD_TOKENS } from '@/shared/modules/meetings/conversations/constants/visit-text-fields'

interface VisitQuickInput {
  /** False when no single customer owns the number. */
  hasCustomer: boolean
  visit: { confirmed: boolean } | null
  items: readonly ConversationMessageItem[]
}

export function emptyVisitMessageVars(firstName: string | null): VisitMessageVars {
  return { firstName: firstName ?? '', specialistName: null, coordinatorName: null, visitDate: '', visitTime: '', arrivalWindow: '', visitLink: '', visitNote: '' }
}

/** An unanswered homeowner text outranks the visit's own state. */
export function visitQuickState({ hasCustomer, visit, items }: VisitQuickInput): VisitQuickState {
  if (!hasCustomer) {
    return 'unknown_number'
  }
  if (!visit) {
    return 'no_visit'
  }
  if (items.at(-1)?.direction === 'inbound') {
    return 'waiting_reply'
  }
  return visit.confirmed ? 'confirmed' : 'unconfirmed'
}

/** What a conversation with this customer can fill, and which chips suit it. */
export function visitQuickContext(input: Omit<VisitQuickInput, 'visit'> & {
  customerFirstName: string | null
  visit: { vars: VisitMessageVars, confirmed: boolean } | null
}): QuickMessageContext<VisitMessageVars> {
  const state = visitQuickState(input)
  const noVisit = state === 'unknown_number' || state === 'no_visit'
  return {
    tokens: VISIT_TEXT_FIELD_TOKENS,
    vars: input.visit?.vars ?? emptyVisitMessageVars(input.customerFirstName),
    chipCommands: VISIT_QUICK_CHIP_COMMANDS[state],
    explainMissing: missing => noVisit && missing.some(token => VISIT_ONLY_FIELDS.includes(token.token))
      ? 'Needs a visit'
      : `Needs ${missing.map(token => token.label).join(' and ')}`,
  }
}
