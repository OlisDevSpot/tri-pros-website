import type { SQL } from 'drizzle-orm'

import type { Meeting } from '@/shared/db/schema'
import type { MeetingMessage } from '@/shared/db/schema/meeting-messages'

import { and, asc, eq, gt, gte, inArray, lt, ne } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'

import { SYSTEM_OWNER_EMAIL } from '@/shared/constants/system-users'
import { SYSTEM_CONTEXT } from '@/shared/dal/server/types'
import { db } from '@/shared/db'
import { user } from '@/shared/db/schema/auth'
import { customers } from '@/shared/db/schema/customers'
import { meetingConversations } from '@/shared/db/schema/meeting-conversations'
import { meetingMessages } from '@/shared/db/schema/meeting-messages'
import { meetingParticipants } from '@/shared/db/schema/meeting-participants'
import { meetings } from '@/shared/db/schema/meetings'
import { voipMessages } from '@/shared/db/schema/voip-messages'
import { getRescheduleChain } from '@/shared/entities/meetings/dal/server/reschedule-chain'

export interface VisitMessageContext {
  meeting: Pick<Meeting, 'id' | 'customerId' | 'ownerId' | 'scheduledFor' | 'scheduledForSetAt' | 'meetingType' | 'meetingOutcome' | 'confirmedAt' | 'homeownerConfirmedAt' | 'homeownerConfirmedVia' | 'shareToken' | 'visitNote' | 'homeownerInvitedAt' | 'visitMessageOverridesJSON'>
  customer: {
    id: string
    name: string
    /** Bare national digits, as stored. */
    phone: string | null
    email: string | null
    address: string | null
    city: string
    state: string | null
    zip: string
    doNotContact: boolean
  } | null
  /** The specialist: the owner participant. Null for a system-owned meeting, which has none. */
  rep: { userId: string, name: string, nickname: string | null } | null
  /** The meeting's setter. Null when nobody set it or the company's own account did; the texts then speak as the company. */
  coordinator: { userId: string, name: string, nickname: string | null } | null
}

const coordinatorUser = alias(user, 'coordinator_user')

// Unscoped: jobs and webhooks read these, and a procedure that reaches them has checked the meeting first.
async function listContexts(where: SQL): Promise<VisitMessageContext[]> {
  const rows = await db
    .select({
      meeting: {
        id: meetings.id,
        customerId: meetings.customerId,
        ownerId: meetings.ownerId,
        scheduledFor: meetings.scheduledFor,
        scheduledForSetAt: meetings.scheduledForSetAt,
        meetingType: meetings.meetingType,
        meetingOutcome: meetings.meetingOutcome,
        confirmedAt: meetings.confirmedAt,
        homeownerConfirmedAt: meetings.homeownerConfirmedAt,
        homeownerConfirmedVia: meetings.homeownerConfirmedVia,
        shareToken: meetings.shareToken,
        visitNote: meetings.visitNote,
        homeownerInvitedAt: meetings.homeownerInvitedAt,
        visitMessageOverridesJSON: meetings.visitMessageOverridesJSON,
      },
      customer: {
        id: customers.id,
        name: customers.name,
        phone: customers.phone,
        email: customers.email,
        address: customers.address,
        city: customers.city,
        state: customers.state,
        zip: customers.zip,
        dncOptedOutAt: customers.dncOptedOutAt,
      },
      rep: { userId: user.id, name: user.name, nickname: user.nickname },
      coordinator: { userId: coordinatorUser.id, name: coordinatorUser.name, nickname: coordinatorUser.nickname, email: coordinatorUser.email },
    })
    .from(meetings)
    .leftJoin(customers, eq(customers.id, meetings.customerId))
    .leftJoin(meetingParticipants, and(eq(meetingParticipants.meetingId, meetings.id), eq(meetingParticipants.role, 'owner')))
    .leftJoin(user, eq(user.id, meetingParticipants.userId))
    .leftJoin(coordinatorUser, eq(coordinatorUser.id, meetings.setBy))
    .where(where)
    .orderBy(asc(meetings.scheduledFor))

  // A leftJoin miss yields an all-null object rather than null.
  return rows.map(row => ({
    meeting: row.meeting,
    customer: row.customer?.id
      ? {
          id: row.customer.id,
          name: row.customer.name!,
          phone: row.customer.phone,
          email: row.customer.email,
          address: row.customer.address,
          city: row.customer.city!,
          state: row.customer.state,
          zip: row.customer.zip!,
          doNotContact: row.customer.dncOptedOutAt != null,
        }
      : null,
    rep: row.rep?.userId ? { userId: row.rep.userId, name: row.rep.name!, nickname: row.rep.nickname } : null,
    coordinator: row.coordinator?.userId && row.coordinator.email !== SYSTEM_OWNER_EMAIL
      ? { userId: row.coordinator.userId, name: row.coordinator.name!, nickname: row.coordinator.nickname }
      : null,
  }))
}

export async function getVisitMessageContext(meetingId: string): Promise<VisitMessageContext | undefined> {
  const [context] = await listContexts(eq(meetings.id, meetingId))
  return context
}

export async function listVisitMessageContextsByIds(meetingIds: string[]): Promise<VisitMessageContext[]> {
  if (meetingIds.length === 0) {
    return []
  }
  return listContexts(inArray(meetings.id, meetingIds))
}

