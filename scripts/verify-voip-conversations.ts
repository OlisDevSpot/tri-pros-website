import assert from 'node:assert/strict'

import { subject } from '@casl/ability'
import { PgDialect } from 'drizzle-orm/pg-core'

import { filterFor } from '@/shared/dal/server/lib/permissions/core'
import { defineAbilitiesFor } from '@/shared/domains/permissions/abilities'
import { formatPhone } from '@/shared/lib/phone'
import { CONVERSATION_SYSTEM_LABEL_AUTOMATIC } from '@/shared/modules/voip/conversations/constants/conversation-copy'
import { buildConversationItems } from '@/shared/modules/voip/conversations/lib/build-conversation-items'
import { conversationFlags } from '@/shared/modules/voip/conversations/lib/conversation-flags'
import { lineLabel } from '@/shared/modules/voip/conversations/lib/line-label'
import { textingStatus } from '@/shared/modules/voip/conversations/lib/texting-status'
import { voipConversationServerSpec } from '@/shared/modules/voip/conversations/server-spec'
import { voipMessageServerSpec } from '@/shared/modules/voip/messages/server-spec'
import { QUICK_MESSAGE_DEFAULTS } from '@/shared/modules/voip/quick-messages/constants/defaults'
import { VOIP_QUICK_MESSAGES_FEATURE } from '@/shared/modules/voip/quick-messages/constants/feature'
import { quickMessagesConfigSchema } from '@/shared/modules/voip/quick-messages/schemas/quick-messages-config'

const dispatcher = defineAbilitiesFor({ id: 'user-dispatcher', role: 'dispatcher' })
const agent = defineAbilitiesFor({ id: 'user-agent', role: 'agent' })
const superAdmin = defineAbilitiesFor({ id: 'user-admin', role: 'super-admin' })

const mainLine = { id: 'did-main', isMainLine: true, assignedUserId: null }
const agentLine = { id: 'did-agent', isMainLine: false, assignedUserId: 'user-agent' }
const otherLine = { id: 'did-other', isMainLine: false, assignedUserId: 'user-someone-else' }
const line = (row: { id: string, isMainLine: boolean, assignedUserId: string | null }) => subject('VoipDid', { ...row })

// Lines: the main line for dispatchers, an agent's own line for that agent, every line for a super-admin.
assert.equal(dispatcher.can('read', line(mainLine)), true)
assert.equal(dispatcher.can('read', line(agentLine)), false)
assert.equal(agent.can('read', line(agentLine)), true)
assert.equal(agent.can('read', line(otherLine)), false)
assert.equal(agent.can('read', line(mainLine)), false)
assert.equal(superAdmin.can('read', line(otherLine)), true)

// Texts follow their line: the compiled read walks to voip_dids.
const dialect = new PgDialect()
const dispatcherTexts = dialect.sqlToQuery(filterFor(dispatcher, 'read', voipMessageServerSpec, undefined))
assert.ok(dispatcherTexts.sql.includes('"is_main_line"'), dispatcherTexts.sql)
const agentTexts = dialect.sqlToQuery(filterFor(agent, 'read', voipMessageServerSpec, undefined))
assert.ok(agentTexts.sql.includes('"assigned_user_id"'), agentTexts.sql)
assert.ok(agentTexts.params.includes('user-agent'), JSON.stringify(agentTexts.params))

// Conversations and their texts are reached through their line only.
const dispatcherConversations = dialect.sqlToQuery(filterFor(dispatcher, 'read', voipConversationServerSpec, undefined))
assert.ok(dispatcherConversations.sql.includes('"is_main_line"'), dispatcherConversations.sql)
const agentConversations = dialect.sqlToQuery(filterFor(agent, 'read', voipConversationServerSpec, undefined))
assert.ok(agentConversations.sql.includes('"assigned_user_id"') && !agentConversations.sql.includes('"is_main_line"'), agentConversations.sql)
const dispatcherTextsThroughConversation = dialect.sqlToQuery(filterFor(dispatcher, 'read', voipMessageServerSpec, undefined))
assert.ok(dispatcherTextsThroughConversation.sql.includes('"voip_conversations"') && dispatcherTextsThroughConversation.sql.includes('"is_main_line"'), dispatcherTextsThroughConversation.sql)
const agentTextsThroughConversation = dialect.sqlToQuery(filterFor(agent, 'read', voipMessageServerSpec, undefined))
assert.ok(agentTextsThroughConversation.sql.includes('"assigned_user_id"'), agentTextsThroughConversation.sql)
// A text with no conversation can't be reached: the compiled read walks through the parent.
assert.ok(dialect.sqlToQuery(filterFor(superAdmin, 'read', voipMessageServerSpec, undefined)).sql.includes('"conversation_id"'))
// Nobody but a super-admin opens a conversation by hand: no role has the create grant.
assert.ok(!defineAbilitiesFor({ id: 'u', role: 'dispatcher' }).can('create', 'VoipConversation'))

