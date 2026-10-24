import type { ScopedContext } from '@/shared/dal/server/types'
import type { MeetingMessage } from '@/shared/db/schema/meeting-messages'
import type { VisitTextOutcome } from '@/shared/modules/meetings/conversations/lib/deliver-visit-text'

import { dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { meetingMessageCrud } from '@/shared/modules/meetings/conversations/dal/server/crud'
import { recordVisitTextFailure } from '@/shared/modules/meetings/conversations/lib/record-visit-text-failure'
import { listTextsByIds } from '@/shared/modules/voip/messages/dal/server/queries'

/**
 * Writes a send's outcome onto its pending visit message. Twilio's failure callback can land before this write, when
 * the callback's lookup by text finds no visit message yet; the text's own status is the record then, so a sent
 * outcome is checked against it.
 */
export async function finishVisitMessage(
  ctx: ScopedContext,
  input: { message: Pick<MeetingMessage, 'id' | 'kind'> & { meetingId: string }, outcome: VisitTextOutcome },
): Promise<MeetingMessage> {
  const { message, outcome } = input
  const finished = dalVerifySuccess(await meetingMessageCrud.update(ctx, { id: message.id, data: outcome }))
  if (outcome.status !== 'sent' || !outcome.voipMessageId) {
    return finished
  }
  const [text] = await listTextsByIds([outcome.voipMessageId])
  if (text?.status === 'failed' || text?.status === 'undelivered') {
    await recordVisitTextFailure(message)
    return dalVerifySuccess(await meetingMessageCrud.getById(ctx, { id: message.id })) ?? finished
  }
  return finished
}
