import z from 'zod'

import { meetingService } from '@/shared/modules/meetings/service'
import { voipConversationSchemas } from '@/shared/modules/voip/conversations/server-spec'
import { voipConversationService } from '@/shared/modules/voip/conversations/service'
import { voipMessageService } from '@/shared/modules/voip/messages/service'
import { dalToTrpc } from '@/trpc/lib/dal-to-trpc'

import { agentProcedure, createTRPCRouter } from '../../init'

// No permission code here: every read and write is scoped by the line rules in the DAL. VoIP knows nothing about
// visits, so the conversation read takes the meetings module's labels for the texts it sent.
export const conversationsRouter = createTRPCRouter({
  get: agentProcedure
    .input(z.object({ conversationId: z.string().uuid() }))
    .query(async ({ ctx, input }) => dalToTrpc(await voipConversationService.get(ctx, input, textIds => meetingService.conversations.labelsForTexts(ctx, { textIds })))),
  list: agentProcedure
    .input(z.object({ customerId: z.string().uuid() }))
    .query(async ({ ctx, input }) => dalToTrpc(await voipConversationService.list(ctx, input))),
  send: agentProcedure
    .input(z.object({ conversationId: z.string().uuid(), body: z.string().trim().min(1).max(1600) }))
    .mutation(async ({ ctx, input }) => dalToTrpc(await voipMessageService.sendToConversation(ctx, { ...input, agentUserId: ctx.actor.userId }))),
  update: agentProcedure
    .input(z.object({ id: z.string().uuid(), data: voipConversationSchemas.update }))
    .mutation(async ({ ctx, input }) => dalToTrpc(await voipConversationService.update(ctx, input))),
})
