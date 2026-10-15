import type { VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'

import { VISIT_MESSAGE_REQUIRED_TOKENS, VISIT_MESSAGE_TOKENS } from '@/shared/modules/meetings/conversations/constants/templates'
import { validateVisitMessageTemplate } from '@/shared/modules/meetings/conversations/lib/validate-visit-message-template'
import { unknownFieldWarning } from '@/shared/modules/voip/core/lib/sms-editor-copy'
import { fromFieldLabels, listMergeTokens, toFieldLabels, unknownFieldLabels } from '@/shared/services/voip/lib/sms-merge-template'

export interface VisitMessageEditCheck {
  /** The edit in `{{token}}` form, ready to save. */
  body: string
  /** Required fields the edit removed, as `[Label]`. */
  missing: string[]
  errors: string[]
  warnings: string[]
}

/** The validator's verdict on a `[Field]`-form edit, with its messages in the same `[Field]` words the editor shows. */
export function checkVisitMessageEdit(templateKey: VisitMessageTemplateKey, text: string): VisitMessageEditCheck {
  const body = fromFieldLabels(text, VISIT_MESSAGE_TOKENS)
  const { errors, warnings } = validateVisitMessageTemplate(templateKey, body)
  const used = listMergeTokens(body)
  const missing = VISIT_MESSAGE_REQUIRED_TOKENS[templateKey]
    .filter(token => !used.includes(token))
    .map(token => `[${VISIT_MESSAGE_TOKENS.find(candidate => candidate.token === token)?.label ?? token}]`)

  return {
    body,
    missing,
    errors: errors.filter(issue => issue.code !== 'missing_token').map(issue => toFieldLabels(issue.message, VISIT_MESSAGE_TOKENS)),
    warnings: [
      ...warnings.map(issue => toFieldLabels(issue.message, VISIT_MESSAGE_TOKENS)),
      ...unknownFieldLabels(text, VISIT_MESSAGE_TOKENS).map(unknownFieldWarning),
    ],
  }
}
