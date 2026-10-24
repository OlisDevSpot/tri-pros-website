import type { DalReturn, ScopedContext } from '@/shared/dal/server/types'

import { and, eq, sql } from 'drizzle-orm'
import { dalDbOperation } from '@/shared/dal/server/lib/helpers'
import { permit } from '@/shared/dal/server/lib/permissions/permit'
import { db } from '@/shared/db'
import { meetings } from '@/shared/db/schema/meetings'
import { meetingServerSpec } from '@/shared/entities/meetings/lib/server-spec'

/**
 * A meeting and the meetings it replaced, oldest first. The Meeting read reach gates the meeting asked for;
 * the ones it replaced come with it, because they are the same visit.
 */
export async function getRescheduleChain(
  ctx: ScopedContext,
  input: { meetingId: string },
): Promise<DalReturn<string[]>> {
  return dalDbOperation(async () => {
    const rows = (await db.execute(sql`
      WITH RECURSIVE chain AS (
        SELECT ${meetings.id} AS id, ${meetings.rescheduledFromId} AS rescheduled_from_id, 0 AS depth
        FROM ${meetings}
        WHERE ${and(eq(meetings.id, input.meetingId), permit(ctx, 'read', meetingServerSpec).sql)}
        UNION ALL
        SELECT prior.id, prior.rescheduled_from_id, chain.depth + 1
        FROM meetings prior
        JOIN chain ON prior.id = chain.rescheduled_from_id
        WHERE chain.depth < 50
      )
      SELECT id FROM chain ORDER BY depth DESC
    `)).rows as { id: string }[]
    return rows.map(row => row.id)
  })
}

export async function getRescheduleSuccessorId(meetingId: string): Promise<string | null> {
  const [row] = await db
    .select({ id: meetings.id })
    .from(meetings)
    .where(eq(meetings.rescheduledFromId, meetingId))
    .limit(1)
  return row?.id ?? null
}
