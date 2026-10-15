'use client'

import type { ReactNode } from 'react'

import type { ConversationMessageItem } from '@/shared/modules/voip/conversations/types'

import { Fragment, useMemo } from 'react'

import { Marker, MarkerContent } from '@/shared/components/ui/marker'
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from '@/shared/components/ui/message-scroller'
import { ConversationMessage } from '@/shared/modules/voip/conversations/components/conversation-message'
import { groupConversationDays } from '@/shared/modules/voip/conversations/lib/conversation-days'
import { emptyConversationCopy } from '@/shared/modules/voip/conversations/lib/describe-conversation-message'

interface ConversationMessagesProps {
  /** Oldest first. */
  items: ConversationMessageItem[]
  firstName: string | null
  /** Replaces the default "No texts with … yet." */
  emptyCopy?: string
  renderNote?: (item: ConversationMessageItem) => ReactNode
  /** Sits at the end of the log, after the newest text (the visit side's "Coming up"). */
  after?: ReactNode
  className?: string
}

export function ConversationMessages({ items, firstName, emptyCopy, renderNote, after, className }: ConversationMessagesProps) {
  const days = useMemo(() => groupConversationDays(items, new Date()), [items])

  return (
    <MessageScrollerProvider autoScroll defaultScrollPosition="end">
      <MessageScroller className={className}>
        <MessageScrollerViewport aria-label={`Texts with ${firstName ?? 'this number'}`} preserveScrollOnPrepend>
          <MessageScrollerContent className="gap-4 p-4">
            {items.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">{emptyCopy ?? emptyConversationCopy(firstName)}</p>
            )}
            {days.map(day => (
              <Fragment key={day.key}>
                <MessageScrollerItem messageId={`day-${day.key}`}>
                  <Marker variant="separator"><MarkerContent>{day.label}</MarkerContent></Marker>
                </MessageScrollerItem>
                {day.items.map(item => (
                  <MessageScrollerItem key={item.id} messageId={item.id}>
                    <ConversationMessage item={item} note={renderNote?.(item)} />
                  </MessageScrollerItem>
                ))}
              </Fragment>
            ))}
            {after && <MessageScrollerItem messageId="after">{after}</MessageScrollerItem>}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  )
}
