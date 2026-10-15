'use client'

import type { VisitMessageSequenceKind } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitStepPanel } from '@/shared/modules/meetings/conversations/constants/visit-steps'
import type { VisitSheetData, VisitStepHandlers } from '@/shared/modules/meetings/conversations/types'

import { Fragment, useState } from 'react'

import { VisitAutomaticStep } from '@/shared/modules/meetings/conversations/components/visit-automatic-step'
import { VisitInviteStep } from '@/shared/modules/meetings/conversations/components/visit-invite-step'
import { VisitSummaryStep } from '@/shared/modules/meetings/conversations/components/visit-summary-step'
import { isAutomaticStep } from '@/shared/modules/meetings/conversations/lib/describe-visit-step'
import { TEXTING_BLOCKED_COPY } from '@/shared/modules/voip/conversations/constants/texting'

interface VisitMessageStepsProps {
  data: VisitSheetData
  canUpdate: boolean
  sending: boolean
  /** Opens this step's editor on mount, for "Edit text" on a coming-up text in the Conversation tab. */
  initialEdit: VisitMessageSequenceKind | null
  handlers: VisitStepHandlers
}

export function VisitMessageSteps({ data, canUpdate, sending, initialEdit, handlers }: VisitMessageStepsProps) {
  const [open, setOpen] = useState<{ kind: VisitMessageSequenceKind, panel: NonNullable<VisitStepPanel> } | null>(
    initialEdit ? { kind: initialEdit, panel: 'edit' } : null,
  )
  const now = new Date()
  const textingBlocked = data.texting.ok ? null : TEXTING_BLOCKED_COPY[data.texting.reason]
  const panelOf = (kind: VisitMessageSequenceKind): VisitStepPanel => open?.kind === kind ? open.panel : null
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
