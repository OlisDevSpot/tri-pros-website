import type { DalReturn, ScopedContext } from '@/shared/dal/server/types'
import type { VoipMessage } from '@/shared/db/schema/voip-messages'
import type { ConversationData, ConversationInput, ConversationListRow } from '@/shared/modules/voip/conversations/types'

import { dalDbOperation, dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { ThrowableDalError } from '@/shared/dal/server/types'
import { customerCrud } from '@/shared/entities/customers/dal/server/crud'
import { listUserNames } from '@/shared/entities/users/dal/server/queries'
import { voipConversationCrud } from '@/shared/modules/voip/conversations/dal/server/crud'
import { listConversationRows } from '@/shared/modules/voip/conversations/dal/server/queries'
import { buildConversationItems } from '@/shared/modules/voip/conversations/lib/build-conversation-items'
import { lineLabel } from '@/shared/modules/voip/conversations/lib/line-label'
import { textingStatus } from '@/shared/modules/voip/conversations/lib/texting-status'
import { listConversationTexts, listLastTexts } from '@/shared/modules/voip/messages/dal/server/queries'
import { CONVERSATION_TEXT_LIMIT } from '@/shared/modules/voip/messages/lib/constants'
import { voipDidsService } from '@/shared/services/voip/voip-dids.service'

/** Labels for the texts no person typed, by text id, from whoever knows what sent them. */
export type SystemLabelsFor = (textIds: string[]) => Promise<DalReturn<ReadonlyMap<string, string>>>

function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] || name
}

function isUndelivered(status: VoipMessage['status']): boolean {
  return status === 'failed' || status === 'undelivered'
}

export const voipConversationService = {
  ...voipConversationCrud,

  /** One conversation, oldest text first. The scoped read of the conversation is the permission check. */
  async get(ctx: ScopedContext, input: ConversationInput, systemLabelsFor: SystemLabelsFor): Promise<DalReturn<ConversationData>> {
    return dalDbOperation(async () => {
      const conversation = dalVerifySuccess(await voipConversationCrud.getById(ctx, { id: input.conversationId }))
      if (!conversation) {
        throw new ThrowableDalError({ type: 'not-found' })
      }
      // The scoped read above already proved the line is in reach; this read only fetches its label and number.
      const line = dalVerifySuccess(await voipDidsService.getDidByIdSystem(conversation.voipDidId))!
      const texts = (await listConversationTexts(ctx, { conversationId: conversation.id, limit: CONVERSATION_TEXT_LIMIT })).reverse()
      const [customer, labels, names, lastTexts] = await Promise.all([
        conversation.customerId ? customerCrud.getById(ctx, { id: conversation.customerId }) : Promise.resolve(null),
        systemLabelsFor(texts.flatMap(text => text.direction === 'outbound' && !text.agentUserId ? [text.id] : [])),
        listUserNames(texts.flatMap(text => text.agentUserId ? [text.agentUserId] : [])),
        listLastTexts([conversation.id]),
      ])
      const customerRow = customer ? dalVerifySuccess(customer) ?? null : null
      const nameById = dalVerifySuccess(names)
      const lastOutbound = lastTexts.get(conversation.id)?.lastOutbound ?? null

      return {
        conversationId: conversation.id,
        line: { id: line.id, label: lineLabel(line) },
        customer: customerRow ? { id: customerRow.id, firstName: firstNameOf(customerRow.name) } : null,
        items: buildConversationItems({
          messages: texts.map((text) => {
            const sender = text.agentUserId ? nameById.get(text.agentUserId) : undefined
            return {
              id: text.id,
              direction: text.direction,
              status: text.status,
              body: text.body,
              createdAt: text.createdAt,
              failureReason: text.failureReason,
              sentByFirstName: sender ? firstNameOf(sender.nickname ?? sender.name) || null : null,
            }
          }),
          systemLabels: dalVerifySuccess(labels),
        }),
        // A conversation always has its number and its line, so only an opt-out or the last text's failure blocks a reply.
        texting: textingStatus({
          hasPhone: true,
          hasConversation: true,
          doNotContact: customerRow?.dncOptedOutAt != null,
          lastOutboundFailure: lastOutbound && isUndelivered(lastOutbound.status) ? lastOutbound.failureReason : null,
        }),
      }
    })
  },

  /** A customer's conversations, as far as the caller's lines reach: main line first, then the newest last text. */
  async list(ctx: ScopedContext, input: { customerId: string }): Promise<DalReturn<ConversationListRow[]>> {
    return dalDbOperation(async () => listConversationRows(ctx, input))
  },
} as const

export type VoipConversationService = typeof voipConversationService
