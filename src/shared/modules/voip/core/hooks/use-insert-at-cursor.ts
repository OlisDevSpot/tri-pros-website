'use client'

import { useCallback, useRef } from 'react'

import { insertAtCursor } from '@/shared/modules/voip/core/lib/insert-at-cursor'

/** Types `text` over the textarea's selection and puts the caret after it, for a field chip that must not steal the cursor. */
export function useInsertAtCursor(onChange: (value: string) => void) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const insert = useCallback((text: string) => {
    const textarea = ref.current
    if (!textarea) {
      return
    }
    const next = insertAtCursor(textarea, text)
    onChange(next.value)
    // The new value reaches the textarea on the next render; the caret has to wait for it.
    requestAnimationFrame(() => {
      textarea.focus()
      textarea.setSelectionRange(next.caret, next.caret)
    })
  }, [onChange])
  return { ref, insert }
}
