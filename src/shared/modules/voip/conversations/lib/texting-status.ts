import type { TextingBlockedReason } from '@/shared/modules/voip/conversations/constants/texting'

import { TEXTING_LANDLINE_REASONS, TEXTING_OPTED_OUT_REASONS } from '@/shared/modules/voip/conversations/constants/texting'

/**
 * Whether a text can reach this number now. `hasConversation` is false when a visit's number has no main-line
 * conversation to send into (no main line, or it moved after booking). The last outbound text's failure counts only
 * while it is the last one.
 */
export function textingStatus(input: { hasPhone: boolean, hasConversation: boolean, doNotContact: boolean, lastOutboundFailure: string | null }): { ok: true } | { ok: false, reason: TextingBlockedReason } {
  if (!input.hasPhone) {
    return { ok: false, reason: 'no_phone' }
  }
  if (!input.hasConversation) {
    return { ok: false, reason: 'no_main_line' }
  }
  if (input.doNotContact || (input.lastOutboundFailure && TEXTING_OPTED_OUT_REASONS.includes(input.lastOutboundFailure))) {
    return { ok: false, reason: 'opted_out' }
  }
  if (input.lastOutboundFailure && TEXTING_LANDLINE_REASONS.includes(input.lastOutboundFailure)) {
    return { ok: false, reason: 'landline' }
  }
  return { ok: true }
}
