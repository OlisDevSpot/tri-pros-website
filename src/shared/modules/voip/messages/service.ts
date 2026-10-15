import type { DalReturn, ScopedContext } from '@/shared/dal/server/types'
import type { VoipMessage } from '@/shared/db/schema/voip-messages'
import type { TwilioFailureCode } from '@/shared/modules/voip/messages/constants/twilio-failure'
import type { MessageInstance, MessageListInstanceCreateOptions } from '@/shared/services/providers/twilio/types'

import env from '@/shared/config/server-env'
import { systemContext } from '@/shared/dal/server/lib/contexts'
import { dalDbOperation, dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { dalError, dalSuccess, ThrowableDalError } from '@/shared/dal/server/types'
import { voipConversationCrud } from '@/shared/modules/voip/conversations/dal/server/crud'
import { upsertConversation } from '@/shared/modules/voip/conversations/dal/server/mutations'
import { voipMessageCrud } from '@/shared/modules/voip/messages/dal/server/crud'
import { patchMessageStatusByProviderId, upsertInboundMessage } from '@/shared/modules/voip/messages/dal/server/mutations'
import { getLatestOutboundRemote } from '@/shared/modules/voip/messages/dal/server/queries'
import { twilioFailureCode } from '@/shared/modules/voip/messages/lib/twilio-failure'
import { twilioClient } from '@/shared/services/providers/twilio/client'
import { getVetting, VOIP_DEV_OVERRIDE_NUMBER } from '@/shared/services/providers/twilio/constants'
import { complianceService } from '@/shared/services/voip/compliance.service'
import { mapTwilioMessageStatus } from '@/shared/services/voip/lib/map-twilio-message-status'
import { voipDidsService } from '@/shared/services/voip/voip-dids.service'

// ---------------------------------------------------------------------------
// voipMessageService — orchestrates outbound SMS + inbound persistence +
// STOP-keyword opt-out + delivery-status callback patches.
//
// THIS FILE IS PURE ORCHESTRATION. Composes DAL + provider + compliance.
//
// see memory/feedback-services-orchestrate-dal-implements.md
// ---------------------------------------------------------------------------

const STATUS_CALLBACK_URL = `${env.VOIP_WEBHOOK_BASE_URL}/api/webhooks/twilio`

// STOP-keyword detector. Matches exact carrier-recognized opt-out keywords +
// common variants. Carriers auto-process these too — we run our own gate so
// the DNC flag lands regardless of which path Twilio takes.
const STOP_KEYWORD_REGEX = /^(?:STOP|STOPALL|UNSUBSCRIBE|END|QUIT|CANCEL|REMOVE|OPT[\s-]?OUT)$/i

export function isOptOutKeyword(body: string): boolean {
  return STOP_KEYWORD_REGEX.test(body.trim())
}

// Production is the deployment environment, not the build mode: preview deploys build in production mode too.
const isProduction = env.VERCEL_ENV === 'production'

interface SendOutboundInput {
  conversation: { id: string, remoteE164: string, lineE164: string }
  body: string
  /** Who sent it: the staff member, or null for an automatic text. */
  agentUserId: string | null
  mediaUrl?: string[]
}

interface SendToConversationInput {
  conversationId: string
  body: string
  /** The staff member who typed it; null for an automatic text. */
  agentUserId: string | null
  mediaUrl?: string[]
}

interface SendFromMainLineInput {
  remoteE164: string
  body: string
  mediaUrl?: string[]
  agentUserId?: string | null
}

interface SendSmsResult {
  messageId: string
  conversationId: string
  providerMessageId: string | null
  status: VoipMessage['status']
  failureReason: string | null
}

interface RecordInboundMessageInput {
  providerMessageId: string
  voipDidId: string
  remoteE164: string
  body: string
}

interface ApplyMessageStatusCallbackInput {
  providerMessageId: string
  /** Twilio's MessageStatus, unmapped. */
  twilioStatus: string
  errorCode?: number
  /** When the callback arrived; Twilio sends no event time. */
  at: string
}

interface ApplyMessageStatusCallbackResult {
  /** Null when Twilio's state has no word in the table. */
  status: VoipMessage['status'] | null
  rowsAffected: number
}

function buildTwilioMessageParams(input: {
  fromE164: string
  toE164: string
  body: string
  mediaUrl?: string[]
}): MessageListInstanceCreateOptions {
  return {
    from: input.fromE164,
    to: input.toE164,
    body: input.body,
    statusCallback: STATUS_CALLBACK_URL,
    ...(input.mediaUrl && input.mediaUrl.length > 0 ? { mediaUrl: input.mediaUrl } : {}),
  }
}

// Twilio's answer is the server's to record: a sender may create texts without being allowed to edit them.
const SEND_RESULT_CONTEXT = systemContext('derived:sms-send-result')

/**
 * The one path a text leaves on, whichever line it leaves from:
 *  1. Do-not-contact gate.
 *  2. 10DLC vetting check, production only.
 *  3. Dev override on the Twilio leg, fail-closed: outside production the number must be set.
 *  4. Persist the row as `queued`.
 *  5. Fire Twilio and patch the row.
 */
async function sendOutbound(ctx: ScopedContext, input: SendOutboundInput): Promise<DalReturn<SendSmsResult>> {
  const allowed = await complianceService.canOutboundTo(input.conversation.remoteE164)
  if (!allowed) {
    const failureReason = 'dnc'
    const inserted = await voipMessageCrud.create(ctx, {
      conversationId: input.conversation.id,
      body: input.body,
      direction: 'outbound',
      status: 'failed',
      failureReason,
      agentUserId: input.agentUserId,
    })
    if (!inserted.success) {
      return inserted
    }
    return dalSuccess({
      messageId: inserted.data.id,
      conversationId: input.conversation.id,
      providerMessageId: null,
      status: 'failed' as const,
      failureReason,
    })
  }

  if (isProduction && !getVetting().tenDlcCampaignSid) {
    return dalError({
      type: 'precondition-failed',
      reason: '10DLC campaign approval pending: outbound SMS is disabled in production.',
    })
  }

  // The dev database is a copy of production with real customer phones, so outside production
  // a text goes to one configured number or does not go.
  if (!isProduction && !VOIP_DEV_OVERRIDE_NUMBER) {
    return dalError({
      type: 'precondition-failed',
      reason: 'VOIP_DEV_OVERRIDE_NUMBER is not set. Outside production every text goes to that number, so nothing was sent.',
    })
  }
  const dialTarget = VOIP_DEV_OVERRIDE_NUMBER ?? input.conversation.remoteE164

  const created = await voipMessageCrud.create(ctx, {
    conversationId: input.conversation.id,
    body: input.body,
    direction: 'outbound',
    status: 'queued',
    agentUserId: input.agentUserId,
  })
  if (!created.success) {
    return created
  }
  const messageRow = created.data

  let twilioMessage: MessageInstance
  try {
    twilioMessage = await twilioClient.sendMessage(
      buildTwilioMessageParams({
        fromE164: input.conversation.lineE164,
        toE164: dialTarget,
        body: input.body,
        mediaUrl: input.mediaUrl,
      }),
    )
  }
  catch (e) {
    const errorCode = twilioFailureCode(e)
    const patched = await voipMessageCrud.update(SEND_RESULT_CONTEXT, {
      id: messageRow.id,
      data: { status: 'failed', failureReason: errorCode },
    })
    if (!patched.success) {
      return patched
    }
    return dalSuccess({
      messageId: messageRow.id,
      conversationId: input.conversation.id,
      providerMessageId: null,
      status: 'failed' as const,
      failureReason: errorCode,
    })
  }

  const patched = await voipMessageCrud.update(SEND_RESULT_CONTEXT, {
    id: messageRow.id,
    data: {
      providerMessageId: twilioMessage.sid,
      status: 'sent',
      sentAt: new Date().toISOString(),
    },
  })
  if (!patched.success) {
    // Twilio accepted the message; the row is what is stale. Returning the send as failed would invite a second text.
    console.error('[voip-messages] sent, but the row patch failed', { messageId: messageRow.id, sid: twilioMessage.sid, error: patched.error })
  }
  return dalSuccess({
    messageId: messageRow.id,
    conversationId: input.conversation.id,
    providerMessageId: twilioMessage.sid,
    status: 'sent' as const,
    failureReason: null,
  })
}

function createVoipMessageService() {
  return {
    /** A text into a conversation the sender reaches: the conversation's line decides, through the line rules. */
    sendToConversation: async (ctx: ScopedContext, input: SendToConversationInput): Promise<DalReturn<SendSmsResult>> => {
      return dalDbOperation(async () => {
        const conversation = dalVerifySuccess(await voipConversationCrud.getById(ctx, { id: input.conversationId }))
        if (!conversation) {
          throw new ThrowableDalError({ type: 'not-found' })
        }
        // The scoped read above already proved the line is in reach; this read only fetches its number.
        const line = dalVerifySuccess(await voipDidsService.getDidByIdSystem(conversation.voipDidId))!
        return dalVerifySuccess(await sendOutbound(ctx, {
          conversation: { id: conversation.id, remoteE164: conversation.remoteE164, lineE164: line.e164 },
          body: input.body,
          agentUserId: input.agentUserId,
          mediaUrl: input.mediaUrl,
        }))
      })
    },

    sendFromMainLine: async (ctx: ScopedContext, input: SendFromMainLineInput): Promise<DalReturn<SendSmsResult>> => {
      return dalDbOperation(async () => {
        const mainLine = dalVerifySuccess(await voipDidsService.getMainLineDid())
        if (!mainLine) {
          throw new ThrowableDalError({ type: 'precondition-failed', reason: 'No main line is configured. Flag one DID as the main line first.' })
        }
        const conversation = await upsertConversation({ voipDidId: mainLine.id, remoteE164: input.remoteE164 })
        return dalVerifySuccess(await sendOutbound(ctx, {
          conversation: { id: conversation.id, remoteE164: conversation.remoteE164, lineE164: mainLine.e164 },
          body: input.body,
          agentUserId: input.agentUserId ?? null,
          mediaUrl: input.mediaUrl,
        }))
      })
    },

    /**
     * Who a text really came from. Outside production every send dials the override phone, so a text from it answers
     * whichever number this line texted last; without this every dev reply lands on the customer who owns that phone.
     */
    resolveInboundSender: async (input: { from: string, voipDidId: string | null }): Promise<string> => {
      if (isProduction || !VOIP_DEV_OVERRIDE_NUMBER || input.from !== VOIP_DEV_OVERRIDE_NUMBER || !input.voipDidId) {
        return input.from
      }
      return (await getLatestOutboundRemote({ voipDidId: input.voipDidId })) ?? input.from
    },

    /** The conversation first, then the text, so a stored text always has its conversation. */
    recordInboundMessage: async (
      _ctx: ScopedContext,
      input: RecordInboundMessageInput,
    ): Promise<DalReturn<VoipMessage & { inserted: boolean }>> => {
      return dalDbOperation(async () => {
        const conversation = await upsertConversation({ voipDidId: input.voipDidId, remoteE164: input.remoteE164 })
        return dalVerifySuccess(await upsertInboundMessage({ providerMessageId: input.providerMessageId, conversationId: conversation.id, body: input.body }))
      })
    },

    /** Maps Twilio's state onto the table's and never moves a message backwards. */
    applyStatusCallback: async (
      _ctx: ScopedContext,
      input: ApplyMessageStatusCallbackInput,
    ): Promise<DalReturn<ApplyMessageStatusCallbackResult>> => {
      const status = mapTwilioMessageStatus(input.twilioStatus)
      if (!status) {
        return dalSuccess({ status: null, rowsAffected: 0 })
      }
      const terminalFailure = status === 'failed' || status === 'undelivered'
      const patched = await patchMessageStatusByProviderId({
        providerMessageId: input.providerMessageId,
        status,
        deliveredAt: status === 'delivered' ? input.at : undefined,
        failedAt: terminalFailure ? input.at : undefined,
        failureReason: terminalFailure ? (`twilio:${input.errorCode ?? 'unknown'}` satisfies TwilioFailureCode) : undefined,
      })
      if (!patched.success) {
        return patched
      }
      return dalSuccess({ status, rowsAffected: patched.data.rowsAffected })
    },

    getMessageById: (
      ctx: ScopedContext,
      messageId: string,
    ): Promise<DalReturn<VoipMessage | undefined>> => {
      return voipMessageCrud.getById(ctx, { id: messageId })
    },
  }
}

export const voipMessageService = createVoipMessageService()
