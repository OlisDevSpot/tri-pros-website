'use client'

import type { VisitReplyMatch } from '@/shared/modules/meetings/conversations/constants/visit-steps'
import type { ComingUpItem, VisitMessageVars } from '@/shared/modules/meetings/conversations/types'

import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { Skeleton } from '@/shared/components/ui/skeleton'
import { useInvalidation } from '@/shared/dal/client/hooks/use-invalidation'
import { useAbility } from '@/shared/domains/permissions/client'
import { cn } from '@/shared/lib/utils'
import { ReplyMatchNote } from '@/shared/modules/meetings/conversations/components/reply-match-note'
import { VisitComingUp } from '@/shared/modules/meetings/conversations/components/visit-coming-up'
import { VISIT_CONVERSATION_EMPTY_SUFFIX } from '@/shared/modules/meetings/conversations/constants/visit-step-copy'
import { VISIT_TEXT_FIELD_TOKENS } from '@/shared/modules/meetings/conversations/constants/visit-text-fields'
import { sampleVisitMessageVars } from '@/shared/modules/meetings/conversations/lib/sample-visit-message-vars'
import { visitQuickContext } from '@/shared/modules/meetings/conversations/lib/visit-quick-context'
import { ConversationComposer } from '@/shared/modules/voip/conversations/components/conversation-composer'
import { ConversationMessages } from '@/shared/modules/voip/conversations/components/conversation-messages'
import { TEXTING_BLOCKED_COPY } from '@/shared/modules/voip/conversations/constants/texting'
import { useConversation } from '@/shared/modules/voip/conversations/hooks/use-conversation'
import { useSendConversationText } from '@/shared/modules/voip/conversations/hooks/use-send-conversation-text'
import { emptyConversationCopy } from '@/shared/modules/voip/conversations/lib/describe-conversation-message'
import { QuickMessagesManageSheet } from '@/shared/modules/voip/quick-messages/components/quick-messages-manage-sheet'
import { useQuickMessages } from '@/shared/modules/voip/quick-messages/hooks/use-quick-messages'
import { useTRPC } from '@/trpc/helpers'

export interface MeetingConversationVisit {
  meetingId: string
  vars: VisitMessageVars
  confirmed: boolean
  comingUp: ComingUpItem[]
  replyMatches: Record<string, VisitReplyMatch>
  canUpdate: boolean
  onEditComingUp: (item: ComingUpItem) => void
  onSkipComingUp: (item: ComingUpItem) => void
}

interface MeetingConversationProps {
  conversationId: string
  /** The visit layer (coming up, YES notes, visit fields). Null outside a visit, or on a line the visit texts do not use. */
  visit: MeetingConversationVisit | null
  className?: string
}

export function MeetingConversation({ conversationId, visit, className }: MeetingConversationProps) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const { invalidateMeeting } = useInvalidation()
  const ability = useAbility()
  const conversation = useConversation({ conversationId })
  const quick = useQuickMessages()
  const send = useSendConversationText()
  const [manageOpen, setManageOpen] = useState(false)

  if (conversation.isError) {
    return <p className="p-4 text-sm text-destructive-text">{`Couldn't load the texts. ${conversation.error.message}`}</p>
  }
  if (!conversation.data) {
    return (
      <div aria-busy="true" aria-label="Loading texts" className={cn('flex-1 space-y-3 p-4', className)}>
        <Skeleton className="h-16 w-2/3" />
        <Skeleton className="ml-auto h-24 w-3/4" />
      </div>
    )
  }

  const data = conversation.data
  const firstName = data.customer?.firstName ?? null
  const quickContext = visitQuickContext({
    customerFirstName: firstName,
    hasCustomer: data.customer !== null,
    visit: visit && { vars: visit.vars, confirmed: visit.confirmed },
    items: data.items,
  })

  async function sendText(body: string) {
    await send.mutateAsync({ conversationId, body })
    if (visit) {
      // An answered reply changes the visit sheet and the cards' meter line.
      void queryClient.invalidateQueries(trpc.meetingsRouter.conversations.forMeeting.pathFilter())
      invalidateMeeting({ meetingId: visit.meetingId })
    }
  }

  return (
    <div className={cn('flex min-h-0 flex-col', className)}>
      <ConversationMessages
        items={data.items}
        firstName={firstName}
        emptyCopy={visit ? `${emptyConversationCopy(firstName)} ${VISIT_CONVERSATION_EMPTY_SUFFIX}` : undefined}
        renderNote={visit
          ? (item) => {
              const match = visit.replyMatches[item.id]
              return match ? <ReplyMatchNote match={match} /> : null
            }
          : undefined}
        after={visit && visit.comingUp.length > 0
          ? <VisitComingUp items={visit.comingUp} canUpdate={visit.canUpdate} onEdit={visit.onEditComingUp} onSkip={visit.onSkipComingUp} />
          : undefined}
        className="min-h-0 flex-1"
      />
      <div className="shrink-0 px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <ConversationComposer
          key={data.conversationId}
          draftKey={data.conversationId}
          firstName={firstName}
          lineLabel={data.line.label}
          quickMessages={quick.messages}
          quickContext={quickContext}
          disabledReason={data.texting.ok ? null : TEXTING_BLOCKED_COPY[data.texting.reason]}
          onSend={sendText}
          onManage={() => setManageOpen(true)}
        />
      </div>
      <QuickMessagesManageSheet
        open={manageOpen}
        onOpenChange={setManageOpen}
        messages={quick.messages}
        canUpdate={ability.can('update', 'AppSetting')}
        tokens={VISIT_TEXT_FIELD_TOKENS}
        sampleVars={sampleVisitMessageVars()}
        onSave={quick.save}
        onReset={quick.reset}
      />
    </div>
  )
}
