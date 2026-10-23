import type { MeetingOutcomeSentiment, MeetingSit } from '@/shared/constants/enums'

import { MEETING_OUTCOME_LABELS } from '@/shared/entities/meetings/constants/status-colors'

export const MEETING_SIT_LABELS: Record<MeetingSit, string> = {
  sat: 'Sat',
  not_sat: 'Didn\'t Sit',
  unknown: MEETING_OUTCOME_LABELS.not_set,
}

export const MEETING_OUTCOME_SENTIMENT_LABELS: Record<MeetingOutcomeSentiment, string> = {
  positive: 'Positive',
  neutral: 'Neutral',
  negative: 'Negative',
  unset: MEETING_OUTCOME_LABELS.not_set,
}
