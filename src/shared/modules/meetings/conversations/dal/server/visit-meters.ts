import type { VisitMeterDetail } from '@/shared/modules/meetings/conversations/types'

import { dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { getMainLineDid } from '@/shared/entities/voip-dids/dal/server/queries'
import { VISIT_PAGE_LIVE } from '@/shared/modules/meetings/conversations/constants/visit-page'
import { listMeetingConversations } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'
import { listChainMessages, listVisitMessageContextsByIds } from '@/shared/modules/meetings/conversations/dal/server/queries'
import { listPausedKinds } from '@/shared/modules/meetings/conversations/dal/server/settings'
import { deriveVisitMeter } from '@/shared/modules/meetings/conversations/lib/derive-visit-meter'
import { isVisitMessageEligible } from '@/shared/modules/meetings/conversations/lib/is-visit-message-eligible'
import { pickRecipientConversations } from '@/shared/modules/meetings/conversations/lib/pick-recipient-conversations'
import { planVisitMessages } from '@/shared/modules/meetings/conversations/lib/plan-visit-messages'
import { recipientVisitMessages } from '@/shared/modules/meetings/conversations/lib/recipient-visit-messages'
import { listLastTexts, listTextsByIds } from '@/shared/modules/voip/messages/dal/server/queries'

/**
 * The meter for each eligible meeting in a list, in a fixed number of batched reads. Ineligible meetings are absent.
 * Each meeting's own visit messages decide its strips, planned for its recipient's main-line conversation as the run
 * plans them; a reschedule chain would only change a "time changed" reason. Replies are read unscoped: callers gate on
 * `read VisitMessages`, which only roles that read the main line hold.
 */
export async function listVisitMeters(meetingIds: string[], now: Date): Promise<Map<string, VisitMeterDetail>> {
  const meters = new Map<string, VisitMeterDetail>()
  const contexts = (await listVisitMessageContextsByIds(meetingIds)).filter(context => isVisitMessageEligible(context.meeting, now))
  if (contexts.length === 0) {
    return meters
  }
  const ids = contexts.map(context => context.meeting.id)
  const [messages, pausedKinds, used, mainLine] = await Promise.all([
    listChainMessages(ids),
    listPausedKinds(),
    listMeetingConversations(ids),
    getMainLineDid(),
  ])
  const mainLineId = dalVerifySuccess(mainLine)?.id ?? null

  const plans = new Map(contexts.map((context) => {
    // One recipient today, so the meter follows the first, as the sheet's steps do.
    const recipient = mainLineId
      ? pickRecipientConversations(context, used.filter(row => row.meetingId === context.meeting.id), mainLineId)[0] ?? null
      : null
    const own = recipientVisitMessages(messages.filter(message => message.meetingId === context.meeting.id), recipient?.conversationId ?? null)
    const steps = planVisitMessages({
      meeting: { ...context.meeting, hasRep: context.rep != null },
      messages: own,
      contact: { hasPhone: recipient != null, doNotContact: context.customer?.doNotContact ?? false },
      pausedKinds,
      now,
    })
    return [context.meeting.id, { recipient, own, steps }] as const
  }))

  const plansList = [...plans.values()]
  const [lastTexts, summaryTexts] = await Promise.all([
    listLastTexts([...new Set(plansList.flatMap(plan => plan.recipient ? [plan.recipient.conversationId] : []))]),
    listTextsByIds(plansList.flatMap(plan => plan.own.flatMap(message => message.kind === 'visit_summary' && message.voipMessageId ? [message.voipMessageId] : []))),
  ])
  const textById = new Map(summaryTexts.map(text => [text.id, text]))

  for (const context of contexts) {
    const { recipient, own, steps } = plans.get(context.meeting.id)!
    const summary = steps.find(step => step.kind === 'visit_summary')
    const summaryRow = summary?.row
      ? own.find(message => message.kind === 'visit_summary' && message.createdAt === summary.row!.createdAt)
      : undefined
    const text = summaryRow?.voipMessageId ? textById.get(summaryRow.voipMessageId) : undefined
    const last = recipient ? lastTexts.get(recipient.conversationId) : undefined

    meters.set(context.meeting.id, deriveVisitMeter({
      summary: summaryRow && summary && (summary.state === 'sent' || summary.state === 'failed' || summary.state === 'sending')
        ? { status: summary.state === 'sending' ? 'pending' : summary.state, voipStatus: text?.status ?? null, at: text?.deliveredAt ?? summaryRow.createdAt }
        : null,
      firstPageOpenAt: null,
      visitPageLive: VISIT_PAGE_LIVE,
      homeownerConfirmedAt: context.meeting.homeownerConfirmedAt,
      homeownerConfirmedVia: context.meeting.homeownerConfirmedVia,
      confirmedAt: context.meeting.confirmedAt,
      lastInbound: last?.lastInbound ?? null,
      lastOutboundAt: last?.lastOutbound?.at ?? null,
      reminder: steps.find(step => step.kind === 'day_before_reminder') ?? null,
    }))
  }
  return meters
}
