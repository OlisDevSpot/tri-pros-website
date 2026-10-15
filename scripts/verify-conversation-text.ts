import type { ConversationMessageItem } from '@/shared/modules/voip/conversations/types'
import type { QuickMessage, QuickMessageContext } from '@/shared/modules/voip/quick-messages/types'
import type { MergeToken } from '@/shared/services/voip/lib/sms-merge-template'

import assert from 'node:assert/strict'

import { groupConversationDays } from '@/shared/modules/voip/conversations/lib/conversation-days'
import { emptyConversationCopy, messageFooter, messageHeader } from '@/shared/modules/voip/conversations/lib/describe-conversation-message'
import {
  addQuickMessage,
  checkQuickMessage,
  fillQuickMessage,
  moveQuickMessage,
  pickQuickChips,
  quickMenuGroups,
  removeQuickMessage,
  replaceQuickMessage,
} from '@/shared/modules/voip/quick-messages/lib/quick-messages'

interface Vars { firstName: string, visitDate: string, visitLink: string }
const TOKENS: readonly MergeToken<Vars>[] = [
  { token: 'first_name', label: 'First name', sample: 'Maria', resolve: vars => vars.firstName },
  { token: 'visit_date', label: 'Visit date', sample: 'Wed, Oct 7', resolve: vars => vars.visitDate },
  { token: 'visit_link', label: 'Visit link', sample: 'https://x', resolve: vars => vars.visitLink },
]
const vars: Vars = { firstName: 'Maria', visitDate: 'Wed, Oct 7', visitLink: 'https://x' }
function context(patch: Partial<QuickMessageContext<Vars>> = {}): QuickMessageContext<Vars> {
  return {
    tokens: TOKENS,
    vars,
    chipCommands: ['confirm', 'link', 'joining'],
    explainMissing: missing => `Needs ${missing.map(token => token.label).join(' and ')}`,
    ...patch,
  }
}

const messages: QuickMessage[] = [
  { id: 'a', sortOrder: 0, groupName: 'Confirm', command: 'confirm', name: 'Ask to confirm', body: 'Hi {{first_name}}, still on for {{visit_date}}?' },
  { id: 'b', sortOrder: 1, groupName: 'Confirm', command: 'link', name: 'Resend visit page', body: 'Your visit page: {{visit_link}}' },
  { id: 'c', sortOrder: 2, groupName: 'Confirm', command: 'joining', name: 'Who\'s joining?', body: 'Will anyone else join us?' },
  { id: 'd', sortOrder: 3, groupName: 'Reschedule', command: 'newtime', name: 'Offer another time', body: 'What time works better?' },
]

// Chips, the slash menu and filling
assert.deepEqual(pickQuickChips(messages, context()).map(message => message.command), ['confirm', 'link', 'joining'])
assert.deepEqual(pickQuickChips(messages, context({ vars: { ...vars, visitLink: '' } })).map(message => message.command), ['confirm', 'joining'])
const menu = quickMenuGroups(messages, context({ vars: { ...vars, visitLink: '' } }), '')
assert.deepEqual(menu.map(group => group.groupName), ['Confirm', 'Reschedule'])
assert.equal(menu[0].items.find(item => item.message.command === 'link')?.disabledReason, 'Needs Visit link')
assert.deepEqual(quickMenuGroups(messages, context(), 'res').flatMap(group => group.items.map(item => item.message.command)), ['link'])
assert.equal(fillQuickMessage(messages[0].body, context()), 'Hi Maria, still on for Wed, Oct 7?')

// Whole-list edits, in display order, with ids kept
assert.deepEqual(moveQuickMessage(messages, 'b', -1).map(item => item.id), ['b', 'a', 'c', 'd'])
assert.deepEqual(moveQuickMessage(messages, 'a', -1).map(item => item.id), ['a', 'b', 'c', 'd'])
assert.deepEqual(moveQuickMessage(messages, 'c', 1).map(item => item.id), ['a', 'b', 'c', 'd'])
assert.deepEqual(removeQuickMessage(messages, 'b').map(item => item.id), ['a', 'c', 'd'])
const added = addQuickMessage(messages, { groupName: 'Confirm', command: 'late', name: 'Running late', body: 'Running late' })
assert.deepEqual(added.map(item => item.id ?? item.command), ['a', 'b', 'c', 'late', 'd'])
assert.equal(replaceQuickMessage(messages, 'd', { ...messages[3], name: 'New time' })[3].name, 'New time')

// The editor's check
const taken = checkQuickMessage({ name: 'Again', command: '/Confirm', groupName: 'Confirm', text: 'See you [Visit dte]' }, messages, null, TOKENS)
assert.equal(taken.draft.command, 'confirm')
assert.equal(taken.errors.command, 'That command is taken by Ask to confirm.')
assert.deepEqual(taken.warnings, ['[Visit dte] isn\'t a field, so it goes out exactly as typed.'])
assert.equal(checkQuickMessage({ name: 'Ask to confirm', command: 'confirm', groupName: 'Confirm', text: 'Hi [First name]' }, messages, 'a', TOKENS).errors.command, undefined)
assert.equal(checkQuickMessage({ name: '', command: 'x', groupName: '', text: '' }, messages, null, TOKENS).errors.name, 'Give it a name.')
assert.equal(checkQuickMessage({ name: 'a', command: 'x', groupName: 'g', text: 'b' }, messages, null, TOKENS).errors.command, 'Use 2 to 20 lowercase letters, numbers or dashes.')
assert.equal(checkQuickMessage({ name: 'a', command: 'ab', groupName: 'g', text: 'Hi [First name]' }, messages, null, TOKENS).draft.body, 'Hi {{first_name}}')

// Days and message lines
const outbound: ConversationMessageItem = { id: 'o', direction: 'outbound', source: { type: 'system', label: 'Visit summary' }, body: 'x', status: 'delivered', at: '2026-10-09T17:00:00.000Z', failureReason: null }
const inbound: ConversationMessageItem = { ...outbound, id: 'i', direction: 'inbound', source: { type: 'homeowner' }, status: 'received', at: '2026-10-09T18:00:00.000Z' }
const days = groupConversationDays([outbound, inbound, { ...inbound, id: 'i2', at: '2026-10-13T18:00:00.000Z' }], new Date('2026-10-13T20:00:00.000Z'))
assert.deepEqual(days.map(day => day.label), ['Friday, Oct 9', 'Today'])
assert.equal(days[0].items.length, 2)
assert.equal(messageHeader({ type: 'system', label: 'Visit summary' }), 'Visit summary')
assert.equal(messageHeader({ type: 'staff', firstName: 'Dana' }), 'Dana')
assert.equal(messageHeader({ type: 'homeowner' }), null)
assert.deepEqual(messageFooter(outbound), { text: '10:00 AM · Delivered', failed: false })
assert.deepEqual(messageFooter({ ...outbound, status: 'queued' }), { text: 'Sending…', failed: false })
assert.deepEqual(messageFooter({ ...outbound, status: 'undelivered', failureReason: 'twilio:30006' }), { text: '10:00 AM · Not delivered: landline or can\'t receive texts', failed: true })
assert.deepEqual(messageFooter(inbound), { text: '11:00 AM', failed: false })
assert.equal(emptyConversationCopy('Maria'), 'No texts with Maria yet.')
assert.equal(emptyConversationCopy(null), 'No texts with this number yet.')

console.log('✅ conversation text helpers verified')
