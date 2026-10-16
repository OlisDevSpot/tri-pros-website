'use client'

import type { PausableVisitMessageKind } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitSheetData } from '@/shared/modules/meetings/conversations/types'

import { useState } from 'react'

import { ConversationLineSwitcher } from '@/shared/modules/meetings/conversations/components/conversation-line-switcher'
import { MeetingConversation } from '@/shared/modules/meetings/conversations/components/meeting-conversation'
import { TEXTING_BLOCKED_COPY } from '@/shared/modules/voip/conversations/constants/texting'

interface VisitSheetConversationTabProps {
  data: VisitSheetData
  canUpdate: boolean
  /** "Edit text" on a coming-up text: the sheet switches to Sequence with that step's editor open. */
  onEditText: (kind: PausableVisitMessageKind) => void
  onSkip: (kind: PausableVisitMessageKind) => void
}

export function VisitSheetConversationTab({ data, canUpdate, onEditText, onSkip }: VisitSheetConversationTabProps) {
  const [selectedId, setSelectedId] = useState(data.conversations[0]?.conversationId ?? null)
  const selected = data.conversations.find(conversation => conversation.conversationId === selectedId) ?? data.conversations[0]

  if (!selected) {
    return <p className="p-4 text-sm text-muted-foreground">{TEXTING_BLOCKED_COPY.no_phone}</p>
  }

  return (
    <>
      {data.conversations.length > 1 && (
        <div className="shrink-0 px-4 pt-3">
          <ConversationLineSwitcher conversations={data.conversations} value={selected.conversationId} onValueChange={setSelectedId} />
        </div>
      )}
      <MeetingConversation
        key={selected.conversationId}
        conversationId={selected.conversationId}
        // The visit texts go out from the main line, so the visit layer belongs to that conversation only.
        visit={selected.isMainLine
          ? {
              meetingId: data.meetingId,
              vars: data.vars,
              confirmed: data.meter.confirmed !== null,
              comingUp: data.comingUp,
              replyMatches: data.replyMatches,
              canUpdate,
              onEditComingUp: item => onEditText(item.kind),
              onSkipComingUp: item => onSkip(item.kind),
            }
          : null}
        className="min-h-0 flex-1"
      />
    </>
  )
}
