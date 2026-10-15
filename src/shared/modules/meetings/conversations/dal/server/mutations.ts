import type { MeetingMessage } from '@/shared/db/schema/meeting-messages'
import type { MeetingMessageKind, VisitMessageReason } from '@/shared/modules/meetings/conversations/constants/kinds'

import { db } from '@/shared/db'
import { meetingMessages } from '@/shared/db/schema/meeting-messages'

type AutomaticKind = Extract<MeetingMessageKind, 'day_before_reminder' | 'rep_confirmation'>

interface AutomaticRowInput {
  meetingConversationId: string
  kind: AutomaticKind
  forScheduledFor: string
}

/**
 * Claims an automatic send for one recipient and one visit time. Null means another delivery got there first: the
 * partial unique index is the only thing between at-least-once delivery and a double text.
 */
export async function claimAutomaticSend(input: AutomaticRowInput): Promise<MeetingMessage | null> {
  const [row] = await db
    .insert(meetingMessages)
    .values({ ...input, status: 'pending' })
    .onConflictDoNothing()
    .returning()
  return row ?? null
}

/** Records why a run did not send; null when a row for this recipient and time already exists. */
export async function recordAutomaticSkip(input: AutomaticRowInput & { reason: VisitMessageReason }): Promise<MeetingMessage | null> {
  const { reason, ...rest } = input
  const [row] = await db
    .insert(meetingMessages)
    .values({ ...rest, status: 'skipped', reason })
    .onConflictDoNothing()
    .returning()
  return row ?? null
}
