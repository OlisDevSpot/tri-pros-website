import type { VoipConversation } from '@/shared/db/schema/voip-conversations'

import { and, eq } from 'drizzle-orm'

import { dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { db } from '@/shared/db'
import { voipConversations } from '@/shared/db/schema/voip-conversations'
import { findCustomersByPhone } from '@/shared/entities/customers/dal/server/queries'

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
