import { defineSubEntitySpec } from '@/shared/dal/server/lib/define-spec'
import {
  insertMeetingMessageSchema,
  meetingMessages,
  selectMeetingMessageSchema,
} from '@/shared/db/schema/meeting-messages'
import { MEETING_MESSAGE } from '@/shared/modules/meetings/conversations/lib/constants'
import { meetingConversationServerSpec } from '@/shared/modules/meetings/conversations/meeting-conversation-server-spec'

const updateMeetingMessageSchema = insertMeetingMessageSchema.partial()

/** No visibility of its own: whoever reaches the visit reaches its visit messages. The VisitMessages gate on the procedure decides who reaches the surfaces. */
export const meetingMessageServerSpec = defineSubEntitySpec({
  entityName: MEETING_MESSAGE,
  table: meetingMessages,
  schemas: {
    insert: insertMeetingMessageSchema,
    update: updateMeetingMessageSchema,
    select: selectMeetingMessageSchema,
  },
  parent: { spec: meetingConversationServerSpec, fk: meetingMessages.meetingConversationId, field: 'visitMessages' },
})
