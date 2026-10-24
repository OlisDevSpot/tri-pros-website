import type { VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { MeetingConversationWithLine } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'
import type { ChainVisitMessage, VisitMessageContext } from '@/shared/modules/meetings/conversations/dal/server/queries'
import type { VisitMessageOverrides } from '@/shared/modules/meetings/conversations/schemas/visit-message-overrides'
import type { VisitMessageStep, VisitMessageVars } from '@/shared/modules/meetings/conversations/types'

import { dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { SYSTEM_CONTEXT } from '@/shared/dal/server/types'
import { getRescheduleChain } from '@/shared/entities/meetings/dal/server/reschedule-chain'
import { getMainLineDid } from '@/shared/entities/voip-dids/dal/server/queries'
import { listMeetingConversations } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'
import { listChainMessages } from '@/shared/modules/meetings/conversations/dal/server/queries'
import { getTemplateBodies, listPausedKinds } from '@/shared/modules/meetings/conversations/dal/server/settings'
import { visitLinkFor } from '@/shared/modules/meetings/conversations/lib/deliver-visit-text'
import { displayFirstName } from '@/shared/modules/meetings/conversations/lib/display-first-name'
import { pickRecipientConversations } from '@/shared/modules/meetings/conversations/lib/pick-recipient-conversations'
import { planVisitMessages } from '@/shared/modules/meetings/conversations/lib/plan-visit-messages'
import { recipientVisitMessages } from '@/shared/modules/meetings/conversations/lib/recipient-visit-messages'
import { buildVisitMessageVars } from '@/shared/modules/meetings/conversations/lib/render-visit-message'

export interface VisitPlan {
  steps: VisitMessageStep[]
  /** Every visit message across the reschedule chain, each with its visit and conversation. */
  messages: ChainVisitMessage[]
  /** Every conversation this visit uses, with its line and number. */
  conversations: MeetingConversationWithLine[]
  /** Each current recipient's main-line conversation. The steps are planned for the first; a skip is recorded on each. */
  recipients: MeetingConversationWithLine[]
  bodies: Record<VisitMessageTemplateKey, string>
  overrides: VisitMessageOverrides | null
  vars: VisitMessageVars
}

/** Everything the sheet shows about one visit's texts, across its reschedule chain. The caller has already checked the meeting. */
export async function loadVisitPlan(context: VisitMessageContext, now: Date): Promise<VisitPlan> {
  const chain = await getRescheduleChain(SYSTEM_CONTEXT, { meetingId: context.meeting.id })
  const [messages, pausedKinds, bodies, conversations, mainLine] = await Promise.all([
    listChainMessages(chain.success ? chain.data : [context.meeting.id]),
    listPausedKinds(),
    getTemplateBodies(),
    listMeetingConversations([context.meeting.id]),
    getMainLineDid(),
  ])
  const mainLineId = dalVerifySuccess(mainLine)?.id ?? null
  const recipients = mainLineId ? pickRecipientConversations(context, conversations, mainLineId) : []
  const steps = planVisitMessages({
    meeting: { ...context.meeting, hasRep: context.rep != null },
    messages: recipientVisitMessages(messages, recipients[0]?.conversationId ?? null),
    contact: { hasPhone: recipients.length > 0, doNotContact: context.customer?.doNotContact ?? false },
    pausedKinds,
    now,
  })
  const vars = buildVisitMessageVars({
    customerName: context.customer?.name ?? null,
    specialistName: displayFirstName(context.rep),
    coordinatorName: displayFirstName(context.coordinator),
    scheduledFor: context.meeting.scheduledFor,
    visitLink: visitLinkFor(context.meeting),
    visitNote: context.meeting.visitNote,
  })
  return { steps, messages, conversations, recipients, bodies, overrides: context.meeting.visitMessageOverridesJSON, vars }
}
