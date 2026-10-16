import type { MeetingForGCal } from '@/shared/services/providers/google-calendar/lib/map-to-gcal'

import { and, eq, isNotNull, sql } from 'drizzle-orm'
import { db } from '@/shared/db'
import { customers } from '@/shared/db/schema/customers'
import { meetings } from '@/shared/db/schema/meetings'
import { getParticipantEmails } from '@/shared/entities/meetings/dal/server/participants'

// ── Queries ──────────────────────────────────────────────────────────────────

export async function getMeetingForGCal(meetingId: string): Promise<MeetingForGCal | null> {
  const [row] = await db
    .select({
      id: meetings.id,
      scheduledFor: meetings.scheduledFor,
      meetingType: meetings.meetingType,
      projectId: meetings.projectId,
      visitNote: meetings.visitNote,
      homeownerInvitedAt: meetings.homeownerInvitedAt,
      shareToken: meetings.shareToken,
      meetingOutcome: meetings.meetingOutcome,
      flowStateJSON: meetings.flowStateJSON,
      gcalEventId: meetings.gcalEventId,
      gcalEtag: meetings.gcalEtag,
      customerName: customers.name,
      customerEmail: customers.email,
      customerAddress: customers.address,
      customerCity: customers.city,
      customerState: customers.state,
      customerZip: customers.zip,
    })
    .from(meetings)
    .leftJoin(customers, eq(customers.id, meetings.customerId))
    .where(eq(meetings.id, meetingId))

  if (!row) {
    return null
  }

  const flowState = row.flowStateJSON as { tradeSelections?: { tradeName: string, selectedScopes: { label: string }[] }[] } | null
  const tradeSelections = flowState?.tradeSelections ?? []
  const participantEmails = await getParticipantEmails(meetingId)

  return {
    id: row.id,
    scheduledFor: row.scheduledFor,
    meetingType: row.meetingType,
    projectId: row.projectId,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    customerAddress: row.customerAddress,
    customerCity: row.customerCity,
    customerState: row.customerState,
    customerZip: row.customerZip,
    visitNote: row.visitNote,
    homeownerInvitedAt: row.homeownerInvitedAt,
    shareToken: row.shareToken,
    meetingOutcome: row.meetingOutcome,
    tradeSelections,
    gcalEventId: row.gcalEventId,
    gcalEtag: row.gcalEtag,
    participantEmails,
  }
}

export async function getAllMeetingsWithSchedule(): Promise<{ id: string }[]> {
  return db
    .select({ id: meetings.id })
    .from(meetings)
    .where(isNotNull(meetings.scheduledFor))
}

/**
 * Find meetings of a single customer that have an existing GCal event.
 * Used by `schedulingService.propagateCustomerChange` to re-sync the
 * customer's event projections after any customer mutation.
 */
export async function getMeetingsForCustomerWithGCalEvent(
  customerId: string,
): Promise<{ id: string }[]> {
  return db
    .select({ id: meetings.id })
    .from(meetings)
    .where(and(
      eq(meetings.customerId, customerId),
      isNotNull(meetings.gcalEventId),
    ))
}

export async function getMeetingByGCalEventId(gcalEventId: string) {
  return db.query.meetings.findFirst({
    where: eq(meetings.gcalEventId, gcalEventId),
    columns: {
      id: true,
      gcalEventId: true,
      gcalEtag: true,
      gcalSyncedAt: true,
      updatedAt: true,
    },
  })
}

// ── Mutations ────────────────────────────────────────────────────────────────

export async function updateMeetingGCalFields(
  meetingId: string,
  fields: { gcalEventId?: string | null, gcalEtag?: string | null, gcalSyncedAt?: string | null },
): Promise<void> {
  await db.update(meetings)
    .set(fields)
    .where(eq(meetings.id, meetingId))
}

export async function clearMeetingGCalFields(meetingId: string): Promise<void> {
  await db.update(meetings)
    .set({ gcalEventId: null, gcalEtag: null, gcalSyncedAt: null })
    .where(eq(meetings.id, meetingId))
}

/** Plain writes, not crud updates: the calendar sync calls these, and a crud update would dispatch another sync. */
export async function recordHomeownerInviteRefusal(meetingId: string): Promise<void> {
  await db.update(meetings).set({ homeownerInviteRefusedAt: new Date().toISOString() }).where(eq(meetings.id, meetingId))
}

export async function clearHomeownerInviteRefusal(meetingId: string): Promise<void> {
  await db.update(meetings).set({ homeownerInviteRefusedAt: null }).where(and(eq(meetings.id, meetingId), isNotNull(meetings.homeownerInviteRefusedAt)))
}

export async function clearAllMeetingGCalFields(): Promise<void> {
  await db.update(meetings)
    .set({ gcalEventId: null, gcalEtag: null, gcalSyncedAt: null })
    .where(isNotNull(meetings.gcalEventId))
}

export async function updateMeetingScheduledFor(
  meetingId: string,
  scheduledFor: string,
): Promise<void> {
  await db.update(meetings)
    .set({
      scheduledFor,
      // Mirrors meetingCrud's update hook: a moved meeting must be confirmed again, by the office and the homeowner; a same-time re-sync keeps it.
      confirmedAt: sql`CASE WHEN ${meetings.scheduledFor} = ${scheduledFor}::timestamptz THEN ${meetings.confirmedAt} ELSE NULL END`,
      homeownerConfirmedAt: sql`CASE WHEN ${meetings.scheduledFor} = ${scheduledFor}::timestamptz THEN ${meetings.homeownerConfirmedAt} ELSE NULL END`,
      homeownerConfirmedVia: sql`CASE WHEN ${meetings.scheduledFor} = ${scheduledFor}::timestamptz THEN ${meetings.homeownerConfirmedVia} ELSE NULL END`,
      scheduledForSetAt: sql`CASE WHEN ${meetings.scheduledFor} = ${scheduledFor}::timestamptz THEN ${meetings.scheduledForSetAt} ELSE now() END`,
    })
    .where(eq(meetings.id, meetingId))
}
