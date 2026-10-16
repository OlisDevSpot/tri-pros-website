import type { MeetingMessage } from '@/shared/db/schema/meeting-messages'
import type { MeetingMessageKind, VisitMessageReason } from '@/shared/modules/meetings/conversations/constants/kinds'

import { and, eq, ne } from 'drizzle-orm'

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

/**
 * Marks a visit message failed unless it already is. Null means it already was: a failure can be reported by the
 * status callback and by the send's own re-check, and only the first may tell the office.
 */
export async function markVisitMessageFailed(id: string): Promise<MeetingMessage | null> {
  const [row] = await db
    .update(meetingMessages)
    .set({ status: 'failed', reason: null })
    .where(and(eq(meetingMessages.id, id), ne(meetingMessages.status, 'failed')))
    .returning()
  return row ?? null
}
