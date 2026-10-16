import type { MeetingMessage } from '@/shared/db/schema/meeting-messages'

import { markVisitMessageFailed } from '@/shared/modules/meetings/conversations/dal/server/mutations'
import { getVisitMessageContext } from '@/shared/modules/meetings/conversations/dal/server/queries'
import { notificationService } from '@/shared/services/notification.service'

/** The text behind a visit message did not arrive. A summary that did not arrive means someone has to call. */
export async function recordVisitTextFailure(
  message: Pick<MeetingMessage, 'id' | 'kind'> & { meetingId: string },
): Promise<void> {
  if (!await markVisitMessageFailed(message.id)) {
    return
  }
  if (message.kind === 'visit_summary') {
    const context = await getVisitMessageContext(message.meetingId)
    if (context) {
      await notificationService.notifyVisitTextFailed({
        meetingId: message.meetingId,
        customerName: context.customer?.name ?? 'the homeowner',
        scheduledFor: context.meeting.scheduledFor,
      })
    }
  }
}
