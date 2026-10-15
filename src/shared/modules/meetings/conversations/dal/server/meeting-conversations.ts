import type { SQL } from 'drizzle-orm'
import type { DbOrTx } from '@/shared/db'
import type { VisitMessageContext } from '@/shared/modules/meetings/conversations/dal/server/queries'

import { eq, inArray, sql } from 'drizzle-orm'

import { dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { db } from '@/shared/db'
import { customers } from '@/shared/db/schema/customers'
import { meetingConversations } from '@/shared/db/schema/meeting-conversations'
import { meetings } from '@/shared/db/schema/meetings'
import { voipConversations } from '@/shared/db/schema/voip-conversations'
import { getMainLineDid } from '@/shared/entities/voip-dids/dal/server/queries'
import { resolveVisitRecipients } from '@/shared/modules/meetings/conversations/lib/resolve-visit-recipients'
import { upsertConversation } from '@/shared/modules/voip/conversations/dal/server/mutations'

export interface MeetingConversationWithLine {
  meetingConversationId: string
  meetingId: string
  conversationId: string
  voipDidId: string
  remoteE164: string
}

/** Every conversation these meetings use, with its line and number. Unscoped: callers checked the meeting. */
export async function listMeetingConversations(meetingIds: string[]): Promise<MeetingConversationWithLine[]> {
  if (meetingIds.length === 0) {
    return []
  }
  return db
    .select({
      meetingConversationId: meetingConversations.id,
      meetingId: meetingConversations.meetingId,
      conversationId: meetingConversations.conversationId,
      voipDidId: voipConversations.voipDidId,
      remoteE164: voipConversations.remoteE164,
    })
    .from(meetingConversations)
    .innerJoin(voipConversations, eq(voipConversations.id, meetingConversations.conversationId))
    .where(inArray(meetingConversations.meetingId, meetingIds))
}

/** The ones a visit texts now: each current recipient's main-line conversation. A moved number's stays as history. */
export async function listRecipientConversations(context: VisitMessageContext, mainLineId: string): Promise<MeetingConversationWithLine[]> {
  const recipients = new Set(resolveVisitRecipients(context).map(recipient => recipient.remoteE164))
  const used = await listMeetingConversations([context.meeting.id])
  return used.filter(row => row.voipDidId === mainLineId && recipients.has(row.remoteE164))
}

/** The one writer of `meeting_conversations`. A row that exists is kept and still returns its id. */
export async function insertMeetingConversations(
  rows: Array<{ meetingId: string, conversationId: string }>,
  exec: DbOrTx = db,
): Promise<Array<{ meetingConversationId: string, meetingId: string, conversationId: string }>> {
  if (rows.length === 0) {
    return []
  }
  return exec
    .insert(meetingConversations)
    .values(rows)
    // A no-op update rather than DO NOTHING, so RETURNING includes the rows that already existed.
    .onConflictDoUpdate({ target: [meetingConversations.meetingId, meetingConversations.conversationId], set: { meetingId: sql`excluded.meeting_id` } })
    .returning({ meetingConversationId: meetingConversations.id, meetingId: meetingConversations.meetingId, conversationId: meetingConversations.conversationId })
}

/** A reschedule carries the visit's conversations to the replacement, inside the hand-off's transaction. */
export async function copyMeetingConversations(input: { fromMeetingId: string, toMeetingId: string }, exec: DbOrTx): Promise<void> {
  const used = await exec
    .select({ conversationId: meetingConversations.conversationId })
    .from(meetingConversations)
    .where(eq(meetingConversations.meetingId, input.fromMeetingId))
  await insertMeetingConversations(used.map(row => ({ meetingId: input.toMeetingId, conversationId: row.conversationId })), exec)
}

/**
 * Gives every meeting `where` matches its recipients' main-line conversations: one read of the main line, one conversation
 * per distinct number, one insert. Booking passes the meeting's id; a phone change and the migration add eligibility.
 */
export async function addRecipientConversations(where: SQL): Promise<void> {
  const mainLine = dalVerifySuccess(await getMainLineDid())
  if (!mainLine) {
    // A missing main line is a setup fault, not a reason to refuse a booking; the summary refuses later with its own message.
    console.error('[meeting conversations] no main line is configured; these meetings have no conversation to text')
    return
  }
  const matched = await db
    .select({ meetingId: meetings.id, phone: customers.phone })
    .from(meetings)
    .innerJoin(customers, eq(customers.id, meetings.customerId))
    .where(where)
  const conversationByNumber = new Map<string, string>()
  const rows: Array<{ meetingId: string, conversationId: string }> = []
  for (const { meetingId, phone } of matched) {
    for (const { remoteE164 } of resolveVisitRecipients({ customer: { phone } })) {
      let conversationId = conversationByNumber.get(remoteE164)
      if (!conversationId) {
        conversationId = (await upsertConversation({ voipDidId: mainLine.id, remoteE164 })).id
        conversationByNumber.set(remoteE164, conversationId)
      }
      rows.push({ meetingId, conversationId })
    }
  }
  await insertMeetingConversations(rows)
}
