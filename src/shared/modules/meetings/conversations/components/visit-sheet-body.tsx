'use client'

import type { CustomerProfileTab } from '@/shared/entities/customers/types/profile-modal'
import type { VisitMessageSequenceKind } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitSheetTab } from '@/shared/modules/meetings/conversations/constants/visit-meter'
import type { VisitSheetData } from '@/shared/modules/meetings/conversations/types'

import { useState } from 'react'

import { Button } from '@/shared/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/components/ui/tabs'
import { toneClasses } from '@/shared/constants/status-tones'
import { useAbility } from '@/shared/domains/permissions/client'
import { cn } from '@/shared/lib/utils'
import { openCustomerProfile } from '@/shared/modules/customers/core/lib/open-customer-profile'
import { VisitMessageSteps } from '@/shared/modules/meetings/conversations/components/visit-message-steps'
import { VisitMeterLegend } from '@/shared/modules/meetings/conversations/components/visit-meter-legend'
import { VisitSheetConversationTab } from '@/shared/modules/meetings/conversations/components/visit-sheet-conversation-tab'
import { useVisitMessageActions } from '@/shared/modules/meetings/conversations/hooks/use-visit-message-actions'
import { decideDefaultTab } from '@/shared/modules/meetings/conversations/lib/decide-default-tab'

interface VisitSheetBodyProps {
  /** Updates with each poll. Only the tab is chosen from the first one. */
  data: VisitSheetData
}

export function VisitSheetBody({ data }: VisitSheetBodyProps) {
  const ability = useAbility()
  const canUpdate = ability.can('update', 'VisitMessages')
  // A useState initializer reads the meter once; a reply arriving while the sheet is open must not move the reader.
  const [tab, setTab] = useState<VisitSheetTab>(() => decideDefaultTab(data.meter))
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = data.conversations.find(conversation => conversation.conversationId === selectedId) ?? data.conversations[0]
  const [editKind, setEditKind] = useState<VisitMessageSequenceKind | null>(null)
  const { handlers, sending, skipPending, ResendConfirmDialog } = useVisitMessageActions(data.meetingId)

  function openProfile(tabName: Extract<CustomerProfileTab, 'overview' | 'meetings'>) {
    if (data.customerId) {
      openCustomerProfile({ customerId: data.customerId, defaultTab: tabName, highlightMeetingId: data.meetingId })
    }
  }

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        setTab(value as VisitSheetTab)
        setEditKind(null)
      }}
      className="min-h-0 flex-1 gap-0"
    >
      <ResendConfirmDialog />
      <div className="space-y-3 px-4">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:gap-3">
          <VisitMeterLegend meter={data.meter} className="flex-1" />
          <Button type="button" size="sm" variant="outline" className="self-start" disabled={!data.customerId} onClick={() => openProfile('meetings')}>Open meeting</Button>
        </div>
        <TabsList variant="underline">
          <TabsTrigger value="sequence">Sequence</TabsTrigger>
          <TabsTrigger value="conversation">
            {`Conversation (${selected?.messageCount ?? 0})`}
            {data.meter.waitingReply && (
              <>
                <span aria-hidden className={cn('size-2 rounded-full', toneClasses('action').dot)} />
                <span className="sr-only">, a reply is waiting</span>
              </>
            )}
          </TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="sequence" className="min-h-0 flex-1 overflow-y-auto overscroll-contain scrollbar-gutter-stable px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <VisitMessageSteps
          data={data}
          canUpdate={canUpdate}
          sending={sending}
          skipPending={skipPending}
          initialEdit={editKind}
          handlers={{ ...handlers, onEditPhone: () => openProfile('overview'), onEditEmail: () => openProfile('overview') }}
        />
      </TabsContent>
      <TabsContent value="conversation" className="flex min-h-0 flex-1 flex-col">
        <VisitSheetConversationTab
          data={data}
          selectedId={selected?.conversationId ?? null}
          onSelect={setSelectedId}
          canUpdate={canUpdate}
          onEditText={(kind) => {
            setEditKind(kind)
            setTab('sequence')
          }}
          onSkip={kind => void handlers.onSkip(kind).catch(() => {})}
          skipPending={skipPending}
        />
      </TabsContent>
    </Tabs>
  )
}
