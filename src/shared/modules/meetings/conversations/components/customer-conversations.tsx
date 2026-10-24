'use client'

import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { Skeleton } from '@/shared/components/ui/skeleton'
import { useAbility } from '@/shared/domains/permissions/client'
import { ConversationLineSwitcher } from '@/shared/modules/meetings/conversations/components/conversation-line-switcher'
import { MeetingConversation } from '@/shared/modules/meetings/conversations/components/meeting-conversation'
import { openVisitSheet } from '@/shared/modules/meetings/conversations/lib/open-visit-sheet'
import { isVisitRefusal, visitSheetRefetchInterval } from '@/shared/modules/meetings/conversations/lib/visit-sheet-refetch-interval'
import { noConversationCopy } from '@/shared/modules/voip/conversations/constants/conversation-copy'
import { useTRPC } from '@/trpc/helpers'

interface CustomerConversationsProps {
  customerId: string
  firstName: string | null
  /** The meeting the profile was opened for; its visit layer shows when the viewer may see visit messages. */
  highlightMeetingId?: string
}

export function CustomerConversations({ customerId, firstName, highlightMeetingId }: CustomerConversationsProps) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const ability = useAbility()
  const visitMeetingId = highlightMeetingId && ability.can('read', 'VisitMessages') ? highlightMeetingId : null
  const sheet = useQuery(trpc.meetingsRouter.conversations.forMeeting.queryOptions(visitMeetingId ? { meetingId: visitMeetingId } : skipToken, { refetchInterval: visitSheetRefetchInterval(queryClient) }))
  // A past or decided meeting has no visit sheet; the customer's own conversations stand in.
  const useList = !visitMeetingId || isVisitRefusal(sheet.error) || (sheet.isError && !sheet.data)
  const list = useQuery(trpc.voipRouter.conversations.list.queryOptions(useList ? { customerId } : skipToken))
  const conversations = useList ? list.data : sheet.data?.conversations
  const [selectedId, setSelectedId] = useState<string | null>(null)

  if (!conversations) {
    return (
      <div aria-busy="true" aria-label="Loading conversations" className="space-y-3">
        <Skeleton className="h-16 w-2/3" />
        <Skeleton className="ml-auto h-24 w-3/4" />
      </div>
    )
  }
  const selected = conversations.find(conversation => conversation.conversationId === selectedId) ?? conversations[0]
  if (!selected) {
    return <p className="py-8 text-center text-sm text-muted-foreground">{noConversationCopy(firstName)}</p>
  }

  const data = useList ? null : sheet.data
  return (
    <div className="flex h-full min-h-80 flex-col gap-3 rounded-xl border bg-card shadow-xs">
      {conversations.length > 1 && (
        <div className="px-4 pt-3">
          <ConversationLineSwitcher conversations={conversations} value={selected.conversationId} onValueChange={setSelectedId} />
        </div>
      )}
      <MeetingConversation
        key={selected.conversationId}
        conversationId={selected.conversationId}
        visit={data && selected.isMainLine
          ? {
              meetingId: data.meetingId,
              vars: data.vars,
              confirmed: data.meter.confirmed !== null,
              comingUp: data.comingUp,
              replyMatches: data.replyMatches,
              canUpdate: ability.can('update', 'VisitMessages'),
              skipPending: false,
              // The sequence's controls live in the visit sheet, which opens over the profile.
              onEditComingUp: () => openVisitSheet(data.meetingId),
              onSkipComingUp: () => openVisitSheet(data.meetingId),
            }
          : null}
        className="min-h-0 flex-1"
      />
    </div>
  )
}
