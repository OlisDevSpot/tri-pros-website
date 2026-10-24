import type { VisitMeterDetail, VisitMeterFacts, VisitSheetData, VisitSheetStep } from '@/shared/modules/meetings/conversations/types'
import type { ConversationMessageItem } from '@/shared/modules/voip/conversations/types'

import assert from 'node:assert/strict'

import { VISIT_MESSAGE_TEMPLATE_DEFAULTS } from '@/shared/modules/meetings/conversations/constants/templates'
import { checkVisitMessageEdit } from '@/shared/modules/meetings/conversations/lib/check-visit-message-edit'
import { decideDefaultTab } from '@/shared/modules/meetings/conversations/lib/decide-default-tab'
import { deriveVisitMeter } from '@/shared/modules/meetings/conversations/lib/derive-visit-meter'
import { describeInvite, describeVisitStep, isAutomaticStep } from '@/shared/modules/meetings/conversations/lib/describe-visit-step'
import { sampleVisitMessageVars } from '@/shared/modules/meetings/conversations/lib/sample-visit-message-vars'
import { meterAriaLabel, meterLegendLabels, meterStatusLine, meterStrips } from '@/shared/modules/meetings/conversations/lib/visit-meter-copy'
import { emptyVisitMessageVars, visitQuickContext, visitQuickState } from '@/shared/modules/meetings/conversations/lib/visit-quick-context'
import { applySkip, applyUnskip } from '@/shared/modules/meetings/conversations/lib/visit-sheet-optimistic'
import { isVisitRefusal } from '@/shared/modules/meetings/conversations/lib/visit-sheet-refetch-interval'
import { QUICK_MESSAGE_DEFAULTS } from '@/shared/modules/voip/quick-messages/constants/defaults'
import { fillQuickMessage, pickQuickChips, quickMenuGroups } from '@/shared/modules/voip/quick-messages/lib/quick-messages'

const FRI_9AM = '2026-10-09T16:00:00.000Z'
const SAT_1109 = '2026-10-10T18:09:00.000Z'
const MON_6PM = '2026-10-12T01:00:00.000Z'

const facts: VisitMeterFacts = {
  summary: null,
  firstPageOpenAt: null,
  visitPageLive: false,
  homeownerConfirmedAt: null,
  homeownerConfirmedVia: null,
  confirmedAt: null,
  lastInbound: null,
  lastOutboundAt: null,
  reminder: { state: 'scheduled', plannedFor: MON_6PM, skipReason: null },
}

// deriveVisitMeter
assert.equal(deriveVisitMeter(facts).texted, 'not_sent')
assert.equal(deriveVisitMeter({ ...facts, summary: { status: 'pending', voipStatus: null, at: FRI_9AM } }).texted, 'sending')
assert.equal(deriveVisitMeter({ ...facts, summary: { status: 'sent', voipStatus: 'queued', at: FRI_9AM } }).texted, 'sending')
assert.equal(deriveVisitMeter({ ...facts, summary: { status: 'sent', voipStatus: 'sent', at: FRI_9AM } }).texted, 'delivered')
assert.equal(deriveVisitMeter({ ...facts, summary: { status: 'sent', voipStatus: 'undelivered', at: FRI_9AM } }).texted, 'failed')
assert.equal(deriveVisitMeter({ ...facts, summary: { status: 'failed', voipStatus: null, at: FRI_9AM } }).texted, 'failed')
const delivered = deriveVisitMeter({ ...facts, summary: { status: 'sent', voipStatus: 'delivered', at: FRI_9AM } })
assert.equal(delivered.textedAt, FRI_9AM)
assert.deepEqual(delivered.nextReminder, { at: MON_6PM })
assert.equal(deriveVisitMeter({ ...facts, reminder: { state: 'scheduled', plannedFor: MON_6PM, skipReason: 'paused' } }).nextReminder, 'skipped')
assert.equal(deriveVisitMeter({ ...facts, reminder: { state: 'skipped', plannedFor: MON_6PM, skipReason: null } }).nextReminder, 'skipped')
assert.equal(deriveVisitMeter({ ...facts, reminder: { state: 'sent', plannedFor: MON_6PM, skipReason: null } }).nextReminder, null)
assert.deepEqual(deriveVisitMeter({ ...facts, homeownerConfirmedAt: SAT_1109, homeownerConfirmedVia: 'sms_reply' }).confirmed, { via: 'sms_reply', at: SAT_1109 })
assert.deepEqual(deriveVisitMeter({ ...facts, homeownerConfirmedAt: SAT_1109, homeownerConfirmedVia: null }).confirmed, { via: 'in_app', at: SAT_1109 })
assert.deepEqual(deriveVisitMeter({ ...facts, confirmedAt: SAT_1109 }).confirmed, { via: 'office', at: SAT_1109 })
assert.deepEqual(deriveVisitMeter({ ...facts, lastInbound: { body: 'Thursday?', at: SAT_1109 }, lastOutboundAt: FRI_9AM }).waitingReply, { text: 'Thursday?', at: SAT_1109 })
assert.equal(deriveVisitMeter({ ...facts, lastInbound: { body: 'ok', at: FRI_9AM }, lastOutboundAt: SAT_1109 }).waitingReply, null)

