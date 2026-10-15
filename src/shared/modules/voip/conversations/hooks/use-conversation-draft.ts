'use client'

import { useCallback, useState } from 'react'

import { conversationDrafts } from '@/shared/modules/voip/conversations/lib/conversation-drafts'

/** The conversation's draft. Remount the caller with `key={draftKey}` when the conversation changes. */
export function useConversationDraft(draftKey: string) {
  const [draft, setDraftState] = useState(() => conversationDrafts.get(draftKey) ?? '')

  const setDraft = useCallback((value: string) => {
    setDraftState(value)
    if (value) {
      conversationDrafts.set(draftKey, value)
    }
    else {
      conversationDrafts.delete(draftKey)
    }
  }, [draftKey])

  return [draft, setDraft] as const
}
