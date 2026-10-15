import type { VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitMessageOverrides } from '@/shared/modules/meetings/conversations/schemas/visit-message-overrides'
import type { VisitMessageStep, VisitSheetStep } from '@/shared/modules/meetings/conversations/types'

import { templateKeyFor } from '@/shared/modules/meetings/conversations/lib/template-key-for'
import { visitTextTemplate } from '@/shared/modules/meetings/conversations/lib/visit-text-template'

/** A planned step with its wording and who did what. `voip` and the actor belong to the step's recorded visit message. */
export function toVisitSheetStep(input: {
  step: VisitMessageStep
  bodies: Record<VisitMessageTemplateKey, string>
  overrides: VisitMessageOverrides | null
  voip: { body: string, deliveredAt: string | null } | null
  actorFirstName: string | null
}): VisitSheetStep {
  const templateKey = templateKeyFor(input.step.kind, input.step.variant)
  // Only the day-before reminder has two wordings; an edit saved for the one not in use will not go out.
  const otherKey = input.step.kind === 'day_before_reminder'
    ? templateKeyFor('day_before_reminder', input.step.variant === 'confirmed' ? 'unconfirmed' : 'confirmed')
    : null
  const row = input.step.row
  const sent = row?.status === 'sent'
  return {
    ...input.step,
    templateKey,
    body: visitTextTemplate({ templateKey, bodies: input.bodies, overrides: input.overrides }),
    overridden: input.overrides?.[templateKey] !== undefined,
    staleOverrideFor: otherKey && input.overrides?.[otherKey] !== undefined ? otherKey : null,
    sentBody: sent ? input.voip?.body ?? null : null,
    deliveredAt: sent ? input.voip?.deliveredAt ?? null : null,
    sentByFirstName: sent ? input.actorFirstName : null,
    skippedBy: row?.status === 'skipped' && row.reason === 'manual' ? { firstName: input.actorFirstName, at: row.createdAt } : null,
  }
}
