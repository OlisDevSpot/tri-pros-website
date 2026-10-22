import type { MeetingConversationWithLine } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'
import type { ChainVisitMessage } from '@/shared/modules/meetings/conversations/dal/server/queries'
import type { VisitMessageStep } from '@/shared/modules/meetings/conversations/types'

import assert from 'node:assert/strict'

import { isUniqueViolation } from '@/shared/db/lib/pg-errors'
import { VISIT_MESSAGE_TEMPLATE_DEFAULTS } from '@/shared/modules/meetings/conversations/constants/templates'
import { comingUpFrom } from '@/shared/modules/meetings/conversations/lib/coming-up-from'
import { pickRecipientConversations } from '@/shared/modules/meetings/conversations/lib/pick-recipient-conversations'
import { recipientVisitMessages } from '@/shared/modules/meetings/conversations/lib/recipient-visit-messages'
import { replyMatchesFrom } from '@/shared/modules/meetings/conversations/lib/reply-matches-from'
import { sampleVisitMessageVars } from '@/shared/modules/meetings/conversations/lib/sample-visit-message-vars'
import { templateKeyFor } from '@/shared/modules/meetings/conversations/lib/template-key-for'
import { toVisitSheetStep } from '@/shared/modules/meetings/conversations/lib/to-visit-sheet-step'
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

// toVisitSheetStep
const AT = '2026-10-09T16:00:00.000Z'
const LATER = '2026-10-09T17:00:00.000Z'
function step(patch: Partial<VisitMessageStep>): VisitMessageStep {
  return {
    kind: 'day_before_reminder',
    plannedFor: '2026-10-12T01:00:00.000Z',
    state: 'scheduled',
    reason: null,
    skipReason: null,
    late: false,
    variant: 'unconfirmed',
    row: null,
    ...patch,
  }
}
const plain = toVisitSheetStep({ step: step({}), bodies, overrides: null, voip: null, actorFirstName: null })
assert.equal(plain.templateKey, 'day_before_reminder_unconfirmed')
assert.equal(plain.body, bodies.day_before_reminder_unconfirmed)
assert.deepEqual([plain.overridden, plain.staleOverrideFor], [false, null])
const edited = toVisitSheetStep({ step: step({}), bodies, overrides: { day_before_reminder_unconfirmed: 'Custom' }, voip: null, actorFirstName: null })
assert.deepEqual([edited.body, edited.overridden, edited.staleOverrideFor], ['Custom', true, null])
// The homeowner confirmed after the edit: the confirmed wording goes out, and the row says the edit will not.
const flipped = toVisitSheetStep({ step: step({ variant: 'confirmed' }), bodies, overrides: { day_before_reminder_unconfirmed: 'Custom' }, voip: null, actorFirstName: null })
assert.deepEqual([flipped.body, flipped.overridden, flipped.staleOverrideFor], [bodies.day_before_reminder_confirmed, false, 'day_before_reminder_unconfirmed'])
assert.equal(toVisitSheetStep({ step: step({}), bodies, overrides: { day_before_reminder_confirmed: 'Thanks' }, voip: null, actorFirstName: null }).staleOverrideFor, 'day_before_reminder_confirmed')
const sentRow = { kind: 'visit_summary' as const, status: 'sent' as const, reason: null, forScheduledFor: LATER, createdAt: AT }
const sent = toVisitSheetStep({ step: step({ kind: 'visit_summary', state: 'sent', row: sentRow, variant: null, plannedFor: null }), bodies, overrides: null, voip: { body: 'Hi Maria', deliveredAt: LATER }, actorFirstName: 'Dana' })
assert.deepEqual([sent.sentBody, sent.deliveredAt, sent.sentByFirstName, sent.skippedBy, sent.staleOverrideFor], ['Hi Maria', LATER, 'Dana', null, null])
const skipped = toVisitSheetStep({ step: step({ state: 'skipped', row: { ...sentRow, kind: 'day_before_reminder', status: 'skipped', reason: 'manual' } }), bodies, overrides: null, voip: null, actorFirstName: 'Dana' })
assert.deepEqual(skipped.skippedBy, { firstName: 'Dana', at: AT })
assert.equal(skipped.sentByFirstName, null)