/** Every meeting whose time falls in a half-open window of instants, soonest first. */
export async function listVisitMessageContexts(window: { from: string, to: string }): Promise<VisitMessageContext[]> {
  return listContexts(and(gte(meetings.scheduledFor, window.from), lt(meetings.scheduledFor, window.to))!)
}

export type ChainVisitMessage = MeetingMessage & { meetingId: string, conversationId: string }

/**
 * Every visit message across a reschedule chain, oldest first, with the visit and the conversation each was for.
 * `reason` falls back to the text's own failure, so the plan and the sheet read one reason without storing it twice.
 */
export async function listChainMessages(meetingIds: string[]): Promise<ChainVisitMessage[]> {
  if (meetingIds.length === 0) {
    return []
  }
  const rows = await db
    .select({
      message: meetingMessages,
      meetingId: meetingConversations.meetingId,
      conversationId: meetingConversations.conversationId,
      textFailure: voipMessages.failureReason,
    })
    .from(meetingMessages)
    .innerJoin(meetingConversations, eq(meetingConversations.id, meetingMessages.meetingConversationId))
    .leftJoin(voipMessages, eq(voipMessages.id, meetingMessages.voipMessageId))
    .where(inArray(meetingConversations.meetingId, meetingIds))
    .orderBy(asc(meetingMessages.createdAt))
  return rows.map(row => ({ ...row.message, reason: row.message.reason ?? row.textFailure, meetingId: row.meetingId, conversationId: row.conversationId }))
}

const REPLY_MATCH_WINDOW_MS = 7 * 24 * 60 * 60 * 1000

/** The SQL twin of `isVisitMessageEligible`: not a project meeting, no outcome decided, still to come. */
export function eligibleVisitWhere(now: Date): SQL {
  return and(
    ne(meetings.meetingType, 'Project'),
    eq(meetings.meetingOutcome, 'not_set'),
    gt(meetings.scheduledFor, now.toISOString()),
  )!
}

/**
 * The visit a reply is about, with the meeting conversation it arrived on. Among the eligible visits in the next 7 days that are
 * linked to the reply's conversation and whose chain sent a visit message into it, the homeowner is answering the one texted
 * there last; on the same instant, the sooner visit.
 */
export async function findReplyTargetMeeting(input: { conversationId: string, now: Date }): Promise<{ context: VisitMessageContext, meetingConversationId: string } | null> {
  const linked = await db
    .select({ meetingConversationId: meetingConversations.id, meetingId: meetingConversations.meetingId })
    .from(meetingConversations)
    .where(eq(meetingConversations.conversationId, input.conversationId))
  if (linked.length === 0) {
    return null
  }
  const meetingConversationIdByMeeting = new Map(linked.map(row => [row.meetingId, row.meetingConversationId]))
  const candidates = await listContexts(and(
    inArray(meetings.id, [...meetingConversationIdByMeeting.keys()]),
    eligibleVisitWhere(input.now),
    lt(meetings.scheduledFor, new Date(input.now.getTime() + REPLY_MATCH_WINDOW_MS).toISOString()),
  )!)
  let target: { context: VisitMessageContext, lastSentAt: number } | null = null
  // Candidates come soonest first, so only a strictly later text replaces the pick.
  for (const candidate of candidates) {
    const chain = await getRescheduleChain(SYSTEM_CONTEXT, { meetingId: candidate.meeting.id })
    const messages = await listChainMessages(chain.success ? chain.data : [candidate.meeting.id])
    const sentAt = messages
      .filter(message => message.status === 'sent' && message.conversationId === input.conversationId)
      .map(message => Date.parse(message.createdAt))
    if (sentAt.length === 0) {
      continue
    }
    const lastSentAt = Math.max(...sentAt)
    if (!target || lastSentAt > target.lastSentAt) {
      target = { context: candidate, lastSentAt }
    }
  }
  return target ? { context: target.context, meetingConversationId: meetingConversationIdByMeeting.get(target.context.meeting.id)! } : null
}

/** The visit message behind a Twilio SID, for status callbacks. */
export async function getMeetingMessageByProviderMessageId(providerMessageId: string): Promise<(MeetingMessage & { meetingId: string }) | undefined> {
  const [row] = await db
    .select({ message: meetingMessages, meetingId: meetingConversations.meetingId })
    .from(meetingMessages)
    .innerJoin(meetingConversations, eq(meetingConversations.id, meetingMessages.meetingConversationId))
    .innerJoin(voipMessages, eq(voipMessages.id, meetingMessages.voipMessageId))
    .where(eq(voipMessages.providerMessageId, providerMessageId))
    .limit(1)
  return row ? { ...row.message, meetingId: row.meetingId } : undefined
}

/** The kind of visit message behind each text that has one. Unscoped: the caller passes ids it read through the line rules. */
export async function listVisitMessageKindsByText(textIds: string[]): Promise<Map<string, MeetingMessage['kind']>> {
  if (textIds.length === 0) {
    return new Map()
  }
  const rows = await db
    .select({ voipMessageId: meetingMessages.voipMessageId, kind: meetingMessages.kind })
    .from(meetingMessages)
    .where(inArray(meetingMessages.voipMessageId, textIds))
  return new Map(rows.flatMap(row => row.voipMessageId ? [[row.voipMessageId, row.kind] as const] : []))
}
