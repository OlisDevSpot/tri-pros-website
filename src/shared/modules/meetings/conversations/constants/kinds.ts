export const meetingMessageKinds = ['visit_summary', 'day_before_reminder', 'rep_confirmation', 'confirmation_reply'] as const
export type MeetingMessageKind = (typeof meetingMessageKinds)[number]

/** What the welcome text did about the calendar invite. The meeting column is the record; Google's delivery is not tracked. */
export const visitInviteResults = ['invited', 'already_invited', 'no_email'] as const
export type VisitInviteResult = (typeof visitInviteResults)[number]

export const meetingMessageChannels = ['sms', 'email'] as const
export type MeetingMessageChannel = (typeof meetingMessageChannels)[number]

/** What Tri Pros sent, or chose not to. Replies are texts in the conversation, not visit messages. */
export const meetingMessageStatuses = ['pending', 'sent', 'failed', 'skipped'] as const
export type MeetingMessageStatus = (typeof meetingMessageStatuses)[number]

/** The order a meeting's texts go in. The confirmation reply and the visit cancellation are reactions, not steps. */
export const VISIT_MESSAGE_SEQUENCE = ['visit_summary', 'day_before_reminder', 'rep_confirmation'] as const satisfies readonly MeetingMessageKind[]
export type VisitMessageSequenceKind = (typeof VISIT_MESSAGE_SEQUENCE)[number]

/** The automatic kinds. Only these can be paused or skipped. */
export const pausableVisitMessageKinds = ['day_before_reminder', 'rep_confirmation'] as const satisfies readonly MeetingMessageKind[]
export type PausableVisitMessageKind = (typeof pausableVisitMessageKinds)[number]

export const visitMessageSkipReasons = ['booked_after_noon', 'paused', 'no_phone', 'dnc', 'manual'] as const
export type VisitMessageSkipReason = (typeof visitMessageSkipReasons)[number]

/**
 * Why a step is where it is, when no skip explains it. `sms_disabled` and `send_error` are also stored on
 * visit messages, and older rows hold `no_main_line`; the rest come from the plan alone.
 */
export const visitStepReasons = [
  'never_sent',
  'time_changed',
  'project_meeting',
  'outcome_decided',
  'booked_after_run',
  'no_record',
  'no_rep',
  'before_9am',
  'send_interrupted',
  'sms_disabled',
  'send_error',
  'no_main_line',
] as const
export type VisitStepReason = (typeof visitStepReasons)[number]

/** The codes a visit message stores, only when no text says why. A text's own failure (`dnc`, `twilio:<code>`) stays on the text. */
export const visitMessageReasons = ['manual', 'paused', 'booked_after_noon', 'dnc', 'sms_disabled', 'send_error', 'no_main_line'] as const satisfies readonly (VisitStepReason | VisitMessageSkipReason)[]
export type VisitMessageReason = (typeof visitMessageReasons)[number]

/** One per wording a super-admin can edit. The day-before reminder has two, by whether the homeowner confirmed. */
export const visitMessageTemplateKeys = [
  'visit_summary',
  'day_before_reminder_unconfirmed',
  'day_before_reminder_confirmed',
  'rep_confirmation',
  'confirmation_reply',
] as const
export type VisitMessageTemplateKey = (typeof visitMessageTemplateKeys)[number]