// comingUpFrom: scheduled automatic steps that will send, rendered for the visit
const vars = sampleVisitMessageVars()
const coming = comingUpFrom({ meetingId: 'm1', steps: [step({ kind: 'visit_summary', state: 'sent', variant: null }), step({}), step({ kind: 'rep_confirmation', variant: null, skipReason: 'paused' })], bodies, overrides: null, vars })
assert.equal(coming.length, 1)
assert.equal(coming[0]!.kind, 'day_before_reminder')
assert.ok(coming[0]!.body.includes(vars.firstName))
assert.ok(!coming[0]!.body.includes('{{'))
assert.equal(comingUpFrom({ meetingId: 'm1', steps: [step({})], bodies, overrides: { day_before_reminder_unconfirmed: 'Hey {{first_name}}' }, vars })[0]!.body, `Hey ${vars.firstName}`)

// replyMatchesFrom: the YES that confirmed this visit is its conversation's last YES before the visit's confirmation reply
const T = (minute: number) => `2026-10-09T16:${String(minute).padStart(2, '0')}:00.000Z`
const inbound = [
  { id: 'v-early-yes', conversationId: 'c1', body: 'yes', createdAt: T(1) },
  { id: 'v-question', conversationId: 'c1', body: 'What time again?', createdAt: T(2) },
  { id: 'v-confirming-yes', conversationId: 'c1', body: 'Yes!', createdAt: T(3) },
  { id: 'v-late-yes', conversationId: 'c1', body: 'YES', createdAt: T(5) },
  { id: 'v-other-conversation-yes', conversationId: 'c2', body: 'yes', createdAt: T(2) },
]
const visitTime = '2026-10-12T18:00:00.000Z'
const confirmationReply = (conversationId: string, minute: number, meetingId = 'm1', forScheduledFor = '2026-10-12T18:00:00+00:00') => ({ meetingId, conversationId, kind: 'confirmation_reply' as const, forScheduledFor, createdAt: T(minute) })
assert.deepEqual(replyMatchesFrom({ meetingId: 'm1', scheduledFor: visitTime, scheduledForSetAt: T(0), inbound, rows: [confirmationReply('c1', 4)] }), {
  'v-early-yes': 'unmatched',
  'v-confirming-yes': 'matched',
  'v-late-yes': 'unmatched',
  'v-other-conversation-yes': 'unmatched',
})
assert.equal(replyMatchesFrom({ meetingId: 'm1', scheduledFor: visitTime, scheduledForSetAt: T(0), inbound, rows: [] })['v-confirming-yes'], 'unmatched')
assert.equal(replyMatchesFrom({ meetingId: 'm2', scheduledFor: visitTime, scheduledForSetAt: T(0), inbound, rows: [confirmationReply('c1', 4)] })['v-confirming-yes'], 'unmatched')
assert.deepEqual(replyMatchesFrom({ meetingId: 'm1', scheduledFor: visitTime, scheduledForSetAt: T(0), inbound: [], rows: [confirmationReply('c1', 4)] }), {})
// The visit's time was edited in place after the YES: that YES confirmed the old time, not this one.
assert.equal(replyMatchesFrom({ meetingId: 'm1', scheduledFor: visitTime, scheduledForSetAt: T(0), inbound, rows: [confirmationReply('c1', 4, 'm1', '2026-10-12T17:00:00+00:00')] })['v-confirming-yes'], 'unmatched')
// The visit moved away and back: its reply for this time is from before the last move, so it confirmed an earlier booking.
assert.equal(replyMatchesFrom({ meetingId: 'm1', scheduledFor: visitTime, scheduledForSetAt: T(10), inbound, rows: [confirmationReply('c1', 4)] })['v-confirming-yes'], 'unmatched')

// drizzle wraps the driver error, so the SQLSTATE can sit on .cause
assert.equal(isUniqueViolation({ code: '23505' }), true)
assert.equal(isUniqueViolation({ cause: { code: '23505' } }), true)
assert.equal(isUniqueViolation({ code: '23503' }), false)
assert.equal(isUniqueViolation({ cause: { code: '23503' } }), false)
assert.equal(isUniqueViolation(null), false)
assert.equal(isUniqueViolation('23505'), false)

console.log('✅ visit gate shapers verified')
