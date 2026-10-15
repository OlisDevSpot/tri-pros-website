import type { VisitSheetData, VisitSheetStep } from '@/shared/modules/meetings/conversations/types'

import { Button } from '@/shared/components/ui/button'
import { VisitStepRow } from '@/shared/modules/meetings/conversations/components/visit-step-row'
import { VISIT_INVITE_COPY } from '@/shared/modules/meetings/conversations/constants/visit-step-copy'
import { describeInvite } from '@/shared/modules/meetings/conversations/lib/describe-visit-step'

interface VisitInviteStepProps {
  invite: VisitSheetData['invite']
  summary: VisitSheetStep | undefined
  canUpdate: boolean
  onEditEmail: () => void
}

export function VisitInviteStep({ invite, summary, canUpdate, onEditEmail }: VisitInviteStepProps) {
  const view = describeInvite(invite, summary)
  return (
    <VisitStepRow
      title={VISIT_INVITE_COPY.title}
      status={view.status}
      tone={view.tone}
      meta={view.meta ? [view.meta] : []}
      actions={view.editEmail
        ? <Button type="button" size="sm" variant="outline" disabled={!canUpdate} onClick={onEditEmail}>Edit email</Button>
        : undefined}
    />
  )
}
