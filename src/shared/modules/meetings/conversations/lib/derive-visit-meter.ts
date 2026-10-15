import type { VisitMeter, VisitMeterDetail, VisitMeterFacts } from '@/shared/modules/meetings/conversations/types'

function textedFrom(summary: VisitMeterFacts['summary']): VisitMeter['texted'] {
  if (!summary) {
    return 'not_sent'
  }
  if (summary.status === 'failed' || summary.voipStatus === 'failed' || summary.voipStatus === 'undelivered') {
    return 'failed'
  }
  // Many carriers never return a delivery receipt, so a text Twilio handed on (`sent`) counts as delivered.
  if (summary.status === 'pending' || summary.voipStatus === 'queued') {
    return 'sending'
  }
  return 'delivered'
}

function reminderFrom(reminder: VisitMeterFacts['reminder']): VisitMeter['nextReminder'] {
  if (!reminder) {
    return null
  }
  if (reminder.state === 'skipped') {
    return 'skipped'
  }
  if ((reminder.state === 'scheduled' || reminder.state === 'due') && reminder.plannedFor) {
    return reminder.skipReason ? 'skipped' : { at: reminder.plannedFor }
  }
  return null
}

/** The meter from one meeting's facts. Pure, so the list query and the visit sheet read the same answer. */
export function deriveVisitMeter(facts: VisitMeterFacts): VisitMeterDetail {
  const texted = textedFrom(facts.summary)
  // A homeowner confirmation from before the page recorded its channel can only have come from the page.
  const confirmed = facts.homeownerConfirmedAt
    ? { via: facts.homeownerConfirmedVia ?? 'in_app', at: facts.homeownerConfirmedAt }
    : facts.confirmedAt ? { via: 'office' as const, at: facts.confirmedAt } : null
  const reply = facts.lastInbound
  const unanswered = reply !== null && (facts.lastOutboundAt === null || Date.parse(reply.at) > Date.parse(facts.lastOutboundAt))

  return {
    texted,
    textedAt: texted === 'delivered' ? facts.summary?.at ?? null : null,
    opened: facts.firstPageOpenAt !== null,
    openedAt: facts.firstPageOpenAt,
    visitPageLive: facts.visitPageLive,
    confirmed,
    waitingReply: unanswered ? { text: reply.body, at: reply.at } : null,
    nextReminder: reminderFrom(facts.reminder),
  }
}
