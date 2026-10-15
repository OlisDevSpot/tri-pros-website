import type { Meeting } from '@/shared/db/schema'
import type { VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitMessageOverrides } from '@/shared/modules/meetings/conversations/schemas/visit-message-overrides'

import { eq } from 'drizzle-orm'

import { createCrudDal } from '@/shared/dal/server/lib/create-crud-dal'
import { dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { permit } from '@/shared/dal/server/lib/permissions/permit'
import { ThrowableDalError } from '@/shared/dal/server/types'
import { meetings } from '@/shared/db/schema'
import { OUTCOME_PIPELINE_MAP } from '@/shared/domains/pipelines/lib/outcome-pipeline-map'
import { customerServerSpec } from '@/shared/entities/customers/lib/server-spec'
import { SETTER_ROLES } from '@/shared/entities/meetings/constants/internal-user-roles'
import { SET_BY_NOT_INTERNAL } from '@/shared/entities/meetings/constants/set-by-not-internal'
import { SET_BY_REQUIRED } from '@/shared/entities/meetings/constants/set-by-required'
import { clearMeetingGCalFields } from '@/shared/entities/meetings/dal/server/google-calendar'
import { addParticipant } from '@/shared/entities/meetings/dal/server/participants'
import { getMeetingSchedule } from '@/shared/entities/meetings/dal/server/queries'
import { resolveMeetingOwnerId } from '@/shared/entities/meetings/lib/resolve-owner'
import { meetingServerSpec } from '@/shared/entities/meetings/lib/server-spec'
import { getUserRoleById } from '@/shared/entities/users/dal/server/queries'
import { getSystemOwnerId } from '@/shared/entities/users/dal/server/system'
import { generateToken } from '@/shared/lib/generate-token'
import { addRecipientConversations } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'
import { validateVisitMessageTemplate } from '@/shared/modules/meetings/conversations/lib/validate-visit-message-template'
import { confirmationsClearedByMove } from '@/shared/modules/meetings/core/lib/confirmation-reset'
import { outcomeChangeNeedsSync } from '@/shared/modules/meetings/core/lib/outcome-change-needs-sync'
import { scheduledForSetByMove } from '@/shared/modules/meetings/core/lib/scheduled-for-set'
import { decideCancellationNotice } from '@/shared/services/providers/google-calendar/lib/calendar-notice'
import { deleteMeetingEventJob } from '@/shared/services/providers/upstash/jobs/delete-meeting-event'
import { graduateFromCampaignJob } from '@/shared/services/providers/upstash/jobs/graduate-from-campaign'
import { metaCapiEventJob } from '@/shared/services/providers/upstash/jobs/meta-capi-event'
import { notifyMeetingTimeChangedJob } from '@/shared/services/providers/upstash/jobs/notify-meeting-time-changed'
import { syncMeetingToGcalJob } from '@/shared/services/providers/upstash/jobs/sync-meeting-to-gcal'
import { realtimeClient } from '@/shared/services/providers/upstash/realtime'

// The FK alone would accept any user, including a homeowner's account.
async function assertSetterIsInternal(setBy: string | null | undefined): Promise<void> {
  if (setBy == null) {
    return
  }
  const role = dalVerifySuccess(await getUserRoleById(setBy))
  if (!role || !SETTER_ROLES.includes(role)) {
    throw new ThrowableDalError({ type: 'precondition-failed', reason: SET_BY_NOT_INTERNAL.reason })
  }
}

// A visit's own wording must be sendable by the same rules as the team's templates.
function assertSendableWording(overrides: VisitMessageOverrides): void {
  for (const [key, body] of Object.entries(overrides) as [VisitMessageTemplateKey, string][]) {
    const { errors } = validateVisitMessageTemplate(key, body)
    if (errors.length > 0) {
      throw new ThrowableDalError({ type: 'precondition-failed', reason: errors.map(error => error.message).join(' ') })
    }
  }
}

export const meetingCrud = createCrudDal(meetingServerSpec, () => ({
  hooks: {
    // The after-hook side-effects below (job dispatches, realtimeClient.publish, addParticipant on raw `db`) run
    // inline with no post-commit phase: threading a tx into meetingCrud.* fires them PRE-COMMIT with no
    // rollback, and addParticipant writes outside that tx.
    create: {
      // Authed callers: ownerId is ALWAYS server-resolved (off the `own Meeting` capability, never input
      // or a role string) so a wire client can't create a meeting owned by someone else.
      // A system caller has no user and supplies ownerId itself.
      async before(input, ctx) {
        if (input.setBy === null) {
          throw new ThrowableDalError({ type: 'precondition-failed', reason: SET_BY_REQUIRED.reason })
        }
        const { ability, userId } = ctx.actor
        // A client-supplied customer id is checked against the creator's Customer reach: booking a meeting
        // must never be the way to reach a customer. Server-derived creates have no user and skip it.
        if (userId !== null && input.customerId && !(await permit(ctx, 'read', customerServerSpec).probe(input.customerId))) {
          throw new ThrowableDalError({ type: 'not-found' })
        }
        // Unpicked: whoever books the meeting set it. Bookings nobody made in the app (intake, lead ingestion,
        // system-made replacements) have no user, so the office account stands in as their setter.
        const setBy = input.setBy ?? userId ?? await getSystemOwnerId()
        await assertSetterIsInternal(setBy)
        // The token is generated above the user check: intake and reschedule create with no user.
        const withToken = { ...input, setBy, shareToken: generateToken(), scheduledForSetAt: new Date().toISOString() }
        if (userId === null) {
          return withToken
        }
        return { ...withToken, ownerId: await resolveMeetingOwnerId(userId, ability) }
      },
      // row.ownerId, not the acting user's id, so the participant follows the actual owner for a system
      // caller too. dispatchOrThrow: a missed enqueue must fail the mutation, not drop the event.
      async after(row: Meeting, _ctx) {
        const systemOwnerId = await getSystemOwnerId()
        // A system-owned (unassigned) meeting has no owner participant — info@ cannot attend.
        if (row.ownerId !== systemOwnerId) {
          await addParticipant(row.id, row.ownerId, 'owner')
        }

        // A replacement takes over the original's event in the reschedule flow, which syncs it after the hand-off; a sync here would create a second event.
        if (row.scheduledFor && !row.rescheduledFromId) {
          await syncMeetingToGcalJob.dispatchOrThrow({ meetingId: row.id })
        }

        // A booked meeting ends the dialer's job — unenroll from any active campaign (idempotent).
        // dispatchOrThrow: stopping a live dial is not cosmetic.
        if (row.customerId) {
          await graduateFromCampaignJob.dispatchOrThrow({ customerId: row.customerId })

          // Best-effort dispatch — measurement is cosmetic.
          void metaCapiEventJob.dispatch({
            event: 'Schedule',
            args: { customerId: row.customerId, occurredAtIso: new Date().toISOString() },
          })
        }

        // The visit sequence starts when the meeting is created, so it has its conversations from booking, eligible or not:
        // one with no visit messages is inert, and a meeting edited into eligibility later already has them.
        await addRecipientConversations(eq(meetings.id, row.id))
      },
    },
    update: {
      async before(data, ctx, { id }) {
        if (data.setBy !== undefined) {
          if (data.setBy === null) {
            throw new ThrowableDalError({ type: 'precondition-failed', reason: SET_BY_REQUIRED.reason })
          }
          // Only super-admins change a setter for now; a system caller (`manage all`) may.
          if (ctx.actor.ability.cannot('assign', 'Meeting')) {
            throw new ThrowableDalError({ type: 'forbidden' })
          }
          await assertSetterIsInternal(data.setBy)
        }
        if (data.visitMessageOverridesJSON) {
          assertSendableWording(data.visitMessageOverridesJSON)
        }
        let next = data
        if (data.meetingOutcome) {
          const pipeline = OUTCOME_PIPELINE_MAP[data.meetingOutcome]
          if (pipeline != null) {
            next = { ...next, pipeline }
          }
        }
        if (data.scheduledFor) {
          const current = await getMeetingSchedule(id)
          if (current) {
            next = { ...next, ...confirmationsClearedByMove(current, data), ...scheduledForSetByMove(current, data, new Date()) }
          }
        }
        return next
      },
      // excludeUserId is optional: a system caller has no actor to exclude.
      // Ably publish stays inline — routing it through QStash would add 100-300ms and defeat the point.
      async after(row: Meeting, ctx, meta) {
        const { previousRow, input: data } = meta

        // The fields the event is built from, the homeowner's invite, and an outcome that adds or removes the event.
        const gcalFieldChanged = 'scheduledFor' in data
          || 'meetingType' in data
          || 'projectId' in data
          || 'visitNote' in data
          || 'homeownerInvitedAt' in data
          || outcomeChangeNeedsSync(previousRow.meetingOutcome, row.meetingOutcome)
        const timeChanged = previousRow.scheduledFor !== row.scheduledFor

        const dispatches: Promise<unknown>[] = []
        if (gcalFieldChanged) {
          dispatches.push(syncMeetingToGcalJob.dispatchOrThrow({ meetingId: row.id }))
        }
        if (timeChanged) {
          dispatches.push(notifyMeetingTimeChangedJob.dispatchOrThrow({
            meetingId: row.id,
            oldScheduledFor: previousRow.scheduledFor,
            newScheduledFor: row.scheduledFor,
            excludeUserId: ctx.actor.userId ?? undefined,
          }))
        }
        if (dispatches.length > 0) {
          await Promise.all(dispatches)
        }

        await realtimeClient.publish(`meeting:${row.id}`, 'meeting.updated', {
          fields: Object.keys(data),
        })

        // The transition check prevents re-dispatch when an already-cancelled meeting is edited again.
        if (previousRow.meetingOutcome !== 'cancelled' && row.meetingOutcome === 'cancelled') {
          // A newly-cancelled meeting leaves the shared calendar; the row is kept.
          // Google emails an invited homeowner its cancellation, unless the visit is already past.
          if (row.gcalEventId) {
            await deleteMeetingEventJob.dispatchOrThrow({
              gcalEventId: row.gcalEventId,
              notice: decideCancellationNotice({ homeownerInvited: row.homeownerInvitedAt != null, scheduledFor: row.scheduledFor, now: new Date() }),
            })
            await clearMeetingGCalFields(row.id)
          }
        }
      },
    },
    delete: {
      // Deliberately one-way: a GCal-side delete only clears the meeting's linkage fields, so an
      // accidental calendar delete never destroys app data.
      // dispatchOrThrow: a failed enqueue must surface to the deleting agent, not leave a silent orphan event.
      async before(row: Meeting) {
        if (row.gcalEventId) {
          await deleteMeetingEventJob.dispatchOrThrow({
            gcalEventId: row.gcalEventId,
            notice: decideCancellationNotice({ homeownerInvited: row.homeownerInvitedAt != null, scheduledFor: row.scheduledFor, now: new Date() }),
          })
        }
      },
    },
  },
  // A duplicate is a fresh sit, not a continuation — only reschedule carries flow state forward.
  // The setter is copied: the lead is still theirs. A source that predates setters has none, so the copy takes the default.
  duplicate: {
    exclude: [
      'createdAt',
      'updatedAt',
      'meetingOutcome',
      'confirmedAt',
      'homeownerConfirmedAt',
      'homeownerConfirmedVia',
      'newTimeRequestedAt',
      'shareToken',
      'rescheduledFromId',
      'scheduledForSetAt',
      'pipeline',
      'flowStateJSON',
      'agentNotes',
      'visitNote',
      'homeownerInvitedAt',
      'homeownerInviteRefusedAt',
      'visitMessageOverridesJSON',
      'projectId',
      'gcalEventId',
      'gcalEtag',
      'gcalSyncedAt',
    ],
    // Loses to create.before on the authed path; the source.ownerId fallback keeps a system caller's duplicate from crashing.
    overrides: (source, ctx) => ({
      ownerId: ctx.actor.userId ?? source.ownerId,
      setBy: source.setBy ?? undefined,
    }),
  },
}))
