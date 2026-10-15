import type z from 'zod'
import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { createInsertSchema, createSelectSchema } from 'drizzle-zod'
import { createdAt, id, updatedAt } from '../lib/schema-helpers'
import { user } from './auth'
import { voipDirectionEnum, voipMessageStatusEnum } from './meta'
import { voipConversations } from './voip-conversations'

// One text. It belongs to one conversation, which holds the line, the number and the customer.
export const voipMessages = pgTable('voip_messages', {
  id,
  // UNIQUE for webhook idempotency (status callbacks re-deliver).
  providerMessageId: text('provider_message_id').unique(),
  conversationId: uuid('conversation_id').notNull().references(() => voipConversations.id, { onDelete: 'restrict' }),
  body: text('body').notNull(),
  direction: voipDirectionEnum('direction').notNull(),
  status: voipMessageStatusEnum('status').notNull().default('queued'),
  // Set when status='failed' | 'undelivered'. Freeform: provider's error code + message.
  failureReason: text('failure_reason'),
  sentAt: timestamp('sent_at', { mode: 'string', withTimezone: true }),
  deliveredAt: timestamp('delivered_at', { mode: 'string', withTimezone: true }),
  failedAt: timestamp('failed_at', { mode: 'string', withTimezone: true }),
  // Who sent an outbound text: the staff member, or null for an automatic one. Lines, not this column, decide who sees a text.
  agentUserId: text('agent_user_id').references(() => user.id, { onDelete: 'set null' }),
  createdAt,
  updatedAt,
}, table => ({
  agentIdx: index('voip_messages_agent_idx').on(table.agentUserId),
  conversationIdx: index('voip_messages_conversation_idx').on(table.conversationId, table.createdAt),
}))

export const selectVoipMessageSchema = createSelectSchema(voipMessages)
export type VoipMessage = z.infer<typeof selectVoipMessageSchema>

export const insertVoipMessageSchema = createInsertSchema(voipMessages).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
})
export type InsertVoipMessageSchema = z.infer<typeof insertVoipMessageSchema>
