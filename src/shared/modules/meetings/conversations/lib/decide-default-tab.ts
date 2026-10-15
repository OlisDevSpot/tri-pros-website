import type { VisitSheetTab } from '@/shared/modules/meetings/conversations/constants/visit-meter'
import type { VisitMeter } from '@/shared/modules/meetings/conversations/types'

/** A reply waiting for an answer opens the conversation; anything else opens the sequence. */
export function decideDefaultTab(meter: VisitMeter): VisitSheetTab {
  return meter.waitingReply ? 'conversation' : 'sequence'
}
