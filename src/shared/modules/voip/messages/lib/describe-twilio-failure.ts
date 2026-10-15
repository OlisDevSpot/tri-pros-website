import type { TwilioFailureCode } from '@/shared/modules/voip/messages/constants/twilio-failure'
import type { ActionableTwilioCode } from '@/shared/modules/voip/messages/constants/twilio-failure-copy'

import { actionableTwilioCodes, TWILIO_FAILURE_COPY } from '@/shared/modules/voip/messages/constants/twilio-failure-copy'

export function isTwilioFailureCode(reason: string): reason is TwilioFailureCode {
  return reason.startsWith('twilio:')
}

function isActionableTwilioCode(code: string): code is ActionableTwilioCode {
  return (actionableTwilioCodes as readonly string[]).includes(code)
}

/** Why a text did not arrive, in plain words. Takes a recorded reason (`twilio:30006`, `send_error`) or null. */
export function twilioFailureCopy(reason: string | null): string {
  const code = reason?.replace(/^twilio:/, '') ?? ''
  if (isActionableTwilioCode(code)) {
    return TWILIO_FAILURE_COPY[code]
  }
  return /^\d+$/.test(code) ? `the carrier didn't deliver it (Twilio ${code})` : 'the send failed'
}
