'use client'

import type { VisitMessageSequenceKind } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitStepPanel } from '@/shared/modules/meetings/conversations/constants/visit-steps'
import type { VisitSheetData, VisitStepHandlers } from '@/shared/modules/meetings/conversations/types'

import { Fragment, useState } from 'react'

import { VisitAutomaticStep } from '@/shared/modules/meetings/conversations/components/visit-automatic-step'
import { VisitInviteStep } from '@/shared/modules/meetings/conversations/components/visit-invite-step'
import { VisitSummaryStep } from '@/shared/modules/meetings/conversations/components/visit-summary-step'
import { describeVisitStep, isAutomaticStep } from '@/shared/modules/meetings/conversations/lib/describe-visit-step'
import { TEXTING_BLOCKED_COPY } from '@/shared/modules/voip/conversations/constants/texting'

interface VisitMessageStepsProps {
  data: VisitSheetData
  canUpdate: boolean
  sending: boolean
  /** A skip or undo is in flight. */
  skipPending: boolean
  /** Opens this step's editor on mount, for "Edit text" on a coming-up text in the Conversation tab. */
  initialEdit: VisitMessageSequenceKind | null
  handlers: VisitStepHandlers
}

export function VisitMessageSteps({ data, canUpdate, sending, skipPending, initialEdit, handlers: baseHandlers }: VisitMessageStepsProps) {
  const [open, setOpen] = useState<{ kind: VisitMessageSequenceKind, panel: NonNullable<VisitStepPanel> } | null>(
    initialEdit ? { kind: initialEdit, panel: 'edit' } : null,
  )
  const now = new Date()
  const textingBlocked = data.texting.ok ? null : TEXTING_BLOCKED_COPY[data.texting.reason]
  // The 5 s poll can move a step on (due, sent) while its panel is open, so the panel only shows while the step still allows it.
  // Skipping drops the step's open panel for good, so Undo does not bring a stale editor back.
  const handlers: VisitStepHandlers = {
    ...baseHandlers,
    onSkip: (kind) => {
      setOpen(current => current?.kind === kind ? null : current)
      return baseHandlers.onSkip(kind)
    },
  }
  const panelOf = (kind: VisitMessageSequenceKind): VisitStepPanel => {
    const step = data.steps.find(candidate => candidate.kind === kind)
    if (!step || open?.kind !== kind || !describeVisitStep(step, now).actions.includes(open.panel)) {
      return null
    }
    return open.panel
  }
  const panelSetter = (kind: VisitMessageSequenceKind) => (panel: VisitStepPanel) => setOpen(panel ? { kind, panel } : null)

  return (
    <ol aria-label="Visit texts" className="space-y-2">
      {data.steps.map(step => isAutomaticStep(step)
        ? (
            <VisitAutomaticStep
              key={step.kind}
              step={step}
              vars={data.vars}
              now={now}
              canUpdate={canUpdate}
              actionsBusy={skipPending}
              panel={panelOf(step.kind)}
              onPanelChange={panelSetter(step.kind)}
              handlers={handlers}
            />
          )
        : (
            <Fragment key={step.kind}>
              <VisitSummaryStep
                step={step}
                vars={data.vars}
                now={now}
                canUpdate={canUpdate}
                sending={sending}
                textingBlocked={textingBlocked}
                phoneChangedSinceFailure={data.phoneChangedSinceFailure}
                panel={panelOf(step.kind)}
                onPanelChange={panelSetter(step.kind)}
                handlers={handlers}
              />
              <VisitInviteStep invite={data.invite} summary={step} canUpdate={canUpdate} onEditEmail={handlers.onEditEmail} />
            </Fragment>
          ))}
    </ol>
  )
}