// Texting state: no phone first, then no conversation to send into, then the last outbound text's failure
const ok = { hasPhone: true, hasConversation: true, doNotContact: false, lastOutboundFailure: null }
assert.deepEqual(textingStatus(ok), { ok: true })
assert.deepEqual(textingStatus({ ...ok, hasPhone: false, hasConversation: false }), { ok: false, reason: 'no_phone' })
assert.deepEqual(textingStatus({ ...ok, hasConversation: false }), { ok: false, reason: 'no_main_line' })
assert.deepEqual(textingStatus({ ...ok, doNotContact: true }), { ok: false, reason: 'opted_out' })
assert.deepEqual(textingStatus({ ...ok, lastOutboundFailure: 'twilio:21610' }), { ok: false, reason: 'opted_out' })
assert.deepEqual(textingStatus({ ...ok, lastOutboundFailure: 'twilio:30006' }), { ok: false, reason: 'landline' })
assert.deepEqual(textingStatus({ ...ok, lastOutboundFailure: 'twilio:30003' }), { ok: true })

// A line is named by its label, else its number
assert.equal(lineLabel({ label: 'Main office', e164: '+15555550100' }), 'Main office')
assert.equal(lineLabel({ label: null, e164: '+15555550100' }), formatPhone('+15555550100'))
assert.equal(lineLabel({ label: '  ', e164: '+15555550100' }), formatPhone('+15555550100'))

// Archived and unread: decided against the homeowner's last text
const T0 = '2026-10-09T16:00:00.000Z'
const T1 = '2026-10-09T17:00:00.000Z'
assert.deepEqual(conversationFlags({ archivedAt: T1, lastReadAt: T1, lastInboundAt: T0 }), { archived: true, unread: false })
assert.deepEqual(conversationFlags({ archivedAt: T0, lastReadAt: T0, lastInboundAt: T1 }), { archived: false, unread: true })
assert.deepEqual(conversationFlags({ archivedAt: null, lastReadAt: null, lastInboundAt: null }), { archived: false, unread: false })

// Conversation items: who each text came from. Labels for texts nobody typed come from the caller.
const items = buildConversationItems({
  messages: [
    { id: 'a', direction: 'outbound', status: 'delivered', body: 'Thanks for confirming', createdAt: T0, failureReason: null, sentByFirstName: null },
    { id: 'b', direction: 'inbound', status: 'received', body: 'Yes!', createdAt: T1, failureReason: null, sentByFirstName: null },
    { id: 'c', direction: 'outbound', status: 'sent', body: 'Typed', createdAt: T1, failureReason: null, sentByFirstName: 'Dana' },
    { id: 'd', direction: 'outbound', status: 'sent', body: 'Thanks', createdAt: T1, failureReason: null, sentByFirstName: null },
  ],
  systemLabels: new Map([['a', 'Automatic reply']]),
})
assert.deepEqual(items.map(item => item.id), ['a', 'b', 'c', 'd'])
assert.deepEqual(items.map(item => item.source), [
  { type: 'system', label: 'Automatic reply' },
  { type: 'homeowner' },
  { type: 'staff', firstName: 'Dana' },
  { type: 'system', label: CONVERSATION_SYSTEM_LABEL_AUTOMATIC },
])

// Quick messages: the team's list is one app setting a dispatcher may write, and nothing else in app settings
assert.equal(dispatcher.can('update', subject('AppSetting', { feature: VOIP_QUICK_MESSAGES_FEATURE })), true)
assert.equal(dispatcher.can('update', subject('AppSetting', { feature: 'voip-in-house' })), false)
assert.equal(agent.can('read', subject('AppSetting', { feature: VOIP_QUICK_MESSAGES_FEATURE })), true)
assert.equal(agent.can('read', subject('AppSetting', { feature: 'voip-in-house' })), false)
for (const action of ['create', 'update', 'delete'] as const) {
  assert.equal(agent.can(action, subject('AppSetting', { feature: VOIP_QUICK_MESSAGES_FEATURE })), false)
}

const entry = (patch: Partial<{ id: string, command: string, name: string, groupName: string, body: string }>) => ({ id: 'q1', command: 'confirm', name: 'Confirm', groupName: 'Confirm', body: 'See you {{visit_time}}', ...patch })
assert.equal(quickMessagesConfigSchema.safeParse({ messages: [entry({})] }).success, true)
const dupe = quickMessagesConfigSchema.safeParse({ messages: [entry({}), entry({ id: 'q2', name: 'Again' })] })
assert.equal(dupe.success, false)
assert.ok(!dupe.success && dupe.error.issues[0]!.message === 'That command is taken by Confirm.')
assert.equal(quickMessagesConfigSchema.safeParse({ messages: [entry({ command: 'Bad Command' })] }).success, false)
assert.equal(quickMessagesConfigSchema.safeParse({ messages: [entry({ body: '   ' })] }).success, false)
assert.equal(quickMessagesConfigSchema.safeParse({ messages: QUICK_MESSAGE_DEFAULTS.map(draft => ({ ...draft, id: `default-${draft.command}` })) }).success, true)

console.log('✅ voip rules verified')
