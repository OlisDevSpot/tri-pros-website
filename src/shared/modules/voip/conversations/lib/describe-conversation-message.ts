import type { ConversationMessageItem, ConversationSource } from '@/shared/modules/voip/conversations/types'

import { formatBusinessClock } from '@/shared/lib/business-time'
import { twilioFailureCopy } from '@/shared/modules/voip/messages/lib/describe-twilio-failure'

export function messageHeader(source: ConversationSource): string | null {
  switch (source.type) {
    case 'system':
      return source.label
    case 'staff':
      return source.firstName
    case 'homeowner':
      return null
  }
}

export function messageFooter(item: ConversationMessageItem): { text: string, failed: boolean } {
  const time = formatBusinessClock(item.at)
  if (item.direction === 'inbound') {
    return { text: time, failed: false }
  }
  switch (item.status) {
    case 'delivered':
      return { text: `${time} · Delivered`, failed: false }
    case 'sent':
      return { text: `${time} · Sent`, failed: false }
    case 'failed':
    case 'undelivered':
      return { text: `${time} · Not delivered: ${twilioFailureCopy(item.failureReason)}`, failed: true }
    default:
      return { text: 'Sending…', failed: false }
  }
}

export function emptyConversationCopy(firstName: string | null): string {
  return `No texts with ${firstName ?? 'this number'} yet.`
}
