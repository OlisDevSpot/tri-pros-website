import type { AccountRow } from '@/shared/entities/accounts/dal/server/google-calendar'

import type { CalendarNotice } from '@/shared/services/providers/google-calendar/lib/calendar-notice'
import type { GCalEvent, GCalEventInput } from '@/shared/services/providers/google-calendar/types'

import { isProductionData } from '@/shared/config/data-target'
import { publicUrl } from '@/shared/config/public-url'
import { ROOTS } from '@/shared/config/roots'
import env from '@/shared/config/server-env'
import { companyInfo } from '@/shared/constants/company'
import { gcalSyncableActivityTypes } from '@/shared/constants/enums'
import {
  clearAccountGCalFields,
  getAccountByChannelId,
  getGoogleAccountForUser,
  updateAccountGCalFields,
} from '@/shared/entities/accounts/dal/server/google-calendar'
import {
  clearActivityGCalFields,
  clearAllActivityGCalFieldsForUser,
  createActivityFromGCalEvent,
  deleteActivity,
  getActivityByGCalEventId,
  getActivityById,
  getSyncableActivitiesForUser,
  updateActivityFromGCal,
  updateActivityGCalFields,
} from '@/shared/entities/activities/dal/server/google-calendar'
import {
  clearAllMeetingGCalFields,
  clearMeetingGCalFields,
  getAllMeetingsWithSchedule,
  getMeetingByGCalEventId,
  getMeetingForGCal,
  getMeetingsForCustomerWithGCalEvent,
  updateMeetingGCalFields,
  updateMeetingScheduledFor,
} from '@/shared/entities/meetings/dal/server/google-calendar'
import { clearHomeownerInviteRefusal, recordHomeownerInviteRefusal } from '@/shared/entities/meetings/dal/server/mutations'
import { getSystemOwnerId } from '@/shared/entities/users/dal/server/system'
import { formatPhone } from '@/shared/lib/phone'

import { GCalRequestError, GCalSyncTokenExpiredError, googleCalendarClient } from '@/shared/services/providers/google-calendar/client'
import { carryAttendeeResponses, decideCalendarNotice, homeownerMarker, noticeStateFromEvent, noticeStateFromInput, toSendUpdates } from '@/shared/services/providers/google-calendar/lib/calendar-notice'
import { hasRemoteChanged, resolveConflict } from '@/shared/services/providers/google-calendar/lib/conflict'
import { gcalEventToLocal } from '@/shared/services/providers/google-calendar/lib/map-from-gcal'
import { activityToGCalEvent, meetingEventId, meetingToGCalEvent } from '@/shared/services/providers/google-calendar/lib/map-to-gcal'
import { resolveMeetingGuests } from '@/shared/services/providers/google-calendar/lib/meeting-guests'
import { googleDriveClient } from '@/shared/services/providers/google-drive/client'
import { voipDidsService } from '@/shared/services/voip/voip-dids.service'

// The data, not the runtime: a local script on production data must keep production's guests and Google's emails.
const isProduction = isProductionData()
const TRI_PROS_CALENDAR_NAME = isProduction ? 'Tri Pros Schedule' : 'Tri Pros Schedule (DEV)'

async function getAccessTokenForUser(userId: string): Promise<{ accessToken: string, account: AccountRow } | null> {
  const row = await getGoogleAccountForUser(userId)

  if (!row?.refreshToken) {
    return null
  }

  const expiresAt = row.accessTokenExpiresAt ? new Date(row.accessTokenExpiresAt) : new Date(0)
  const fiveMinFromNow = new Date(Date.now() + 5 * 60 * 1000)

  let accessToken = row.accessToken
  if (!accessToken || expiresAt < fiveMinFromNow) {
    const refreshed = await googleDriveClient.refreshAccessToken({ refreshToken: row.refreshToken })
    accessToken = refreshed.accessToken

    await updateAccountGCalFields(row.id, {
      accessToken: refreshed.accessToken,
      accessTokenExpiresAt: refreshed.expiresAt,
    })
  }

  return { accessToken: accessToken!, account: { ...row, accessToken: accessToken! } }
}

