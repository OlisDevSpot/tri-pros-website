import type { StatusTone } from '@/shared/constants/status-tones'
import type { PausableVisitMessageKind } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitStepActionId } from '@/shared/modules/meetings/conversations/constants/visit-steps'
import type { VisitInviteView, VisitSheetData, VisitSheetStep, VisitStepReasonCode, VisitStepView } from '@/shared/modules/meetings/conversations/types'

import { formatBusinessWeekdayTime } from '@/shared/lib/business-time'
import { pausableVisitMessageKinds } from '@/shared/modules/meetings/conversations/constants/kinds'
import {
  VISIT_INVITE_COPY,
  VISIT_REMINDER_VARIANT_COPY,
  VISIT_STALE_EDIT_COPY,
  VISIT_STEP_LATE,
  VISIT_STEP_REASON_COPY,
  VISIT_STEP_TITLES,
  VISIT_STEP_UNDO_META,
} from '@/shared/modules/meetings/conversations/constants/visit-step-copy'
import { isTwilioFailureCode, twilioFailureCopy } from '@/shared/modules/voip/messages/lib/describe-twilio-failure'

export function stepReasonCopy(reason: VisitStepReasonCode | null): string {
  if (!reason) {
    return 'no reason was recorded'
  }
  return isTwilioFailureCode(reason) ? twilioFailureCopy(reason) : VISIT_STEP_REASON_COPY[reason]
}

export function isAutomaticStep(step: VisitSheetStep): step is VisitSheetStep & { kind: PausableVisitMessageKind } {
  return (pausableVisitMessageKinds as readonly string[]).includes(step.kind)
}

/** One sequence row's words, tone and buttons, from the planner's state. */
export function describeVisitStep(step: VisitSheetStep, now: Date): VisitStepView {
  const isSummary = step.kind === 'visit_summary'
  const live = step.state === 'scheduled' || step.state === 'due'
  const meta: string[] = []
  if (step.kind === 'day_before_reminder' && step.variant && live && !step.skipReason) {
    meta.push(VISIT_REMINDER_VARIANT_COPY[step.variant])
  }
  const editable = isSummary ? step.state === 'not_sent' : step.state === 'scheduled' && !step.skipReason
  const view = (status: string, tone: StatusTone, actions: VisitStepActionId[]): VisitStepView => ({
    title: VISIT_STEP_TITLES[step.kind],
    status,
    tone,
    meta,
    actions,
    edited: editable && step.overridden,
    staleEdit: live && step.staleOverrideFor ? VISIT_STALE_EDIT_COPY[step.staleOverrideFor] ?? null : null,
  })

  switch (step.state) {
    case 'sent': {
      const at = step.deliveredAt ?? step.row?.createdAt ?? null
      const by = isSummary && step.sentByFirstName ? ` · Sent by ${step.sentByFirstName}` : ''
      return view(`${step.deliveredAt ? 'Delivered' : 'Sent'}${at ? ` ${formatBusinessWeekdayTime(at)}` : ''}${by}`, 'success', isSummary ? ['view', 'resend'] : ['view'])
    }
    case 'sending':
      return view('Sending…', 'info', ['view'])
    case 'failed':
      return view(`Failed: ${stepReasonCopy(step.reason)}`, 'danger', isSummary ? ['view', 'editPhone', 'sendAgain'] : ['view'])
    case 'skipped': {
      if (step.row?.reason !== 'manual') {
        return view(`Skipped: ${stepReasonCopy(step.reason)}`, 'idle', [])
      }
      const canUndo = step.plannedFor !== null && now.getTime() < Date.parse(step.plannedFor)
      if (canUndo) {
        meta.push(VISIT_STEP_UNDO_META)
      }
      return view(`Skipped by ${step.skippedBy?.firstName ?? 'a teammate'}`, 'idle', canUndo ? ['undo'] : [])
    }
    case 'scheduled':
      if (step.skipReason) {
        return view(`Won't send: ${stepReasonCopy(step.skipReason)}`, 'idle', ['view'])
      }
      return view(`Sends ${step.plannedFor ? formatBusinessWeekdayTime(step.plannedFor) : 'soon'}`, 'pending', ['view', 'edit', 'skip'])
    case 'due':
      if (step.skipReason) {
        return view(`Won't send: ${stepReasonCopy(step.skipReason)}`, 'idle', [])
      }
      return view(step.late ? VISIT_STEP_LATE : 'Sending now', step.late ? 'attention' : 'info', ['skip'])
    case 'not_applicable':
      return view(`Won't send: ${stepReasonCopy(step.reason)}`, 'idle', [])
    case 'not_sent':
      if (isSummary) {
        return view(step.reason === 'time_changed' ? 'Not sent for the new time' : 'Not sent yet', 'attention', ['send', 'view', 'edit'])
      }
      return view(`Not sent: ${stepReasonCopy(step.reason)}`, 'idle', [])
  }
}

export function describeInvite(invite: VisitSheetData['invite'], summary: VisitSheetStep | undefined): VisitInviteView {
  if (invite.refusedAt) {
    return { status: VISIT_INVITE_COPY.refused, meta: VISIT_INVITE_COPY.refusedMeta, tone: 'danger', editEmail: true }
  }
  if (invite.invitedAt) {
    return { status: `Sent ${formatBusinessWeekdayTime(invite.invitedAt)}`, meta: VISIT_INVITE_COPY.sentMeta, tone: 'success', editEmail: false }
  }
  if (summary?.state === 'sent') {
    return { status: VISIT_INVITE_COPY.noEmail, meta: null, tone: 'idle', editEmail: true }
  }
  return { status: VISIT_INVITE_COPY.pending, meta: null, tone: 'idle', editEmail: false }
}
