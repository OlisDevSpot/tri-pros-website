import z from 'zod'

import { pausableVisitMessageKinds, visitMessageTemplateKeys } from '@/shared/modules/meetings/conversations/constants/kinds'
import { meetingService } from '@/shared/modules/meetings/service'
import { dalToTrpc } from '@/trpc/lib/dal-to-trpc'

import { createTRPCRouter } from '../../init'
import { visitMessagesProcedure, visitMessagesWriteProcedure } from './procedures'

const templateInput = z.object({ meetingId: z.string().uuid(), templateKey: z.enum(visitMessageTemplateKeys) })

export const conversationsRouter = createTRPCRouter({
  sendSummary: visitMessagesWriteProcedure
    .input(z.object({ meetingId: z.string().uuid() }))
    .mutation(async ({ input, ctx }) => dalToTrpc(await meetingService.conversations.sendSummary(ctx, input))),
  setOverride: visitMessagesWriteProcedure
    .input(templateInput.extend({ body: z.string().trim().min(1).max(1600) }))
    .mutation(async ({ ctx, input }) => dalToTrpc(await meetingService.conversations.setOverride(ctx, input))),
  clearOverride: visitMessagesWriteProcedure
    .input(templateInput)
    .mutation(async ({ ctx, input }) => dalToTrpc(await meetingService.conversations.clearOverride(ctx, input))),
  forMeeting: visitMessagesProcedure
    .input(z.object({ meetingId: z.string().uuid() }))
    .query(async ({ ctx, input }) => dalToTrpc(await meetingService.conversations.forMeeting(ctx, input))),
  skip: visitMessagesWriteProcedure
    .input(z.object({ meetingId: z.string().uuid(), kind: z.enum(pausableVisitMessageKinds) }))
    .mutation(async ({ ctx, input }) => dalToTrpc(await meetingService.conversations.skip(ctx, input))),
  unskip: visitMessagesWriteProcedure
    .input(z.object({ meetingId: z.string().uuid(), kind: z.enum(pausableVisitMessageKinds) }))
    .mutation(async ({ ctx, input }) => dalToTrpc(await meetingService.conversations.unskip(ctx, input))),
})
