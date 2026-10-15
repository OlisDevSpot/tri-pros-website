import type { ScopedContext } from '@/shared/dal/server/types'
import type { PausableVisitMessageKind, VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'

import { dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { SYSTEM_CONTEXT } from '@/shared/dal/server/types'
import { getRescheduleChain } from '@/shared/entities/meetings/dal/server/queries'
import { getMainLineDid } from '@/shared/entities/voip-dids/dal/server/queries'
import { meetingMessageCrud } from '@/shared/modules/meetings/conversations/dal/server/crud'
import { listRecipientConversations } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'
import { claimAutomaticSend, recordAutomaticSkip } from '@/shared/modules/meetings/conversations/dal/server/mutations'
import { listChainMessages, listVisitMessageContexts } from '@/shared/modules/meetings/conversations/dal/server/queries'
import { getTemplateBodies, listPausedKinds } from '@/shared/modules/meetings/conversations/dal/server/settings'
import { deliverVisitText } from '@/shared/modules/meetings/conversations/lib/deliver-visit-text'
import { planVisitMessages } from '@/shared/modules/meetings/conversations/lib/plan-visit-messages'
import { resolveRunInstant } from '@/shared/modules/meetings/conversations/lib/resolve-run-instant'
import { resolveVisitRecipients } from '@/shared/modules/meetings/conversations/lib/resolve-visit-recipients'
import { runWindowFor } from '@/shared/modules/meetings/conversations/lib/run-window'

export interface VisitMessageRunReport {
  kind: PausableVisitMessageKind
  /** Null when this delivery was not the kind's run: too early, after midnight, or past the send ceiling. */
  runAt: string | null
  candidates: number
  sent: string[]
  skipped: { meetingId: string, reason: string }[]
  failed: { meetingId: string, reason: string }[]
}

function templateKeyFor(kind: PausableVisitMessageKind, variant: 'confirmed' | 'unconfirmed' | null): VisitMessageTemplateKey {
  if (kind === 'rep_confirmation') {
    return 'rep_confirmation'
  }
  return variant === 'confirmed' ? 'day_before_reminder_confirmed' : 'day_before_reminder_unconfirmed'
}

/**
 * Both runs are this loop: load the day's meetings, compute each plan at the run's instant, and act only on
 * the step the plan marks due. One failing meeting never stops the run.
 */
export async function runAutomaticKind(ctx: ScopedContext, kind: PausableVisitMessageKind, now: Date): Promise<VisitMessageRunReport> {
  const report: VisitMessageRunReport = { kind, runAt: null, candidates: 0, sent: [], skipped: [], failed: [] }
  const runAt = resolveRunInstant(kind, now)
  if (!runAt) {
    return report
  }
  report.runAt = runAt.toISOString()

  const contexts = await listVisitMessageContexts(runWindowFor(kind, runAt))
  report.candidates = contexts.length
  if (contexts.length === 0) {
    return report
  }

  const [bodies, pausedKinds] = await Promise.all([getTemplateBodies(), listPausedKinds()])
  const mainLine = dalVerifySuccess(await getMainLineDid())
  if (!mainLine) {
    console.error(`[${kind}] no main line is configured; nothing can be texted`)
    report.failed = contexts.map(context => ({ meetingId: context.meeting.id, reason: 'no_main_line' }))
    return report
  }

  for (const context of contexts) {
    const { meeting, customer } = context
    try {
      const recipients = resolveVisitRecipients(context)
      const conversations = await listRecipientConversations(context, mainLine.id)
      // The main line moved after booking: this visit's conversations are on the old line until a person relinks it.
      if (recipients.length > 0 && conversations.length === 0) {
        report.failed.push({ meetingId: meeting.id, reason: 'no_main_line_conversation' })
        continue
      }
      const chain = await getRescheduleChain(SYSTEM_CONTEXT, { meetingId: meeting.id })
      const chainMessages = await listChainMessages(chain.success ? chain.data : [meeting.id])
      const targets = conversations.length > 0 ? conversations : [null]
      for (const target of targets) {
        const step = planVisitMessages({
          meeting: { ...meeting, hasRep: context.rep != null },
          // A manual skip covers every recipient, so one recorded on another of the meeting's conversations (an old number) still counts.
          messages: target ? chainMessages.filter(message => message.conversationId === target.conversationId || (message.status === 'skipped' && message.reason === 'manual')) : [],
          contact: { hasPhone: target != null, doNotContact: customer?.doNotContact ?? false },
          pausedKinds,
          now: runAt,
        }).find(candidate => candidate.kind === kind)
        if (!step || step.state !== 'due') {
          continue
        }
        // No recipient means nowhere to record a visit message; the plan shows it from live data.
        if (!target) {
          report.skipped.push({ meetingId: meeting.id, reason: step.skipReason ?? 'no_phone' })
          continue
        }
        const row = { meetingConversationId: target.meetingConversationId, kind, forScheduledFor: meeting.scheduledFor }
        if (step.skipReason) {
          // A target has a phone, so the plan never skips it for no_phone; the check narrows to the stored codes.
          if (step.skipReason !== 'no_phone' && await recordAutomaticSkip({ ...row, reason: step.skipReason })) {
            report.skipped.push({ meetingId: meeting.id, reason: step.skipReason })
          }
          continue
        }
        const claim = await claimAutomaticSend(row)
        if (!claim) {
          continue
        }
        const outcome = await deliverVisitText(ctx, { context, conversationId: target.conversationId, templateKey: templateKeyFor(kind, step.variant), bodies })
        dalVerifySuccess(await meetingMessageCrud.update(ctx, { id: claim.id, data: outcome }))
        if (outcome.status === 'sent') {
          report.sent.push(meeting.id)
        }
        else if (outcome.status === 'skipped') {
          report.skipped.push({ meetingId: meeting.id, reason: outcome.reason ?? 'dnc' })
        }
        else {
          report.failed.push({ meetingId: meeting.id, reason: outcome.reason ?? 'text_failed' })
        }
      }
    }
    catch (error) {
      console.error(`[${kind}] failed for meeting`, { meetingId: meeting.id, error })
      report.failed.push({ meetingId: meeting.id, reason: 'run_error' })
    }
  }
  return report
}