async function performInboundSync(userId: string): Promise<void> {
  const auth = await getAccessTokenForUser(userId)
  if (!auth) {
    return
  }

  const acct = auth.account

  if (!acct.gcalCalendarId) {
    return
  }

  let eventList
  try {
    eventList = await googleCalendarClient.listEvents(
      auth.accessToken,
      acct.gcalCalendarId,
      acct.gcalSyncToken ?? undefined,
    )
  }
  catch (err) {
    if (err instanceof GCalSyncTokenExpiredError) {
      await updateAccountGCalFields(acct.id, { gcalSyncToken: null })

      eventList = await googleCalendarClient.listEvents(auth.accessToken, acct.gcalCalendarId)
    }
    else {
      throw err
    }
  }

  for (const gcalEvent of eventList.items) {
    const linkedMeeting = await getMeetingByGCalEventId(gcalEvent.id)

    if (linkedMeeting) {
      if (gcalEvent.status === 'cancelled') {
        await clearMeetingGCalFields(linkedMeeting.id)
        continue
      }

      if (!hasRemoteChanged(linkedMeeting.gcalEtag, gcalEvent.etag)) {
        continue
      }

      const winner = resolveConflict(linkedMeeting.updatedAt, gcalEvent.updated)
      if (winner === 'remote') {
        const local = gcalEventToLocal(gcalEvent)
        // meetings.scheduled_for is NOT NULL — a remote event without a date keeps the local value.
        if (local.scheduledFor) {
          await updateMeetingScheduledFor(linkedMeeting.id, local.scheduledFor)
        }
        await updateMeetingGCalFields(linkedMeeting.id, {
          gcalEtag: local.gcalEtag,
          gcalSyncedAt: new Date().toISOString(),
        })
      }
      else {
        await updateMeetingGCalFields(linkedMeeting.id, {
          gcalEtag: gcalEvent.etag,
          gcalSyncedAt: new Date().toISOString(),
        })
      }
      continue
    }

    const linkedActivity = await getActivityByGCalEventId(gcalEvent.id)

    if (linkedActivity) {
      if (gcalEvent.status === 'cancelled') {
        await deleteActivity(linkedActivity.id)
        continue
      }

      if (!hasRemoteChanged(linkedActivity.gcalEtag, gcalEvent.etag)) {
        continue
      }

      const winner = resolveConflict(linkedActivity.updatedAt, gcalEvent.updated)
      if (winner === 'remote') {
        const local = gcalEventToLocal(gcalEvent)
        await updateActivityFromGCal(linkedActivity.id, {
          scheduledFor: local.scheduledFor,
          gcalEtag: local.gcalEtag,
          gcalSyncedAt: new Date().toISOString(),
        })
      }
      else {
        await updateActivityGCalFields(linkedActivity.id, {
          gcalEtag: gcalEvent.etag,
          gcalSyncedAt: new Date().toISOString(),
        })
      }
      continue
    }

    if (gcalEvent.status !== 'cancelled') {
      const local = gcalEventToLocal(gcalEvent)
      await createActivityFromGCalEvent({
        type: 'event',
        title: local.title,
        description: local.description,
        scheduledFor: local.scheduledFor,
        ownerId: userId,
        gcalEventId: local.gcalEventId,
        gcalEtag: local.gcalEtag,
        gcalSyncedAt: new Date().toISOString(),
        metaJSON: { location: local.location, allDay: local.allDay },
      })
    }
  }

  if (eventList.nextSyncToken) {
    await updateAccountGCalFields(acct.id, { gcalSyncToken: eventList.nextSyncToken })
  }
}

/** Returns null (not a throw) when the system owner's calendar isn't connected, so a missing setup never breaks unrelated mutations. */
async function resolveSystemCalendarAuth(): Promise<{
  auth: { accessToken: string, account: AccountRow }
  calendarId: string
} | null> {
  const systemUserId = await getSystemOwnerId()
  const auth = await getAccessTokenForUser(systemUserId)
  if (!auth) {
    console.error('[scheduling] No Google account linked for system owner')
    return null
  }
  if (!auth.account.gcalCalendarId) {
    console.error('[scheduling] No calendar ID for system owner')
    return null
  }
  return { auth, calendarId: auth.account.gcalCalendarId }
}

// The main line is the number that answers texts; the office line stands in until one is configured.
async function resolveQuestionsPhone(): Promise<string> {
  const mainLine = await voipDidsService.getMainLineDid()
  const fallback = companyInfo.contactInfo.find(item => item.accessor === 'phone')!.value
  return formatPhone((mainLine.success && mainLine.data?.e164) || fallback)
}

function buildMeetingEvent(meeting: NonNullable<Awaited<ReturnType<typeof getMeetingForGCal>>>, questionsPhone: string): GCalEventInput | null {
  const guests = resolveMeetingGuests({
    isProduction,
    staffEmails: meeting.participantEmails,
    invitedHomeownerEmail: meeting.homeownerInvitedAt ? meeting.customerEmail : null,
    devOverride: env.EMAIL_DEV_OVERRIDE || null,
  })
  return meetingToGCalEvent(meeting, {
    visitLink: publicUrl(ROOTS.public.homeVisit(meeting.id, meeting.shareToken)),
    questionsPhone,
    guests,
  })
}

