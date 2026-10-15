'use client'

import type { QuickMessage, QuickMessageContext, QuickMessageDraft } from '@/shared/modules/voip/quick-messages/types'
import type { MergeToken } from '@/shared/services/voip/lib/sms-merge-template'

import { useId, useState } from 'react'

import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/shared/components/ui/input-group'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import { toneClasses } from '@/shared/constants/status-tones'
import { cn } from '@/shared/lib/utils'
import { MergeFieldChips } from '@/shared/modules/voip/core/components/merge-field-chips'
import { useInsertAtCursor } from '@/shared/modules/voip/core/hooks/use-insert-at-cursor'
import { QUICK_MESSAGE_GROUPS } from '@/shared/modules/voip/quick-messages/constants/defaults'
import { checkQuickMessage, fillQuickMessage, groupQuickMessages } from '@/shared/modules/voip/quick-messages/lib/quick-messages'
import { toFieldLabels } from '@/shared/services/voip/lib/sms-merge-template'

interface QuickMessageEditorProps<TVars> {
  /** Null for a new quick message. */
  message: QuickMessage | null
  messages: readonly QuickMessage[]
  tokens: readonly MergeToken<TVars>[]
  /** Example values for the preview, as one made-up recipient. */
  sampleVars: TVars
  onSave: (draft: QuickMessageDraft) => Promise<void>
  /** Null when there is nothing to delete yet. */
  onDelete: (() => Promise<void>) | null
  onCancel: () => void
}

export function QuickMessageEditor<TVars>({ message, messages, tokens, sampleVars, onSave, onDelete, onCancel }: QuickMessageEditorProps<TVars>) {
  const id = useId()
  const [name, setName] = useState(message?.name ?? '')
  const [command, setCommand] = useState(message?.command ?? '')
  const [groupName, setGroupName] = useState<string>(message?.groupName ?? QUICK_MESSAGE_GROUPS[0])
  const [text, setText] = useState(() => toFieldLabels(message?.body ?? '', tokens))
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const { ref: textareaRef, insert } = useInsertAtCursor(setText)

  const check = checkQuickMessage({ name, command, groupName, text }, messages, message?.id ?? null, tokens)
  const preview: QuickMessageContext<TVars> = { tokens, vars: sampleVars, chipCommands: [], explainMissing: () => '' }
  const hasErrors = Object.keys(check.errors).length > 0
  // The command clashes as it is typed; the other fields wait for a save attempt.
  const show = (field: keyof typeof check.errors) => (touched || field === 'command') ? check.errors[field] : undefined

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

  function save() {
    setTouched(true)
    if (!hasErrors) {
      void run(() => onSave(check.draft))
    }
  }

  return (
    <div className="space-y-3 rounded-lg border bg-card p-3 shadow-xs">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-name`}>Name</Label>
          <Input id={`${id}-name`} value={name} aria-invalid={Boolean(show('name'))} onChange={event => setName(event.target.value)} />
          {show('name') && <p className="text-xs text-destructive-text">{show('name')}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-command`}>Command</Label>
          <InputGroup>
            <InputGroupAddon><InputGroupText>/</InputGroupText></InputGroupAddon>
            <InputGroupInput id={`${id}-command`} value={command} aria-invalid={Boolean(command && show('command'))} onChange={event => setCommand(event.target.value)} />
          </InputGroup>
          {command && show('command') && <p className="text-xs text-destructive-text">{show('command')}</p>}
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-group`}>Group</Label>
        <Input id={`${id}-group`} list={`${id}-groups`} value={groupName} aria-invalid={Boolean(show('groupName'))} onChange={event => setGroupName(event.target.value)} />
        <datalist id={`${id}-groups`}>
          {groupQuickMessages(messages).map(group => <option key={group.groupName} value={group.groupName} />)}
        </datalist>
        {show('groupName') && <p className="text-xs text-destructive-text">{show('groupName')}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-text`}>Text</Label>
        <MergeFieldChips tokens={tokens} form="label" onInsert={insert} />
        <Textarea ref={textareaRef} id={`${id}-text`} rows={4} value={text} aria-invalid={Boolean(show('body'))} onChange={event => setText(event.target.value)} />
        {show('body') && <p className="text-xs text-destructive-text">{show('body')}</p>}
        {check.warnings.map(warning => <p key={warning} className={cn('text-xs', toneClasses('attention').text)}>{warning}</p>)}
      </div>
      <div className="space-y-1 rounded-md bg-muted p-3">
        <p className="text-xs font-medium text-muted-foreground">What they get</p>
        <p className="whitespace-pre-wrap wrap-anywhere text-sm">{fillQuickMessage(check.draft.body, preview)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" disabled={busy} onClick={save}>Save for the team</Button>
        {onDelete && (
          <Button type="button" size="sm" variant="ghost" className="text-destructive-text" disabled={busy} onClick={() => void run(onDelete)}>Delete</Button>
        )}
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  )
}