// Strips, aria-label, status line
const meter = (patch: Partial<VisitMeterDetail>): VisitMeterDetail => ({ ...deriveVisitMeter(facts), ...patch })
assert.deepEqual(meterStrips(meter({})).map(strip => strip.tone), ['attention', 'idle', 'idle'])
assert.deepEqual(meterStrips(meter({ texted: 'delivered' })).map(strip => strip.tone), ['success', 'idle', 'pending'])
assert.deepEqual(meterStrips(meter({ texted: 'delivered', visitPageLive: true })).map(strip => strip.tone), ['success', 'pending', 'pending'])
assert.deepEqual(meterStrips(meter({ texted: 'delivered', opened: true, waitingReply: { text: 'Thu?', at: SAT_1109 } })).map(strip => strip.tone), ['success', 'success', 'action'])
assert.deepEqual(meterStrips(meter({ texted: 'sending' })).map(strip => strip.tone), ['pending', 'idle', 'idle'])
assert.deepEqual(meterStrips(meter({ texted: 'failed' })).map(strip => strip.tone), ['danger', 'idle', 'idle'])
assert.equal(meterAriaLabel(meter({ texted: 'delivered', opened: true })), '2 of 3 signals: Texted yes, Opened page yes, Confirmed not yet')
assert.equal(meterAriaLabel(meter({ texted: 'delivered', waitingReply: { text: 'x', at: SAT_1109 } })), '1 of 3 signals: Texted yes, Opened page not yet, Confirmed replied, no YES')

assert.deepEqual(meterStatusLine(meter({ texted: 'failed' })), { text: 'Visit summary failed', tone: 'danger' })
assert.deepEqual(meterStatusLine(meter({})), { text: 'Visit summary not sent', tone: 'attention' })
assert.deepEqual(meterStatusLine(meter({ texted: 'sending' })), { text: 'Sending visit summary…', tone: 'info' })
assert.deepEqual(meterStatusLine(meter({ texted: 'delivered', waitingReply: { text: 'Can we\n do  Thursday?', at: SAT_1109 } })), { text: 'Replied: "Can we do Thursday?"', tone: 'action' })
assert.deepEqual(meterStatusLine(meter({ texted: 'delivered', confirmed: { via: 'sms_reply', at: FRI_9AM } })), { text: 'Confirmed by text · Fri', tone: 'success' })
assert.deepEqual(meterStatusLine(meter({ texted: 'delivered', confirmed: { via: 'in_app', at: FRI_9AM } })), { text: 'Confirmed on the page · Fri', tone: 'success' })
assert.deepEqual(meterStatusLine(meter({ texted: 'delivered', confirmed: { via: 'office', at: FRI_9AM } })), { text: 'Confirmed by the office · Fri', tone: 'success' })
assert.deepEqual(meterStatusLine(meter({ texted: 'delivered' })), { text: 'Awaiting YES · reminder Sun 6:00 PM', tone: 'pending' })
assert.deepEqual(meterStatusLine(meter({ texted: 'delivered', nextReminder: 'skipped' })), { text: 'Awaiting YES · reminder skipped', tone: 'pending' })
assert.deepEqual(meterStatusLine(meter({ texted: 'delivered', nextReminder: null })), { text: 'Awaiting YES', tone: 'pending' })

