import type { VisitMessageVars } from '@/shared/modules/meetings/conversations/types'

import { formatBusinessClock, formatBusinessDay } from '@/shared/lib/business-time'
import { VISIT_MESSAGE_STOP_LINE, VISIT_MESSAGE_TOKENS } from '@/shared/modules/meetings/conversations/constants/templates'
import { formatArrivalWindow } from '@/shared/modules/meetings/core/lib/arrival-window'
import { renderMergeTemplate } from '@/shared/services/voip/lib/sms-merge-template'

export function buildVisitMessageVars(input: {
  customerName: string | null
  specialistName: string | null
  coordinatorName: string | null
  scheduledFor: string
  visitLink: string
  visitNote?: string | null
}): VisitMessageVars {
  return {
    firstName: input.customerName?.trim().split(/\s+/)[0] || 'there',
    specialistName: input.specialistName,
    coordinatorName: input.coordinatorName,
    visitDate: formatBusinessDay(input.scheduledFor),
    visitTime: formatBusinessClock(input.scheduledFor),
    arrivalWindow: formatArrivalWindow(input.scheduledFor),
    visitLink: input.visitLink,
    visitNote: (input.visitNote ?? '').replace(/\s+/g, ' ').trim(),
  }
}

/** A dropped section leaves doubled spaces and empty lines where it stood. */
export function tidyVisitText(text: string): string {
  return text
    .split('\n')
    .map(line => line.replace(/ {2,}/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function renderVisitMessage(body: string, vars: VisitMessageVars, options: { stopLine: boolean }): string {
  const rendered = tidyVisitText(renderMergeTemplate(body, VISIT_MESSAGE_TOKENS, vars))
  if (!options.stopLine) {
    return rendered
  }
  // Beside a closing "Reply YES..." it reads as one ask; after a signature it needs its own line.
  const lastLine = rendered.slice(rendered.lastIndexOf('\n') + 1)
  return `${rendered}${/^reply\b/i.test(lastLine) ? ' ' : '\n'}${VISIT_MESSAGE_STOP_LINE}`
}
