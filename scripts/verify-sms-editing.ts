import type { MergeToken } from '@/shared/services/voip/lib/sms-merge-template'

import assert from 'node:assert/strict'

import { insertAtCursor } from '@/shared/modules/voip/core/lib/insert-at-cursor'
import { keepFieldsMessage, segmentCountCopy, unknownFieldWarning } from '@/shared/modules/voip/core/lib/sms-editor-copy'
import { isTwilioFailureCode, twilioFailureCopy } from '@/shared/modules/voip/messages/lib/describe-twilio-failure'
import { fromFieldLabels, resolveMergeSections, toFieldLabels, unknownFieldLabels } from '@/shared/services/voip/lib/sms-merge-template'

interface Vars { firstName: string, visitTime: string, specialistName: string | null }
const TOKENS: readonly MergeToken<Vars>[] = [
  { token: 'first_name', label: 'First name', sample: 'Maria', resolve: vars => vars.firstName },
  { token: 'visit_time', label: 'Visit time', sample: '10:00 AM', resolve: vars => vars.visitTime },
  { token: 'specialist_name', label: 'Specialist name', sample: 'Oliver', resolve: vars => vars.specialistName ?? '' },
]
const vars: Vars = { firstName: 'Maria', visitTime: '10:00 AM', specialistName: 'Oliver' }

// Field labels
assert.equal(toFieldLabels('Hi {{first_name}} at {{visit_time}} {{nope}}', TOKENS), 'Hi [First name] at [Visit time] {{nope}}')
assert.equal(fromFieldLabels('Hi [first name] at [Visit time] [Visit tme]', TOKENS), 'Hi {{first_name}} at {{visit_time}} [Visit tme]')
assert.deepEqual(unknownFieldLabels('Hi [First name], see you [Visit tme] [Visit tme]', TOKENS), ['[Visit tme]'])
assert.equal(fromFieldLabels(toFieldLabels('{{visit_time}} {{first_name}}', TOKENS), TOKENS), '{{visit_time}} {{first_name}}')
const sectioned = 'A{{#specialist_name}} with {{specialist_name}}{{/specialist_name}}{{^specialist_name}} soon{{/specialist_name}}'
assert.equal(resolveMergeSections(sectioned, TOKENS, { ...vars, specialistName: null }), 'A soon')
assert.equal(resolveMergeSections(sectioned, TOKENS, vars), 'A with {{specialist_name}}')

// Editor copy
assert.equal(unknownFieldWarning('[Visit tme]'), '[Visit tme] isn\'t a field, so it goes out exactly as typed.')
assert.equal(keepFieldsMessage([]), null)
assert.equal(keepFieldsMessage(['[Visit link]']), 'Keep [Visit link]: this text needs it.')
assert.equal(keepFieldsMessage(['[Specialist name]', '[Arrival window]', '[Visit link]']), 'Keep [Specialist name], [Arrival window] and [Visit link]: this text needs them.')
assert.equal(segmentCountCopy('a'.repeat(160)), '160 characters · 1 text')
assert.equal(segmentCountCopy('a'.repeat(161)), '161 characters · 2 texts')
assert.equal(segmentCountCopy('Hi 👋'), '5 characters · 1 text (an emoji makes each text hold 70 characters)')

// Twilio copy
assert.equal(isTwilioFailureCode('twilio:30006'), true)
assert.equal(isTwilioFailureCode('send_error'), false)
assert.equal(twilioFailureCopy('twilio:30006'), 'landline or can\'t receive texts')
assert.equal(twilioFailureCopy('twilio:21610'), 'they opted out (STOP)')
assert.equal(twilioFailureCopy('twilio:30004'), 'they opted out (STOP)')
assert.equal(twilioFailureCopy('twilio:30007'), 'blocked by the carrier as spam')
assert.equal(twilioFailureCopy('twilio:12345'), 'the carrier didn\'t deliver it (Twilio 12345)')
assert.equal(twilioFailureCopy('twilio:unknown'), 'the send failed')
assert.equal(twilioFailureCopy('send_error'), 'the send failed')
assert.equal(twilioFailureCopy(null), 'the send failed')

// Cursor insert, on a stand-in for the textarea it reads
const textarea = { value: 'Hi there', selectionStart: 3, selectionEnd: 8 } as HTMLTextAreaElement
assert.deepEqual(insertAtCursor(textarea, '[First name]'), { value: 'Hi [First name]', caret: 15 })

console.log('✅ SMS editing helpers verified')
