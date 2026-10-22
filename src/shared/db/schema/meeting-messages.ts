import type z from 'zod'
import { relations, sql } from 'drizzle-orm'
import { index, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { createInsertSchema, createSelectSchema } from 'drizzle-zod'
import { meetingMessageKinds, meetingMessageStatuses } from '@/shared/modules/meetings/conversations/constants/kinds'
import { createdAt, id, updatedAt } from '../lib/schema-helpers'
import { user } from './auth'
import { meetingConversations } from './meeting-conversations'
import { voipMessages } from './voip-messages'

export const meetingMessages = pgTable('meeting_messages', {
  id,
  // The visit and the recipient this visit message was for.
  meetingConversationId: uuid('meeting_conversation_id').notNull().references(() => meetingConversations.id, { onDelete: 'cascade' }),
  kind: text('kind', { enum: meetingMessageKinds }).notNull(),
  // The meeting time this message described. A moved meeting re-arms its automatic texts because lookups key on it.
  forScheduledFor: timestamp('for_scheduled_for', { mode: 'string', withTimezone: true }).notNull(),
  status: text('status', { enum: meetingMessageStatuses }).notNull(),
  // Why a visit message failed or was skipped, only when no text says it: manual, paused, booked_after_noon, dnc, sms_disabled, send_error (older rows: no_main_line). A text's own failure stays on the text.
  reason: text('reason'),
  voipMessageId: uuid('voip_message_id').references(() => voipMessages.id, { onDelete: 'restrict' }),
  // Who skipped it. The sender of a text is on the text.
  actorUserId: text('actor_user_id').references(() => user.id, { onDelete: 'set null' }),
  createdAt,
  updatedAt,
}, table => ({
  meetingConversationIdx: index('meeting_messages_meeting_conversation_idx').on(table.meetingConversationId),
  // The double-send guard, per recipient. QStash delivers at least once; a manual skip is a row under it too.
  uniqSend: uniqueIndex('meeting_messages_send_uniq')
    .on(table.meetingConversationId, table.kind, table.forScheduledFor)
    .where(sql`${table.kind} IN ('day_before_reminder', 'rep_confirmation')`),
  // One welcome text in flight per recipient and time: two staff pressing Send at once must not text the homeowner twice.
  summaryInFlightUniq: uniqueIndex('meeting_messages_summary_in_flight_uniq')
    .on(table.meetingConversationId, table.forScheduledFor)
    .where(sql`${table.kind} = 'visit_summary' AND ${table.status} = 'pending'`),
}))

export const meetingMessagesRelations = relations(meetingMessages, ({ one }) => ({
  meetingConversation: one(meetingConversations, { fields: [meetingMessages.meetingConversationId], references: [meetingConversations.id] }),
}))

export const selectMeetingMessageSchema = createSelectSchema(meetingMessages)
export type MeetingMessage = z.infer<typeof selectMeetingMessageSchema>

export const insertMeetingMessageSchema = createInsertSchema(meetingMessages).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
})
export type InsertMeetingMessage = z.infer<typeof insertMeetingMessageSchema>
