import { createTRPCRouter } from '../../init'
import { conversationsRouter } from './conversations.router'
import { quickMessagesRouter } from './quick-messages.router'

export const voipRouter = createTRPCRouter({
  conversations: conversationsRouter,
  quickMessages: quickMessagesRouter,
})
