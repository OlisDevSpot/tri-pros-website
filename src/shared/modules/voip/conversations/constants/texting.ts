export const textingBlockedReasons = ['no_main_line', 'landline', 'opted_out', 'no_phone'] as const
export type TextingBlockedReason = (typeof textingBlockedReasons)[number]

/** A last failed text with one of these reasons means the number cannot take texts at all. */
export const TEXTING_LANDLINE_REASONS: readonly string[] = ['twilio:30006']

/** A last failed text with one of these reasons means the homeowner opted out, so nothing more may be sent. */
export const TEXTING_OPTED_OUT_REASONS: readonly string[] = ['twilio:21610', 'twilio:30004', 'dnc']

/** The reply box's placeholder while texting this number cannot work. */
export const TEXTING_BLOCKED_COPY: Record<TextingBlockedReason, string> = {
  no_main_line: 'No main line is configured.',
  landline: 'This number can\'t receive texts.',
  opted_out: 'They replied STOP. Texting is off.',
  no_phone: 'There is no phone on file.',
}