assert.deepEqual(meterLegendLabels(meter({ texted: 'delivered', textedAt: FRI_9AM, openedAt: SAT_1109, opened: true })), { texted: 'Delivered Fri', opened: 'Sat 11:09 AM', confirmed: 'Not yet' })
assert.deepEqual(meterLegendLabels(meter({ texted: 'delivered', waitingReply: { text: 'x', at: SAT_1109 } })).confirmed, 'Replied, no YES')
assert.equal(decideDefaultTab(meter({})), 'sequence')
assert.equal(decideDefaultTab(meter({ waitingReply: { text: 'x', at: SAT_1109 } })), 'conversation')

// Steps
function step(patch: Partial<VisitSheetStep>): VisitSheetStep {
  return {
    kind: 'visit_summary',
    plannedFor: null,
    state: 'not_sent',
    reason: 'never_sent',
    skipReason: null,
    late: false,
    variant: null,
    row: null,
    templateKey: 'visit_summary',
    body: VISIT_MESSAGE_TEMPLATE_DEFAULTS.visit_summary,
    overridden: false,
    staleOverrideFor: null,
    sentBody: null,
    deliveredAt: null,
    sentByFirstName: null,
    skippedBy: null,
    ...patch,
  }
}
const now = new Date('2026-10-11T20:00:00.000Z')
const row = { kind: 'visit_summary' as const, status: 'sent' as const, reason: null, forScheduledFor: MON_6PM, createdAt: FRI_9AM }

assert.deepEqual(describeVisitStep(step({}), now), { title: 'Visit summary', status: 'Not sent yet', tone: 'attention', meta: [], actions: ['send', 'view', 'edit'], edited: false, staleEdit: null })
assert.equal(describeVisitStep(step({ reason: 'time_changed' }), now).status, 'Not sent for the new time')
assert.equal(describeVisitStep(step({ overridden: true }), now).edited, true)
assert.deepEqual(
  describeVisitStep(step({ state: 'sent', reason: null, row, deliveredAt: SAT_1109, sentByFirstName: 'Dana' }), now),
  { title: 'Visit summary', status: 'Delivered Sat 11:09 AM · Sent by Dana', tone: 'success', meta: [], actions: ['view', 'resend'], edited: false, staleEdit: null },
)
assert.equal(describeVisitStep(step({ state: 'failed', reason: 'twilio:30006', row }), now).status, 'Failed: landline or can\'t receive texts')
assert.deepEqual(describeVisitStep(step({ state: 'failed', reason: 'twilio:30006', row }), now).actions, ['view', 'editPhone', 'sendAgain'])
assert.equal(describeVisitStep(step({ state: 'failed', reason: 'sms_disabled', row }), now).status, 'Failed: texting is switched off here')
assert.equal(describeVisitStep(step({ kind: 'day_before_reminder', templateKey: 'day_before_reminder_unconfirmed', state: 'failed', reason: 'send_error', row }), now).status, 'Failed: the send failed')

