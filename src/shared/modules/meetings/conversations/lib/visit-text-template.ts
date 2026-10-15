import type { VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitMessageOverrides } from '@/shared/modules/meetings/conversations/schemas/visit-message-overrides'

/** The words a visit text is rendered from: the visit's own edit of that exact template, else the team's current wording. */
export function visitTextTemplate(input: { templateKey: VisitMessageTemplateKey, bodies: Record<VisitMessageTemplateKey, string>, overrides: VisitMessageOverrides | null }): string {
  return input.overrides?.[input.templateKey] ?? input.bodies[input.templateKey]
}
