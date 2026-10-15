import type { TwilioFailureCode } from '@/shared/modules/voip/messages/constants/twilio-failure'

import { RestException } from '@/shared/services/providers/twilio/client'

export function twilioFailureCode(error: unknown): TwilioFailureCode {
  if (error instanceof RestException) {
    return `twilio:${error.code ?? error.status ?? 'unknown'}`
  }
  return 'twilio:unknown'
}
