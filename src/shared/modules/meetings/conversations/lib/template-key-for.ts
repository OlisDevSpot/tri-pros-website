import type { VisitMessageSequenceKind, VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'

/** The wording a step sends. The day-before reminder has two, by whether the homeowner already confirmed. */
export function templateKeyFor(kind: VisitMessageSequenceKind, variant: 'confirmed' | 'unconfirmed' | null): VisitMessageTemplateKey {
  if (kind !== 'day_before_reminder') {
    return kind
  }
  return variant === 'confirmed' ? 'day_before_reminder_confirmed' : 'day_before_reminder_unconfirmed'
}
