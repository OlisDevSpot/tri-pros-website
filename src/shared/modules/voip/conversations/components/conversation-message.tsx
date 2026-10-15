import type { ReactNode } from 'react'

import type { ConversationMessageItem } from '@/shared/modules/voip/conversations/types'

import { Bubble, BubbleContent } from '@/shared/components/ui/bubble'
import { Message, MessageContent, MessageFooter, MessageHeader } from '@/shared/components/ui/message'
import { cn } from '@/shared/lib/utils'
import { messageFooter, messageHeader } from '@/shared/modules/voip/conversations/lib/describe-conversation-message'

interface ConversationMessageProps {
  item: ConversationMessageItem
  /** A line under the message from whoever knows more about it (the visit side's YES note). */
  note?: ReactNode
}

export function ConversationMessage({ item, note }: ConversationMessageProps) {
  const align = item.direction === 'outbound' ? 'end' : 'start'
  const header = messageHeader(item.source)
  const footer = messageFooter(item)
  const variant = footer.failed ? 'destructive' : align === 'end' ? 'ours' : 'theirs'

  return (
    <Message align={align}>
      <MessageContent>
        {header && <MessageHeader>{header}</MessageHeader>}
        <Bubble align={align} variant={variant}>
          <BubbleContent className="whitespace-pre-wrap wrap-anywhere">{item.body}</BubbleContent>
        </Bubble>
        <MessageFooter className={cn(footer.failed && 'text-destructive-text')}>{footer.text}</MessageFooter>
        {note}
      </MessageContent>
    </Message>
  )
}
