'use client'

import type { VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitMessageVars } from '@/shared/modules/meetings/conversations/types'

import { useId, useState } from 'react'

import { Button } from '@/shared/components/ui/button'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import { toneClasses } from '@/shared/constants/status-tones'
import { VISIT_MESSAGE_TOKENS } from '@/shared/modules/meetings/conversations/constants/templates'
import { VISIT_TEXT_FIELD_TOKENS } from '@/shared/modules/meetings/conversations/constants/visit-text-fields'
import { checkVisitMessageEdit } from '@/shared/modules/meetings/conversations/lib/check-visit-message-edit'
import { renderVisitMessage, tidyVisitText } from '@/shared/modules/meetings/conversations/lib/render-visit-message'
import { MergeFieldChips } from '@/shared/modules/voip/core/components/merge-field-chips'
import { useInsertAtCursor } from '@/shared/modules/voip/core/hooks/use-insert-at-cursor'
import { keepFieldsMessage, segmentCountCopy } from '@/shared/modules/voip/core/lib/sms-editor-copy'
import { resolveMergeSections, toFieldLabels } from '@/shared/services/voip/lib/sms-merge-template'

interface VisitMessageTextEditorProps {
  templateKey: VisitMessageTemplateKey
  /** The step's current wording, in `{{token}}` form. */
  body: string
  vars: VisitMessageVars
  overridden: boolean
  canUpdate: boolean
  /** Rejects when the save failed; the editor then stays open. */
  onSave: (body: string) => Promise<void>
  onReset: () => Promise<void>
  onCancel: () => void
}

export function VisitMessageTextEditor({ templateKey, body, vars, overridden, canUpdate, onSave, onReset, onCancel }: VisitMessageTextEditorProps) {
  const id = useId()
  // Sections are settled for this visit before editing, so staff edit the words this homeowner gets and never see section syntax.
  const [initialText] = useState(() => toFieldLabels(tidyVisitText(resolveMergeSections(body, VISIT_MESSAGE_TOKENS, vars)), VISIT_MESSAGE_TOKENS))
  const [text, setText] = useState(initialText)
  const [busy, setBusy] = useState(false)
  const { ref: textareaRef, insert } = useInsertAtCursor(setText)

  const check = checkVisitMessageEdit(templateKey, text)
  const keep = keepFieldsMessage(check.missing)
  const preview = renderVisitMessage(check.body, vars, { stopLine: false })
  const counter = templateKey === 'visit_summary'
    ? `${segmentCountCopy(preview)} · the opt-out line is added automatically`
    : segmentCountCopy(preview)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    try {
      await action()
    }
    catch {
      // The caller's toast says what failed; the editor stays open with the text.
    }
    finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3 rounded-lg border bg-card p-3 shadow-xs">
      <Label htmlFor={`${id}-text`} className="sr-only">Text for this visit</Label>
      <MergeFieldChips tokens={VISIT_TEXT_FIELD_TOKENS} form="label" onInsert={insert} disabled={!canUpdate} />
      <Textarea
        ref={textareaRef}
        id={`${id}-text`}
        rows={6}
        value={text}
        aria-describedby={`${id}-issues`}
        readOnly={!canUpdate}
        aria-invalid={keep !== null || check.errors.length > 0}
        onChange={event => setText(event.target.value)}
      />
      <div id={`${id}-issues`} className="space-y-1 text-xs">
        {keep && <p className="text-destructive-text">{keep}</p>}
        {check.errors.map(error => <p key={error} className="text-destructive-text">{error}</p>)}
        {check.warnings.map(warning => <p key={warning} className={toneClasses('attention').text}>{warning}</p>)}
      </div>
      <div className="space-y-1 rounded-md bg-muted p-3">
        <p className="text-xs font-medium text-muted-foreground">{`What ${vars.firstName} gets`}</p>
        <p className="whitespace-pre-wrap wrap-anywhere text-sm">{preview}</p>
        <p className="text-xs text-muted-foreground">{counter}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={!canUpdate || busy || keep !== null || check.errors.length > 0}
          onClick={() => void run(() => onSave(check.body))}
        >
          Save for this visit
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!canUpdate || busy}
          onClick={() => overridden ? void run(onReset) : setText(initialText)}
        >
          Reset to default
        </Button>
        <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  )
}
