import type { MeetingConversationWithLine } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'

import { resolveVisitRecipients } from '@/shared/modules/meetings/conversations/lib/resolve-visit-recipients'

/** The conversations a visit texts now, from the ones it uses: each current recipient's main-line conversation. A moved number's stays as history. */
export function pickRecipientConversations(
  context: Parameters<typeof resolveVisitRecipients>[0],
  used: MeetingConversationWithLine[],
  mainLineId: string,
): MeetingConversationWithLine[] {
  const recipients = new Set(resolveVisitRecipients(context).map(recipient => recipient.remoteE164))
  return used.filter(row => row.voipDidId === mainLineId && recipients.has(row.remoteE164))
}
