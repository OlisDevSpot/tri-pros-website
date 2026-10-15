import type { MeetingConversationWithLine } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'
import type { ChainVisitMessage } from '@/shared/modules/meetings/conversations/dal/server/queries'

import assert from 'node:assert/strict'

import { VISIT_MESSAGE_TEMPLATE_DEFAULTS } from '@/shared/modules/meetings/conversations/constants/templates'
import { pickRecipientConversations } from '@/shared/modules/meetings/conversations/lib/pick-recipient-conversations'
import { recipientVisitMessages } from '@/shared/modules/meetings/conversations/lib/recipient-visit-messages'
import { templateKeyFor } from '@/shared/modules/meetings/conversations/lib/template-key-for'
import { visitTextTemplate } from '@/shared/modules/meetings/conversations/lib/visit-text-template'
import { visitMessageOverridesSchema } from '@/shared/modules/meetings/conversations/schemas/visit-message-overrides'

const bodies = VISIT_MESSAGE_TEMPLATE_DEFAULTS

// templateKeyFor
assert.equal(templateKeyFor('visit_summary', null), 'visit_summary')
assert.equal(templateKeyFor('rep_confirmation', null), 'rep_confirmation')
assert.equal(templateKeyFor('day_before_reminder', 'confirmed'), 'day_before_reminder_confirmed')
assert.equal(templateKeyFor('day_before_reminder', null), 'day_before_reminder_unconfirmed')

// visitTextTemplate: the visit's own wording for exactly that template, else the team's
assert.equal(visitTextTemplate({ templateKey: 'rep_confirmation', bodies, overrides: null }), bodies.rep_confirmation)
assert.equal(visitTextTemplate({ templateKey: 'rep_confirmation', bodies, overrides: { rep_confirmation: 'Ours' } }), 'Ours')
assert.equal(visitTextTemplate({ templateKey: 'day_before_reminder_confirmed', bodies, overrides: { day_before_reminder_unconfirmed: 'Reply YES' } }), bodies.day_before_reminder_confirmed)

// The column's shape
assert.equal(visitMessageOverridesSchema.safeParse({ rep_confirmation: 'Hi' }).success, true)
assert.equal(visitMessageOverridesSchema.safeParse({ day_before_reminder: 'Hi' }).success, false)
assert.equal(visitMessageOverridesSchema.safeParse({ rep_confirmation: '   ' }).success, false)

// pickRecipientConversations: each current recipient's main-line conversation; an old number's and another line's stay as history
const used = (patch: Partial<MeetingConversationWithLine>): MeetingConversationWithLine => ({ meetingConversationId: 'mc1', meetingId: 'm1', conversationId: 'c1', voipDidId: 'main', remoteE164: '+15555550100', ...patch })
const usedRows = [used({}), used({ meetingConversationId: 'mc2', conversationId: 'c2', remoteE164: '+15555550199' }), used({ meetingConversationId: 'mc3', conversationId: 'c3', voipDidId: 'agent-line' })]
assert.deepEqual(pickRecipientConversations({ customer: { phone: '+15555550100' } }, usedRows, 'main').map(row => row.conversationId), ['c1'])
assert.deepEqual(pickRecipientConversations({ customer: { phone: null } }, usedRows, 'main'), [])

// recipientVisitMessages: the recipient's own visit messages, plus manual skips from any of the visit's conversations
const visitMessage = (id: string, patch: Partial<ChainVisitMessage>) => ({ id, meetingId: 'm1', conversationId: 'c1', kind: 'day_before_reminder', status: 'sent', reason: null, ...patch }) as ChainVisitMessage
const recorded = [
  visitMessage('own', {}),
  visitMessage('old-number-sent', { conversationId: 'c2' }),
  visitMessage('old-number-manual-skip', { conversationId: 'c2', status: 'skipped', reason: 'manual' }),
  visitMessage('old-number-paused', { conversationId: 'c2', status: 'skipped', reason: 'paused' }),
]
assert.deepEqual(recipientVisitMessages(recorded, 'c1').map(message => message.id), ['own', 'old-number-manual-skip'])
assert.deepEqual(recipientVisitMessages(recorded, null), [])

console.log('✅ visit gate shapers verified')
