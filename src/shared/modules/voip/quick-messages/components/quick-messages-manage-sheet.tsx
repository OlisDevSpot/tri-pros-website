'use client'

import type { QuickMessage, QuickMessageDraft, QuickMessageSaveItem } from '@/shared/modules/voip/quick-messages/types'
import type { MergeToken } from '@/shared/services/voip/lib/sms-merge-template'

import { ArrowDownIcon, ArrowUpIcon, PencilIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'

import { ResponsiveSheet } from '@/shared/components/dialogs/sheets/responsive-sheet'
import { Button } from '@/shared/components/ui/button'
import { useConfirm } from '@/shared/hooks/use-confirm'
import { QuickMessageEditor } from '@/shared/modules/voip/quick-messages/components/quick-message-editor'
import { QUICK_MESSAGES_DELETE_CONFIRM, QUICK_MESSAGES_RESET_CONFIRM } from '@/shared/modules/voip/quick-messages/constants/defaults'
import { addQuickMessage, groupQuickMessages, moveQuickMessage, removeQuickMessage, replaceQuickMessage } from '@/shared/modules/voip/quick-messages/lib/quick-messages'
import { toFieldLabels } from '@/shared/services/voip/lib/sms-merge-template'

interface QuickMessagesManageSheetProps<TVars> {
  open: boolean
  onOpenChange: (open: boolean) => void
  messages: readonly QuickMessage[]
  canUpdate: boolean
  tokens: readonly MergeToken<TVars>[]
  sampleVars: TVars
  /** Saves the whole list in this order. Rejects, after its toast, when the save failed or someone else saved first. */
  onSave: (next: QuickMessageSaveItem[]) => Promise<void>
  onReset: () => Promise<void>
}

export function QuickMessagesManageSheet<TVars>({ open, onOpenChange, messages, canUpdate, tokens, sampleVars, onSave, onReset }: QuickMessagesManageSheetProps<TVars>) {
  const [editing, setEditing] = useState<QuickMessage | 'new' | null>(null)
  const [pending, setPending] = useState(false)
  const [ResetDialog, confirmReset] = useConfirm(QUICK_MESSAGES_RESET_CONFIRM)
  const [DeleteDialog, confirmDelete] = useConfirm(QUICK_MESSAGES_DELETE_CONFIRM)

  if (!open && editing !== null) {
    setEditing(null)
  }

  // Every write starts from the `messages` prop, so a second one before the first lands would save a stale list.
  async function hold(action: () => Promise<void>) {
    setPending(true)
    try {
      await action()
    }
    finally {
      setPending(false)
    }
  }

  async function save(draft: QuickMessageDraft) {
    await hold(() => onSave(editing === 'new' || editing === null ? addQuickMessage(messages, draft) : replaceQuickMessage(messages, editing.id, draft)))
    setEditing(null)
  }

  async function remove(message: QuickMessage) {
    if (await confirmDelete()) {
      await hold(() => onSave(removeQuickMessage(messages, message.id)))
      setEditing(null)
    }
  }

  async function reset() {
    if (await confirmReset()) {
      // The rejection has already said why in a toast; the list stays as it was.
      await hold(onReset).catch(() => {})
    }
  }

  function move(message: QuickMessage, direction: -1 | 1) {
    void hold(() => onSave(moveQuickMessage(messages, message.id, direction))).catch(() => {})
  }

  const showEditor = editing !== null && canUpdate
  const footer = !showEditor && canUpdate
    ? (
        <div className="flex w-full flex-wrap justify-between gap-2">
          <Button type="button" variant="outline" disabled={pending} onClick={() => setEditing('new')}>
            <PlusIcon />
            New quick message
          </Button>
          <Button type="button" variant="ghost" disabled={pending} onClick={() => void reset()}>Reset to defaults</Button>
        </div>
      )
    : undefined

  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Quick messages"
      description="Shared by the whole team. Type / in a reply to use one."
      footer={footer}
      sheetClassName="sm:max-w-md"
    >
      <ResetDialog />
      <DeleteDialog />
      {showEditor
        ? (
            <QuickMessageEditor
              message={editing === 'new' ? null : editing}
              messages={messages}
              tokens={tokens}
              sampleVars={sampleVars}
              onSave={save}
              onDelete={editing === 'new' ? null : () => remove(editing)}
              onCancel={() => setEditing(null)}
            />
          )
        : (
            <div className="space-y-4">
              {groupQuickMessages(messages).map(group => (
                <section key={group.groupName} aria-label={group.groupName} className="space-y-1.5">
                  <h3 className="text-xs font-medium text-muted-foreground">{group.groupName}</h3>
                  <ul className="divide-y rounded-lg border bg-card shadow-xs">
                    {group.items.map((message, index) => (
                      <li key={message.id} className="flex items-center gap-1.5 p-2.5">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm">
                            <span className="font-medium">{`/${message.command}`}</span>
                            {` ${message.name}`}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">{toFieldLabels(message.body, tokens)}</p>
                        </div>
                        {canUpdate && (
                          <>
                            <Button type="button" size="icon-xs" variant="ghost" aria-label={`Move ${message.name} up`} disabled={pending || index === 0} onClick={() => move(message, -1)}>
                              <ArrowUpIcon />
                            </Button>
                            <Button type="button" size="icon-xs" variant="ghost" aria-label={`Move ${message.name} down`} disabled={pending || index === group.items.length - 1} onClick={() => move(message, 1)}>
                              <ArrowDownIcon />
                            </Button>
                            <Button type="button" size="icon-xs" variant="ghost" aria-label={`Edit ${message.name}`} disabled={pending} onClick={() => setEditing(message)}>
                              <PencilIcon />
                            </Button>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
    </ResponsiveSheet>
  )
}
