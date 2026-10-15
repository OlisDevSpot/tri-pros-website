import type { VoipConversation } from '@/shared/db/schema/voip-conversations'

import { db } from '@/shared/db'
import { voipConversations } from '@/shared/db/schema/voip-conversations'
import { findNumberOwner, getConversationByLine } from '@/shared/modules/voip/conversations/dal/server/queries'

/** The server's own open, for inbound texts and meeting conversations: no actor, so no permission check. */
export async function upsertConversation(input: { voipDidId: string, remoteE164: string }): Promise<VoipConversation> {
  const existing = await getConversationByLine(input)
  if (existing) {
    return existing
  }
  const [inserted] = await db
    .insert(voipConversations)
    .values({ ...input, customerId: await findNumberOwner(input.remoteE164) })
    .onConflictDoNothing({ target: [voipConversations.voipDidId, voipConversations.remoteE164] })
    .returning()
  // A concurrent first text won the insert.
  return inserted ?? (await getConversationByLine(input))!
}
