import type { ScopedContext } from '@/shared/dal/server/types'
import type { VoipMessage } from '@/shared/db/schema/voip-messages'

import { and, desc, eq, inArray, notInArray } from 'drizzle-orm'

import { permit } from '@/shared/dal/server/lib/permissions/permit'
import { db } from '@/shared/db'
import { voipConversations } from '@/shared/db/schema/voip-conversations'
import { voipMessages } from '@/shared/db/schema/voip-messages'
import { voipMessageServerSpec } from '@/shared/modules/voip/messages/server-spec'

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

export interface LastTexts {
  lastInbound: { body: string, at: string } | null
  lastOutbound: { at: string, status: VoipMessage['status'], failureReason: string | null } | null
}

/**
 * Each conversation's latest homeowner text and latest outbound text, in two reads. The outbound text's failure says
 * whether the number can take texts now. Unscoped: callers have checked the meetings or the conversation.
 */
export async function listLastTexts(conversationIds: string[]): Promise<Map<string, LastTexts>> {
  const lastTexts = new Map<string, LastTexts>(conversationIds.map(id => [id, { lastInbound: null, lastOutbound: null }]))
  if (conversationIds.length === 0) {
    return lastTexts
  }
  const latest = (direction: 'inbound' | 'outbound') => db
    .selectDistinctOn([voipMessages.conversationId], {
      conversationId: voipMessages.conversationId,
      body: voipMessages.body,
      at: voipMessages.createdAt,
      status: voipMessages.status,
      failureReason: voipMessages.failureReason,
    })
    .from(voipMessages)
    .where(and(inArray(voipMessages.conversationId, conversationIds), eq(voipMessages.direction, direction)))
    .orderBy(voipMessages.conversationId, desc(voipMessages.createdAt))
  const [inbound, outbound] = await Promise.all([latest('inbound'), latest('outbound')])
  for (const text of inbound) {
    lastTexts.get(text.conversationId)!.lastInbound = { body: text.body, at: text.at }
  }
  for (const text of outbound) {
    lastTexts.get(text.conversationId)!.lastOutbound = { at: text.at, status: text.status, failureReason: text.failureReason }
  }
  return lastTexts
}

/** The texts behind visit messages, by id. Unscoped: the caller has checked the meeting. */
export async function listTextsByIds(ids: string[]): Promise<Array<Pick<VoipMessage, 'id' | 'conversationId' | 'body' | 'status' | 'deliveredAt' | 'agentUserId'>>> {
  if (ids.length === 0) {
    return []
  }
  return db
    .select({
      id: voipMessages.id,
      conversationId: voipMessages.conversationId,
      body: voipMessages.body,
      status: voipMessages.status,
      deliveredAt: voipMessages.deliveredAt,
      agentUserId: voipMessages.agentUserId,
    })
    .from(voipMessages)
    .where(inArray(voipMessages.id, ids))
}

/** A conversation's newest texts, newest first. The caller's read rules decide whether its line's texts come back. */
export async function listConversationTexts(ctx: ScopedContext, input: { conversationId: string, limit: number }): Promise<VoipMessage[]> {
  return db
    .select()
    .from(voipMessages)
    .where(and(eq(voipMessages.conversationId, input.conversationId), permit(ctx, 'read', voipMessageServerSpec).sql))
    .orderBy(desc(voipMessages.createdAt))
    .limit(input.limit)
}
