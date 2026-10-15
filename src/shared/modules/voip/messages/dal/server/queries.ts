import { and, desc, eq, notInArray } from 'drizzle-orm'

import { db } from '@/shared/db'
import { voipConversations } from '@/shared/db/schema/voip-conversations'
import { voipMessages } from '@/shared/db/schema/voip-messages'

/** Whether this conversation has ever reached the number: the first text that arrives carries the opt-out line, and a failed send never arrived. */
export async function hasOutboundInConversation(input: { conversationId: string }): Promise<boolean> {
  const [row] = await db
    .select({ id: voipMessages.id })
    .from(voipMessages)
    .where(and(
      eq(voipMessages.conversationId, input.conversationId),
      eq(voipMessages.direction, 'outbound'),
      notInArray(voipMessages.status, ['failed', 'undelivered']),
    ))
    .limit(1)
  return row !== undefined
}

export async function hasOutboundOnLine(input: { voipDidId: string, remoteE164: string }): Promise<boolean> {
  const [conversation] = await db
    .select({ id: voipConversations.id })
    .from(voipConversations)
    .where(and(eq(voipConversations.voipDidId, input.voipDidId), eq(voipConversations.remoteE164, input.remoteE164)))
  return conversation ? hasOutboundInConversation({ conversationId: conversation.id }) : false
}

/** The number this line last texted, counting only sends that reached a carrier. */
export async function getLatestOutboundRemote(input: { voipDidId: string }): Promise<string | null> {
  const [row] = await db
    .select({ remoteE164: voipConversations.remoteE164 })
    .from(voipMessages)
    .innerJoin(voipConversations, eq(voipConversations.id, voipMessages.conversationId))
    .where(and(
      eq(voipConversations.voipDidId, input.voipDidId),
      eq(voipMessages.direction, 'outbound'),
      notInArray(voipMessages.status, ['queued', 'failed', 'undelivered']),
    ))
    .orderBy(desc(voipMessages.createdAt))
    .limit(1)
  return row?.remoteE164 ?? null
}
