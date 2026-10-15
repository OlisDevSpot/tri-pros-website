'use client'

import type { VisitStepPanel } from '@/shared/modules/meetings/conversations/constants/visit-steps'
import type { VisitMessageVars, VisitSheetStep, VisitStepHandlers } from '@/shared/modules/meetings/conversations/types'

import { VisitMessageTextEditor } from '@/shared/modules/meetings/conversations/components/visit-message-text-editor'
import { VisitStepActions } from '@/shared/modules/meetings/conversations/components/visit-step-actions'
import { VisitStepRow } from '@/shared/modules/meetings/conversations/components/visit-step-row'
import { VISIT_SEND_AGAIN_BLOCKED } from '@/shared/modules/meetings/conversations/constants/visit-step-copy'
import { describeVisitStep } from '@/shared/modules/meetings/conversations/lib/describe-visit-step'
import { renderVisitMessage } from '@/shared/modules/meetings/conversations/lib/render-visit-message'

interface VisitSummaryStepProps {
  step: VisitSheetStep
  vars: VisitMessageVars
  now: Date
  canUpdate: boolean
  sending: boolean
  /** Copy for why texting this number is off; null when it works. */
  textingBlocked: string | null
  phoneChangedSinceFailure: boolean
  panel: VisitStepPanel
  onPanelChange: (panel: VisitStepPanel) => void
  handlers: VisitStepHandlers
}

export function VisitSummaryStep({ step, vars, now, canUpdate, sending, textingBlocked, phoneChangedSinceFailure, panel, onPanelChange, handlers }: VisitSummaryStepProps) {
  const view = describeVisitStep(step, now)
  const sends = view.actions.some(action => action === 'send' || action === 'resend' || action === 'sendAgain')
  const meta = [
    ...view.meta,
    ...(sends && textingBlocked ? [textingBlocked] : []),
    ...(view.actions.includes('sendAgain') && !phoneChangedSinceFailure ? [VISIT_SEND_AGAIN_BLOCKED] : []),
  ]

  return (
    <VisitStepRow
      title={view.title}
      status={view.status}
      tone={view.tone}
      meta={meta}
      edited={view.edited}
      canUpdate={canUpdate}
      onResetEdit={() => void handlers.onResetText(step.templateKey).catch(() => {})}
      actions={(
        <VisitStepActions
          actions={view.actions}
          panel={panel}
          onPanelChange={onPanelChange}
          canUpdate={canUpdate}
          sendDisabled={sending || textingBlocked !== null}
          sendAgainDisabled={!phoneChangedSinceFailure}
          onSend={mode => void handlers.onSend(mode).catch(() => {})}
          onEditPhone={handlers.onEditPhone}
        />
      )}
    >
      {panel === 'view' && (
        <p className="whitespace-pre-wrap wrap-anywhere rounded-md bg-muted p-3 text-sm">
          {step.sentBody ?? renderVisitMessage(step.body, vars, { stopLine: false })}
        </p>
      )}
      {panel === 'edit' && (
        <VisitMessageTextEditor
          templateKey={step.templateKey}
          body={step.body}
          vars={vars}
          overridden={step.overridden}
          canUpdate={canUpdate}
          onSave={async (body) => {
            await handlers.onSaveText(step.templateKey, body)
            onPanelChange(null)
          }}
          onReset={async () => {
            await handlers.onResetText(step.templateKey)
            onPanelChange(null)
          }}
          onCancel={() => onPanelChange(null)}
        />
      )}
    </VisitStepRow>
  )
}
