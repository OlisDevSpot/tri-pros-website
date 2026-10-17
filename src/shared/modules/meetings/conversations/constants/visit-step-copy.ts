import type { MeetingMessageKind, VisitMessageSequenceKind, VisitMessageSkipReason, VisitMessageTemplateKey, VisitStepReason } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitReplyMatch } from '@/shared/modules/meetings/conversations/constants/visit-steps'

/** The header on a visit text in a conversation, and the title of its sequence row. The server's label lookup reads it too. */
export const VISIT_MESSAGE_LABELS: Record<MeetingMessageKind, string> = {
  visit_summary: 'Visit summary',
  day_before_reminder: 'Day-before reminder',
  rep_confirmation: 'Rep confirmation',
  confirmation_reply: 'Automatic reply',
}

export const VISIT_STEP_TITLES: Record<VisitMessageSequenceKind, string> = {
  visit_summary: VISIT_MESSAGE_LABELS.visit_summary,
  day_before_reminder: VISIT_MESSAGE_LABELS.day_before_reminder,
  rep_confirmation: VISIT_MESSAGE_LABELS.rep_confirmation,
}

/** Planner reasons and skip reasons in a dispatcher's words. A Twilio code goes through `twilioFailureCopy`. */
export const VISIT_STEP_REASON_COPY: Record<VisitStepReason | VisitMessageSkipReason, string> = {
  never_sent: 'it has not gone out',
  time_changed: 'the visit time changed after it went out',
  project_meeting: 'this is a project meeting',
  outcome_decided: 'the visit already has an outcome',
  booked_after_run: 'the visit was booked after this text was due',
  no_record: 'nothing went out when it was due',
  no_rep: 'no specialist is on the visit',
  before_9am: 'the visit starts before 9:00 AM',
  send_interrupted: 'the send was interrupted',
  sms_disabled: 'texting is switched off here',
  send_error: 'the send failed',
  no_main_line: 'no main line is configured',
  booked_after_noon: 'the visit summary went out after noon the day before',
  paused: 'this text is paused for the team',
  no_phone: 'there is no phone on file',
  dnc: 'the customer is on Do Not Contact',
  manual: 'skipped by hand',
}

export const VISIT_REMINDER_VARIANT_COPY = {
  unconfirmed: 'Asks them to reply YES.',
  confirmed: 'The \'see you tomorrow\' version: they already confirmed.',
} as const

/** Which wording an orphaned day-before edit was written for. */
export const VISIT_STALE_EDIT_COPY: Partial<Record<VisitMessageTemplateKey, string>> = {
  day_before_reminder_unconfirmed: 'Your edit was for the unconfirmed version, so the default goes out.',
  day_before_reminder_confirmed: 'Your edit was for the confirmed version, so the default goes out.',
}

export const VISIT_STEP_UNDO_META = 'Undo before it is due and it goes out as planned.'

export const VISIT_STEP_LATE = 'Late: the run has not sent it'

export const VISIT_SEND_AGAIN_BLOCKED = 'Change the phone first: this number did not take the text.'

export const VISIT_INVITE_COPY = {
  title: 'Calendar invite',
  pending: 'Goes out with the visit summary',
  sentMeta: 'Google added them as a guest, so time changes and a cancellation reach them from Google.',
  refused: 'Google rejected the email on file',
  refusedMeta: 'The event is on the calendar without them; fix the email and the next sync adds them.',
  noEmail: 'Not sent: there is no email on file',
} as const

export const VISIT_RESEND_CONFIRM = {
  title: 'Resend the visit summary?',
  message: 'They get the visit summary again, with their visit page link.',
  confirmLabel: 'Resend',
  confirmVariant: 'default' as const,
}

export const VISIT_REPLY_MATCH_COPY: Record<VisitReplyMatch, string> = {
  matched: 'Matched as YES: visit confirmed',
  unmatched: 'Didn\'t confirm this visit time',
}

export const VISIT_COMING_UP_LABEL = 'Coming up'

export const VISIT_CONVERSATION_EMPTY_SUFFIX = 'The visit summary will be the first.'

/** Shown when the visit stops qualifying for visit texts while its sheet is open (outcome set, or its time passed). */
export const VISIT_SHEET_UNAVAILABLE_COPY = 'This visit no longer takes visit texts. It has a result now, or its time has passed.'
