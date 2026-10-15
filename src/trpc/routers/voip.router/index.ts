import { createTRPCRouter } from '../../init'
import { conversationsRouter } from './conversations.router'

export const voipRouter = createTRPCRouter({
  conversations: conversationsRouter,
})
