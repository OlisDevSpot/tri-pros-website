import type { VisitReplyMatch } from '@/shared/modules/meetings/conversations/constants/visit-steps'
import type { ChainVisitMessage } from '@/shared/modules/meetings/conversations/dal/server/queries'

import { matchReplyKeyword } from '@/shared/modules/meetings/conversations/lib/match-reply-keyword'

/**
 * Which YES texts confirmed this visit; every other YES confirmed nothing here. The reply handler stores the YES,
 * confirms, then records the automatic reply as this visit's `confirmation_reply` visit message on the same
 * conversation, so the confirming YES is that conversation's last YES before that visit message. Both rows take the
 * database's clock; `homeownerConfirmedAt` takes the app server's, so it is not compared. A confirmation holds for one
 * time, so a YES given before the visit's time was edited in place confirmed nothing at the current time, and neither did one from before the visit last moved.
 */
export function replyMatchesFrom(input: {
  meetingId: string
  scheduledFor: string
  scheduledForSetAt: string
  inbound: Array<{ id: string, conversationId: string, body: string, createdAt: string }>
  rows: Array<Pick<ChainVisitMessage, 'meetingId' | 'conversationId' | 'kind' | 'forScheduledFor' | 'createdAt'>>
}): Record<string, VisitReplyMatch> {
  const yes = input.inbound.filter(text => matchReplyKeyword(text.body) === 'confirm')
  const scheduledAt = Date.parse(input.scheduledFor)
  const matched = new Set<string>()
  for (const row of input.rows) {
    if (row.meetingId !== input.meetingId || row.kind !== 'confirmation_reply' || Date.parse(row.forScheduledFor) !== scheduledAt) {
      continue
    }
    // A visit moved away and back keeps the old booking's reply for this time. Moves are minutes apart, so the app's clock (scheduledForSetAt) against the database's (createdAt) is safe here.
    if (Date.parse(row.createdAt) < Date.parse(input.scheduledForSetAt)) {
      continue
    }
    const confirming = yes
      .filter(text => text.conversationId === row.conversationId && Date.parse(text.createdAt) <= Date.parse(row.createdAt))
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
      .at(-1)
    if (confirming) {
      matched.add(confirming.id)
    }
  }
  return Object.fromEntries(yes.map(text => [text.id, matched.has(text.id) ? 'matched' : 'unmatched'] as const))
}
