import z from 'zod'

import { quickMessageService } from '@/shared/modules/voip/quick-messages/service'
import { dalToTrpc } from '@/trpc/lib/dal-to-trpc'

import { agentProcedure, createTRPCRouter } from '../../init'

const draft = z.object({
  id: z.string().min(1).max(64).optional(),
  command: z.string().trim().min(1).max(21),
  name: z.string().trim().min(1).max(60),
  groupName: z.string().trim().min(1).max(40),
  body: z.string().trim().min(1).max(1600),
})

// The app-settings rules decide who reads and saves; the config schema decides what a save may hold.
export const quickMessagesRouter = createTRPCRouter({
  list: agentProcedure.query(async ({ ctx }) => dalToTrpc(await quickMessageService.list(ctx))),
  save: agentProcedure
    .input(z.object({ messages: z.array(draft).max(50), baseUpdatedAt: z.string().nullable() }))
    .mutation(async ({ ctx, input }) => dalToTrpc(await quickMessageService.save(ctx, input))),
  reset: agentProcedure.mutation(async ({ ctx }) => dalToTrpc(await quickMessageService.reset(ctx))),
})
