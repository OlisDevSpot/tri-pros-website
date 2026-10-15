import type { ScopedContext } from '@/shared/dal/server/types'
import type { VoipConversation } from '@/shared/db/schema/voip-conversations'
import type { ConversationListRow } from '@/shared/modules/voip/conversations/types'

import { and, count, desc, eq, inArray, max, sql } from 'drizzle-orm'

import { dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { permit } from '@/shared/dal/server/lib/permissions/permit'
import { db } from '@/shared/db'
import { voipConversations } from '@/shared/db/schema/voip-conversations'
import { voipDids } from '@/shared/db/schema/voip-dids'
import { voipMessages } from '@/shared/db/schema/voip-messages'
import { findCustomersByPhone } from '@/shared/entities/customers/dal/server/queries'
import { lineLabel } from '@/shared/modules/voip/conversations/lib/line-label'
import { voipConversationServerSpec } from '@/shared/modules/voip/conversations/server-spec'

/** The customer a number belongs to, only when exactly one customer has it: households and duplicates share numbers. */
export async function findNumberOwner(remoteE164: string): Promise<string | null> {
  const owners = dalVerifySuccess(await findCustomersByPhone(remoteE164))
  return owners.length === 1 ? owners[0]!.id : null
}

/** Unscoped: for the server's own callers. A person's reach goes through `voipConversationCrud.getById`. */
export async function getConversationByLine(input: { voipDidId: string, remoteE164: string }): Promise<VoipConversation | null> {
  const [row] = await db
    .select()
    .from(voipConversations)
    .where(and(eq(voipConversations.voipDidId, input.voipDidId), eq(voipConversations.remoteE164, input.remoteE164)))
    .limit(1)
  return row ?? null
}

/**
 * Conversations with their line and counts, as far as the caller's line rules reach: by id (a visit's conversations)
 * or by customer link (the profile's tab). Main line first, then the newest last text.
 */
export async function listConversationRows(ctx: ScopedContext, input: { conversationIds: string[] } | { customerId: string }): Promise<ConversationListRow[]> {
  if ('conversationIds' in input && input.conversationIds.length === 0) {
    return []
  }
  const lastMessageAt = max(voipMessages.createdAt)
  const rows = await db
    .select({
      conversationId: voipConversations.id,
      lineId: voipDids.id,
      label: voipDids.label,
      e164: voipDids.e164,
      isMainLine: voipDids.isMainLine,
      messageCount: count(voipMessages.id),
      lastMessageAt,
    })
    .from(voipConversations)
    .innerJoin(voipDids, eq(voipDids.id, voipConversations.voipDidId))
    .leftJoin(voipMessages, eq(voipMessages.conversationId, voipConversations.id))
    .where(and(
      'customerId' in input ? eq(voipConversations.customerId, input.customerId) : inArray(voipConversations.id, input.conversationIds),
      permit(ctx, 'read', voipConversationServerSpec).sql,
    ))
    .groupBy(voipConversations.id, voipDids.id)
    .orderBy(desc(voipDids.isMainLine), sql`${lastMessageAt} desc nulls last`)
  return rows.map(row => ({
    conversationId: row.conversationId,
    line: { id: row.lineId, label: lineLabel(row) },
    isMainLine: row.isMainLine,
    messageCount: row.messageCount,
    lastMessageAt: row.lastMessageAt,
  }))
}
