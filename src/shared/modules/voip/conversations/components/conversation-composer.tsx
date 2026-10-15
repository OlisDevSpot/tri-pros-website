'use client'

import type { KeyboardEvent } from 'react'

import type { QuickMessage, QuickMessageContext } from '@/shared/modules/voip/quick-messages/types'

import { ArrowUpIcon } from 'lucide-react'
import { useRef, useState } from 'react'

import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupText, InputGroupTextarea } from '@/shared/components/ui/input-group'
import { cn } from '@/shared/lib/utils'
import { COMPOSER_HINT } from '@/shared/modules/voip/conversations/constants/conversation-copy'
import { useConversationDraft } from '@/shared/modules/voip/conversations/hooks/use-conversation-draft'
import { QuickMessageChips } from '@/shared/modules/voip/quick-messages/components/quick-message-chips'
import { QuickMessageMenu } from '@/shared/modules/voip/quick-messages/components/quick-message-menu'
import { QUICK_MENU_MANAGE_VALUE } from '@/shared/modules/voip/quick-messages/constants/quick-menu'
import { fillQuickMessage, pickQuickChips, quickMenuGroups } from '@/shared/modules/voip/quick-messages/lib/quick-messages'

interface ConversationComposerProps<TVars> {
  /** Keys the in-memory draft. Remount with `key` when it changes. */
  draftKey: string
  firstName: string | null
  /** The line the text leaves from, for the hint under the box. */
  lineLabel: string
  quickMessages: readonly QuickMessage[]
  quickContext: QuickMessageContext<TVars>
  /** Why texting is off (STOP, a landline, no main line). The box is disabled while set. */
  disabledReason: string | null
  /** Rejects when the send failed; the draft then stays. */
  onSend: (body: string) => Promise<void>
  onManage: () => void
  className?: string
}

export function ConversationComposer<TVars>({ draftKey, firstName, lineLabel, quickMessages, quickContext, disabledReason, onSend, onManage, className }: ConversationComposerProps<TVars>) {
  const [draft, setDraft] = useConversationDraft(draftKey)
  // A send resolves after more typing, or before the next render; reading the ref sees the box as it is now.
  const draftRef = useRef(draft)
  const [menuDismissed, setMenuDismissed] = useState(false)
  const [activeCommand, setActiveCommand] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  // State lags a fast second Enter; the ref does not, so one burst of key presses sends once.
  const sendingRef = useRef(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const query = /^\/(\S*)$/.exec(draft)?.[1] ?? null
  const groups = query === null ? [] : quickMenuGroups(quickMessages, quickContext, query)
  const choices = groups.flatMap(group => group.items).filter(item => item.disabledReason === null).map(item => item.message)
  const menuOpen = query !== null && !menuDismissed && disabledReason === null
  // Manage is always reachable, and is what the menu highlights when nothing else can be picked.
  const keyChoices = [...choices.map(message => message.command), QUICK_MENU_MANAGE_VALUE]
  const active = activeCommand !== null && keyChoices.includes(activeCommand) ? activeCommand : keyChoices[0]

  function changeDraft(value: string) {
    draftRef.current = value
    setDraft(value)
  }

  function fill(message: QuickMessage) {
    const value = fillQuickMessage(message.body, quickContext)
    changeDraft(value)
    setActiveCommand(null)
    requestAnimationFrame(() => {
      textareaRef.current?.focus()
      textareaRef.current?.setSelectionRange(value.length, value.length)
    })
  }

  function manage() {
    setMenuDismissed(true)
    setActiveCommand(null)
    onManage()
  }

  function pickActive() {
    if (active === QUICK_MENU_MANAGE_VALUE) {
      manage()
      return
    }
    const message = choices.find(choice => choice.command === active)
    if (message) {
      fill(message)
    }
  }

  async function send() {
    const body = draftRef.current.trim()
    if (!body || sendingRef.current || disabledReason !== null) {
      return
    }
    sendingRef.current = true
    setSending(true)
    try {
      await onSend(body)
      if (draftRef.current.trim() === body) {
        changeDraft('')
      }
    }
    catch {
      // The caller's toast says what failed; the draft stays so nothing typed is lost.
    }
    finally {
      sendingRef.current = false
      setSending(false)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.nativeEvent.isComposing) {
      return
    }
    if (menuOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActiveCommand(keyChoices[(keyChoices.indexOf(active) + step + keyChoices.length) % keyChoices.length])
      return
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      if (menuOpen) {
        pickActive()
        return
      }
      void send()
    }
  }

  return (
    <div className={cn('space-y-2 rounded-xl border bg-card p-2 shadow-xs', className)}>
      {disabledReason === null && (
        <QuickMessageChips chips={pickQuickChips(quickMessages, quickContext)} onPick={fill} onManage={onManage} />
      )}
      <QuickMessageMenu
        open={menuOpen}
        onOpenChange={open => !open && setMenuDismissed(true)}
        groups={groups}
        tokens={quickContext.tokens}
        activeCommand={active}
        onActiveCommandChange={setActiveCommand}
        onPick={fill}
        onManage={manage}
      >
        <InputGroup>
          <InputGroupTextarea
            ref={textareaRef}
            aria-label="Reply"
            rows={1}
            className="max-h-40 min-h-10"
            value={draft}
            placeholder={disabledReason ?? `Text ${firstName ?? 'them'}, or type / for quick messages`}
            disabled={disabledReason !== null}
            onChange={(event) => {
              changeDraft(event.target.value)
              setMenuDismissed(false)
              setActiveCommand(null)
            }}
            onKeyDown={handleKeyDown}
          />
          <InputGroupAddon align="block-end" className="justify-between gap-2">
            <InputGroupText className="min-w-0 text-xs">
              <span className="min-w-0 truncate">{`From ${lineLabel} · ${COMPOSER_HINT}`}</span>
            </InputGroupText>
            <InputGroupButton
              size="icon-sm"
              variant="default"
              aria-label="Send"
              disabled={disabledReason !== null || sending || draft.trim() === ''}
              onClick={() => void send()}
            >
              <ArrowUpIcon />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </QuickMessageMenu>
    </div>
  )
}
