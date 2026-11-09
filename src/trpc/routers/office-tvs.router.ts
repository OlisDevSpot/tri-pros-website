import { TRPCError } from '@trpc/server'
import z from 'zod'

import { normalizeUserCode } from '@/shared/domains/office-tv/lib/normalize-user-code'
import { approveOfficeTvDeviceCode, deleteOfficeTvSession, ensureOfficeTvAccountId, findOfficeTvAccountId, listOfficeTvSessions } from '@/shared/entities/users/dal/server/office-tv'

import { createTRPCRouter, superAdminProcedure } from '../init'
import { dalToTrpc } from '../lib/dal-to-trpc'

export const officeTvsRouter = createTRPCRouter({
  pair: superAdminProcedure
    .input(z.object({ userCode: z.string().min(1) }))
    .mutation(async ({ input }) => {
      const officeTvUserId = dalToTrpc(await ensureOfficeTvAccountId())
      const approved = dalToTrpc(await approveOfficeTvDeviceCode(normalizeUserCode(input.userCode), officeTvUserId))
      if (!approved) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'That code didn\'t match a TV waiting to pair. Check the code on the TV and try again.',
        })
      }
    }),

  list: superAdminProcedure.query(async () => {
    const officeTvUserId = dalToTrpc(await findOfficeTvAccountId())
    if (!officeTvUserId) {
      return []
    }
    return dalToTrpc(await listOfficeTvSessions(officeTvUserId))
  }),

  unpair: superAdminProcedure
    .input(z.object({ sessionId: z.string() }))
    .mutation(async ({ input }) => {
      const officeTvUserId = dalToTrpc(await findOfficeTvAccountId())
      if (!officeTvUserId || !dalToTrpc(await deleteOfficeTvSession(officeTvUserId, input.sessionId))) {
        throw new TRPCError({ code: 'NOT_FOUND' })
      }
    }),
})
