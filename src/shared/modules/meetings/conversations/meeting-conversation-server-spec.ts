import { defineSubEntitySpec } from '@/shared/dal/server/lib/define-spec'
import { insertMeetingConversationSchema, meetingConversations, selectMeetingConversationSchema } from '@/shared/db/schema/meeting-conversations'
import { meetingServerSpec } from '@/shared/entities/meetings/lib/server-spec'
import { MEETING_CONVERSATION } from '@/shared/modules/meetings/conversations/lib/constants'

// Written by the server alone: at booking, on a phone change and on a reschedule.
export const meetingConversationServerSpec = defineSubEntitySpec({
  entityName: MEETING_CONVERSATION,
  table: meetingConversations,
  schemas: {
    insert: insertMeetingConversationSchema,
    update: insertMeetingConversationSchema.partial(),
    select: selectMeetingConversationSchema,
  },
  parent: { spec: meetingServerSpec, fk: meetingConversations.meetingId, field: 'conversations' },
})
