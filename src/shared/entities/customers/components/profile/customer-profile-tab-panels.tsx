'use client'

import type { useCustomerEditForm } from '@/shared/entities/customers/hooks/use-customer-edit-form'
import type { CustomerProfileData } from '@/shared/entities/customers/types'
import type { CustomerProfileMeetingTab } from '@/shared/entities/customers/types/profile-modal'
import { TabsContent } from '@/shared/components/ui/tabs'
import { Can } from '@/shared/domains/permissions/ui/can'
import { CustomerMeetingsList } from '@/shared/entities/meetings/components/customer-meetings-list'
import { CustomerConversations } from '@/shared/modules/meetings/conversations/components/customer-conversations'
import { displayFirstName } from '@/shared/modules/meetings/conversations/lib/display-first-name'
import { MeetingActionsHost } from '@/shared/modules/meetings/core/components/meeting-actions-host'
import { CustomerProjectsList } from '@/shared/modules/projects/core/components/customer-projects-list'
import { ProjectActionsHost } from '@/shared/modules/projects/core/components/project-actions-host'
import { ProposalActionsHost } from '@/shared/modules/proposals/core/components/proposal-actions-host'
import { CustomerProfileOverview } from './customer-profile-overview'

interface Props {
  data: CustomerProfileData
  editForm: ReturnType<typeof useCustomerEditForm>
  highlightMeetingId?: string
  onMutationSuccess: () => void
  onOpenMeeting: (meetingId: string, tab?: CustomerProfileMeetingTab) => void
}

export function CustomerProfileTabPanels({ data, editForm, highlightMeetingId, onMutationSuccess, onOpenMeeting }: Props) {
  // A meeting's View and View conversation, inside its own customer's profile, move this profile instead of stacking a second copy.
  return (
    <MeetingActionsHost overrides={{ onView: meeting => onOpenMeeting(meeting.id), onViewConversation: meeting => onOpenMeeting(meeting.id, 'conversation') }}>
      <ProposalActionsHost>
        <ProjectActionsHost>
          <TabsContent className="mt-0 p-4 md:p-6" value="overview">
            <CustomerProfileOverview data={data} editForm={editForm} onOpenMeeting={onOpenMeeting} />
          </TabsContent>
          <TabsContent className="mt-0 p-4 md:p-6" value="meetings">
            <CustomerMeetingsList highlightMeetingId={highlightMeetingId} meetings={data.meetings} />
          </TabsContent>
          <Can permission={['read', 'Project']}>
            <TabsContent className="mt-0 p-4 md:p-6" value="projects">
              <CustomerProjectsList data={data} highlightMeetingId={highlightMeetingId} onMutationSuccess={onMutationSuccess} />
            </TabsContent>
          </Can>
          <Can permission={['read', 'VoipConversation']}>
            <TabsContent className="mt-0 h-full p-4 md:p-6" value="conversation">
              <CustomerConversations key={highlightMeetingId ?? 'customer'} customerId={data.customer.id} firstName={displayFirstName({ name: data.customer.name, nickname: null })} highlightMeetingId={highlightMeetingId} />
            </TabsContent>
          </Can>
        </ProjectActionsHost>
      </ProposalActionsHost>
    </MeetingActionsHost>
  )
}
