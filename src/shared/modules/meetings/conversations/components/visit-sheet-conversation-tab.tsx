'use client'

import type { PausableVisitMessageKind } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitSheetData } from '@/shared/modules/meetings/conversations/types'

import { ConversationLineSwitcher } from '@/shared/modules/meetings/conversations/components/conversation-line-switcher'
import { MeetingConversation } from '@/shared/modules/meetings/conversations/components/meeting-conversation'
import { noConversationCopy } from '@/shared/modules/voip/conversations/constants/conversation-copy'
import { TEXTING_BLOCKED_COPY } from '@/shared/modules/voip/conversations/constants/texting'

interface VisitSheetConversationTabProps {
  data: VisitSheetData
  selectedId: string | null
  onSelect: (conversationId: string) => void
  canUpdate: boolean
  /** "Edit text" on a coming-up text: the sheet switches to Sequence with that step's editor open. */
  onEditText: (kind: PausableVisitMessageKind) => void
  onSkip: (kind: PausableVisitMessageKind) => void
  skipPending: boolean
}

export function VisitSheetConversationTab({ data, selectedId, onSelect, canUpdate, onEditText, onSkip, skipPending }: VisitSheetConversationTabProps) {
  const selected = data.conversations.find(conversation => conversation.conversationId === selectedId) ?? data.conversations[0]

  if (!selected) {
    const noPhone = !data.texting.ok && data.texting.reason === 'no_phone'
    return <p className="p-4 text-sm text-muted-foreground">{noPhone ? TEXTING_BLOCKED_COPY.no_phone : noConversationCopy(data.vars.firstName)}</p>
  }

  return (
    <>
      {data.conversations.length > 1 && (
        <div className="shrink-0 px-4 pt-3">
          <ConversationLineSwitcher conversations={data.conversations} value={selected.conversationId} onValueChange={onSelect} />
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
              skipPending,
              onEditComingUp: item => onEditText(item.kind),
              onSkipComingUp: item => onSkip(item.kind),
            }
          : null}
        className="min-h-0 flex-1"
      />
    </>
  )
}
