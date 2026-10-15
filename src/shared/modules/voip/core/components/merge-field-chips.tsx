import type { MergeToken } from '@/shared/services/voip/lib/sms-merge-template'

import { Button } from '@/shared/components/ui/button'

interface MergeFieldChipsProps {
  tokens: readonly Pick<MergeToken<unknown>, 'token' | 'label'>[]
  /** `label` shows "First name" and types "[First name]"; `token` shows and types "{{first_name}}". */
  form: 'label' | 'token'
  onInsert: (text: string) => void
  disabled?: boolean
}

export function MergeFieldChips({ tokens, form, onInsert, disabled }: MergeFieldChipsProps) {
  return (
    <div role="toolbar" aria-label="Insert a field" className="flex flex-wrap items-center gap-1.5">
      {tokens.map((token) => {
        const text = form === 'label' ? `[${token.label}]` : `{{${token.token}}}`
        return (
          <Button
            key={token.token}
            type="button"
            size="sm"
            variant="outline"
            disabled={disabled}
            aria-label={`Insert ${text}`}
            className="h-7 rounded-full px-2.5 text-xs"
            onClick={() => onInsert(text)}
          >
            {form === 'label' ? token.label : text}
          </Button>
        )
      })}
    </div>
  )
}
