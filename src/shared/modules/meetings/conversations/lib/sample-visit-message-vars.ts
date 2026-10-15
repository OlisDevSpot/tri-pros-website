import type { VisitMessageVars } from '@/shared/modules/meetings/conversations/types'

import { VISIT_MESSAGE_TOKENS } from '@/shared/modules/meetings/conversations/constants/templates'

function sample(token: string): string {
  return VISIT_MESSAGE_TOKENS.find(candidate => candidate.token === token)?.sample ?? ''
}

/** The tokens' own samples as one visit, for previews that have no real visit behind them. */
export function sampleVisitMessageVars(): VisitMessageVars {
  return {
    firstName: sample('first_name'),
    coordinatorName: sample('coordinator_name'),
    specialistName: sample('specialist_name'),
    visitDate: sample('visit_date'),
    visitTime: sample('visit_time'),
    arrivalWindow: sample('arrival_window'),
    visitLink: sample('visit_link'),
    visitNote: '',
  }
}
