import type { ScopedContext } from '@/shared/dal/server/types'
import type { VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitMessageContext } from '@/shared/modules/meetings/conversations/dal/server/queries'

import { publicUrl } from '@/shared/config/public-url'
import { ROOTS } from '@/shared/config/roots'
import { displayFirstName } from '@/shared/modules/meetings/conversations/lib/display-first-name'
import { buildVisitMessageVars, renderVisitMessage } from '@/shared/modules/meetings/conversations/lib/render-visit-message'
import { visitTextTemplate } from '@/shared/modules/meetings/conversations/lib/visit-text-template'
import { TWILIO_OPTED_OUT } from '@/shared/modules/voip/messages/constants/twilio-failure'
import { hasOutboundInConversation } from '@/shared/modules/voip/messages/dal/server/queries'
import { voipMessageService } from '@/shared/modules/voip/messages/service'

export interface VisitTextOutcome {
  status: 'sent' | 'failed' | 'skipped'
  /** Only when no text exists to say why; otherwise the text's own failure is the record. */
  reason: 'sms_disabled' | 'send_error' | null
  voipMessageId: string | null
}

export function visitLinkFor(meeting: Pick<VisitMessageContext['meeting'], 'id' | 'shareToken'>): string {
  return publicUrl(ROOTS.public.homeVisit(meeting.id, meeting.shareToken))
}

/**
 * Renders one visit text from the current wording and sends it into one of the meeting's conversations. The caller
 * records the outcome: the summary inserts its visit message, a run finishes its claim.
 */
export async function deliverVisitText(ctx: ScopedContext, input: {
  context: VisitMessageContext
  conversationId: string
  templateKey: VisitMessageTemplateKey
  bodies: Record<VisitMessageTemplateKey, string>
  mediaUrl?: string[]
  /** The staff member who sent it; absent for an automatic text. */
  agentUserId?: string | null
}): Promise<VisitTextOutcome> {
  const { meeting, customer, rep, coordinator } = input.context
  // The summary always carries the opt-out, so only the other texts need to know whether the conversation has one already.
  const stopLine = input.templateKey === 'visit_summary' || !(await hasOutboundInConversation({ conversationId: input.conversationId }))
  const body = renderVisitMessage(
    visitTextTemplate({ templateKey: input.templateKey, bodies: input.bodies, overrides: meeting.visitMessageOverridesJSON }),
    buildVisitMessageVars({
      customerName: customer?.name ?? null,
      specialistName: displayFirstName(rep),
      coordinatorName: displayFirstName(coordinator),
      scheduledFor: meeting.scheduledFor,
      visitLink: visitLinkFor(meeting),
      visitNote: meeting.visitNote,
    }),
    { stopLine },
  )

  const sent = await voipMessageService.sendToConversation(ctx, {
    conversationId: input.conversationId,
    body,
    mediaUrl: input.mediaUrl,
    agentUserId: input.agentUserId ?? null,
  })
  if (!sent.success) {
    console.error('[deliverVisitText] send refused', { meetingId: meeting.id, error: sent.error })
    // A refusal means texting is switched off (no 10DLC approval, or no dev override), not that this send broke.
    return { status: 'failed', reason: sent.error.type === 'precondition-failed' ? 'sms_disabled' : 'send_error', voipMessageId: null }
  }
  const { messageId, status, failureReason } = sent.data
  if (status === 'sent') {
    return { status: 'sent', reason: null, voipMessageId: messageId }
  }
  // Do-not-contact is a choice not to text, not a fault; either way the text row carries the code.
  if (failureReason === 'dnc' || failureReason === TWILIO_OPTED_OUT) {
    return { status: 'skipped', reason: null, voipMessageId: messageId }
  }
  return { status: 'failed', reason: null, voipMessageId: messageId }
}
