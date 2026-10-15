import type { VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitMessageOverrides } from '@/shared/modules/meetings/conversations/schemas/visit-message-overrides'
import type { ComingUpItem, VisitMessageStep, VisitMessageVars } from '@/shared/modules/meetings/conversations/types'

import { pausableVisitMessageKinds } from '@/shared/modules/meetings/conversations/constants/kinds'
import { renderVisitMessage } from '@/shared/modules/meetings/conversations/lib/render-visit-message'
import { templateKeyFor } from '@/shared/modules/meetings/conversations/lib/template-key-for'
import { visitTextTemplate } from '@/shared/modules/meetings/conversations/lib/visit-text-template'

/** The visit's automatic texts that will still go out, as the homeowner would get them now. */
export function comingUpFrom(input: {
  meetingId: string
  steps: VisitMessageStep[]
  bodies: Record<VisitMessageTemplateKey, string>
  overrides: VisitMessageOverrides | null
  vars: VisitMessageVars
}): ComingUpItem[] {
  return input.steps.flatMap((step) => {
    const kind = pausableVisitMessageKinds.find(candidate => candidate === step.kind)
    if (!kind || step.state !== 'scheduled' || step.skipReason || !step.plannedFor) {
      return []
    }
    const body = visitTextTemplate({ templateKey: templateKeyFor(kind, step.variant), bodies: input.bodies, overrides: input.overrides })
    return [{ kind, meetingId: input.meetingId, plannedFor: step.plannedFor, body: renderVisitMessage(body, input.vars, { stopLine: false }) }]
  })
}
