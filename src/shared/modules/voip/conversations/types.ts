import type { VoipMessageStatus } from '@/shared/constants/enums/voip'
import type { TextingBlockedReason } from '@/shared/modules/voip/conversations/constants/texting'

export interface ConversationInput { conversationId: string }

export type ConversationSource
  = | { type: 'homeowner' }
    | { type: 'staff', firstName: string }
    | { type: 'system', label: string }

export interface ConversationMessageItem {
  id: string
  direction: 'inbound' | 'outbound'
  source: ConversationSource
  body: string
  status: VoipMessageStatus
  at: string
  failureReason: string | null
}

export interface ConversationData {
  conversationId: string
  /** The line's label, or the formatted number when it has none. */
  line: { id: string, label: string }
  /** The conversation's own customer link; null for a number no single customer owns. */
  customer: { id: string, firstName: string } | null
  items: ConversationMessageItem[]
  texting: { ok: true } | { ok: false, reason: TextingBlockedReason }
}

/** One row of `voipRouter.conversations.list`: a conversation the viewer's lines reach. */
export interface ConversationListRow {
  conversationId: string
  line: { id: string, label: string }
  isMainLine: boolean
  messageCount: number
  lastMessageAt: string | null
}
