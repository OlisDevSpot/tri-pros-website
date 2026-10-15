export const actionableTwilioCodes = ['30003', '30004', '30005', '30006', '30007', '21610'] as const
export type ActionableTwilioCode = (typeof actionableTwilioCodes)[number]

/** The Twilio error codes a dispatcher can act on, in words they would use. */
export const TWILIO_FAILURE_COPY: Record<ActionableTwilioCode, string> = {
  30003: 'the phone is off or unreachable',
  30004: 'they opted out (STOP)',
  30005: 'unknown or inactive number',
  30006: 'landline or can\'t receive texts',
  30007: 'blocked by the carrier as spam',
  21610: 'they opted out (STOP)',
}
