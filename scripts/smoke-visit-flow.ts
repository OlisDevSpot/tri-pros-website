/**
 * Smoke test for the home-visit message flow: the real services against the dev database, one throwaway
 * customer and its meetings, everything deleted at the end.
 *
 *   pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/smoke-visit-flow.ts          # Twilio + Google faked, nothing leaves
 *   pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/smoke-visit-flow.ts --live   # real texts to the override phone, real events on the dev calendar
 *
 * Replies are always simulated by calling the inbound handler directly. Jobs never reach QStash: the calendar
 * jobs run inline, the rest are only recorded. Exit code 1 on any FAIL; GAP lines are open decisions, not failures.
 */
/* eslint-disable perfectionist/sort-imports -- load-env must run before any module that reads process.env */
import './lib/load-env'
import type { ScopedContext } from '@/shared/dal/server/types'
import type { GCalEvent, GCalEventInput, GCalSendUpdates } from '@/shared/services/providers/google-calendar/types'
import process from 'node:process'
import { Client as QstashClient } from '@upstash/qstash'
import { and, eq, gte, inArray, isNull, like, lt, ne, or } from 'drizzle-orm'
import { isProductionData } from '@/shared/config/data-target'
import env from '@/shared/config/server-env'
import { dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { permit } from '@/shared/dal/server/lib/permissions/permit'
import { SYSTEM_CONTEXT } from '@/shared/dal/server/types'
import { db } from '@/shared/db'
import { user } from '@/shared/db/schema/auth'
import { customerNotes } from '@/shared/db/schema/customer-notes'
import { customers } from '@/shared/db/schema/customers'
import { meetingConversations } from '@/shared/db/schema/meeting-conversations'
import { meetingMessages } from '@/shared/db/schema/meeting-messages'
import { meetingParticipants } from '@/shared/db/schema/meeting-participants'
import { meetings } from '@/shared/db/schema/meetings'
import { visitMessagePauses } from '@/shared/db/schema/visit-message-pauses'
import { voipConversations } from '@/shared/db/schema/voip-conversations'
import { voipDids } from '@/shared/db/schema/voip-dids'
import { voipMessages } from '@/shared/db/schema/voip-messages'
import { defineAbilitiesFor } from '@/shared/domains/permissions/abilities'
import { customerCrud } from '@/shared/entities/customers/dal/server/crud'
import { voipDidServerSpec } from '@/shared/entities/voip-dids/lib/server-spec'
import { getSystemOwnerId } from '@/shared/entities/users/dal/server/system'
import { listUsersByRoles } from '@/shared/entities/users/dal/server/queries'
import { addCalendarDays, businessDateTime, businessToday } from '@/shared/lib/business-time'
import { runWindowFor } from '@/shared/modules/meetings/conversations/lib/run-window'
import { toNationalDigits } from '@/shared/lib/phone'
import { listMeetingConversations } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'
import { claimAutomaticSend } from '@/shared/modules/meetings/conversations/dal/server/mutations'
import { VISIT_MESSAGE_TEMPLATE_DEFAULTS } from '@/shared/modules/meetings/conversations/constants/templates'
import { listChainMessages } from '@/shared/modules/meetings/conversations/dal/server/queries'
import { listVisitMeters } from '@/shared/modules/meetings/conversations/dal/server/visit-meters'
import { meetingService } from '@/shared/modules/meetings/service'
import { VISIT_MESSAGE_LABELS } from '@/shared/modules/meetings/conversations/constants/visit-step-copy'
import { getConversationByLine } from '@/shared/modules/voip/conversations/dal/server/queries'
import { voipConversationServerSpec } from '@/shared/modules/voip/conversations/server-spec'
import { voipConversationService } from '@/shared/modules/voip/conversations/service'
import { quickMessageService } from '@/shared/modules/voip/quick-messages/service'
import { dispatchRecipientIds, notificationService } from '@/shared/services/notification.service'
import { GCalRequestError, googleCalendarClient } from '@/shared/services/providers/google-calendar/client'
import { twilioClient } from '@/shared/services/providers/twilio/client'
import { deleteMeetingEventJob } from '@/shared/services/providers/upstash/jobs/delete-meeting-event'
import { syncMeetingToGcalJob } from '@/shared/services/providers/upstash/jobs/sync-meeting-to-gcal'
import { realtimeClient } from '@/shared/services/providers/upstash/realtime'
import { webPushClient } from '@/shared/services/providers/web-push/client'
import { schedulingService } from '@/shared/services/scheduling.service'
import { complianceService } from '@/shared/services/voip/compliance.service'
import { voipDidsService } from '@/shared/services/voip/voip-dids.service'
import { meetingMessageCrud } from '@/shared/modules/meetings/conversations/dal/server/crud'
import { voipMessageService } from '@/shared/modules/voip/messages/service'
/* eslint-enable perfectionist/sort-imports */

const LIVE = process.argv.includes('--live')
const DAY = 24 * 60 * 60 * 1000
const SMOKE_PHONE = '8185550142'
const STRANGER_PHONE = '8185550143'
const SMOKE_NEW_PHONE = '8185550199'
const INTERNAL_MARKER = 'SMOKE-INTERNAL-ONLY'

// ── Recorders ────────────────────────────────────────────────────────────────

interface TextSent { to: string, body: string }
interface CalendarCall { op: 'create' | 'update' | 'delete', eventId: string, sendUpdates: GCalSendUpdates, event?: GCalEventInput }
interface Notified { kind: 'reply' | 'opt_out' | 'text_failed' | 'confirmed', customerName: string, meetingId: string | null }

const texts: TextSent[] = []
const calendar: CalendarCall[] = []
const notified: Notified[] = []
const jobQueue: Array<{ key: string, payload: any }> = []
const jobsSeen: string[] = []
const jobPayloads: unknown[] = []

function mark() {
  return { texts: texts.length, calendar: calendar.length, notified: notified.length, jobs: jobsSeen.length }
}
function since<T>(list: T[], from: number) {
  return list.slice(from)
}

// ── Edges ────────────────────────────────────────────────────────────────────

;(QstashClient.prototype as any).publishJSON = async (request: { url: string, body: unknown }) => {
  const key = new URL(request.url).searchParams.get('job') ?? request.url
  jobsSeen.push(key)
  jobPayloads.push(request.body)
  jobQueue.push({ key, payload: request.body })
  return { messageId: 'smoke' }
}
;(realtimeClient as any).publish = async () => {}
;(webPushClient as any).sendToUser = async () => ({ delivered: 0, removed: 0, failed: 0, errors: [] })
;(webPushClient as any).sendToUsers = async () => ({ delivered: 0, removed: 0, failed: 0, errors: [] })
;(notificationService as any).notifyHomeownerReply = async (params: { customerName: string, meetingId: string | null }) => {
  notified.push({ kind: 'reply', customerName: params.customerName, meetingId: params.meetingId })
}
;(notificationService as any).notifyHomeownerOptedOut = async (params: { customerName: string, meetingId: string | null }) => {
  notified.push({ kind: 'opt_out', customerName: params.customerName, meetingId: params.meetingId })
}
;(notificationService as any).notifyVisitTextFailed = async (params: { meetingId: string, customerName: string }) => {
  notified.push({ kind: 'text_failed', customerName: params.customerName, meetingId: params.meetingId })
}
;(notificationService as any).notifyHomeownerConfirmed = async (params: { meetingId: string, customerName: string }) => {
  notified.push({ kind: 'confirmed', customerName: params.customerName, meetingId: params.meetingId })
}

const realSendMessage = twilioClient.sendMessage.bind(twilioClient)
let sidCounter = 0
let twilioFailure: Error | null = null
;(twilioClient as any).sendMessage = async (params: { to: string, body: string }) => {
  texts.push({ to: params.to, body: params.body })
  if (LIVE) {
    return realSendMessage(params as any)
  }
  if (twilioFailure) {
    const failure = twilioFailure
    twilioFailure = null
    throw failure
  }
  return { sid: `SMsmokeout${++sidCounter}`, status: 'queued' }
}

// The fake behaves like Google where the sync depends on it (checked against the dev calendar 2026-10-12): a create takes
// a network round trip, an id is refused with 409 while ANY event holds it, a deleted event stays as a `cancelled`
// tombstone that GET still returns, and a PUT with `status: 'confirmed'` brings a tombstone back.
const fakeEvents = new Map<string, GCalEvent>()
const realCalendar = { ...googleCalendarClient }
let etagCounter = 0
const roundTrip = () => new Promise(resolve => setTimeout(resolve, 150))
Object.assign(googleCalendarClient, {
  createEvent: async (token: string, calendarId: string, event: GCalEventInput, sendUpdates: GCalSendUpdates) => {
    let created: GCalEvent
    if (LIVE) {
      created = await realCalendar.createEvent(token, calendarId, event, sendUpdates)
    }
    else {
      await roundTrip()
      if (event.id && fakeEvents.has(event.id)) {
        throw new GCalRequestError(409, 'Google Calendar createEvent failed (409): duplicate')
      }
      created = { ...event, id: event.id ?? `smokeevt${fakeEvents.size + 1}`, etag: `"${++etagCounter}"`, updated: new Date().toISOString(), status: 'confirmed' } as GCalEvent
    }
    fakeEvents.set(created.id, created)
    calendar.push({ op: 'create', eventId: created.id, sendUpdates, event })
    return created
  },
  getEvent: async (token: string, calendarId: string, eventId: string) => {
    if (LIVE) {
      return realCalendar.getEvent(token, calendarId, eventId)
    }
    const found = fakeEvents.get(eventId)
    if (!found) {
      throw new GCalRequestError(404, `fake calendar has no event ${eventId}`)
    }
    return found
  },
  updateEvent: async (token: string, calendarId: string, eventId: string, event: GCalEventInput, sendUpdates: GCalSendUpdates, etag?: string) => {
    let updated: GCalEvent
    if (LIVE) {
      updated = await realCalendar.updateEvent(token, calendarId, eventId, event, sendUpdates, etag)
    }
    else {
      const existing = fakeEvents.get(eventId)
      if (etag && existing && existing.etag !== etag) {
        throw new GCalRequestError(412, 'Google Calendar updateEvent failed (412): precondition')
      }
      updated = { ...event, id: eventId, etag: `"${++etagCounter}"`, updated: new Date().toISOString(), status: event.status ?? existing?.status ?? 'confirmed' } as GCalEvent
    }
    fakeEvents.set(eventId, updated)
    calendar.push({ op: 'update', eventId, sendUpdates, event })
    return updated
  },
  deleteEvent: async (token: string, calendarId: string, eventId: string, sendUpdates: GCalSendUpdates) => {
    if (LIVE) {
      await realCalendar.deleteEvent(token, calendarId, eventId, sendUpdates)
    }
    const existing = fakeEvents.get(eventId)
    if (existing) {
      fakeEvents.set(eventId, { ...existing, status: 'cancelled', etag: `"${++etagCounter}"` })
    }
    calendar.push({ op: 'delete', eventId, sendUpdates })
  },
})

/** Whether the meeting's linked event is on the calendar (not a tombstone). Unknowable in LIVE mode without a read, so it reads. */
async function linkedEventIsLive(meetingId: string) {
  const row = await readMeeting(meetingId)
  if (!row.gcalEventId) {
    return false
  }
  if (LIVE) {
    return true
  }
  return fakeEvents.get(row.gcalEventId)?.status === 'confirmed'
}

/** What QStash would have delivered: the calendar jobs run here, in order; the rest stay recorded only. */
async function drainJobs() {
  while (jobQueue.length) {
    const { key, payload } = jobQueue.shift()!
    if (key === syncMeetingToGcalJob.key) {
      await syncMeetingToGcalJob.handler(payload)
    }
    else if (key === deleteMeetingEventJob.key) {
      await deleteMeetingEventJob.handler(payload)
    }
  }
}

// ── Reporting ────────────────────────────────────────────────────────────────

const results: Array<{ status: 'PASS' | 'FAIL' | 'GAP', step: string, detail: string }> = []
function check(step: string, ok: boolean, detail: string) {
  results.push({ status: ok ? 'PASS' : 'FAIL', step, detail })
}
function gap(step: string, detail: string) {
  results.push({ status: 'GAP', step, detail })
}

// ── Fixtures ─────────────────────────────────────────────────────────────────

let customerId: string | null = null
let customerName = ''
const meetingIds: string[] = []
// A dispatcher acting through the real rules; the office account stands in as the person.
let dispatcherCtx: ScopedContext
let agentCtx: ScopedContext
let inboundCounter = 0
let mainLineE164 = ''

async function createMeeting(daysAhead: number, visitNote?: string, at?: Date) {
  const created = await meetingService.create(SYSTEM_CONTEXT, {
    customerId: customerId!,
    ownerId: await getSystemOwnerId(),
    meetingType: 'Fresh',
    scheduledFor: (at ?? new Date(Date.now() + daysAhead * DAY)).toISOString(),
    visitNote,
  } as any)
  if (!created.success) {
    throw new Error(`could not create a meeting: ${JSON.stringify(created.error)}`)
  }
  meetingIds.push(created.data.id)
  return created.data
}

async function readMeeting(id: string) {
  const [row] = await db.select().from(meetings).where(eq(meetings.id, id))
  return row
}

async function reply(from: string, body: string, optOutType: 'STOP' | 'START' | 'HELP' | null = null) {
  const handled = await meetingService.conversations.handleHomeownerReply(SYSTEM_CONTEXT, {
    providerMessageId: `SMsmokein${++inboundCounter}${Date.now()}`,
    from,
    to: mainLineE164,
    body,
    mediaCount: 0,
    optOutType: optOutType as any,
  })
  if (!handled.success) {
    throw new Error(`reply handler failed: ${JSON.stringify(handled.error)}`)
  }
  await drainJobs()
  return handled.data
}

const e164 = (national: string) => `+1${national}`

// ── Steps ────────────────────────────────────────────────────────────────────

// ── Gate (HV6): what the visit sheet and the conversation tab read and write ─

async function smokeConversation() {
  const mainLine = await voipDidsService.getMainLineDid()
  return mainLine.success && mainLine.data ? getConversationByLine({ voipDidId: mainLine.data.id, remoteE164: e164(SMOKE_PHONE) }) : null
}

async function gateChecks(visitId: string, smokeCustomerId: string) {
  const conversation = await smokeConversation()
  check('G1 the first text opened the conversation, linked to its one customer', conversation != null && conversation.archivedAt == null && conversation.customerId === smokeCustomerId, JSON.stringify(conversation ?? null))
  const bad = await meetingService.conversations.setOverride(dispatcherCtx, { meetingId: visitId, templateKey: 'day_before_reminder_unconfirmed', body: 'Hi {{first_name}}, see you soon.' })
  const good = await meetingService.conversations.setOverride(dispatcherCtx, { meetingId: visitId, templateKey: 'rep_confirmation', body: `${VISIT_MESSAGE_TEMPLATE_DEFAULTS.rep_confirmation} (smoke)` })
  const stored = (await readMeeting(visitId)).visitMessageOverridesJSON
  check('G4 per-visit wording is checked like a template and stored by template', !bad.success && bad.error.type === 'precondition-failed' && bad.error.reason.includes('This text needs') && good.success && stored?.rep_confirmation?.endsWith('(smoke)') === true && stored.day_before_reminder_unconfirmed === undefined, `bad ${bad.success ? 'accepted' : JSON.stringify(bad.error)}, good ${good.success ? 'stored' : JSON.stringify(good.error)}`)
  const meter = (await listVisitMeters([visitId], new Date())).get(visitId)
  check('G2 the list meter shows the text, the confirmation and the reply waiting', meter != null && meter.texted !== 'not_sent' && meter.texted !== 'failed'
  && meter.confirmed?.via === 'sms_reply' && meter.waitingReply?.text === 'Can we make it 3pm instead?', JSON.stringify(meter ?? null))

  const sheet = await meetingService.conversations.forMeeting(dispatcherCtx, { meetingId: visitId })
  const summary = sheet.success ? sheet.data.steps.find(step => step.kind === 'visit_summary') : undefined
  const rep = sheet.success ? sheet.data.steps.find(step => step.kind === 'rep_confirmation') : undefined
  check('G3 the sheet reads the sequence, the wording, the meter, the conversation and the YES that confirmed it', sheet.success && sheet.data.steps.length === 3 && summary?.state === 'sent' && (summary.sentBody ?? '').length > 0
  && rep?.overridden === true && sheet.data.conversations[0]?.isMainLine === true && sheet.data.conversations[0].messageCount > 0
  && sheet.data.meter.waitingReply?.text === 'Can we make it 3pm instead?' && Object.values(sheet.data.replyMatches).filter(match => match === 'matched').length === 1, sheet.success ? JSON.stringify({ summary: summary?.state, repEdited: rep?.overridden, conversations: sheet.data.conversations, waiting: sheet.data.meter.waitingReply, matches: sheet.data.replyMatches }) : JSON.stringify(sheet.error))

  const skipped = await meetingService.conversations.skip(dispatcherCtx, { meetingId: visitId, kind: 'day_before_reminder' })
  const afterSkip = await meetingService.conversations.forMeeting(dispatcherCtx, { meetingId: visitId })
  const undone = await meetingService.conversations.unskip(dispatcherCtx, { meetingId: visitId, kind: 'day_before_reminder' })
  const afterUndo = await meetingService.conversations.forMeeting(dispatcherCtx, { meetingId: visitId })
  const reminderState = (data: typeof afterSkip) => data.success ? data.data.steps.find(step => step.kind === 'day_before_reminder')?.state : 'error'
  check('G5 a dispatcher skips the reminder, then undoes it', skipped.success && undone.success && reminderState(afterSkip) === 'skipped' && reminderState(afterUndo) === 'scheduled', `${reminderState(afterSkip)} → ${reminderState(afterUndo)}`)

  const racing = await Promise.all([
    meetingService.conversations.skip(dispatcherCtx, { meetingId: visitId, kind: 'day_before_reminder' }),
    meetingService.conversations.skip(dispatcherCtx, { meetingId: visitId, kind: 'day_before_reminder' }),
  ])
  const winners = racing.filter(result => result.success)
  const losers = racing.filter(result => !result.success)
  const raceReason = losers[0] && !losers[0].success && losers[0].error.type === 'precondition-failed' ? losers[0].error.reason : undefined
  const racingUndone = await meetingService.conversations.unskip(dispatcherCtx, { meetingId: visitId, kind: 'day_before_reminder' })
  check('G5b two skips of one text give one success and the already-sent message, not a db error', winners.length === 1 && losers.length === 1 && raceReason === 'This text was already sent or skipped for this time.' && racingUndone.success, JSON.stringify(racing.map(result => result.success ? 'ok' : result.error)))

  const [visitConversation] = await listMeetingConversations([visitId])
  const systemLabelsFor = (textIds: string[]) => meetingService.conversations.labelsForTexts(dispatcherCtx, { textIds })
  const read = await voipConversationService.get(dispatcherCtx, { conversationId: visitConversation!.conversationId }, systemLabelsFor)
  check('G6 the conversation names its line, its customer and what each text was', read.success
  && read.data.line.id === visitConversation!.voipDidId && read.data.customer?.id === smokeCustomerId
  && read.data.items.some(item => item.source.type === 'system' && item.source.label === VISIT_MESSAGE_LABELS.confirmation_reply)
  && read.data.items.some(item => item.body === 'Can we make it 3pm instead?' && item.source.type === 'homeowner'), read.success ? `${read.data.items.length} texts on ${read.data.line.label}, customer ${read.data.customer?.id ?? 'none'}` : JSON.stringify(read.error))

  const at = mark()
  const replied = await voipMessageService.sendToConversation(dispatcherCtx, { conversationId: visitConversation!.conversationId, body: 'Smoke: staff reply', agentUserId: dispatcherCtx.actor.userId })
  const afterReply = (await listVisitMeters([visitId], new Date())).get(visitId)
  const readAgain = await voipConversationService.get(dispatcherCtx, { conversationId: visitConversation!.conversationId }, systemLabelsFor)
  // The send answers 'sent' even when the row patch is refused, so the stored row is what proves Twilio's answer landed.
  const storedReply = replied.success && readAgain.success ? readAgain.data.items.find(item => item.id === replied.data.messageId) : undefined
  check('G7 a staff reply goes out, names its sender and answers the waiting reply', replied.success && replied.data.status === 'sent' && since(texts, at.texts).length === 1 && afterReply?.waitingReply === null
  && storedReply?.body === 'Smoke: staff reply' && storedReply.source.type === 'staff' && storedReply.status !== 'queued', replied.success ? `status ${replied.data.status}, stored ${storedReply?.status ?? 'not read back'}` : JSON.stringify(replied.error))

  const listed = await voipConversationService.list(dispatcherCtx, { customerId: smokeCustomerId })
  const agentListed = await voipConversationService.list(agentCtx, { customerId: smokeCustomerId })
  check('G10 the profile list puts the main-line conversation first for a dispatcher, and never shows it to an agent', listed.success
  && listed.data[0]?.conversationId === visitConversation!.conversationId && listed.data[0].isMainLine && listed.data[0].messageCount > 0
  && agentListed.success && !agentListed.data.some(row => row.isMainLine), JSON.stringify({ dispatcher: listed.success ? listed.data : listed.error, agent: agentListed.success ? agentListed.data : agentListed.error }))

  const before = await quickMessageService.list(dispatcherCtx)
  if (!before.success) {
    check('G8 quick messages', false, JSON.stringify(before.error))
  }
  else {
    const drafts = before.data.messages.map(({ sortOrder: _order, ...message }) => message)
    const stale = await quickMessageService.save(dispatcherCtx, { messages: drafts, baseUpdatedAt: '2000-01-01T00:00:00.000Z' })
    const dupe = await quickMessageService.save(dispatcherCtx, { messages: [...drafts, { ...drafts[0]!, id: undefined, name: 'Smoke copy' }], baseUpdatedAt: before.data.updatedAt })
    const good = await quickMessageService.save(dispatcherCtx, { messages: [...drafts, { command: 'smoke-q', name: 'Smoke', groupName: 'Smoke', body: 'Hi {{first_name}}' }], baseUpdatedAt: before.data.updatedAt })
    const afterGood = await quickMessageService.list(dispatcherCtx)
    // Put the team's list back exactly as it was.
    const restored = before.data.updatedAt === null
      ? await quickMessageService.reset(dispatcherCtx)
      : await quickMessageService.save(dispatcherCtx, { messages: drafts, baseUpdatedAt: afterGood.success ? afterGood.data.updatedAt : null })
    check('G8 quick messages: a stale or duplicate save is refused, a good one lands', !stale.success && stale.error.type === 'precondition-failed'
    && !dupe.success && dupe.error.type === 'precondition-failed' && dupe.error.reason.startsWith('That command is taken by')
    && good.success && afterGood.success && afterGood.data.messages.some(message => message.command === 'smoke-q') && restored.success, JSON.stringify({ stale: stale.success || stale.error, dupe: dupe.success || dupe.error, good: good.success || good.error, restored: restored.success }))
  }
}

async function run() {
  if (isProductionData()) {
    throw new Error('Refusing to run: this process points at production data.')
  }
  const overrideE164 = env.VOIP_DEV_OVERRIDE_NUMBER
  if (!overrideE164 || !env.EMAIL_DEV_OVERRIDE) {
    throw new Error('VOIP_DEV_OVERRIDE_NUMBER and EMAIL_DEV_OVERRIDE must both be set.')
  }
  const mainLine = await voipDidsService.getMainLineDid()
  if (!mainLine.success || !mainLine.data) {
    throw new Error('No main line in the dev database.')
  }
  mainLineE164 = mainLine.data.e164
  const taken = await db.select({ id: customers.id }).from(customers).where(inArray(customers.phone, [SMOKE_PHONE, STRANGER_PHONE, SMOKE_NEW_PHONE]))
  if (taken.length) {
    throw new Error(`A customer already holds ${SMOKE_PHONE}, ${STRANGER_PHONE} or ${SMOKE_NEW_PHONE}; a previous run did not clean up. Delete it by hand.`)
  }

  const officeUserId = await getSystemOwnerId()
  dispatcherCtx = { actor: { ability: defineAbilitiesFor({ id: officeUserId, role: 'dispatcher' }), userId: officeUserId }, scope: null }
  agentCtx = { actor: { ability: defineAbilitiesFor({ id: officeUserId, role: 'agent' }), userId: officeUserId }, scope: null }

  customerName = `ZZ Smoke ${new Date().toISOString().slice(11, 19)}`
  const [customer] = await db.insert(customers).values({
    name: customerName,
    email: 'smoke@example.invalid',
    phone: SMOKE_PHONE,
    city: 'Smoke',
    zip: '00000',
  } as any).returning()
  customerId = customer.id

  // 0. Booking: the office event exists, with no guests and no email.
  let at = mark()
  const visit = await createMeeting(3, 'Gate code 1234')
  await db.insert(customerNotes).values({ customerId, content: INTERNAL_MARKER, entityType: 'meeting', entityId: visit.id } as any)
  await drainJobs()
  const booked = since(calendar, at.calendar)
  check('0 booking', booked.length === 1 && booked[0].op === 'create' && booked[0].sendUpdates === 'none' && !(booked[0].event?.attendees?.length), `calendar: ${JSON.stringify(booked.map(c => ({ op: c.op, sendUpdates: c.sendUpdates, guests: c.event?.attendees?.map(a => a.email) })))}`)
  const bookedConversations = await listMeetingConversations([visit.id])
  check('C1 booking gives the visit its main-line conversation with the homeowner', bookedConversations.length === 1 && bookedConversations[0]!.remoteE164 === e164(SMOKE_PHONE) && bookedConversations[0]!.voipDidId === mainLine.data.id, JSON.stringify(bookedConversations))

  // 1. Welcome text: link, no calendar link, invite stored, Google invites the (override) inbox.
  at = mark()
  const welcome = await meetingService.conversations.sendSummary(SYSTEM_CONTEXT, { meetingId: visit.id })
  await drainJobs()
  const afterWelcome = await readMeeting(visit.id)
  const welcomeText = since(texts, at.texts)[0]
  check('1a welcome text sent', welcome.success && welcomeText != null && welcomeText.to === overrideE164, welcome.success ? `sms ${welcome.data.sms.status} → ${welcomeText?.to ?? 'nothing'}` : JSON.stringify(welcome.error))
  check('1b text carries the visit link, no calendar link', welcomeText != null && welcomeText.body.includes(afterWelcome.shareToken) && !/\.ics|calendar\.google|add to calendar/i.test(welcomeText.body), welcomeText ? JSON.stringify(welcomeText.body.slice(0, 160)) : 'no text')
  check('1c invite stored', welcome.success && welcome.data.invite === 'invited' && afterWelcome.homeownerInvitedAt != null, `invite: ${welcome.success ? welcome.data.invite : '-'}`)
  const invited = since(calendar, at.calendar)
  const inviteCall = invited.find(c => c.op === 'update')
  check('1d Google invites the override inbox', invited.length === 1 && inviteCall?.sendUpdates === 'all' && inviteCall.event?.attendees?.some(a => a.email === env.EMAIL_DEV_OVERRIDE) === true, JSON.stringify(invited.map(c => ({ op: c.op, sendUpdates: c.sendUpdates, guests: c.event?.attendees?.map(a => a.email) }))))
  const description = inviteCall?.event?.description ?? ''
  check('1e event shows the visit note and nothing internal', description.includes('Gate code 1234') && !description.includes(INTERNAL_MARKER) && description.includes(afterWelcome.shareToken), JSON.stringify(description.slice(0, 200)))

  // 2. YES from the homeowner's own number (production shape). Twilio flags a YES as START.
  at = mark()
  const yes = await reply(e164(SMOKE_PHONE), 'Yes', 'START')
  const confirmedRow = await readMeeting(visit.id)
  const yesNotified = since(notified, at.notified)
  check('2 YES from the homeowner confirms and thanks them; the visit\'s people hear only that it is confirmed', yes.action === 'confirmed' && yes.meetingId === visit.id && confirmedRow.homeownerConfirmedAt != null
  && since(texts, at.texts).length === 1 && yesNotified.length === 1 && yesNotified[0]!.kind === 'confirmed' && yesNotified[0]!.meetingId === visit.id, `action ${yes.action}, texts ${since(texts, at.texts).length}, notified ${JSON.stringify(yesNotified)}`)
  const visitMessages = await listChainMessages([visit.id])
  check('2b the confirmation reply is a visit message on the visit\'s conversation', visitMessages.some(message => message.kind === 'confirmation_reply' && message.conversationId === bookedConversations[0]?.conversationId), JSON.stringify(visitMessages.map(message => message.kind)))

  // 3. YES from the override phone (dev): every dev text lands there, so a dev reply comes from there.
  at = mark()
  const devYes = await reply(overrideE164, 'Yes', 'START')
  const devNotified = since(notified, at.notified)
  check('3 dev reply from the override phone reaches the visit texted last', devYes.meetingId === visit.id, `action ${devYes.action}, meeting ${devYes.meetingId ?? 'none'}, office notified as ${devNotified.map(n => n.customerName).join(', ') || 'nobody'}`)

  // 4. Free text: the office hears it under the right name.
  at = mark()
  const free = await reply(e164(SMOKE_PHONE), 'Can we make it 3pm instead?')
  const freeNotified = since(notified, at.notified)
  check('4 free text goes to the office under the right name', free.action === 'forwarded' && freeNotified[0]?.customerName === customerName && freeNotified[0]?.meetingId === visit.id, `action ${free.action}, notified ${JSON.stringify(freeNotified)}`)
  await gateChecks(visit.id, customerId!)

  // 5. A YES nobody can place.
  at = mark()
  const stranger = await reply(e164(STRANGER_PHONE), 'Yes', 'START')
  check('5 unmatched reply reaches the office', since(notified, at.notified).length === 1, `action ${stranger.action}`)
  if (since(texts, at.texts).length === 0) {
    gap('5 unmatched reply', 'the sender gets no answer at all (no visit found). Decide: a generic "we got your message" reply, or silence.')
  }

  // U1. A text to a number that is not one of our lines.
  const unknownBefore = await db.select({ id: voipMessages.id }).from(voipMessages).where(like(voipMessages.providerMessageId, 'SMsmokeunknown%'))
  const unknown = await meetingService.conversations.handleHomeownerReply(SYSTEM_CONTEXT, {
    providerMessageId: `SMsmokeunknown${Date.now()}`,
    from: e164(SMOKE_PHONE),
    to: '+15005550000',
    body: 'Hello?',
    mediaCount: 0,
    optOutType: null,
  })
  const unknownAfter = await db.select({ id: voipMessages.id }).from(voipMessages).where(like(voipMessages.providerMessageId, 'SMsmokeunknown%'))
  check('U1 a text to a number that is not ours stores nothing', unknown.success && unknown.data.action === 'unknown_line' && unknownAfter.length === unknownBefore.length, JSON.stringify(unknown.success ? unknown.data : unknown.error))

  // 6. Visit note edit: the event follows, nobody is emailed.
  at = mark()
  const edited = await meetingService.update(SYSTEM_CONTEXT, { id: visit.id, data: { visitNote: 'Gate code 9999' } } as any)
  await drainJobs()
  const noteCalls = since(calendar, at.calendar)
  check('6 visit note edit updates the event quietly', edited.success && noteCalls.length === 1 && noteCalls[0].op === 'update' && noteCalls[0].sendUpdates === 'none' && (noteCalls[0].event?.description ?? '').includes('Gate code 9999'), JSON.stringify(noteCalls.map(c => ({ op: c.op, sendUpdates: c.sendUpdates }))))

  // C2. A new number gives what is still to come a second conversation; the first stays.
  const newNumber = SMOKE_NEW_PHONE
  dalVerifySuccess(await customerCrud.update(SYSTEM_CONTEXT, { id: customerId!, data: { phone: newNumber } }))
  await drainJobs()
  const afterPhoneChange = await listMeetingConversations([visit.id])
  check('C2 a phone change adds the new number\'s conversation to upcoming visits', afterPhoneChange.some(row => row.remoteE164 === e164(newNumber)) && afterPhoneChange.some(row => row.conversationId === bookedConversations[0]?.conversationId), JSON.stringify(afterPhoneChange))

  // 7. Reschedule: the visit moves to a new meeting; Google sends one update.
  at = mark()
  const before = await readMeeting(visit.id)
  const moved = await meetingService.business.reschedule(SYSTEM_CONTEXT, { meetingId: visit.id, newScheduledFor: new Date(Date.now() + 4 * DAY).toISOString(), reason: 'smoke test' })
  if (!moved.success) {
    throw new Error(`reschedule failed: ${JSON.stringify(moved.error)}`)
  }
  meetingIds.push(moved.data.id)
  const syncTargets = since(jobsSeen, at.jobs).flatMap((key, i) => key === syncMeetingToGcalJob.key ? [(jobPayloads[at.jobs + i] as { meetingId: string }).meetingId] : [])
  await drainJobs()
  const original = await readMeeting(visit.id)
  const replacement = await readMeeting(moved.data.id)
  const moveCalls = since(calendar, at.calendar)
  check('7a original reads Rescheduled, replacement owns link + event + invite', original.meetingOutcome === 'rescheduled' && replacement.shareToken === before.shareToken
  && replacement.gcalEventId === before.gcalEventId && replacement.homeownerInvitedAt != null && original.gcalEventId == null, `original ${original.meetingOutcome}, token moved ${replacement.shareToken === before.shareToken}, event moved ${replacement.gcalEventId === before.gcalEventId}`)
  // The original's own sync (it entered rescheduled) finds no event after the hand-off, so it writes nothing.
  check('7b Google gets one update and sends one "Updated invitation"', syncTargets.includes(moved.data.id) && moveCalls.length === 1 && moveCalls[0].op === 'update' && moveCalls[0].eventId === replacement.gcalEventId && moveCalls[0].sendUpdates === 'all', `syncs for ${syncTargets.map(id => id === visit.id ? 'original' : id === moved.data.id ? 'replacement' : id).join(' + ')}, calendar ${JSON.stringify(moveCalls.map(c => ({ op: c.op, sendUpdates: c.sendUpdates })))}`)
  check('G9 the visit\'s wording moves to its new time', replacement.visitMessageOverridesJSON?.rep_confirmation?.endsWith('(smoke)') === true && original.visitMessageOverridesJSON == null, `replacement ${JSON.stringify(replacement.visitMessageOverridesJSON)}, original ${JSON.stringify(original.visitMessageOverridesJSON)}`)

  // C3. Only the hand-off can give the replacement the old number's conversation: its own booking sees the new number.
  const movedConversations = await listMeetingConversations([moved.data.id])
  check('C3 the replacement keeps the visit\'s conversations, the old number\'s included', movedConversations.some(row => row.conversationId === bookedConversations[0]?.conversationId) && movedConversations.some(row => row.remoteE164 === e164(newNumber)), JSON.stringify(movedConversations))
  dalVerifySuccess(await customerCrud.update(SYSTEM_CONTEXT, { id: customerId!, data: { phone: SMOKE_PHONE } }))
  await drainJobs()
  const oldNumberConversation = movedConversations.find(row => row.conversationId === bookedConversations[0]?.conversationId)!
  const firstClaim = await claimAutomaticSend({ meetingConversationId: oldNumberConversation.meetingConversationId, kind: 'rep_confirmation', forScheduledFor: (await readMeeting(moved.data.id)).scheduledFor })
  const secondClaim = await claimAutomaticSend({ meetingConversationId: oldNumberConversation.meetingConversationId, kind: 'rep_confirmation', forScheduledFor: (await readMeeting(moved.data.id)).scheduledFor })
  check('S1 a second claim for the same recipient and time gets nothing', firstClaim != null && secondClaim == null, `first ${firstClaim?.id ?? 'none'}, second ${secondClaim?.id ?? 'none'}`)

  // 8. Cancel the replacement: Google sends its cancellation.
  at = mark()
  const cancelled = await meetingService.business.setOutcomeWithReason(SYSTEM_CONTEXT, { meetingId: moved.data.id, outcome: 'cancelled', reason: 'smoke test' })
  await drainJobs()
  const cancelCalls = since(calendar, at.calendar)
  check('8 cancel deletes the event and Google emails the homeowner', cancelled.success && cancelCalls.length === 1 && cancelCalls[0].op === 'delete' && cancelCalls[0].sendUpdates === 'all', JSON.stringify(cancelCalls.map(c => ({ op: c.op, sendUpdates: c.sendUpdates }))))

  // T3. Two visits on one number: a YES answers the visit texted there last. Faked only: each summary invites the homeowner.
  if (!LIVE) {
    const sooner = await createMeeting(1)
    const later = await createMeeting(2)
    await drainJobs()
    dalVerifySuccess(await meetingService.conversations.sendSummary(SYSTEM_CONTEXT, { meetingId: sooner.id }))
    await drainJobs()
    at = mark()
    const soonerYes = await reply(e164(SMOKE_PHONE), 'Yes', 'START')
    const soonerNotified = since(notified, at.notified)
    dalVerifySuccess(await meetingService.conversations.sendSummary(SYSTEM_CONTEXT, { meetingId: later.id }))
    await drainJobs()
    at = mark()
    const laterYes = await reply(e164(SMOKE_PHONE), 'Yes', 'START')
    const laterRow = await readMeeting(later.id)
    const laterNotified = since(notified, at.notified)
    check('T3-1 with two visits on one number, a YES confirms the one texted last and pushes its confirmation once', soonerYes.action === 'confirmed' && soonerYes.meetingId === sooner.id
    && soonerNotified.length === 1 && soonerNotified[0]!.kind === 'confirmed' && soonerNotified[0]!.meetingId === sooner.id
    && laterYes.action === 'confirmed' && laterYes.meetingId === later.id && laterRow.homeownerConfirmedAt != null
    && laterNotified.length === 1 && laterNotified[0]!.kind === 'confirmed' && laterNotified[0]!.meetingId === later.id && laterNotified[0]!.customerName === customerName, JSON.stringify({ sooner: soonerYes, later: laterYes, laterConfirmedAt: laterRow.homeownerConfirmedAt, notified: [...soonerNotified, ...laterNotified] }))

    at = mark()
    const again = await reply(e164(SMOKE_PHONE), 'Yes', 'START')
    const againNotified = since(notified, at.notified)
    check('T3-2 another YES to the confirmed visit confirms nothing and reaches dispatch', again.action === 'already_confirmed' && again.meetingId === later.id
    && againNotified.length === 1 && againNotified[0]!.kind === 'reply' && againNotified[0]!.meetingId === later.id, JSON.stringify({ again, notified: againNotified }))

    const replyMatchValues = (sheet: Awaited<ReturnType<typeof meetingService.conversations.forMeeting>>) => sheet.success ? Object.values(sheet.data.replyMatches) : []
    const beforeEdit = await meetingService.conversations.forMeeting(dispatcherCtx, { meetingId: later.id })
    const timeEdit = await meetingService.update(SYSTEM_CONTEXT, { id: later.id, data: { scheduledFor: new Date(Date.parse(laterRow.scheduledFor) + 60 * 60 * 1000).toISOString() } } as any)
    await drainJobs()
    const afterEdit = await meetingService.conversations.forMeeting(dispatcherCtx, { meetingId: later.id })
    const editedRow = await readMeeting(later.id)
    check('T3-3 a time edited in place leaves the old YES unmatched', timeEdit.success && editedRow.homeownerConfirmedAt == null
    && replyMatchValues(beforeEdit).filter(match => match === 'matched').length === 1
    && afterEdit.success && replyMatchValues(afterEdit).length > 0 && !replyMatchValues(afterEdit).includes('matched'), JSON.stringify({ edit: timeEdit.success || timeEdit.error, before: beforeEdit.success ? beforeEdit.data.replyMatches : beforeEdit.error, after: afterEdit.success ? afterEdit.data.replyMatches : afterEdit.error }))
  }

  // S. The summary's visit message is written before its text goes, so no outcome is lost between the two. Faked only: each summary invites the homeowner.
  if (!LIVE) {
    const summaryRows = async (meetingId: string) => db
      .select({ id: meetingMessages.id, status: meetingMessages.status, reason: meetingMessages.reason, voipMessageId: meetingMessages.voipMessageId })
      .from(meetingMessages)
      .innerJoin(meetingConversations, eq(meetingConversations.id, meetingMessages.meetingConversationId))
      .where(and(eq(meetingConversations.meetingId, meetingId), eq(meetingMessages.kind, 'visit_summary')))

    const plain = await createMeeting(3)
    await drainJobs()
    const plainSend = await meetingService.conversations.sendSummary(SYSTEM_CONTEXT, { meetingId: plain.id })
    const plainRows = await summaryRows(plain.id)
    check('S-1 the summary row ends sent with its text, and exactly one row exists', plainSend.success && plainRows.length === 1 && plainRows[0]!.status === 'sent' && plainRows[0]!.voipMessageId != null, JSON.stringify(plainRows))

    const broken = await createMeeting(4)
    await drainJobs()
    const realSendToConversation = voipMessageService.sendToConversation
    ;(voipMessageService as any).sendToConversation = async () => {
      throw new Error('smoke: send fell over')
    }
    let brokenSend: Awaited<ReturnType<typeof meetingService.conversations.sendSummary>>
    try {
      brokenSend = await meetingService.conversations.sendSummary(SYSTEM_CONTEXT, { meetingId: broken.id })
    }
    finally {
      ;(voipMessageService as any).sendToConversation = realSendToConversation
    }
    const brokenRows = await summaryRows(broken.id)
    check('S-2 a send that throws fails the call and leaves the one row failed, not pending', !brokenSend.success && brokenRows.length === 1 && brokenRows[0]!.status === 'failed' && brokenRows[0]!.reason === 'send_error', JSON.stringify({ ok: brokenSend.success, rows: brokenRows }))

    const brokenSheet = await meetingService.conversations.forMeeting(dispatcherCtx, { meetingId: broken.id })
    check('S-2c a summary that failed with no text does not lock Send again', brokenSheet.success && brokenSheet.data.phoneChangedSinceFailure === true, JSON.stringify(brokenSheet.success && brokenSheet.data.phoneChangedSinceFailure))

    const refused = await createMeeting(5)
    await drainJobs()
    twilioFailure = new Error('smoke: Twilio refused')
    const refusedSend = await meetingService.conversations.sendSummary(SYSTEM_CONTEXT, { meetingId: refused.id })
    twilioFailure = null
    const refusedRows = await summaryRows(refused.id)
    check('S-2b a text Twilio refuses ends the one row failed, not pending', refusedSend.success && refusedRows.length === 1 && refusedRows[0]!.status === 'failed', JSON.stringify(refusedRows))

    // The callback lands after the text's SID is stored and before the outcome is written.
    const early = await createMeeting(6)
    await drainJobs()
    at = mark()
    const realUpdate = meetingMessageCrud.update
    let landed = false
    ;(meetingMessageCrud as any).update = async (...args: Parameters<typeof realUpdate>) => {
      if (!landed) {
        landed = true
        const providerMessageId = `SMsmokeout${sidCounter}`
        dalVerifySuccess(await voipMessageService.applyStatusCallback(SYSTEM_CONTEXT, { providerMessageId, twilioStatus: 'failed', errorCode: 30003, at: new Date().toISOString() }))
        dalVerifySuccess(await meetingService.conversations.recordDeliveryFailure(SYSTEM_CONTEXT, { providerMessageId }))
      }
      return realUpdate(...args)
    }
    let earlySend: Awaited<ReturnType<typeof meetingService.conversations.sendSummary>>
    try {
      earlySend = await meetingService.conversations.sendSummary(SYSTEM_CONTEXT, { meetingId: early.id })
    }
    finally {
      ;(meetingMessageCrud as any).update = realUpdate
    }
    const earlyRows = await summaryRows(early.id)
    const earlyNotified = since(notified, at.notified).filter(entry => entry.kind === 'text_failed')
    check('S-3 a failure callback that lands before the outcome write still fails the row and tells the office once', landed && earlySend.success && earlyRows.length === 1 && earlyRows[0]!.status === 'failed'
    && earlyNotified.length === 1 && earlyNotified[0]!.meetingId === early.id, JSON.stringify({ rows: earlyRows, notified: earlyNotified }))

    // A text the carrier refused keeps Send again locked. (A thrown Twilio refusal cannot be faked here: under tsx the SDK's RestException import is not a class, so the send path ends in a db error instead.)
    const earlySheet = await meetingService.conversations.forMeeting(dispatcherCtx, { meetingId: early.id })
    check('S-3b a summary whose text the carrier refused keeps Send again locked until the phone changes', earlyRows[0]?.voipMessageId != null && earlySheet.success && earlySheet.data.phoneChangedSinceFailure === false, JSON.stringify({ voipMessageId: earlyRows[0]?.voipMessageId, locked: earlySheet.success && !earlySheet.data.phoneChangedSinceFailure }))

    // The callback's own lookup lands after the outcome write: the office was already told once.
    at = mark()
    const lateWebhook = await meetingService.conversations.recordDeliveryFailure(SYSTEM_CONTEXT, { providerMessageId: `SMsmokeout${sidCounter}` })
    const lateNotified = since(notified, at.notified).filter(entry => entry.kind === 'text_failed')
    check('S-4 a failure callback that lands after the row is finished does not tell the office a second time', lateWebhook.success && lateWebhook.data.meetingMessageId === earlyRows[0]!.id && lateNotified.length === 0, JSON.stringify({ lateWebhook, notified: lateNotified }))

    // A welcome text still going out refuses a second one; nothing is texted and no second row is written.
    const busy = await createMeeting(7)
    await drainJobs()
    const [busyConversation] = await db.select({ id: meetingConversations.id }).from(meetingConversations).where(eq(meetingConversations.meetingId, busy.id))
    await db.insert(meetingMessages).values({ meetingConversationId: busyConversation!.id, kind: 'visit_summary', forScheduledFor: busy.scheduledFor, status: 'pending' })
    const textsBeforeBusy = texts.length
    const busySend = await meetingService.conversations.sendSummary(SYSTEM_CONTEXT, { meetingId: busy.id })
    const busyRows = await summaryRows(busy.id)
    check('S-5 a second welcome text while the first is still going out is refused and texts nothing', !busySend.success && texts.length === textsBeforeBusy && busyRows.length === 1 && busyRows[0]!.status === 'pending', JSON.stringify({ ok: busySend.success, rows: busyRows }))

    // A resend still going out, after an earlier summary was sent, refuses too: the sent row must not hide the pending one.
    const resent = await createMeeting(8)
    await drainJobs()
    const [resentConversation] = await db.select({ id: meetingConversations.id }).from(meetingConversations).where(eq(meetingConversations.meetingId, resent.id))
    await db.insert(meetingMessages).values([
      { meetingConversationId: resentConversation!.id, kind: 'visit_summary', forScheduledFor: resent.scheduledFor, status: 'sent' },
      { meetingConversationId: resentConversation!.id, kind: 'visit_summary', forScheduledFor: resent.scheduledFor, status: 'pending' },
    ])
    const textsBeforeResend = texts.length
    const resendSend = await meetingService.conversations.sendSummary(SYSTEM_CONTEXT, { meetingId: resent.id })
    check('S-6 a resend while the last resend is still going out is refused and texts nothing', !resendSend.success && texts.length === textsBeforeResend && (await summaryRows(resent.id)).length === 2, JSON.stringify({ ok: resendSend.success }))
  }

  // T3-4. Main-line pushes go to dispatch: the office account, every dispatcher and super-admin, never an agent.
  const audience = await dispatchRecipientIds()
  const audienceRoles = await db.select({ id: user.id, role: user.role }).from(user).where(inArray(user.id, audience))
  const dispatchUsers = dalVerifySuccess(await listUsersByRoles(['dispatcher', 'super-admin']))
  const expectedAudience = new Set([officeUserId, ...dispatchUsers.map(u => u.id)])
  check('T3-4 the dispatch audience is the office account plus every dispatcher and super-admin, and no agent', audience.includes(officeUserId)
  && !audienceRoles.some(row => row.role === 'agent') && audience.length === expectedAudience.size && audience.every(id => expectedAudience.has(id)), JSON.stringify({ audience: audienceRoles, dispatchUsers: dispatchUsers.length }))
  if (dispatchUsers.length === 0) {
    gap('T3-4 the dispatch audience', 'the dev database has no dispatcher or super-admin, so only the office account was checked')
  }

  // D. The line rules against the real database.
  at = mark()
  const lineSend = await voipMessageService.sendToConversation(dispatcherCtx, { conversationId: bookedConversations[0]!.conversationId, body: 'Smoke: dispatcher on the main line', agentUserId: dispatcherCtx.actor.userId })
  const [lineRow] = lineSend.success ? await db.select().from(voipMessages).where(eq(voipMessages.id, lineSend.data.messageId)) : []
  check('D1 a dispatcher texts from the main line and Twilio\'s answer is recorded', lineSend.success && lineSend.data.status === 'sent' && lineRow?.status === 'sent' && lineRow.agentUserId === dispatcherCtx.actor.userId && since(texts, at.texts).length === 1, lineSend.success ? `row ${lineRow?.status}, sender ${lineRow?.agentUserId ?? 'none'}` : JSON.stringify(lineSend.error))
  const [otherLine] = await db.select({ id: voipDids.id }).from(voipDids).where(eq(voipDids.isMainLine, false)).limit(1)
  if (otherLine) {
    check('D2 a dispatcher cannot reach another line', !(await permit(dispatcherCtx, 'read', voipDidServerSpec).probe(otherLine.id)) && await permit(dispatcherCtx, 'read', voipDidServerSpec).probe(mainLine.data.id), `other line ${otherLine.id}`)
  }
  else {
    gap('D2 a dispatcher cannot reach another line', 'the dev database has no line besides the main line; the rule is covered by verify-voip-conversations.ts')
  }
  const smokeConversationRow = await smokeConversation()
  check('D3 an agent cannot reach the main-line conversation', smokeConversationRow != null && !(await permit(agentCtx, 'read', voipConversationServerSpec).probe(smokeConversationRow.id)), `conversation ${smokeConversationRow?.id ?? 'none'}`)

  // D4. A carrier failure lands on the text; the visit message records the status only, and reads show the text's code.
  at = mark()
  const [summary] = await db
    .select({ visitMessageId: meetingMessages.id, providerMessageId: voipMessages.providerMessageId })
    .from(meetingMessages)
    .innerJoin(meetingConversations, eq(meetingConversations.id, meetingMessages.meetingConversationId))
    .innerJoin(voipMessages, eq(voipMessages.id, meetingMessages.voipMessageId))
    .where(and(eq(meetingConversations.meetingId, visit.id), eq(meetingMessages.kind, 'visit_summary')))
  dalVerifySuccess(await voipMessageService.applyStatusCallback(SYSTEM_CONTEXT, { providerMessageId: summary!.providerMessageId!, twilioStatus: 'undelivered', errorCode: 30006, at: new Date().toISOString() }))
  dalVerifySuccess(await meetingService.conversations.recordDeliveryFailure(SYSTEM_CONTEXT, { providerMessageId: summary!.providerMessageId! }))
  const [stored] = await db.select({ status: meetingMessages.status, reason: meetingMessages.reason }).from(meetingMessages).where(eq(meetingMessages.id, summary!.visitMessageId))
  const read = (await listChainMessages([visit.id])).find(message => message.id === summary!.visitMessageId)
  const failedNotice = since(notified, at.notified).find(n => n.kind === 'text_failed')
  check('D4 a carrier failure is on the text; the visit message stores the status only; the office is told', stored?.status === 'failed' && stored.reason == null && read?.reason === 'twilio:30006' && failedNotice?.meetingId === visit.id, JSON.stringify({ stored, read: read?.reason, notified: failedNotice ?? null }))

  // U1b. A STOP to a number that is not one of our lines still opts the phone out.
  const unknownStop = await meetingService.conversations.handleHomeownerReply(SYSTEM_CONTEXT, {
    providerMessageId: `SMsmokeunknownstop${Date.now()}`,
    from: e164(SMOKE_PHONE),
    to: '+15005550000',
    body: 'STOP',
    mediaCount: 0,
    optOutType: 'STOP',
  })
  const [afterUnknownStop] = await db.select({ dnc: customers.dncOptedOutAt }).from(customers).where(eq(customers.id, customerId))
  check('U1b a STOP to a number that is not ours opts the phone out', unknownStop.success && unknownStop.data.action === 'unknown_line' && afterUnknownStop?.dnc != null, `dnc ${afterUnknownStop?.dnc ?? 'not set'}`)
  await complianceService.removeFromDnc({ customerId })

  // 9. STOP: do-not-contact.
  at = mark()
  const stop = await reply(e164(SMOKE_PHONE), 'STOP', 'STOP')
  const [afterStop] = await db.select({ dnc: customers.dncOptedOutAt }).from(customers).where(eq(customers.id, customerId))
  check('9 STOP puts the customer on do-not-contact', stop.action === 'opt_out' && afterStop.dnc != null && since(notified, at.notified).some(n => n.kind === 'opt_out'), `action ${stop.action}, dnc ${afterStop.dnc ?? 'not set'}`)

  // The calendar under stress, faked only: these rounds invite the homeowner, so LIVE would email the override inbox each time.
  if (!LIVE) {
    const invitedNotices = (from: number) => since(calendar, from).filter(c => c.sendUpdates === 'all').length

    // R1. A QStash retry overlapping the first run: two syncs of one invited, never-synced meeting.
    const fresh = await createMeeting(5)
    jobQueue.length = 0
    await db.update(meetings).set({ homeownerInvitedAt: new Date().toISOString() }).where(eq(meetings.id, fresh.id))
    at = mark()
    await Promise.all([schedulingService.syncMeeting(fresh.id), schedulingService.syncMeeting(fresh.id)])
    const raceCreates = since(calendar, at.calendar).filter(c => c.op === 'create').length
    check('R1 two overlapping syncs make one event and one invite', raceCreates === 1 && invitedNotices(at.calendar) === 1 && await linkedEventIsLive(fresh.id), `events created ${raceCreates}, invites ${invitedNotices(at.calendar)}`)
    const eventId = (await readMeeting(fresh.id)).gcalEventId

    // R2. Cancel, then un-cancel: the same event comes back and the homeowner is invited again.
    const cancelFresh = () => meetingService.business.setOutcomeWithReason(SYSTEM_CONTEXT, { meetingId: fresh.id, outcome: 'cancelled', reason: 'smoke test' })
    const uncancelFresh = () => meetingService.update(SYSTEM_CONTEXT, { id: fresh.id, data: { meetingOutcome: 'not_set' } } as any)
    await cancelFresh()
    await drainJobs()
    at = mark()
    await uncancelFresh()
    await drainJobs()
    const restored = await readMeeting(fresh.id)
    check('R2 un-cancel restores the same event and re-invites', restored.gcalEventId === eventId && await linkedEventIsLive(fresh.id) && invitedNotices(at.calendar) === 1, `event ${restored.gcalEventId === eventId ? 'same' : `changed ${eventId} → ${restored.gcalEventId}`}, live ${await linkedEventIsLive(fresh.id)}, invites ${invitedNotices(at.calendar)}`)

    // R3. Un-cancelled before the cancellation's delete job ran: the late delete must not take the event back off.
    await cancelFresh()
    await uncancelFresh()
    jobQueue.reverse()
    await drainJobs()
    check('R3 a late cancellation delete leaves an un-cancelled visit on the calendar', await linkedEventIsLive(fresh.id), `linked ${(await readMeeting(fresh.id)).gcalEventId ?? 'none'}, live ${await linkedEventIsLive(fresh.id)}`)
  }

  // RR. The 6 PM run itself, against the dev database. Faked only: the run texts every visit it finds on its day.
  // Each visit sits on its own day far enough out that the booking itself is before the run, so the run window holds
  // that visit; a day whose window holds a real dev meeting is never used.
  if (!LIVE) {
    await complianceService.removeFromDnc({ customerId: customerId! })
    // A pause the smoke did not insert is left alone, but it makes RR-4/RR-5 pass without proving anything and leaves dev paused.
    const leftoverPause = await db.select().from(visitMessagePauses).where(eq(visitMessagePauses.kind, 'day_before_reminder'))
    if (leftoverPause.length > 0) {
      gap('RR start: a day_before_reminder pause already exists', `dev is paused by a row the smoke did not insert (${JSON.stringify(leftoverPause)}); resume it from the dashboard, then rerun`)
    }
    const runStartedAt = new Date().toISOString()
    const smokeIds = () => new Set(meetingIds)
    // Every window is checked before its run: a run claims and texts every meeting in its window, so a real dev
    // meeting there would get rows on a real customer's conversation. Such a day is skipped, never run.
    const realOn = async (day: string) => {
      const window = runWindowFor('day_before_reminder', businessDateTime(addCalendarDays(day, -1), 18, 0))
      return db.select({ id: meetings.id }).from(meetings).where(and(gte(meetings.scheduledFor, window.from), lt(meetings.scheduledFor, window.to), or(isNull(meetings.customerId), ne(meetings.customerId, customerId!))))
    }
    const realCandidates: string[] = []
    const usedDays = new Set<string>()
    const visitOn = async (fromDaysAhead: number) => {
      let daysAhead = fromDaysAhead
      let day = addCalendarDays(businessToday(), daysAhead)
      while (usedDays.has(day) || (await realOn(day)).length > 0) {
        if (!usedDays.has(day)) {
          realCandidates.push(`${day}: skipped, real meeting in window`)
        }
        day = addCalendarDays(businessToday(), ++daysAhead)
      }
      usedDays.add(day)
      realCandidates.push(`${day}: 0 real`)
      const visitRow = await createMeeting(daysAhead, undefined, businessDateTime(day, 10, 0))
      await drainJobs()
      return { id: visitRow.id, day, sixPm: businessDateTime(addCalendarDays(day, -1), 18, 0) }
    }
    const runAt = async (visit: { day: string, sixPm: Date }, now: Date = visit.sixPm) => {
      if ((await realOn(visit.day)).length > 0) {
        gap(`RR run on ${visit.day}`, 'a real dev meeting appeared in the run window; the run was not executed')
        return null
      }
      return dalVerifySuccess(await meetingService.conversations.sendDayBeforeReminders(SYSTEM_CONTEXT, { now }))
    }
    const reminderRows = (meetingId: string) => db
      .select({ status: meetingMessages.status, reason: meetingMessages.reason, conversationId: meetingConversations.conversationId })
      .from(meetingMessages)
      .innerJoin(meetingConversations, eq(meetingConversations.id, meetingMessages.meetingConversationId))
      .where(and(eq(meetingConversations.meetingId, meetingId), eq(meetingMessages.kind, 'day_before_reminder')))
    const mine = <T extends { meetingId: string }>(list: T[]) => list.filter(entry => smokeIds().has(entry.meetingId))

    const plain = await visitOn(10)
    const plainLink = (await listMeetingConversations([plain.id]))[0]
    at = mark()
    const first = await runAt(plain)
    const firstTexts = since(texts, at.texts)
    const firstRows = await reminderRows(plain.id)
    check('RR-1 the 6 PM run texts the visit once and records one sent reminder on its conversation', first != null && first.runAt != null && JSON.stringify(mine(first.sent.map(meetingId => ({ meetingId }))).map(entry => entry.meetingId)) === JSON.stringify([plain.id])
    && firstTexts.length === 1 && firstRows.length === 1 && firstRows[0]!.status === 'sent' && firstRows[0]!.conversationId === plainLink?.conversationId, JSON.stringify({ runAt: first?.runAt, sent: first?.sent, texts: firstTexts.length, rows: firstRows, windows: realCandidates }))

    at = mark()
    const second = await runAt(plain)
    check('RR-2 the same run again sends nothing and records nothing new', second != null && mine(second.sent.map(meetingId => ({ meetingId }))).length === 0 && since(texts, at.texts).length === 0 && (await reminderRows(plain.id)).length === 1, JSON.stringify({ sent: second?.sent, texts: since(texts, at.texts).length, skipped: second?.skipped }))

    const custom = await visitOn(11)
    const customText = `Hi {{first_name}} SMOKE-OVERRIDE-WORDING, see you at {{visit_time}}: {{visit_link}}`
    const customSet = await meetingService.conversations.setOverride(dispatcherCtx, { meetingId: custom.id, templateKey: 'day_before_reminder_unconfirmed', body: customText })
    at = mark()
    const customRun = await runAt(custom)
    const customSent = since(texts, at.texts).filter(text => text.body.includes('SMOKE-OVERRIDE-WORDING'))
    check('RR-3 the visit\'s own wording is the text the run sends', customSet.success && customRun != null && customRun.sent.includes(custom.id) && customSent.length === 1, JSON.stringify({ set: customSet.success || customSet.error, sent: customRun?.sent, bodies: since(texts, at.texts).map(text => text.body.slice(0, 80)) }))

    const paused = await visitOn(12)
    const pausedBefore = await db.select().from(visitMessagePauses).where(eq(visitMessagePauses.kind, 'day_before_reminder'))
    let pausedRun: Awaited<ReturnType<typeof runAt>> = null
    let pauseDuring: unknown[] = []
    let insertedPauseKind: string | null = null
    at = mark()
    try {
      if (pausedBefore.length === 0) {
        const [inserted] = await db.insert(visitMessagePauses).values({ kind: 'day_before_reminder' }).returning({ kind: visitMessagePauses.kind })
        insertedPauseKind = inserted?.kind ?? null
      }
      pauseDuring = await db.select().from(visitMessagePauses).where(eq(visitMessagePauses.kind, 'day_before_reminder'))
      pausedRun = await runAt(paused)
    }
    finally {
      if (insertedPauseKind) {
        await db.delete(visitMessagePauses).where(eq(visitMessagePauses.kind, 'day_before_reminder'))
      }
    }
    const pausedAfter = await db.select().from(visitMessagePauses).where(eq(visitMessagePauses.kind, 'day_before_reminder'))
    const pausedRows = await reminderRows(paused.id)
    check('RR-4 a paused kind records one paused skip and sends no text', pausedRun != null && pauseDuring.length === 1 && mine(pausedRun.skipped).some(entry => entry.meetingId === paused.id && entry.reason === 'paused')
    && pausedRows.length === 1 && pausedRows[0]!.status === 'skipped' && pausedRows[0]!.reason === 'paused' && since(texts, at.texts).length === 0, JSON.stringify({ skipped: pausedRun?.skipped, rows: pausedRows, texts: since(texts, at.texts).length }))
    check('RR-5 the pause setting is back exactly as it was', JSON.stringify(pausedAfter) === JSON.stringify(pausedBefore), JSON.stringify({ before: pausedBefore, after: pausedAfter }))

    const unlinked = await visitOn(13)
    await db.delete(meetingConversations).where(eq(meetingConversations.meetingId, unlinked.id))
    at = mark()
    const unlinkedRun = await runAt(unlinked)
    check('RR-6 a visit whose conversation is on another line fails as no_main_line_conversation and is not texted', unlinkedRun != null && mine(unlinkedRun.failed).some(entry => entry.meetingId === unlinked.id && entry.reason === 'no_main_line_conversation')
    && since(texts, at.texts).length === 0, JSON.stringify({ failed: unlinkedRun?.failed, texts: since(texts, at.texts).length }))

    at = mark()
    const lateRun = await runAt(plain, businessDateTime(addCalendarDays(plain.day, -1), 21, 5))
    check('RR-7 a delivery at 9:05 PM is not the run: no run instant, no text', lateRun != null && lateRun.runAt === null && lateRun.candidates === 0 && since(texts, at.texts).length === 0, JSON.stringify(lateRun))

    const strayRows = await db.select({ id: meetingMessages.id, meetingId: meetingConversations.meetingId }).from(meetingMessages).innerJoin(meetingConversations, eq(meetingConversations.id, meetingMessages.meetingConversationId)).where(gte(meetingMessages.createdAt, runStartedAt))
    check('RR-8 the runs wrote visit messages only for smoke visits', strayRows.every(row => smokeIds().has(row.meetingId)), JSON.stringify({ stray: strayRows.filter(row => !smokeIds().has(row.meetingId)), windows: realCandidates }))
  }
}

// ── Cleanup ──────────────────────────────────────────────────────────────────

async function cleanup() {
  if (!customerId) {
    return
  }
  if (LIVE) {
    const leftover = await db.select({ gcalEventId: meetings.gcalEventId }).from(meetings).where(eq(meetings.customerId, customerId))
    for (const { gcalEventId } of leftover) {
      if (gcalEventId) {
        await schedulingService.deleteMeetingEvent({ gcalEventId, notice: 'none' })
      }
    }
  }
  const smokeNumbers = [e164(SMOKE_PHONE), e164(STRANGER_PHONE), e164(SMOKE_NEW_PHONE)]
  const conversationIds = (await db.select({ id: voipConversations.id }).from(voipConversations).where(inArray(voipConversations.remoteE164, smokeNumbers))).map(row => row.id)
  const messageIds = (await db.select({ id: voipMessages.id }).from(voipMessages).where(or(
    like(voipMessages.providerMessageId, 'SMsmoke%'),
    conversationIds.length ? inArray(voipMessages.conversationId, conversationIds) : undefined,
  ))).map(row => row.id)
  if (meetingIds.length) {
    await db.delete(meetingParticipants).where(inArray(meetingParticipants.meetingId, meetingIds))
    await db.delete(meetingConversations).where(inArray(meetingConversations.meetingId, meetingIds))
  }
  if (messageIds.length) {
    await db.delete(meetingMessages).where(inArray(meetingMessages.voipMessageId, messageIds))
    await db.delete(voipMessages).where(inArray(voipMessages.id, messageIds))
  }
  if (conversationIds.length) {
    await db.delete(meetingConversations).where(inArray(meetingConversations.conversationId, conversationIds))
    await db.delete(voipConversations).where(inArray(voipConversations.id, conversationIds))
  }
  await db.delete(customerNotes).where(eq(customerNotes.customerId, customerId))
  await db.delete(meetings).where(eq(meetings.customerId, customerId))
  await db.delete(customers).where(and(eq(customers.id, customerId), eq(customers.phone, SMOKE_PHONE)))
  const [left] = await db.select({ id: customers.id }).from(customers).where(eq(customers.id, customerId))
  console.log(left ? '\n⚠ cleanup left the smoke customer behind' : '\ncleanup: smoke customer, meetings, notes and messages deleted')
}

run()
  .catch((error) => {
    results.push({ status: 'FAIL', step: 'aborted', detail: error instanceof Error ? error.message : String(error) })
  })
  .finally(async () => {
    try {
      await cleanup()
    }
    catch (error) {
      console.error('cleanup failed', error)
      process.exitCode = 1
    }
    console.log(`\nVisit flow smoke (${LIVE ? 'LIVE: real texts + dev calendar' : 'faked Twilio + Google'}), ${toNationalDigits(env.VOIP_DEV_OVERRIDE_NUMBER)?.slice(-4) ? `override …${toNationalDigits(env.VOIP_DEV_OVERRIDE_NUMBER)?.slice(-4)}` : ''}`)
    for (const result of results) {
      console.log(`${result.status.padEnd(4)}  ${result.step}  —  ${result.detail}`)
    }
    const failed = results.filter(result => result.status === 'FAIL').length
    console.log(`\n${results.filter(r => r.status === 'PASS').length} pass · ${failed} fail · ${results.filter(r => r.status === 'GAP').length} open decisions`)
    if (failed) {
      process.exitCode = 1
    }
    process.exit()
  })
