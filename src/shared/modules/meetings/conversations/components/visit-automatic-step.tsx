'use client'

import type { PausableVisitMessageKind } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitStepPanel } from '@/shared/modules/meetings/conversations/constants/visit-steps'
import type { VisitMessageVars, VisitSheetStep, VisitStepHandlers } from '@/shared/modules/meetings/conversations/types'

import { VisitMessageTextEditor } from '@/shared/modules/meetings/conversations/components/visit-message-text-editor'
import { VisitStepActions } from '@/shared/modules/meetings/conversations/components/visit-step-actions'
import { VisitStepRow } from '@/shared/modules/meetings/conversations/components/visit-step-row'
import { describeVisitStep } from '@/shared/modules/meetings/conversations/lib/describe-visit-step'
import { renderVisitMessage } from '@/shared/modules/meetings/conversations/lib/render-visit-message'

interface VisitAutomaticStepProps {
  step: VisitSheetStep & { kind: PausableVisitMessageKind }
  vars: VisitMessageVars
  now: Date
  canUpdate: boolean
  /** A skip or undo is in flight. */
  actionsBusy: boolean
  panel: VisitStepPanel
  onPanelChange: (panel: VisitStepPanel) => void
  handlers: VisitStepHandlers
}

export function VisitAutomaticStep({ step, vars, now, canUpdate, actionsBusy, panel, onPanelChange, handlers }: VisitAutomaticStepProps) {
  const view = describeVisitStep(step, now)
  const stale = step.staleOverrideFor
  return (
    <VisitStepRow
      title={view.title}
      status={view.status}
      tone={view.tone}
      meta={view.meta}
      edited={view.edited}
      staleEdit={view.staleEdit}
      canUpdate={canUpdate}
      onResetEdit={() => void handlers.onResetText(step.templateKey).catch(() => {})}
      onDiscardStaleEdit={stale ? () => void handlers.onResetText(stale).catch(() => {}) : undefined}
      actions={(
        <VisitStepActions
          actions={view.actions}
          panel={panel}
          onPanelChange={onPanelChange}
          canUpdate={canUpdate}
          skipDisabled={actionsBusy}
          onSkip={() => void handlers.onSkip(step.kind).catch(() => {})}
          onUndo={() => void handlers.onUndo(step.kind).catch(() => {})}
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
