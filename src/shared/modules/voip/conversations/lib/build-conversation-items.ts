import type { VoipMessage } from '@/shared/db/schema/voip-messages'
import type { ConversationMessageItem, ConversationSource } from '@/shared/modules/voip/conversations/types'

import { CONVERSATION_SYSTEM_LABEL_AUTOMATIC } from '@/shared/modules/voip/conversations/constants/conversation-copy'

export interface ConversationTextRow {
  id: string
  direction: 'inbound' | 'outbound'
  status: VoipMessage['status']
  body: string
  createdAt: string
  failureReason: string | null
  sentByFirstName: string | null
}

function sourceOf(text: ConversationTextRow, systemLabel: string | undefined): ConversationSource {
  if (text.direction === 'inbound') {
    return { type: 'homeowner' }
  }
  if (text.sentByFirstName) {
    return { type: 'staff', firstName: text.sentByFirstName }
  }
  return { type: 'system', label: systemLabel ?? CONVERSATION_SYSTEM_LABEL_AUTOMATIC }
}

/**
 * A conversation's texts, oldest first; texts with the same instant keep the database's order. `systemLabels` names
 * the texts no person typed, by text id. The caller supplies it, so VoIP never knows what sent them.
 */
export function buildConversationItems(input: { messages: ConversationTextRow[], systemLabels: ReadonlyMap<string, string> }): ConversationMessageItem[] {
  return input.messages
    .map(text => ({
      id: text.id,
      direction: text.direction,
      source: sourceOf(text, input.systemLabels.get(text.id)),
      body: text.body,
      status: text.status,
      at: text.createdAt,
      failureReason: text.failureReason,
    }))
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
}