const reminder = (patch: Partial<VisitSheetStep>) => step({ kind: 'day_before_reminder', templateKey: 'day_before_reminder_unconfirmed', plannedFor: MON_6PM, state: 'scheduled', reason: null, variant: 'unconfirmed', ...patch })
assert.deepEqual(describeVisitStep(reminder({}), now), { title: 'Day-before reminder', status: 'Sends Sun 6:00 PM', tone: 'pending', meta: ['Asks them to reply YES.'], actions: ['view', 'edit', 'skip'], edited: false, staleEdit: null })
assert.equal(describeVisitStep(reminder({ skipReason: 'paused' }), now).status, 'Won\'t send: this text is paused for the team')
assert.deepEqual(describeVisitStep(reminder({ state: 'due', late: true }), now).actions, ['skip'])
assert.equal(describeVisitStep(reminder({ state: 'due', late: true }), now).status, 'Late: the run has not sent it')
const flipped = reminder({ templateKey: 'day_before_reminder_confirmed', variant: 'confirmed', staleOverrideFor: 'day_before_reminder_unconfirmed' })
assert.equal(describeVisitStep(flipped, now).staleEdit, 'Your edit was for the unconfirmed version, so the default goes out.')
const skippedRow = { ...row, kind: 'day_before_reminder' as const, status: 'skipped' as const, reason: 'manual' as const }
const skipped = describeVisitStep(reminder({ state: 'skipped', reason: 'manual', row: skippedRow, skippedBy: { firstName: 'Dana', at: FRI_9AM } }), now)
assert.equal(skipped.status, 'Skipped by Dana')
assert.deepEqual(skipped.actions, ['undo'])
assert.ok(skipped.meta.includes('Undo before it is due and it goes out as planned.'))
assert.deepEqual(describeVisitStep(reminder({ state: 'skipped', reason: 'manual', row: skippedRow, skippedBy: null }), new Date('2026-10-13T00:00:00.000Z')).actions, [])
assert.equal(describeVisitStep(step({ kind: 'rep_confirmation', templateKey: 'rep_confirmation', state: 'not_applicable', reason: 'no_rep' }), now).status, 'Won\'t send: no specialist is on the visit')
assert.equal(isAutomaticStep(reminder({})), true)
assert.equal(isAutomaticStep(step({})), false)

// Invite
assert.equal(describeInvite({ invitedAt: null, refusedAt: null }, step({})).status, 'Goes out with the visit summary')
assert.equal(describeInvite({ invitedAt: FRI_9AM, refusedAt: null }, step({})).status, 'Sent Fri 9:00 AM')
assert.equal(describeInvite({ invitedAt: FRI_9AM, refusedAt: SAT_1109 }, step({})).editEmail, true)
assert.equal(describeInvite({ invitedAt: null, refusedAt: null }, step({ state: 'sent', row })).status, 'Not sent: there is no email on file')

// The per-visit editor's check
const rep = checkVisitMessageEdit('rep_confirmation', 'Morning [First name], see you between [Arrival window].')
assert.deepEqual(rep.missing, ['[Specialist name]', '[Visit link]'])
assert.equal(rep.body, 'Morning {{first_name}}, see you between {{arrival_window}}.')
const typo = checkVisitMessageEdit('confirmation_reply', 'Thanks [First name]! See you [Visit date] at [Visit tme].')
assert.deepEqual(typo.missing, ['[Visit time]'])
assert.ok(typo.warnings.includes('[Visit tme] isn\'t a field, so it goes out exactly as typed.'))
const pronoun = checkVisitMessageEdit('day_before_reminder_unconfirmed', 'Hi [First name], he will see you at [Visit time]: [Visit link]. Reply YES')
assert.deepEqual(pronoun.missing, [])
assert.ok(pronoun.warnings.includes('Name the specialist with [Specialist name] instead of a pronoun.'))
assert.deepEqual(checkVisitMessageEdit('confirmation_reply', '').errors, ['The text is empty.'])

// The visit's quick-message context
const vars = sampleVisitMessageVars()
const messages = QUICK_MESSAGE_DEFAULTS.map((draft, index) => ({ ...draft, id: draft.command, sortOrder: index }))
const outbound: ConversationMessageItem = { id: 'o', direction: 'outbound', source: { type: 'system', label: 'Visit summary' }, body: 'x', status: 'delivered', at: FRI_9AM, failureReason: null }
const inbound: ConversationMessageItem = { ...outbound, id: 'i', direction: 'inbound', source: { type: 'homeowner' }, status: 'received', at: SAT_1109 }
const visit = { vars, confirmed: false }

