import z from 'zod'

import { defineEntitySpec } from '@/shared/dal/server/lib/define-spec'
import { insertVoipConversationSchema, selectVoipConversationSchema, voipConversations } from '@/shared/db/schema/voip-conversations'
import { voipDidServerSpec } from '@/shared/entities/voip-dids/lib/server-spec'
import { VOIP_CONVERSATION } from '@/shared/modules/voip/conversations/lib/constants'

// The line and the number never change; archive and read are the only things anyone edits.
const updateVoipConversationSchema = z.object({
  archivedAt: z.iso.datetime({ offset: true }).nullable().optional(),
  lastReadAt: z.iso.datetime({ offset: true }).nullable().optional(),
})

export const voipConversationSchemas = {
  insert: insertVoipConversationSchema,
  update: updateVoipConversationSchema,
}

// Whoever may read a line reads its conversations; nothing on the conversation itself decides who sees it.
export const voipConversationServerSpec = defineEntitySpec({
  entityName: VOIP_CONVERSATION,
  subject: VOIP_CONVERSATION,
  conditionColumns: [],
  parent: { spec: voipDidServerSpec, fk: voipConversations.voipDidId },
  table: voipConversations,
  schemas: {
    insert: insertVoipConversationSchema,
    update: updateVoipConversationSchema,
    select: selectVoipConversationSchema,
  },
})
