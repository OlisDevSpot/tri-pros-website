import assert from 'node:assert/strict'

import { VISIT_MESSAGE_TEMPLATE_DEFAULTS } from '@/shared/modules/meetings/conversations/constants/templates'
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

console.log('✅ visit gate shapers verified')
