import type { MeetingPipeline } from '@/shared/constants/enums'
import type { ProposalStatus } from '@/shared/constants/enums/proposals'
import type { PaginatedResult } from '@/shared/dal/lib/query/paginated-result'
import type { DalReturn, ScopedContext } from '@/shared/dal/server/types'
import type { ProposalIncentiveRow } from '@/shared/db/schema/proposal-incentives'
import type { Proposal } from '@/shared/db/schema/proposals'
import type { Row } from '@/shared/db/types'
import type { MeetingRep } from '@/shared/modules/meetings/core/types'
import type { ProposalLockSignals } from '@/shared/modules/proposals/core/lib/proposal-lock'
import type { ProjectSection } from '@/shared/modules/proposals/core/types'
import type { ProposalMediaView } from '@/shared/modules/proposals/media/dal/server/queries'
import { and, count, desc, eq, getTableColumns, gte, inArray, isNotNull, isNull, lte, max, or, sql } from 'drizzle-orm'

import z from 'zod'
import { proposalKinds, proposalStatuses } from '@/shared/constants/enums'

import { pipelines } from '@/shared/constants/enums/pipelines'
import { dateRangeSchema, numberRangeSchema } from '@/shared/dal/lib/query/range-schemas'
import { dalDbOperation, dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { permit } from '@/shared/dal/server/lib/permissions/permit'
import { buildFilterWhere } from '@/shared/dal/server/lib/query/filters'
import { paginate } from '@/shared/dal/server/lib/query/output'
import { paginatedQueryInput } from '@/shared/dal/server/lib/query/schemas'
import { buildOrderBy } from '@/shared/dal/server/lib/query/sort'
import { ThrowableDalError } from '@/shared/dal/server/types'
import { db } from '@/shared/db'
import { customers } from '@/shared/db/schema/customers'
import { meetings } from '@/shared/db/schema/meetings'
import { proposalViews } from '@/shared/db/schema/proposal-views'
import { proposals } from '@/shared/db/schema/proposals'
import { hasSentProposalSql } from '@/shared/entities/customers/lib/phone-gating-sql'
import { getMeetingReps } from '@/shared/entities/meetings/dal/server/participants'
import { toCents } from '@/shared/modules/proposals/core/lib/financials'
import { proposalServerSpec } from '@/shared/modules/proposals/core/server-spec'
import { listProposalIncentives } from '@/shared/modules/proposals/incentives/dal/server/queries'
import { listHomeownerProposalMedia, toProposalMediaView } from '@/shared/modules/proposals/media/dal/server/queries'

export interface ProposalCustomer {
  id: string
  name: string
  phone: string | null
  email: string | null
  address: string | null
  city: string
  state: string | null
  zip: string
  customerAge: number | null
  // Unlocks the agent's view of `phone`; internal, so the share-link view drops it.
  hasSentProposal: boolean
}

export type ProposalWithCustomer = Proposal & {
  customer: ProposalCustomer | null
  meetingProjectId: string | null
  projectFirstContractSentAt: string | null
  incentives: ProposalIncentiveRow[]
  media: ProposalMediaView[]
  meetingReps: MeetingRep[]
  meetingScheduledFor: string | null
}

export type ProposalListRow = Proposal & {
  viewCount: number
  lastViewedAt: string | null
  customerId: string | null
  customerName: string | null
  meetingPipeline: MeetingPipeline | null
  meetingProjectId: string | null
}

export const proposalListFiltersSchema = {
  status: z.array(z.enum(proposalStatuses)).optional(),
  kind: z.array(z.enum(proposalKinds)).optional(),
  createdAt: dateRangeSchema.optional(),
  sentAt: dateRangeSchema.optional(),
  pipeline: z.enum(pipelines).optional(),
  price: numberRangeSchema.optional(),
  customerId: z.string().uuid().optional(),
  meetingId: z.string().uuid().optional(),
  awaitingSignature: z.boolean().optional(),
  sentNoContract: z.boolean().optional(),
  missingApprovedAt: z.boolean().optional(),
  noProject: z.boolean().optional(),
}

export const proposalListInputSchema = paginatedQueryInput(proposalListFiltersSchema)
export type ProposalListInput = z.infer<typeof proposalListInputSchema>

export async function getFullView(
  ctx: ScopedContext,
  input: { id: string },
): Promise<DalReturn<ProposalWithCustomer | undefined>> {
  return dalDbOperation(async () => {
    const [row] = await db
      .select({
        ...getTableColumns(proposals),
        customer: {
          id: customers.id,
          name: customers.name,
          phone: customers.phone,
          email: customers.email,
          address: customers.address,
          city: customers.city,
          state: customers.state,
          zip: customers.zip,
          age: customers.age,
          // "customers"."id" inside this subquery needs customers joined unaliased, as below.
          hasSentProposal: hasSentProposalSql(),
        },
        meetingScheduledFor: meetings.scheduledFor,
        // The meeting's *current* projectId — distinct from the frozen proposal.kind.
        meetingProjectId: meetings.projectId,
        // COALESCE order matters: the project exists (conversion on approval) before the original
        // contract is sent, so contract_sent_at can be null while approved_at is set.
        projectFirstContractSentAt: sql<string | null>`(
        SELECT COALESCE(MIN(p2.contract_sent_at), MIN(p2.approved_at), MIN(p2.created_at))
        FROM ${proposals} p2
        JOIN ${meetings} m2 ON m2.id = p2.meeting_id
        WHERE m2.project_id = ${meetings.projectId}
      )`,
      })
      .from(proposals)
      .leftJoin(meetings, eq(meetings.id, proposals.meetingId))
      .leftJoin(customers, eq(customers.id, meetings.customerId))
      .where(and(eq(proposals.id, input.id), permit(ctx, 'read', proposalServerSpec).sql))

    if (!row) {
      return undefined
    }

    const customer: ProposalCustomer | null = row.customer?.id
      ? {
          id: row.customer.id,
          name: row.customer.name,
          phone: row.customer.phone,
          email: row.customer.email,
          address: row.customer.address,
          city: row.customer.city,
          state: row.customer.state,
          zip: row.customer.zip,
          customerAge: row.customer.age ?? null,
          hasSentProposal: row.customer.hasSentProposal,
        }
      : null

    // Incentive rows are the source of truth; the row never gains a materialized `funding` property.
    const incentives = dalVerifySuccess(await listProposalIncentives(row.id))

    // Derived at this read choke point so the customer-facing gallery renders with zero per-site fetching.
    const mediaRows = await listHomeownerProposalMedia(row.id)
    const media = mediaRows.map(toProposalMediaView)

    const meetingReps = row.meetingId ? await getMeetingReps(row.meetingId) : []
    // Postgres hands back "2026-10-14 19:00:00+00"; Safari's Date may reject that shape, and the page formats it.
    const meetingScheduledFor = row.meetingScheduledFor ? new Date(row.meetingScheduledFor).toISOString() : null

    return { ...row, customer, incentives, media, meetingReps, meetingScheduledFor } as ProposalWithCustomer
  })
}

export async function listProposals(
  ctx: ScopedContext,
  input: ProposalListInput,
): Promise<DalReturn<PaginatedResult<ProposalListRow>>> {
  return dalDbOperation(async () => {
    const searchTerm = input.search?.trim()
    const searchWhere = searchTerm
      ? or(
          sql`${proposals.label} ILIKE ${`%${searchTerm}%`}`,
          sql`${customers.name} ILIKE ${`%${searchTerm}%`}`,
        )
      : undefined

    const filterWhere = buildFilterWhere(input.filters, {
      status: v => (v.length > 0 ? inArray(proposals.status, v) : undefined),
      kind: v => (v.length > 0 ? inArray(proposals.kind, v) : undefined),
      createdAt: v => and(
        v.from ? gte(proposals.createdAt, v.from) : undefined,
        v.to ? lte(proposals.createdAt, v.to) : undefined,
      ),
      sentAt: v => and(
        v.from ? gte(proposals.sentAt, v.from) : undefined,
        v.to ? lte(proposals.sentAt, v.to) : undefined,
      ),
      pipeline: (v) => {
        if (v === 'projects') {
          return sql`${meetings.projectId} IS NOT NULL`
        }
        if (v === 'leads') {
          return sql`FALSE`
        }
        return and(
          sql`${meetings.projectId} IS NULL`,
          eq(meetings.pipeline, v),
        )
      },
      price: v => and(
        typeof v.min === 'number' ? sql`${proposals.finalTcpCents} >= ${toCents(v.min)}` : undefined,
        typeof v.max === 'number' ? sql`${proposals.finalTcpCents} <= ${toCents(v.max)}` : undefined,
      ),
      customerId: v => eq(customers.id, v),
      meetingId: v => eq(proposals.meetingId, v),
      awaitingSignature: (v: boolean) =>
        v
          ? and(
              isNotNull(proposals.contractSentAt),
              isNull(proposals.contractSignedAt),
              isNull(proposals.contractDeclinedAt),
            )
          : undefined,
      // Partitions the active proposals with `awaitingSignature` — no overlap.
      sentNoContract: (v: boolean) =>
        v
          ? and(
              eq(proposals.status, 'sent'),
              isNull(proposals.contractSentAt),
            )
          : undefined,
      // An approved proposal with no approval date can't be placed in any month's sales.
      missingApprovedAt: (v: boolean) => (v ? isNull(proposals.approvedAt) : undefined),
      noProject: (v: boolean) => (v ? isNull(meetings.projectId) : undefined),
    })

    const reach = permit(ctx, 'read', proposalServerSpec).sql
    const where = and(reach, searchWhere, filterWhere)

    const orderBy = buildOrderBy(input.sort, {
      createdAt: proposals.createdAt,
      sentAt: proposals.sentAt,
      // Coalesced to createdAt so a null sentAt (sent before it was captured) doesn't float to the
      // top under Postgres' DESC NULLS FIRST; matches the card's `sentAt ?? createdAt`.
      sentRecency: sql`coalesce(${proposals.sentAt}, ${proposals.createdAt})`,
      contractSentAt: proposals.contractSentAt,
      status: proposals.status,
      label: proposals.label,
      customerName: customers.name,
      price: proposals.finalTcpCents,
    })

    return await paginate({
      query: () => db
        .select({
          ...getTableColumns(proposals),
          viewCount: count(proposalViews.id),
          lastViewedAt: max(proposalViews.viewedAt),
          customerId: customers.id,
          customerName: customers.name,
          meetingPipeline: meetings.pipeline,
          meetingProjectId: meetings.projectId,
        })
        .from(proposals)
        .leftJoin(proposalViews, eq(proposalViews.proposalId, proposals.id))
        .leftJoin(meetings, eq(meetings.id, proposals.meetingId))
        .leftJoin(customers, eq(customers.id, meetings.customerId))
        .where(where)
        .groupBy(proposals.id, customers.id, customers.name, meetings.pipeline, meetings.projectId)
        .orderBy(...orderBy)
        .limit(input.pagination.limit)
        .offset(input.pagination.offset),
      // The meetings/customers joins are 1:1, so count(proposals.id) needs no DISTINCT.
      count: async () => {
        const [row] = await db
          .select({ c: count(proposals.id) })
          .from(proposals)
          .leftJoin(meetings, eq(meetings.id, proposals.meetingId))
          .leftJoin(customers, eq(customers.id, meetings.customerId))
          .where(where)
        return row?.c ?? 0
      },
    }) as unknown as PaginatedResult<ProposalListRow>
  })
}

/** Unscoped on purpose: it exposes nothing beyond lock signals, and the update it guards applies the actor's reach. */
export async function getProposalLockSignals(
  proposalId: string,
): Promise<DalReturn<ProposalLockSignals & { finalTcpCents: number | null, depositAmountCents: number | null }>> {
  return dalDbOperation(async () => {
    const [row] = await db
      .select({
        status: proposals.status,
        contractEnvelopeId: proposals.contractEnvelopeId,
        contractSentAt: proposals.contractSentAt,
        contractSignedAt: proposals.contractSignedAt,
        contractDeclinedAt: proposals.contractDeclinedAt,
        finalTcpCents: proposals.finalTcpCents,
        depositAmountCents: proposals.depositAmountCents,
      })
      .from(proposals)
      .where(eq(proposals.id, proposalId))
    if (!row) {
      throw new ThrowableDalError({ type: 'not-found' })
    }
    return row
  })
}

export async function getProposalsByIds(
  ctx: ScopedContext,
  ids: string[],
): Promise<DalReturn<Row<typeof proposals>[]>> {
  return dalDbOperation(async () => {
    if (ids.length === 0) {
      return []
    }
    return db
      .select()
      .from(proposals)
      .where(and(inArray(proposals.id, ids), permit(ctx, 'read', proposalServerSpec).sql)) as Promise<Row<typeof proposals>[]>
  })
}

export async function getProposalsByMeetingId(
  ctx: ScopedContext,
  meetingId: string,
): Promise<DalReturn<{ id: string, projectJSON: ProjectSection }[]>> {
  return dalDbOperation(async () =>
    db
      .select({ id: proposals.id, projectJSON: proposals.projectJSON })
      .from(proposals)
      .where(and(eq(proposals.meetingId, meetingId), permit(ctx, 'read', proposalServerSpec).sql)),
  )
}

export async function getProposalsByInvoiceIds(
  ctx: ScopedContext,
  invoiceIds: string[],
): Promise<DalReturn<Row<typeof proposals>[]>> {
  return dalDbOperation(async () => {
    if (invoiceIds.length === 0) {
      return []
    }
    return db
      .select()
      .from(proposals)
      .where(and(inArray(proposals.qbInvoiceId, invoiceIds), permit(ctx, 'read', proposalServerSpec).sql)) as Promise<Row<typeof proposals>[]>
  })
}

export async function getProposalByInvoiceId(
  ctx: ScopedContext,
  invoiceId: string,
): Promise<DalReturn<Row<typeof proposals> | undefined>> {
  return dalDbOperation(async () => {
    const [row] = await db
      .select()
      .from(proposals)
      .where(and(eq(proposals.qbInvoiceId, invoiceId), permit(ctx, 'read', proposalServerSpec).sql))
      .limit(1)
    return row
  })
}

export async function getByContractEnvelopeId(
  ctx: ScopedContext,
  input: { contractEnvelopeId: string },
): Promise<DalReturn<Row<typeof proposals> | undefined>> {
  return dalDbOperation(async () => {
    const [row] = await db
      .select()
      .from(proposals)
      .where(and(
        eq(proposals.contractEnvelopeId, input.contractEnvelopeId),
        permit(ctx, 'read', proposalServerSpec).sql,
      ))
      .limit(1)
    return row
  })
}

export interface ProposalSearchRow {
  id: string
  customerId: string
  label: string
  status: ProposalStatus
  finalTcpCents: number | null
  /** All of this customer's proposals the caller can read, including those past the cap. */
  customerTotal: number
}

/** The proposals omni search lists under the customers it matched: each customer's `limit` most recently sent, newest first. */
export async function listProposalsForCustomers(ctx: ScopedContext, customerIds: string[], limit: number): Promise<DalReturn<ProposalSearchRow[]>> {
  return dalDbOperation(async () => {
    if (customerIds.length === 0) {
      return []
    }
    const recency = sql`coalesce(${proposals.sentAt}, ${proposals.createdAt})`
    // The cap is per customer, so one customer's many proposals can't crowd out another's.
    const ranked = db
      .select({
        id: proposals.id,
        customerId: sql<string>`${meetings.customerId}`.as('customer_id'),
        label: proposals.label,
        status: proposals.status,
        finalTcpCents: proposals.finalTcpCents,
        recency: recency.as('recency'),
        customerTotal: sql<number>`(count(*) over (partition by ${meetings.customerId}))::int`.as('customer_total'),
        perCustomerRank: sql<number>`row_number() over (partition by ${meetings.customerId} order by ${recency} desc)`.as('per_customer_rank'),
      })
      .from(proposals)
      .innerJoin(meetings, eq(meetings.id, proposals.meetingId))
      .where(and(inArray(meetings.customerId, customerIds), permit(ctx, 'read', proposalServerSpec).sql))
      .as('ranked')
    return db
      .select({
        id: ranked.id,
        customerId: ranked.customerId,
        label: ranked.label,
        status: ranked.status,
        finalTcpCents: ranked.finalTcpCents,
        customerTotal: ranked.customerTotal,
      })
      .from(ranked)
      .where(lte(ranked.perCustomerRank, limit))
      .orderBy(desc(ranked.recency))
  })
}
