import type { ConversationMessageItem } from '@/shared/modules/voip/conversations/types'

import { businessDayKey, formatBusinessTime } from '@/shared/lib/business-time'

export interface ConversationDay {
  key: string
  label: string
  items: ConversationMessageItem[]
}

/** Splits an oldest-first conversation into business days, each labelled for its day separator. */
export function groupConversationDays(items: readonly ConversationMessageItem[], now: Date): ConversationDay[] {
  const today = businessDayKey(now)
  const days: ConversationDay[] = []
  for (const item of items) {
    const key = businessDayKey(new Date(item.at))
    let day = days.at(-1)
    if (day?.key !== key) {
      day = { key, label: key === today ? 'Today' : formatBusinessTime(item.at, { weekday: 'long', month: 'short', day: 'numeric' }), items: [] }
      days.push(day)
    }
    day.items.push(item)
  }
  return days
}
