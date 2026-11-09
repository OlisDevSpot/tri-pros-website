import type { inferRouterOutputs } from '@trpc/server'
import { baseProcedure, createTRPCRouter } from '../init'
import { agentSettingsRouter } from './agent-settings.router'
import { aiRouter } from './ai.router'
import { analyticsRouter } from './analytics.router'
import { applicationsRouter } from './applications.router'
import { constructionRouter } from './construction.router'
import { customerNotesRouter } from './customer-notes.router'
import { customerPipelinesRouter } from './customer-pipelines.router'
import { customersRouter } from './customers.router'
import { dashboardRouter } from './dashboard.router'
import { funnelsRouter } from './funnels.router'
import { intakeRouter } from './intake.router'
import { landingRouter } from './landing.router'
import { leadSourcesRouter } from './lead-sources.router'
import { meetingFlowRouter } from './meeting-flow.router'
import { meetingsRouter } from './meetings.router'
import { officeTvsRouter } from './office-tvs.router'
import { permissionsRouter } from './permissions.router'
import { projectsRouter } from './projects.router'
import { proposalsRouter } from './proposals.router'
import { pushRouter } from './push.router'
import { scheduleRouter } from './schedule.router'
import { searchRouter } from './search.router'
import { voipCampaignsRouter } from './voip-campaigns.router'

export const appRouter = createTRPCRouter({
  healthcheck: baseProcedure.query(() => 'ok'),
  agentSettingsRouter,
  aiRouter,
  analyticsRouter,
  applicationsRouter,
  constructionRouter,
  customerNotesRouter,
  customersRouter,
  dashboardRouter,
  funnelsRouter,
  intakeRouter,
  landingRouter,
  leadSourcesRouter,
  meetingFlowRouter,
  meetingsRouter,
  officeTvsRouter,
  permissionsRouter,
  customerPipelinesRouter,
  proposalsRouter,
  projectsRouter,
  pushRouter,
  scheduleRouter,
  searchRouter,
  voipCampaignsRouter,
})

export type AppRouter = typeof appRouter
export type AppRouterOutputs = inferRouterOutputs<AppRouter>