/** A meeting with no event to show (cancelled, or a rescheduled original) loses any event still linked to it, quietly. */
async function pushMeetingEventToCalendar(
  auth: { accessToken: string },
  calendarId: string,
  meetingId: string,
  meeting: NonNullable<Awaited<ReturnType<typeof getMeetingForGCal>>>,
): Promise<void> {
  const payload = buildMeetingEvent(meeting, await resolveQuestionsPhone())

  if (!payload) {
    if (meeting.gcalEventId) {
      await googleCalendarClient.deleteEvent(auth.accessToken, calendarId, meeting.gcalEventId, 'none')
      await clearMeetingGCalFields(meetingId)
    }
    return
  }

  // The notice is decided against the event as read, and the PUT guards that version; the stored etag goes stale on every RSVP.
  const writeOver = async (eventId: string, current: GCalEvent | null, etag: string, event: GCalEventInput) => {
    const notice = decideCalendarNotice(current && noticeStateFromEvent(current), noticeStateFromInput(event), new Date())
    const withResponses = { ...event, attendees: carryAttendeeResponses(event.attendees ?? [], current?.attendees) }
    const updated = await googleCalendarClient.updateEvent(auth.accessToken, calendarId, eventId, withResponses, toSendUpdates(notice, { isProduction }), etag)
    await updateMeetingGCalFields(meetingId, {
      gcalEventId: eventId,
      gcalEtag: updated.etag,
      gcalSyncedAt: new Date().toISOString(),
    })
  }

  const write = async (event: GCalEventInput) => {
    if (meeting.gcalEventId) {
      const current = await googleCalendarClient.getEvent(auth.accessToken, calendarId, meeting.gcalEventId)
      await writeOver(meeting.gcalEventId, current, current.etag, event)
      return
    }
    const eventId = meetingEventId(meetingId)
    try {
      const notice = decideCalendarNotice(null, noticeStateFromInput(event), new Date())
      const created = await googleCalendarClient.createEvent(auth.accessToken, calendarId, { ...event, id: eventId }, toSendUpdates(notice, { isProduction }))
      await updateMeetingGCalFields(meetingId, {
        gcalEventId: created.id,
        gcalEtag: created.etag,
        gcalSyncedAt: new Date().toISOString(),
      })
    }
    catch (error) {
      if (!(error instanceof GCalRequestError) || error.status !== 409) {
        throw error
      }
      // The id is taken: an overlapping sync created the event first, or a cancellation left it deleted. Google keeps
      // a deleted event's id forever, so a deleted one is brought back and treated as new (an invited homeowner is re-invited).
      const existing = await googleCalendarClient.getEvent(auth.accessToken, calendarId, eventId)
      if (existing.status === 'cancelled') {
        await writeOver(eventId, null, existing.etag, { ...event, status: 'confirmed' })
        return
      }
      await writeOver(eventId, existing, existing.etag, event)
    }
  }

  const homeownerEmail = noticeStateFromInput(payload).homeownerEmail
  try {
    await write(payload)
    // The next sync that adds the homeowner (a corrected email triggers one) clears an earlier refusal.
    if (homeownerEmail) {
      await clearHomeownerInviteRefusal(meetingId)
    }
  }
  catch (error) {
    // Google refuses an address it cannot invite with a 400; the visit still belongs on the office calendar, and the stored intent stays for a corrected email.
    if (!homeownerEmail || !(error instanceof GCalRequestError) || error.status !== 400) {
      throw error
    }
    console.error('[scheduling] Google refused the homeowner as a guest; syncing without them', { meetingId, error })
    await write({
      ...payload,
      attendees: (payload.attendees ?? []).filter(attendee => attendee.email.toLowerCase() !== homeownerEmail.toLowerCase()),
      extendedProperties: homeownerMarker(null),
    })
    await recordHomeownerInviteRefusal(meetingId)
  }
}

