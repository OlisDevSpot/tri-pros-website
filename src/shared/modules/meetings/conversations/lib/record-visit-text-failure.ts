import type { ScopedContext } from '@/shared/dal/server/types'
import type { MeetingMessage } from '@/shared/db/schema/meeting-messages'

import { dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { meetingMessageCrud } from '@/shared/modules/meetings/conversations/dal/server/crud'
import { getVisitMessageContext } from '@/shared/modules/meetings/conversations/dal/server/queries'
import { notificationService } from '@/shared/services/notification.service'

/** The text behind a visit message did not arrive. A summary that did not arrive means someone has to call. */
export async function recordVisitTextFailure(
  ctx: ScopedContext,
  message: Pick<MeetingMessage, 'id' | 'kind'> & { meetingId: string },
): Promise<MeetingMessage> {
  const failed = dalVerifySuccess(await meetingMessageCrud.update(ctx, { id: message.id, data: { status: 'failed', reason: null } }))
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
  return failed
}
