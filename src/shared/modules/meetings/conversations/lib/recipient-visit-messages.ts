import type { ChainVisitMessage } from '@/shared/modules/meetings/conversations/dal/server/queries'

/**
 * The visit messages that decide one recipient's steps: those recorded on its conversation, plus manual skips from any
 * of the visit's conversations, since a skip covers every recipient. No recipient has none.
 */
export function recipientVisitMessages(messages: ChainVisitMessage[], conversationId: string | null): ChainVisitMessage[] {
  if (conversationId === null) {
    return []
  }
  return messages.filter(message => message.conversationId === conversationId || (message.status === 'skipped' && message.reason === 'manual'))
}
