import { TRPCError } from '@trpc/server'
import { getAnalyticsFilterOptions } from '@/features/analytics/dal/server/get-analytics-filter-options'
import { getAnalyticsReport } from '@/features/analytics/dal/server/get-analytics-report'
import { analyticsReportInputSchema } from '@/features/analytics/schemas/report-input-schema'

import { dalToTrpc } from '@/trpc/lib/dal-to-trpc'

import { createTRPCRouter, protectedProcedure } from '../init'

// Not built on agentProcedure or superAdminProcedure: both need `access Dashboard`, which the Office TV account must not hold.
const analyticsReportProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (ctx.actor.ability.cannot('read', 'AnalyticsReport')) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'You do not have permission to see the analytics report.' })
  }
  return next({ ctx })
})

export const analyticsRouter = createTRPCRouter({
  report: analyticsReportProcedure
    .input(analyticsReportInputSchema)
    .query(async ({ input }) => dalToTrpc(await getAnalyticsReport(input, new Date()))),

  filterOptions: analyticsReportProcedure
    .query(async () => dalToTrpc(await getAnalyticsFilterOptions(new Date()))),
})