assert.equal(visitQuickState({ hasCustomer: false, visit: null, items: [] }), 'unknown_number')
assert.equal(visitQuickState({ hasCustomer: true, visit: null, items: [] }), 'no_visit')
assert.equal(visitQuickState({ hasCustomer: true, visit, items: [outbound, inbound] }), 'waiting_reply')
assert.equal(visitQuickState({ hasCustomer: true, visit, items: [inbound, outbound] }), 'unconfirmed')
assert.equal(visitQuickState({ hasCustomer: true, visit: { ...visit, confirmed: true }, items: [] }), 'confirmed')

const unconfirmed = visitQuickContext({ customerFirstName: 'Maria', hasCustomer: true, visit, items: [] })
assert.deepEqual(pickQuickChips(messages, unconfirmed).map(message => message.command), ['confirm', 'link', 'joining', 'how'])
const noLink = visitQuickContext({ customerFirstName: 'Maria', hasCustomer: true, visit: { ...visit, vars: { ...vars, visitLink: '' } }, items: [] })
assert.deepEqual(pickQuickChips(messages, noLink).map(message => message.command), ['confirm', 'joining'])
const waiting = visitQuickContext({ customerFirstName: 'Maria', hasCustomer: true, visit, items: [outbound, inbound] })
assert.deepEqual(pickQuickChips(messages, waiting).map(message => message.command), ['newtime', 'moved', 'link'])
const unknown = visitQuickContext({ customerFirstName: null, hasCustomer: false, visit: null, items: [] })
assert.deepEqual(pickQuickChips(messages, unknown).map(message => message.command), ['who'])
const unknownMenu = quickMenuGroups(messages, unknown, '')
assert.deepEqual(unknownMenu.map(group => group.groupName), ['Confirm', 'Reschedule', 'Before the visit', 'Unknown number'])
assert.equal(unknownMenu[0].items.find(item => item.message.command === 'confirm')?.disabledReason, 'Needs a visit')
assert.equal(unknownMenu[0].items.find(item => item.message.command === 'joining')?.disabledReason, null)
assert.equal(fillQuickMessage(messages[0].body, unconfirmed), 'Hi Maria, just checking we\'re still on for Wed, Oct 7 at 10:00 AM. Reply YES to confirm.')
assert.equal(emptyVisitMessageVars('Maria').visitLink, '')

// Optimistic skip and undo
const sheet: VisitSheetData = {
  meetingId: 'm1',
  customerId: 'c1',
  customerName: 'Maria Lopez',
  scheduledFor: '2026-10-13T17:00:00.000Z',
  meter: meter({ texted: 'delivered', nextReminder: { at: MON_6PM } }),
  steps: [step({}), reminder({})],
  invite: { invitedAt: null, refusedAt: null },
  vars,
  phoneChangedSinceFailure: false,
  texting: { ok: true },
  conversations: [{ conversationId: 'v1', line: { id: 'l1', label: 'Main line' }, isMainLine: true, messageCount: 1 }],
  comingUp: [{ kind: 'day_before_reminder', meetingId: 'm1', plannedFor: MON_6PM, body: 'Reminder' }],
  replyMatches: {},
}
const skippedSheet = applySkip(sheet, 'day_before_reminder', now)
assert.equal(skippedSheet.steps[1].state, 'skipped')
assert.equal(skippedSheet.steps[1].row?.reason, 'manual')
assert.equal(skippedSheet.meter.nextReminder, 'skipped')
assert.deepEqual(skippedSheet.comingUp, [])
assert.equal(sheet.comingUp.length, 1)
assert.equal(describeVisitStep(skippedSheet.steps[1], now).status, 'Skipped by you')
assert.equal(skippedSheet.steps[0], sheet.steps[0])
const undone = applyUnskip(skippedSheet, 'day_before_reminder')
assert.equal(undone.steps[1].state, 'scheduled')
assert.equal(undone.steps[1].row, null)
assert.deepEqual(undone.meter.nextReminder, { at: MON_6PM })

console.log('✅ visit meter, steps, editor check and quick context verified')

assert.equal(isVisitRefusal({ data: { code: 'PRECONDITION_FAILED' } }), true)
assert.equal(isVisitRefusal({ data: { code: 'INTERNAL_SERVER_ERROR' } }), false)
assert.equal(isVisitRefusal(null), false)
