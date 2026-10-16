'use client'

import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group'

interface ConversationLineSwitcherProps {
  conversations: readonly { conversationId: string, line: { label: string } }[]
  value: string
  onValueChange: (conversationId: string) => void
}

export function ConversationLineSwitcher({ conversations, value, onValueChange }: ConversationLineSwitcherProps) {
  if (conversations.length < 2) {
    return null
  }
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      aria-label="Line"
      value={value}
      // A single-select group sends "" when the active item is pressed again; the conversation stays open.
      onValueChange={next => next && onValueChange(next)}
      className="w-full justify-start overflow-x-auto scrollbar-none"
    >
      {conversations.map(conversation => (
        <ToggleGroupItem key={conversation.conversationId} value={conversation.conversationId} className="shrink-0 px-3 text-xs">
          {conversation.line.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
