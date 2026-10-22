import type { DalReturn, ScopedContext } from '@/shared/dal/server/types'
import type { MeetingMessage } from '@/shared/db/schema/meeting-messages'
import type { PausableVisitMessageKind, VisitInviteResult, VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitTextOutcome } from '@/shared/modules/meetings/conversations/lib/deliver-visit-text'
import type { VisitMessageRunReport } from '@/shared/modules/meetings/conversations/lib/run-automatic-kind'
import type { VisitMessageStep, VisitSheetData } from '@/shared/modules/meetings/conversations/types'
import type { MessagingInboundWebhookPayload } from '@/shared/services/providers/twilio/schemas/messaging'

import { publicUrl } from '@/shared/config/public-url'
import { dalDbOperation, dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { ThrowableDalError } from '@/shared/dal/server/types'
import { isUniqueViolation } from '@/shared/db/lib/pg-errors'
import { findCustomersByPhone } from '@/shared/entities/customers/dal/server/queries'
import { meetingCrud } from '@/shared/entities/meetings/dal/server/crud'
import { listUserNames } from '@/shared/entities/users/dal/server/queries'
import { formatPhone } from '@/shared/lib/phone'
import { meetingBusinessService } from '@/shared/modules/meetings/business/service'
import { SUMMARY_IN_FLIGHT_REASON, VISIT_MESSAGES_INELIGIBLE_REASON } from '@/shared/modules/meetings/conversations/constants/eligibility'
import { VISIT_MESSAGE_PENDING_STALE_MS } from '@/shared/modules/meetings/conversations/constants/schedule'
import { VISIT_MESSAGE_LABELS } from '@/shared/modules/meetings/conversations/constants/visit-step-copy'
import { meetingMessageCrud } from '@/shared/modules/meetings/conversations/dal/server/crud'
import { listRecipientConversations } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'
import { findReplyTargetMeeting, getMeetingMessageByProviderMessageId, getVisitMessageContext, listVisitMessageKindsByText } from '@/shared/modules/meetings/conversations/dal/server/queries'
import { getTemplateBodies } from '@/shared/modules/meetings/conversations/dal/server/settings'
import { listVisitMeters } from '@/shared/modules/meetings/conversations/dal/server/visit-meters'
import { loadVisitPlan } from '@/shared/modules/meetings/conversations/dal/server/visit-plan'
import { comingUpFrom } from '@/shared/modules/meetings/conversations/lib/coming-up-from'
import { deliverVisitText } from '@/shared/modules/meetings/conversations/lib/deliver-visit-text'
import { displayFirstName } from '@/shared/modules/meetings/conversations/lib/display-first-name'
import { finishVisitMessage } from '@/shared/modules/meetings/conversations/lib/finish-visit-message'
import { isVisitMessageEligible } from '@/shared/modules/meetings/conversations/lib/is-visit-message-eligible'
import { matchReplyKeyword } from '@/shared/modules/meetings/conversations/lib/match-reply-keyword'
import { recordVisitTextFailure } from '@/shared/modules/meetings/conversations/lib/record-visit-text-failure'
import { replyMatchesFrom } from '@/shared/modules/meetings/conversations/lib/reply-matches-from'
import { resolveVisitRecipients } from '@/shared/modules/meetings/conversations/lib/resolve-visit-recipients'
import { runAutomaticKind } from '@/shared/modules/meetings/conversations/lib/run-automatic-kind'
import { toVisitSheetStep } from '@/shared/modules/meetings/conversations/lib/to-visit-sheet-step'
import { listConversationRows } from '@/shared/modules/voip/conversations/dal/server/queries'
import { textingStatus } from '@/shared/modules/voip/conversations/lib/texting-status'
import { listConversationTexts, listLastTexts, listTextsByIds } from '@/shared/modules/voip/messages/dal/server/queries'
import { CONVERSATION_TEXT_LIMIT } from '@/shared/modules/voip/messages/lib/constants'
import { voipMessageService } from '@/shared/modules/voip/messages/service'
import { notificationService } from '@/shared/services/notification.service'
import { complianceService } from '@/shared/services/voip/compliance.service'
import { voipDidsService } from '@/shared/services/voip/voip-dids.service'

export type HomeownerReplyAction = 'opt_out' | 'opt_in' | 'help' | 'confirmed' | 'already_confirmed' | 'forwarded' | 'duplicate' | 'not_main_line' | 'unknown_line'

// The scoped read is the visibility check; eligibility is the visit messages' own.
async function eligibleMeeting(ctx: ScopedContext, meetingId: string) {
  const meeting = dalVerifySuccess(await meetingCrud.getById(ctx, { id: meetingId }))
  if (!meeting) {
    throw new ThrowableDalError({ type: 'not-found' })
  }
  if (!isVisitMessageEligible(meeting, new Date())) {
    throw new ThrowableDalError({ type: 'precondition-failed', reason: VISIT_MESSAGES_INELIGIBLE_REASON })
  }
  return meeting
}

async function visitFor(ctx: ScopedContext, meetingId: string) {
  const meeting = await eligibleMeeting(ctx, meetingId)
  const context = await getVisitMessageContext(meeting.id)
  if (!context) {
    throw new ThrowableDalError({ type: 'not-found' })
  }
  return { meeting, context, plan: await loadVisitPlan(context, new Date()) }
}

async function automaticStep(ctx: ScopedContext, input: { meetingId: string, kind: PausableVisitMessageKind }) {
  const visit = await visitFor(ctx, input.meetingId)
  const step = visit.plan.steps.find(candidate => candidate.kind === input.kind)
  if (!step) {
    throw new ThrowableDalError({ type: 'not-found' })
  }
  return { ...visit, step }
}

export const meetingConversationService = {
  /** A text Twilio could not deliver. A summary that did not arrive means someone has to call. */
  async recordDeliveryFailure(
    ctx: ScopedContext,
    input: { providerMessageId: string },
  ): Promise<DalReturn<{ meetingMessageId: string | null }>> {
    return dalDbOperation(async () => {
      const message = await getMeetingMessageByProviderMessageId(input.providerMessageId)
      if (!message) {
        return { meetingMessageId: null }
      }
      await recordVisitTextFailure(message)
      return { meetingMessageId: message.id }
    })
  },

  /**
   * The meeting welcome text. The setter sends it during the booking call, and staff resend it after a time change.
   * It also invites the homeowner to the visit's calendar event, whatever the text's outcome: the calendar sync sends
   * Google's invite. The invite is stored before the text goes: a failure while storing it leaves no text sent, so a
   * retry texts once. It refuses before the invite, texting nothing, when the homeowner has no number, the visit has no
   * main-line conversation, or a welcome text is still going out.
   */
  async sendSummary(
    ctx: ScopedContext,
    input: { meetingId: string },
  ): Promise<DalReturn<{ sms: MeetingMessage, invite: VisitInviteResult }>> {
    return dalDbOperation(async () => {
      const { meeting, context, plan } = await visitFor(ctx, input.meetingId)
      const mainLine = dalVerifySuccess(await voipDidsService.getMainLineDid())
      if (!mainLine) {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: 'No main line is configured.' })
      }
      if (resolveVisitRecipients(context).length === 0) {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: 'This homeowner has no phone number to text.' })
      }
      const [conversation] = await listRecipientConversations(context, mainLine.id)
      // The main line moved after this visit was booked; a person relinks it by hand.
      if (!conversation) {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: 'This visit has no main-line conversation.' })
      }
      // Read the rows, not the step: after a sent summary the step shows `sent` while a resend is still going out.
      const inFlight = plan.messages.filter(message => message.meetingConversationId === conversation.meetingConversationId
        && message.kind === 'visit_summary' && message.status === 'pending' && Date.parse(message.forScheduledFor) === Date.parse(meeting.scheduledFor))
      if (inFlight.some(message => Date.now() - Date.parse(message.createdAt) <= VISIT_MESSAGE_PENDING_STALE_MS)) {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: SUMMARY_IN_FLIGHT_REASON })
      }
      // A send that died left its row pending; the plan already shows it failed, and the in-flight index needs it closed.
      for (const stale of inFlight) {
        dalVerifySuccess(await meetingMessageCrud.update(ctx, { id: stale.id, data: { status: 'failed', reason: 'send_interrupted' } }))
      }

      let invite: VisitInviteResult
      if (!context.customer?.email) {
        invite = 'no_email'
      }
      else if (meeting.homeownerInvitedAt) {
        invite = 'already_invited'
      }
      else {
        dalVerifySuccess(await meetingCrud.update(ctx, { id: meeting.id, data: { homeownerInvitedAt: new Date().toISOString() } }))
        invite = 'invited'
      }

      const created = await meetingMessageCrud.create(ctx, {
        meetingConversationId: conversation.meetingConversationId,
        kind: 'visit_summary',
        forScheduledFor: meeting.scheduledFor,
        status: 'pending',
      })
      // Lost the race to a press that read the rows at the same moment; its text is the one that goes.
      if (!created.success && created.error.type === 'db-error' && isUniqueViolation(created.error.cause)) {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: SUMMARY_IN_FLIGHT_REASON })
      }
      const pending = dalVerifySuccess(created)
      let text: VisitTextOutcome
      try {
        text = await deliverVisitText(ctx, {
          context,
          conversationId: conversation.conversationId,
          templateKey: 'visit_summary',
          bodies: await getTemplateBodies(),
          mediaUrl: [publicUrl('/api/company/vcard')],
          agentUserId: ctx.actor.userId,
        })
      }
      catch (error) {
        // The send's own error is the one the caller needs, not a failure to record it.
        try {
          dalVerifySuccess(await meetingMessageCrud.update(ctx, { id: pending.id, data: { status: 'failed', reason: 'send_error' } }))
        }
        catch (recordError) {
          console.error('[sendSummary] could not mark the visit message failed', { meetingId: meeting.id, recordError })
        }
        throw error
      }
      const sms = await finishVisitMessage(ctx, { message: { ...pending, meetingId: meeting.id }, outcome: text })

      return { sms, invite }
    })
  },

  /** One template's wording for this visit; its other edits stay. The meeting update's hook checks the words. */
  async setOverride(ctx: ScopedContext, input: { meetingId: string, templateKey: VisitMessageTemplateKey, body: string }): Promise<DalReturn<null>> {
    return dalDbOperation(async () => {
      const meeting = await eligibleMeeting(ctx, input.meetingId)
      const overrides = { ...meeting.visitMessageOverridesJSON, [input.templateKey]: input.body }
      dalVerifySuccess(await meetingCrud.update(ctx, { id: meeting.id, data: { visitMessageOverridesJSON: overrides } }))
      return null
    })
  },

  async clearOverride(ctx: ScopedContext, input: { meetingId: string, templateKey: VisitMessageTemplateKey }): Promise<DalReturn<null>> {
    return dalDbOperation(async () => {
      const meeting = await eligibleMeeting(ctx, input.meetingId)
      const { [input.templateKey]: _cleared, ...rest } = meeting.visitMessageOverridesJSON ?? {}
      const remaining = Object.keys(rest).length > 0 ? rest : null
      dalVerifySuccess(await meetingCrud.update(ctx, { id: meeting.id, data: { visitMessageOverridesJSON: remaining } }))
      return null
    })
  },

  /** Everything the visit sheet shows. The meeting read is the permission check; conversations come back only as far as the viewer's lines reach. */
  async forMeeting(ctx: ScopedContext, input: { meetingId: string }): Promise<DalReturn<VisitSheetData>> {
    return dalDbOperation(async () => {
      const [{ meeting, context, plan }, meters] = await Promise.all([
        visitFor(ctx, input.meetingId),
        listVisitMeters([input.meetingId], new Date()),
      ])
      const meter = meters.get(meeting.id)
      if (!meter) {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: VISIT_MESSAGES_INELIGIBLE_REASON })
      }
      const recipient = plan.recipients[0] ?? null
      const rowFor = (step: VisitMessageStep) => step.row ? plan.messages.find(message => message.kind === step.kind && message.createdAt === step.row!.createdAt) : undefined
      const rows = plan.steps.map(rowFor)

      const [texts, conversations, lastTexts] = await Promise.all([
        listTextsByIds(rows.flatMap(row => row?.voipMessageId ? [row.voipMessageId] : [])),
        listConversationRows(ctx, { conversationIds: plan.conversations.map(row => row.conversationId) }),
        listLastTexts(recipient ? [recipient.conversationId] : []),
      ])
      const textById = new Map(texts.map(text => [text.id, text]))
      // A sent step's sender is on its text; a skip's is on the visit message.
      const actorIds = rows.map(row => row?.status === 'sent'
        ? (row.voipMessageId ? textById.get(row.voipMessageId)?.agentUserId ?? null : null)
        : row?.actorUserId ?? null)
      const [names, conversationTexts] = await Promise.all([
        listUserNames(actorIds.flatMap(id => id ? [id] : [])),
        Promise.all(conversations.map(row => listConversationTexts(ctx, { conversationId: row.conversationId, limit: CONVERSATION_TEXT_LIMIT }))),
      ])
      const nameById = dalVerifySuccess(names)

      const steps = plan.steps.map((step, index) => {
        const row = rows[index]
        const text = row?.voipMessageId ? textById.get(row.voipMessageId) : undefined
        const actorId = actorIds[index]
        return toVisitSheetStep({
          step,
          bodies: plan.bodies,
          overrides: plan.overrides,
          voip: text ? { body: text.body, deliveredAt: text.deliveredAt } : null,
          actorFirstName: actorId ? displayFirstName(nameById.get(actorId) ?? null) : null,
        })
      })

      const summaryIndex = plan.steps.findIndex(step => step.kind === 'visit_summary')
      const failedSummary = plan.steps[summaryIndex]?.state === 'failed' ? rows[summaryIndex] : undefined
      const lastOutbound = recipient ? lastTexts.get(recipient.conversationId)?.lastOutbound ?? null : null

      return {
        meetingId: meeting.id,
        customerId: meeting.customerId,
        customerName: context.customer?.name ?? null,
        scheduledFor: meeting.scheduledFor,
        meter,
        steps,
        comingUp: comingUpFrom({ meetingId: meeting.id, steps: plan.steps, bodies: plan.bodies, overrides: plan.overrides, vars: plan.vars }),
        invite: { invitedAt: meeting.homeownerInvitedAt, refusedAt: meeting.homeownerInviteRefusedAt },
        vars: plan.vars,
        // Only a text the carrier refused locks "Send again" until the phone changes. A failure with no text (the send threw, or was interrupted) says nothing about the number, and a different conversation means the phone changed.
        phoneChangedSinceFailure: failedSummary === undefined || failedSummary.voipMessageId == null || failedSummary.conversationId !== recipient?.conversationId,
        texting: textingStatus({
          hasPhone: resolveVisitRecipients(context).length > 0,
          hasConversation: recipient != null,
          doNotContact: context.customer?.doNotContact ?? false,
          lastOutboundFailure: lastOutbound && (lastOutbound.status === 'failed' || lastOutbound.status === 'undelivered') ? lastOutbound.failureReason : null,
        }),
        conversations: conversations.map(({ lastMessageAt: _lastMessageAt, ...row }) => row),
        replyMatches: replyMatchesFrom({
          meetingId: meeting.id,
          scheduledFor: meeting.scheduledFor,
          scheduledForSetAt: meeting.scheduledForSetAt,
          inbound: conversationTexts.flat().flatMap(text => text.direction === 'inbound' ? [{ id: text.id, conversationId: text.conversationId, body: text.body, createdAt: text.createdAt }] : []),
          rows: plan.messages,
        }),
      }
    })
  },

  /**
   * What each text no person typed was, for a conversation's headers. VoIP gets these through the router; it never imports this module.
   * Unscoped: the caller passes ids it already read through the line rules, and only kind labels come back, never a text's content.
   */
  async labelsForTexts(_ctx: ScopedContext, input: { textIds: string[] }): Promise<DalReturn<Map<string, string>>> {
    return dalDbOperation(async () => {
      const kinds = await listVisitMessageKindsByText(input.textIds)
      return new Map([...kinds].map(([textId, kind]) => [textId, VISIT_MESSAGE_LABELS[kind]]))
    })
  },

  /** A skip made by hand for the meeting's current time, on every current recipient's conversation. The unique index means the run already recorded the step. */
  async skip(ctx: ScopedContext, input: { meetingId: string, kind: PausableVisitMessageKind }): Promise<DalReturn<null>> {
    return dalDbOperation(async () => {
      const { meeting, context, plan, step } = await automaticStep(ctx, input)
      if (step.state !== 'scheduled' && step.state !== 'due') {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: 'This text is no longer waiting to go out.' })
      }
      // The planner can show a scheduled step it will skip on its own (no phone), so the visit must have somewhere to record the skip.
      if (plan.recipients.length === 0) {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: resolveVisitRecipients(context).length === 0 ? 'This homeowner has no phone number to text.' : 'This visit has no main-line conversation.' })
      }
      for (const recipient of plan.recipients) {
        const created = await meetingMessageCrud.create(ctx, {
          meetingConversationId: recipient.meetingConversationId,
          kind: input.kind,
          forScheduledFor: meeting.scheduledFor,
          status: 'skipped',
          reason: 'manual',
          actorUserId: ctx.actor.userId,
        })
        if (!created.success && created.error.type === 'db-error' && isUniqueViolation(created.error.cause)) {
          throw new ThrowableDalError({ type: 'precondition-failed', reason: 'This text was already sent or skipped for this time.' })
        }
        dalVerifySuccess(created)
      }
      return null
    })
  },

  async unskip(ctx: ScopedContext, input: { meetingId: string, kind: PausableVisitMessageKind }): Promise<DalReturn<null>> {
    return dalDbOperation(async () => {
      const { meeting, plan, step } = await automaticStep(ctx, input)
      // A manual skip covers every recipient, so every one recorded for this time goes, whichever conversation holds it.
      const skips = plan.messages.filter(message => message.meetingId === meeting.id && message.kind === input.kind
        && message.forScheduledFor === meeting.scheduledFor && message.status === 'skipped' && message.reason === 'manual')
      if (step.state !== 'skipped' || skips.length === 0 || !step.plannedFor || Date.now() >= Date.parse(step.plannedFor)) {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: 'Only a skip made by hand can be undone, and only before the text is due.' })
      }
      for (const skip of skips) {
        dalVerifySuccess(await meetingMessageCrud.delete(ctx, { id: skip.id }))
      }
      return null
    })
  },

  /** The 6 PM Pacific run. `now` is the delivery instant; the run resolves its own scheduled instant from it. */
  async sendDayBeforeReminders(ctx: ScopedContext, input: { now: Date }): Promise<DalReturn<VisitMessageRunReport>> {
    return dalDbOperation(() => runAutomaticKind(ctx, 'day_before_reminder', input.now))
  },

  /** The 8:30 AM Pacific run. */
  async sendRepConfirmations(ctx: ScopedContext, input: { now: Date }): Promise<DalReturn<VisitMessageRunReport>> {
    return dalDbOperation(() => runAutomaticKind(ctx, 'rep_confirmation', input.now))
  },

  /**
   * An inbound text. A reply is matched to a visit through the conversation it arrived in, so a YES confirms only a visit
   * that was texted there. Opt-outs come from Twilio's own verdict, never from a keyword list of ours.
   */
  async handleHomeownerReply(
    ctx: ScopedContext,
    input: { providerMessageId: string, from: string, to: string, body: string, mediaCount: number, optOutType: MessagingInboundWebhookPayload['OptOutType'] | null },
  ): Promise<DalReturn<{ action: HomeownerReplyAction, meetingId: string | null }>> {
    return dalDbOperation(async () => {
      const did = dalVerifySuccess(await voipDidsService.getDidByE164(input.to))
      const from = await voipMessageService.resolveInboundSender({ from: input.from, voipDidId: did?.id ?? null })
      const matched = dalVerifySuccess(await findCustomersByPhone(from))
      // A text to a number that is not one of our lines has no conversation to live in. Its STOP still opts the phone out.
      if (!did) {
        console.error('[visit messages] inbound text to a number that is not one of our lines', { to: input.to, providerMessageId: input.providerMessageId })
        if (input.optOutType === 'STOP') {
          for (const customer of matched) {
            await complianceService.addToDnc({ customerId: customer.id, reason: 'stop_keyword' })
          }
        }
        return { action: 'unknown_line', meetingId: null }
      }
      const recorded = dalVerifySuccess(await voipMessageService.recordInboundMessage(ctx, {
        providerMessageId: input.providerMessageId,
        voipDidId: did.id,
        remoteE164: from,
        body: input.body,
      }))

      // Only the main line carries visit replies; a text to an agent's own number is for that agent.
      const onMainLine = did.isMainLine
      const reply = onMainLine ? await findReplyTargetMeeting({ conversationId: recorded.conversationId, now: new Date() }) : null
      const target = reply?.context ?? null
      const meetingId = target?.meeting.id ?? null
      const scheduledFor = target?.meeting.scheduledFor ?? null
      const customerName = target?.customer?.name ?? matched[0]?.name ?? formatPhone(from)

      // Twilio delivers at least once; the first delivery did everything below.
      if (!recorded.inserted) {
        return { action: 'duplicate', meetingId }
      }

      // A STOP to any of our numbers opts out: every line sits in one messaging service, which carriers treat as one sender.
      if (input.optOutType === 'STOP') {
        for (const customer of matched) {
          await complianceService.addToDnc({ customerId: customer.id, reason: 'stop_keyword' })
        }
        const visitId = onMainLine ? meetingId : null
        await notificationService.notifyHomeownerOptedOut({ meetingId: visitId, scheduledFor: onMainLine ? scheduledFor : null, customerName, body: input.body })
        return { action: 'opt_out', meetingId: visitId }
      }
      if (!onMainLine) {
        return { action: 'not_main_line', meetingId: null }
      }
      // Twilio flags a YES as an opt-in while YES is one of the messaging service's opt-in keywords.
      const confirms = target != null && matchReplyKeyword(input.body) === 'confirm'
      if (input.optOutType === 'START' && !confirms) {
        // Opting back in to texts says nothing about calls, so do-not-contact stays.
        await notificationService.notifyHomeownerReply({ meetingId, scheduledFor, customerName, body: input.body, hasPhoto: input.mediaCount > 0 })
        return { action: 'opt_in', meetingId }
      }
      if (input.optOutType === 'HELP') {
        return { action: 'help', meetingId }
      }

      if (reply && confirms) {
        const confirmation = dalVerifySuccess(await meetingBusinessService.confirmByHomeowner(ctx, { meetingId: reply.context.meeting.id, via: 'sms_reply' }))
        if (!confirmation.confirmed) {
          // Nothing changed, so a person has to read what the homeowner wrote.
          await notificationService.notifyHomeownerReply({ meetingId, scheduledFor, customerName, body: input.body, hasPhoto: input.mediaCount > 0 })
          return { action: 'already_confirmed', meetingId }
        }
        const outcome = await deliverVisitText(ctx, { context: reply.context, conversationId: recorded.conversationId, templateKey: 'confirmation_reply', bodies: await getTemplateBodies() })
        dalVerifySuccess(await meetingMessageCrud.create(ctx, {
          meetingConversationId: reply.meetingConversationId,
          kind: 'confirmation_reply',
          forScheduledFor: reply.context.meeting.scheduledFor,
          status: outcome.status,
          reason: outcome.reason,
          voipMessageId: outcome.voipMessageId,
        }))
        return { action: 'confirmed', meetingId }
      }

      await notificationService.notifyHomeownerReply({ meetingId, scheduledFor, customerName, body: input.body, hasPhoto: input.mediaCount > 0 })
      return { action: 'forwarded', meetingId }
    })
  },
} as const

export type MeetingConversationService = typeof meetingConversationService
