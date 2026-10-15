import type { QuickMessageDraft } from '@/shared/modules/voip/quick-messages/types'

export const QUICK_MESSAGE_GROUPS = ['Confirm', 'Reschedule', 'Before the visit', 'Unknown number'] as const

/** What the team starts with and what "Reset to defaults" puts back. The team changes the wording live in Manage. */
export const QUICK_MESSAGE_DEFAULTS: readonly QuickMessageDraft[] = [
  { groupName: 'Confirm', command: 'confirm', name: 'Ask to confirm', body: 'Hi {{first_name}}, just checking we\'re still on for {{visit_date}} at {{visit_time}}. Reply YES to confirm.' },
  { groupName: 'Confirm', command: 'link', name: 'Resend visit page', body: 'Here\'s your visit page with the agenda and everything you need: {{visit_link}}' },
  { groupName: 'Confirm', command: 'joining', name: 'Who\'s joining?', body: 'Will anyone else be joining us for the visit? We like to make sure everyone who\'ll be part of the decision can be there.' },
  { groupName: 'Reschedule', command: 'newtime', name: 'Offer another time', body: 'No problem! What day and time work better for you?' },
  { groupName: 'Reschedule', command: 'moved', name: 'Moved, confirm new time', body: 'Done! You\'re now set for {{visit_date}} at {{visit_time}}. Reply YES to confirm.' },
  { groupName: 'Before the visit', command: 'how', name: 'How the visit works', body: 'Your specialist is assigned closer to the visit, and you\'ll get their name the morning of. The agenda is on your visit page: {{visit_link}}' },
  { groupName: 'Unknown number', command: 'who', name: 'Who is this?', body: 'Hi! Thanks for your reply. Who am I texting with? I\'ll find your visit.' },
]

export const QUICK_MESSAGE_CHIP_LIMIT = 4

export const QUICK_MESSAGE_COMMAND_PATTERN = /^[a-z0-9-]{2,20}$/

export const QUICK_MESSAGES_RESET_CONFIRM = {
  title: 'Reset quick messages?',
  message: 'This puts back the default quick messages for the whole team. Messages you added or changed are replaced.',
  confirmLabel: 'Reset',
}

export const QUICK_MESSAGES_DELETE_CONFIRM = {
  title: 'Delete this quick message?',
  message: 'It goes for the whole team.',
  confirmLabel: 'Delete',
}
