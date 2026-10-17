import type { ComingUpItem } from '@/shared/modules/meetings/conversations/types'

import { Bubble, BubbleContent } from '@/shared/components/ui/bubble'
import { Button } from '@/shared/components/ui/button'
import { Marker, MarkerContent } from '@/shared/components/ui/marker'
import { Message, MessageContent, MessageFooter, MessageHeader } from '@/shared/components/ui/message'
import { formatBusinessWeekdayTime } from '@/shared/lib/business-time'
import { VISIT_COMING_UP_LABEL, VISIT_MESSAGE_LABELS } from '@/shared/modules/meetings/conversations/constants/visit-step-copy'

interface VisitComingUpProps {
  items: ComingUpItem[]
  canUpdate: boolean
  skipPending: boolean
  onEdit: (item: ComingUpItem) => void
  onSkip: (item: ComingUpItem) => void
}

export function VisitComingUp({ items, canUpdate, skipPending, onEdit, onSkip }: VisitComingUpProps) {
  return (
    <section aria-label={VISIT_COMING_UP_LABEL} className="space-y-3">
      <Marker variant="separator"><MarkerContent>{VISIT_COMING_UP_LABEL}</MarkerContent></Marker>
      {items.map(item => (
        <Message key={`${item.meetingId}-${item.kind}`} align="end">
          <MessageContent>
            <MessageHeader>{`${VISIT_MESSAGE_LABELS[item.kind]} · scheduled`}</MessageHeader>
            <Bubble align="end" variant="scheduled">
              <BubbleContent className="whitespace-pre-wrap wrap-anywhere">{item.body}</BubbleContent>
            </Bubble>
            <MessageFooter className="flex-wrap gap-1">
              <span>{`${formatBusinessWeekdayTime(item.plannedFor)}: goes out automatically`}</span>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2" disabled={!canUpdate} onClick={() => onEdit(item)}>Edit text</Button>
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2" disabled={!canUpdate || skipPending} onClick={() => onSkip(item)}>Skip</Button>
            </MessageFooter>
          </MessageContent>
        </Message>
      ))}
    </section>
  )
}