function createSchedulingService() {
  return {
    connectCalendar: async (userId: string): Promise<{ calendarId: string }> => {
      const auth = await getAccessTokenForUser(userId)
      if (!auth) {
        throw new Error('No Google account linked for this user')
      }

      const acct = auth.account
      const calendar = await googleCalendarClient.createCalendar(auth.accessToken, TRI_PROS_CALENDAR_NAME)

      await updateAccountGCalFields(acct.id, { gcalCalendarId: calendar.id })

      const eventList = await googleCalendarClient.listEvents(auth.accessToken, calendar.id)

      await updateAccountGCalFields(acct.id, { gcalSyncToken: eventList.nextSyncToken ?? null })

      const systemUserId = await getSystemOwnerId()
      if (userId === systemUserId) {
        const allMeetingIds = await getAllMeetingsWithSchedule()
        const questionsPhone = await resolveQuestionsPhone()
        for (const { id: meetingId } of allMeetingIds) {
          const meeting = await getMeetingForGCal(meetingId)
          if (!meeting) {
            continue
          }

          const payload = buildMeetingEvent(meeting, questionsPhone)
          if (payload) {
            // A one-time import: homeowners already invited know about their visit, so the backfill emails nobody.
            const created = await googleCalendarClient.createEvent(auth.accessToken, calendar.id, payload, 'none')
            await updateMeetingGCalFields(meetingId, {
              gcalEventId: created.id,
              gcalEtag: created.etag,
              gcalSyncedAt: new Date().toISOString(),
            })
          }
        }
      }

      const userActivities = await getSyncableActivitiesForUser(userId)

      for (const activity of userActivities) {
        if (!(gcalSyncableActivityTypes as readonly string[]).includes(activity.type)) {
          continue
        }

        const payload = activityToGCalEvent(activity)
        if (payload) {
          const created = await googleCalendarClient.createEvent(auth.accessToken, calendar.id, payload, 'none')
          await updateActivityGCalFields(activity.id, {
            gcalEventId: created.id,
            gcalEtag: created.etag,
            gcalSyncedAt: new Date().toISOString(),
          })
        }
      }

      const webhookUrl = publicUrl('/api/google-calendar/webhook')
      const channelId = crypto.randomUUID()
      const watchResponse = await googleCalendarClient.watchEvents(
        auth.accessToken,
        calendar.id,
        webhookUrl,
        channelId,
      )

      await updateAccountGCalFields(acct.id, {
        gcalChannelId: channelId,
        gcalChannelExpiry: new Date(Number(watchResponse.expiration)).toISOString(),
      })

      return { calendarId: calendar.id }
    },

    disconnectCalendar: async (userId: string): Promise<void> => {
      const auth = await getAccessTokenForUser(userId)
      if (!auth) {
        return
      }

      const acct = auth.account

      if (acct.gcalChannelId) {
        await googleCalendarClient.stopWatch(auth.accessToken, acct.gcalChannelId, '').catch(() => {})
      }

      await clearAccountGCalFields(acct.id)
      // Meetings live on the centralized info@ calendar; a per-agent disconnect only touches activities.
      const systemUserId = await getSystemOwnerId()
      if (userId === systemUserId) {
        await clearAllMeetingGCalFields()
      }
      await clearAllActivityGCalFieldsForUser(userId)
    },

    /** Meetings always sync to the system owner's (info@) calendar, never the row's ownerId. */
    syncMeeting: async (meetingId: string): Promise<void> => {
      const ctx = await resolveSystemCalendarAuth()
      if (!ctx) {
        return
      }
      const meeting = await getMeetingForGCal(meetingId)
      if (!meeting) {
        return
      }
      await pushMeetingEventToCalendar(ctx.auth, ctx.calendarId, meetingId, meeting)
    },

    /** Takes the event id, not a meetingId — the row may already be gone; Google's 410 GONE for an already-deleted event is swallowed. */
    deleteMeetingEvent: async (input: { gcalEventId: string, notice: CalendarNotice }): Promise<void> => {
      // A meeting un-cancelled before this job ran has taken its event back under the same id.
      if (await getMeetingByGCalEventId(input.gcalEventId)) {
        return
      }
      const ctx = await resolveSystemCalendarAuth()
      if (!ctx) {
        return
      }
      await googleCalendarClient
        .deleteEvent(ctx.auth.accessToken, ctx.calendarId, input.gcalEventId, toSendUpdates(input.notice, { isProduction }))
        .catch((err) => {
          console.error(`[scheduling] deleteMeetingEvent failed for ${input.gcalEventId}:`, err)
        })
    },

    /** @migration(ably-realtime-kernel): also publish a `customer:<id>` channel event so open meeting cards refresh without a refetch. */
    propagateCustomerChange: async (customerId: string): Promise<void> => {
      // Checked before resolving auth so an unconnected dev setup doesn't log an error on every customer update.
      const customerMeetings = await getMeetingsForCustomerWithGCalEvent(customerId)
      if (customerMeetings.length === 0) {
        return
      }
      const ctx = await resolveSystemCalendarAuth()
      if (!ctx) {
        return
      }
      for (const { id: meetingId } of customerMeetings) {
        const meeting = await getMeetingForGCal(meetingId)
        if (!meeting) {
          continue
        }
        try {
          await pushMeetingEventToCalendar(ctx.auth, ctx.calendarId, meetingId, meeting)
        }
        catch (err) {
          console.error(`[scheduling] propagateCustomerChange: meeting ${meetingId} failed:`, err)
        }
      }
    },

    /** Activities sync to the owner's own calendar, not the centralized info@ one. */
    syncActivity: async (userId: string, activityId: string): Promise<void> => {
      const auth = await getAccessTokenForUser(userId)
      if (!auth) {
        return
      }

      const acct = auth.account
      if (!acct.gcalCalendarId) {
        return
      }

      const calendarId = acct.gcalCalendarId
      const activity = await getActivityById(activityId)
      if (!activity) {
        return
      }

      const isSyncable = (gcalSyncableActivityTypes as readonly string[]).includes(activity.type)
        || (activity.type === 'task' && activity.scheduledFor)

      if (!isSyncable) {
        return
      }

      const payload = activityToGCalEvent(activity)

      if (!payload) {
        if (activity.gcalEventId) {
          await googleCalendarClient.deleteEvent(auth.accessToken, calendarId, activity.gcalEventId, 'none')
          await clearActivityGCalFields(activityId)
        }
        return
      }

      if (activity.gcalEventId) {
        const updated = await googleCalendarClient.updateEvent(
          auth.accessToken,
          calendarId,
          activity.gcalEventId,
          payload,
          'none',
          activity.gcalEtag ?? undefined,
        )
        await updateActivityGCalFields(activityId, {
          gcalEtag: updated.etag,
          gcalSyncedAt: new Date().toISOString(),
        })
      }
      else {
        const created = await googleCalendarClient.createEvent(auth.accessToken, calendarId, payload, 'none')
        await updateActivityGCalFields(activityId, {
          gcalEventId: created.id,
          gcalEtag: created.etag,
          gcalSyncedAt: new Date().toISOString(),
        })
      }
    },

    handleInboundSync: async (userId: string): Promise<void> => {
      await performInboundSync(userId)
    },

    handleWebhookNotification: async (channelId: string): Promise<void> => {
      const acct = await getAccountByChannelId(channelId)

      if (!acct) {
        return
      }

      await performInboundSync(acct.userId)
    },

    renewChannelIfNeeded: async (userId: string): Promise<void> => {
      const auth = await getAccessTokenForUser(userId)
      if (!auth) {
        return
      }

      const acct = auth.account

      if (!acct.gcalCalendarId || !acct.gcalChannelExpiry) {
        return
      }

      const expiryTime = new Date(acct.gcalChannelExpiry).getTime()
      const twentyFourHoursFromNow = Date.now() + 24 * 60 * 60 * 1000

      if (expiryTime > twentyFourHoursFromNow) {
        return
      }

      if (acct.gcalChannelId) {
        await googleCalendarClient.stopWatch(auth.accessToken, acct.gcalChannelId, '').catch(() => {})
      }

      const webhookUrl = publicUrl('/api/google-calendar/webhook')
      const newChannelId = crypto.randomUUID()
      const watchResponse = await googleCalendarClient.watchEvents(
        auth.accessToken,
        acct.gcalCalendarId,
        webhookUrl,
        newChannelId,
      )

      await updateAccountGCalFields(acct.id, {
        gcalChannelId: newChannelId,
        gcalChannelExpiry: new Date(Number(watchResponse.expiration)).toISOString(),
      })
    },

    getSyncStatus: async (userId: string): Promise<{
      connected: boolean
      calendarId: string | null
      lastSynced: string | null
      channelExpiry: string | null
    }> => {
      const acct = await getGoogleAccountForUser(userId)

      return {
        connected: !!acct?.gcalCalendarId,
        calendarId: acct?.gcalCalendarId ?? null,
        lastSynced: acct?.gcalSyncToken ? new Date().toISOString() : null,
        channelExpiry: acct?.gcalChannelExpiry ?? null,
      }
    },

    scheduleFollowUp: async (_params: { proposalId: string, delayMs: number }): Promise<void> => {
      throw new Error('schedulingService.scheduleFollowUp not implemented')
    },

    scheduleMeetingReminder: async (_params: { meetingId: string, reminderAt: string }): Promise<void> => {
      throw new Error('schedulingService.scheduleMeetingReminder not implemented')
    },

    cancelScheduled: async (_params: { jobId: string }): Promise<void> => {
      throw new Error('schedulingService.cancelScheduled not implemented')
    },
  }
}

export type SchedulingService = ReturnType<typeof createSchedulingService>
export const schedulingService = createSchedulingService()
